# ════════════════════════════════════════════
# routes/upload.py — File Upload + IPFS + Blockchain
# ════════════════════════════════════════════

from fastapi import APIRouter, UploadFile, File, Depends, HTTPException
from sqlalchemy.ext.asyncio import AsyncSession
import uuid

from database import get_db
from models import Evidence
from schemas import EvidenceResponse
from services.blockchain import anchor_file

router = APIRouter(prefix="/api/upload", tags=["Upload"])

MAX_FILE_SIZE = 50 * 1024 * 1024  # 50 MB
ALLOWED_TYPES = {
    "image/png", "image/jpeg", "image/gif", "image/webp",
    "application/pdf", "application/json", "text/plain",
}


@router.post("/", response_model=EvidenceResponse)
async def upload_evidence(
    file: UploadFile = File(...),
    db: AsyncSession = Depends(get_db)
):
    """
    Evidence file upload:
    1. File validate pannudhu (size + type)
    2. SHA-256 hash compute pannudhu (real hash!)
    3. IPFS CID simulate pannudhu
    4. Blockchain TX anchor pannudhu
    5. DB la save pannudhu
    """
    # Validate content type
    if file.content_type not in ALLOWED_TYPES:
        raise HTTPException(
            status_code=400,
            detail=f"File type '{file.content_type}' not allowed. Use: PNG, JPG, PDF, JSON"
        )

    # Read file content
    content = await file.read()

    if len(content) > MAX_FILE_SIZE:
        raise HTTPException(status_code=400, detail="File too large. Max 50 MB.")

    if len(content) == 0:
        raise HTTPException(status_code=400, detail="File is empty.")

    # Anchor to blockchain (real SHA256 + mock IPFS + mock TX)
    chain_data = anchor_file(file.filename or "unknown", content)

    # Save to DB
    evidence = Evidence(
        id=str(uuid.uuid4()),
        filename=file.filename or "unknown",
        file_size=len(content),
        sha256_hash=chain_data["sha256_hash"],
        ipfs_cid=chain_data["ipfs_cid"],
        tx_hash=chain_data["tx_hash"],
        block_number=chain_data["block_number"],
    )
    db.add(evidence)
    await db.commit()

    return EvidenceResponse(
        filename=file.filename or "unknown",
        sha256_hash=chain_data["sha256_hash"],
        ipfs_cid=chain_data["ipfs_cid"],
        tx_hash=chain_data["tx_hash"],
        block_number=chain_data["block_number"],
        status="pinned",
    )


@router.get("/list")
async def list_evidence(limit: int = 20, db: AsyncSession = Depends(get_db)):
    """All uploaded evidence files list"""
    from sqlalchemy import select
    result = await db.execute(
        select(Evidence).order_by(Evidence.created_at.desc()).limit(limit)
    )
    rows = result.scalars().all()
    return [
        {
            "id": r.id,
            "filename": r.filename,
            "file_size": r.file_size,
            "sha256_hash": r.sha256_hash,
            "ipfs_cid": r.ipfs_cid,
            "tx_hash": r.tx_hash,
            "block_number": r.block_number,
            "created_at": r.created_at.isoformat() if r.created_at else None,
        }
        for r in rows
    ]
