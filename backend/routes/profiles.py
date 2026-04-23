# ════════════════════════════════════════════
# routes/profiles.py — Profile CRUD
# ════════════════════════════════════════════

from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, func, or_
from typing import Optional

from database import get_db
from models import Profile, Report
from schemas import VerifyResponse

router = APIRouter(prefix="/api/profiles", tags=["Profiles"])


# ─── GET /api/profiles — List all profiles ───
@router.get("/")
async def list_profiles(
    status: Optional[str] = Query(None, description="verified / suspicious / flagged"),
    platform: Optional[str] = Query(None, description="twitter / instagram / telegram / discord"),
    limit: int = Query(20, le=100),
    offset: int = Query(0, ge=0),
    db: AsyncSession = Depends(get_db)
):
    """
    All verified profiles list — filter by status / platform.
    Dashboard + search feature-க்கு use aagum.
    """
    query = select(Profile).order_by(Profile.created_at.desc())

    if status:
        query = query.where(Profile.status == status)
    if platform:
        query = query.where(Profile.platform == platform)

    query = query.limit(limit).offset(offset)
    result = await db.execute(query)
    profiles = result.scalars().all()

    # Total count
    count_query = select(func.count(Profile.id))
    if status:
        count_query = count_query.where(Profile.status == status)
    if platform:
        count_query = count_query.where(Profile.platform == platform)
    total_result = await db.execute(count_query)
    total = total_result.scalar() or 0

    return {
        "total": total,
        "limit": limit,
        "offset": offset,
        "profiles": [_fmt(p) for p in profiles]
    }


# ─── GET /api/profiles/search?q=... ───
@router.get("/search")
async def search_profiles(
    q: str = Query(..., min_length=1, description="Username or wallet search"),
    db: AsyncSession = Depends(get_db)
):
    """
    Username or wallet address search pannudhu.
    Duplicate / impersonation detect pannurom.
    """
    clean = q.lower().lstrip("@")

    result = await db.execute(
        select(Profile).where(
            or_(
                Profile.username.ilike(f"%{clean}%"),
                Profile.wallet.ilike(f"%{clean}%"),
            )
        ).limit(20)
    )
    profiles = result.scalars().all()

    # Duplicate detection — same username different platform?
    usernames = [p.username for p in profiles]
    duplicates = [u for u in usernames if usernames.count(u) > 1]

    return {
        "query": q,
        "results": [_fmt(p) for p in profiles],
        "duplicate_detected": len(duplicates) > 0,
        "duplicate_usernames": list(set(duplicates)),
    }


# ─── GET /api/profiles/{username} ───
@router.get("/{username}")
async def get_profile(
    username: str,
    platform: Optional[str] = Query("twitter"),
    db: AsyncSession = Depends(get_db)
):
    """
    Single profile details — username + platform by fetch pannudhu.
    """
    clean = username.lstrip("@").lower()
    result = await db.execute(
        select(Profile).where(
            Profile.username == clean,
            Profile.platform == platform
        )
    )
    profile = result.scalar_one_or_none()

    if not profile:
        raise HTTPException(status_code=404, detail=f"Profile @{clean} not found on {platform}. Run /api/verify first.")

    # Live report count
    report_result = await db.execute(
        select(func.count(Report.id)).where(Report.username == clean)
    )
    live_reports = report_result.scalar() or 0

    data = _fmt(profile)
    data["live_report_count"] = live_reports
    return data


# ─── DELETE /api/profiles/{username} ───
@router.delete("/{username}")
async def delete_profile(
    username: str,
    platform: str = Query("twitter"),
    db: AsyncSession = Depends(get_db)
):
    """
    Profile record delete pannudhu (admin use).
    """
    clean = username.lstrip("@").lower()
    result = await db.execute(
        select(Profile).where(
            Profile.username == clean,
            Profile.platform == platform
        )
    )
    profile = result.scalar_one_or_none()

    if not profile:
        raise HTTPException(status_code=404, detail=f"Profile @{clean} not found.")

    await db.delete(profile)
    await db.commit()

    return {"message": f"Profile @{clean} deleted successfully."}


# ─── GET /api/profiles/duplicates/all ───
@router.get("/duplicates/all")
async def get_all_duplicates(db: AsyncSession = Depends(get_db)):
    """
    Same username-ஐ multiple platforms-la verify pannina profiles — duplicates show pannudhu.
    Cross-platform impersonation detect பண்ண use aagum.
    """
    result = await db.execute(select(Profile))
    all_profiles = result.scalars().all()

    # Group by username
    username_map: dict[str, list] = {}
    for p in all_profiles:
        username_map.setdefault(p.username, []).append(p)

    duplicates = {
        uname: [_fmt(p) for p in profiles]
        for uname, profiles in username_map.items()
        if len(profiles) > 1
    }

    return {
        "total_duplicate_groups": len(duplicates),
        "duplicates": duplicates
    }


# ─── HELPER ───
def _fmt(p: Profile) -> dict:
    return {
        "id": p.id,
        "username": p.username,
        "platform": p.platform,
        "wallet": p.wallet,
        "followers": p.followers,
        "account_age": p.account_age,
        "trust_score": p.trust_score,
        "status": p.status,
        "risk_level": p.risk_level,
        "report_count": p.report_count,
        "linked_platforms": p.linked_platforms or [],
        "risk_flags": p.risk_flags or [],
        "positive_evidence": p.positive_evidence or [],
        "tx_hash": p.tx_hash,
        "block_number": p.block_number,
        "is_real_data": p.is_real_data,
        "created_at": p.created_at.isoformat() if p.created_at else None,
    }
