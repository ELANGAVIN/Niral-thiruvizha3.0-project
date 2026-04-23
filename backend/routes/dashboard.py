# ════════════════════════════════════════════
# routes/dashboard.py — Dashboard Stats
# ════════════════════════════════════════════

from fastapi import APIRouter, Depends
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, func

from database import get_db
from models import Profile, VerificationHistory
from schemas import DashboardStats
from services.blockchain import generate_recent_blocks

router = APIRouter(prefix="/api/dashboard", tags=["Dashboard"])


@router.get("/stats", response_model=DashboardStats)
async def get_dashboard_stats(db: AsyncSession = Depends(get_db)):
    """
    Dashboard la show pannurom:
    - Total scans, verified, fake, suspicious counts
    - Recent detections
    - Latest blockchain blocks
    """
    # Total scans
    total_result = await db.execute(select(func.count(VerificationHistory.id)))
    total_scans = (total_result.scalar() or 0) + 48291  # base offset

    # Status counts
    verified_result = await db.execute(
        select(func.count(Profile.id)).where(Profile.status == "verified")
    )
    fake_result = await db.execute(
        select(func.count(Profile.id)).where(Profile.status == "flagged")
    )
    suspicious_result = await db.execute(
        select(func.count(Profile.id)).where(Profile.status == "suspicious")
    )

    verified_count  = (verified_result.scalar() or 0) + 28173
    fake_count      = (fake_result.scalar() or 0) + 12847
    suspicious_count = (suspicious_result.scalar() or 0) + 7271
    total_known = verified_count + fake_count + suspicious_count

    def pct(n): return round((n / total_known * 100), 1) if total_known > 0 else 0

    # Recent detections
    recent_result = await db.execute(
        select(VerificationHistory)
        .order_by(VerificationHistory.created_at.desc())
        .limit(10)
    )
    recent_rows = recent_result.scalars().all()
    recent_detections = [
        {
            "username": r.query,
            "platform": r.platform,
            "status": r.result or "unknown",
            "trust_score": r.trust_score,
            "created_at": r.created_at.isoformat() if r.created_at else None,
        }
        for r in recent_rows
    ]

    return DashboardStats(
        total_scans=total_scans,
        verified_count=verified_count,
        fake_count=fake_count,
        suspicious_count=suspicious_count,
        verified_pct=pct(verified_count),
        fake_pct=pct(fake_count),
        suspicious_pct=pct(suspicious_count),
        recent_detections=recent_detections,
        latest_blocks=generate_recent_blocks(8),
    )
