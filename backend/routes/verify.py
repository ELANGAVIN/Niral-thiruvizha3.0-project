# ════════════════════════════════════════════
# routes/verify.py — Verification Endpoints
# ════════════════════════════════════════════

from fastapi import APIRouter, Depends, HTTPException, Request
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, func
import uuid

from database import get_db
from models import Profile, VerificationHistory, Report
from schemas import VerifyRequest, VerifyResponse, CompareRequest, CompareResponse
from services.twitter_api import fetch_twitter_profile, get_mock_profile
from services.ai_detection import analyze_profile, compare_profiles
from services.blockchain import anchor_verification

router = APIRouter(prefix="/api/verify", tags=["Verification"])


# ─── POST /api/verify ───
@router.post("/", response_model=VerifyResponse)
async def verify_profile(
    req: VerifyRequest,
    db: AsyncSession = Depends(get_db)
):
    """
    Main verification endpoint.
    1. Twitter API la real data fetch pannudhu
    2. Fail aana → mock fallback use pannudhu
    3. AI detection run pannudhu
    4. Blockchain la anchor pannudhu
    5. DB la save pannudhu
    6. Result return pannudhu
    """
    query    = req.query.strip()
    platform = req.platforms[0] if req.platforms else "twitter"
    clean    = query.lstrip("@").lower()

    # ── Check DB cache (same profile already verified?) ──
    existing = await db.execute(
        select(Profile).where(
            Profile.username == clean,
            Profile.platform == platform
        )
    )
    cached = existing.scalar_one_or_none()

    if cached:
        # Return cached result (report count might have changed)
        report_result = await db.execute(
            select(func.count(Report.id)).where(Report.username == clean)
        )
        live_reports = report_result.scalar() or 0
        cached.report_count = live_reports

        # Re-run AI with updated report count
        profile_data = {
            "username": cached.username,
            "followers": cached.followers,
            "account_age": cached.account_age,
            "verified": cached.trust_score > 80,
            "tweet_count": 0,
            "description": "",
        }
        result = analyze_profile(profile_data, live_reports)
        cached.trust_score = result.trust_score
        cached.status = result.status
        cached.risk_level = result.risk_level
        cached.risk_flags = result.risk_flags
        cached.positive_evidence = result.positive_evidence
        await db.commit()

        await _save_history(db, query, platform, cached.status, cached.trust_score, cached.tx_hash, req.scan_depth)
        return _profile_to_response(cached, result.why_flagged)

    # ── Fetch profile data ──
    if platform == "twitter":
        profile_data = await fetch_twitter_profile(query)
        if profile_data is None:
            profile_data = get_mock_profile(query)
    else:
        profile_data = get_mock_profile(query)
        profile_data["platform"] = platform

    # ── Run AI Detection ──
    report_result = await db.execute(
        select(func.count(Report.id)).where(Report.username == clean)
    )
    report_count = report_result.scalar() or 0

    ai_result = analyze_profile(profile_data, report_count)

    # ── Blockchain anchor ──
    chain_data = anchor_verification(
        username=clean,
        platform=platform,
        status=ai_result.status,
        trust_score=ai_result.trust_score
    )

    # ── Save to DB ──
    new_profile = Profile(
        id=str(uuid.uuid4()),
        username=clean,
        platform=platform,
        wallet=chain_data["data_anchored"].get("wallet", ""),
        followers=profile_data.get("followers", 0),
        account_age=profile_data.get("account_age", "Unknown"),
        trust_score=ai_result.trust_score,
        status=ai_result.status,
        risk_level=ai_result.risk_level,
        report_count=report_count,
        linked_platforms=[],
        risk_flags=ai_result.risk_flags,
        positive_evidence=ai_result.positive_evidence,
        tx_hash=chain_data["tx_hash"],
        block_number=chain_data["block_number"],
        is_real_data=profile_data.get("is_real_data", False),
        raw_data=profile_data,
    )
    db.add(new_profile)

    await _save_history(db, query, platform, ai_result.status, ai_result.trust_score, chain_data["tx_hash"], req.scan_depth)
    await db.commit()

    return _profile_to_response(new_profile, ai_result.why_flagged)


# ─── POST /api/verify/compare ───
@router.post("/compare", response_model=CompareResponse)
async def compare_profile_route(req: CompareRequest, db: AsyncSession = Depends(get_db)):
    """
    2+ profiles compare pannudhu — similarity + verdict return pannudhu.
    """
    if len(req.profiles) < 2:
        raise HTTPException(status_code=400, detail="Minimum 2 profiles required")

    profiles_data = []
    for p in req.profiles:
        if p.platform == "twitter":
            data = await fetch_twitter_profile(p.name) or get_mock_profile(p.name)
        else:
            data = get_mock_profile(p.name)
            data["platform"] = p.platform
        profiles_data.append(data)

    cmp = compare_profiles(profiles_data[0], profiles_data[1])

    return CompareResponse(
        verdict=cmp["verdict"],
        verdict_class=cmp["verdict_class"],
        overall_similarity=cmp["overall_similarity"],
        metrics=cmp["metrics"],
        profiles=[{"username": p.get("username"), "platform": p.get("platform"), "followers": p.get("followers")} for p in profiles_data],
        matched_attributes=cmp["matched_attributes"],
    )


# ─── GET /api/verify/history ───
@router.get("/history")
async def get_history(limit: int = 20, db: AsyncSession = Depends(get_db)):
    result = await db.execute(
        select(VerificationHistory)
        .order_by(VerificationHistory.created_at.desc())
        .limit(limit)
    )
    rows = result.scalars().all()
    return [
        {
            "id": r.id,
            "query": r.query,
            "platform": r.platform,
            "result": r.result,
            "trust_score": r.trust_score,
            "tx_hash": r.tx_hash,
            "created_at": r.created_at.isoformat() if r.created_at else None,
        }
        for r in rows
    ]


# ─── HELPERS ───
async def _save_history(db, query, platform, status, score, tx_hash, scan_depth):
    import uuid
    history = VerificationHistory(
        id=str(uuid.uuid4()),
        query=query,
        platform=platform,
        result=status,
        trust_score=score,
        tx_hash=tx_hash,
        scan_depth=scan_depth,
    )
    db.add(history)


def _profile_to_response(profile: Profile, why_flagged: str = "") -> VerifyResponse:
    from datetime import datetime
    return VerifyResponse(
        id=profile.id,
        username=profile.username,
        platform=profile.platform,
        wallet=profile.wallet,
        followers=profile.followers,
        account_age=profile.account_age or "Unknown",
        trust_score=profile.trust_score,
        status=profile.status,
        risk_level=profile.risk_level,
        report_count=profile.report_count,
        linked_platforms=profile.linked_platforms or [],
        risk_flags=profile.risk_flags or [],
        positive_evidence=profile.positive_evidence or [],
        tx_hash=profile.tx_hash or "",
        block_number=profile.block_number or 0,
        is_real_data=profile.is_real_data,
        why_flagged=why_flagged,
        created_at=profile.created_at or datetime.utcnow(),
    )
