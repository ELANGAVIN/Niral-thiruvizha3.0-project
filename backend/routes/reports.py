# ════════════════════════════════════════════
# routes/reports.py — Report System
# ════════════════════════════════════════════

from fastapi import APIRouter, Depends, Request
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, func, update
import uuid

from database import get_db
from models import Report, Profile
from schemas import ReportRequest, ReportResponse

router = APIRouter(prefix="/api/reports", tags=["Reports"])


@router.post("/", response_model=ReportResponse)
async def report_profile(req: ReportRequest, request: Request, db: AsyncSession = Depends(get_db)):
    """
    Oru profile-ஐ report pannudhu.
    - DB la report save pannudhu
    - Trust score update pannudhu
    - New status return pannudhu
    """
    clean = req.username.lstrip("@").lower()
    reporter_ip = request.client.host if request.client else "unknown"

    # Save report
    new_report = Report(
        id=str(uuid.uuid4()),
        profile_id=clean,
        username=clean,
        platform=req.platform,
        reason=req.reason,
        reporter_ip=reporter_ip,
    )
    db.add(new_report)

    # Count total reports
    count_result = await db.execute(
        select(func.count(Report.id)).where(Report.username == clean)
    )
    total_reports = (count_result.scalar() or 0) + 1

    # Update profile trust score
    profile_result = await db.execute(
        select(Profile).where(Profile.username == clean)
    )
    profile = profile_result.scalar_one_or_none()

    new_score = 50.0
    new_status = "suspicious"

    if profile:
        deduction = min(total_reports * 6, 60)
        new_score = max(2.0, profile.trust_score - 8)
        new_status = profile.status

        if total_reports >= 10 or new_score < 30:
            new_status = "flagged"
            new_score = min(new_score, 28)
        elif total_reports >= 5 or new_score < 60:
            new_status = "suspicious"

        profile.trust_score = new_score
        profile.status = new_status
        profile.report_count = total_reports

    await db.commit()

    return ReportResponse(
        message=f"Report submitted. {total_reports} total reports for @{clean}.",
        new_report_count=total_reports,
        new_trust_score=new_score,
        new_status=new_status,
    )


@router.get("/{username}")
async def get_reports(username: str, db: AsyncSession = Depends(get_db)):
    """Oru profile-ku ethana reports irukku"""
    clean = username.lstrip("@").lower()
    result = await db.execute(
        select(Report).where(Report.username == clean).order_by(Report.created_at.desc())
    )
    reports = result.scalars().all()
    return {
        "username": clean,
        "total_reports": len(reports),
        "reports": [
            {"id": r.id, "reason": r.reason, "platform": r.platform, "created_at": r.created_at.isoformat() if r.created_at else None}
            for r in reports
        ]
    }
