# ════════════════════════════════════════════
# schemas.py — Pydantic Request / Response
# ════════════════════════════════════════════

from pydantic import BaseModel, Field
from typing import Optional, List, Any
from datetime import datetime


# ─── VERIFY REQUEST ───
class VerifyRequest(BaseModel):
    query: str = Field(..., min_length=1, max_length=200, description="Username / wallet / ENS")
    platforms: List[str] = Field(default=["twitter"])
    scan_depth: str = Field(default="quick")  # quick / deep / crossplatform

    model_config = {"json_schema_extra": {"example": {
        "query": "@elonmusk",
        "platforms": ["twitter"],
        "scan_depth": "deep"
    }}}


# ─── VERIFY RESPONSE ───
class VerifyResponse(BaseModel):
    id: str
    username: str
    platform: str
    wallet: Optional[str]
    followers: int
    account_age: str
    trust_score: float
    status: str                   # verified / suspicious / flagged
    risk_level: str               # low / medium / high
    report_count: int
    linked_platforms: List[str]
    risk_flags: List[str]
    positive_evidence: List[str]
    tx_hash: str
    block_number: int
    is_real_data: bool            # Twitter API la irundhu vandhadha?
    why_flagged: Optional[str]
    created_at: datetime

    model_config = {"from_attributes": True}


# ─── REPORT REQUEST ───
class ReportRequest(BaseModel):
    username: str
    platform: str
    reason: Optional[str] = None

    model_config = {"json_schema_extra": {"example": {
        "username": "fake_account99",
        "platform": "twitter",
        "reason": "Impersonating a public figure"
    }}}


# ─── REPORT RESPONSE ───
class ReportResponse(BaseModel):
    message: str
    new_report_count: int
    new_trust_score: float
    new_status: str


# ─── COMPARE REQUEST ───
class CompareProfile(BaseModel):
    name: str
    platform: str

class CompareRequest(BaseModel):
    profiles: List[CompareProfile] = Field(..., min_length=2)

    model_config = {"json_schema_extra": {"example": {
        "profiles": [
            {"name": "@alice", "platform": "twitter"},
            {"name": "@alice_real", "platform": "instagram"}
        ]
    }}}


# ─── COMPARE RESPONSE ───
class SimilarityMetric(BaseModel):
    label: str
    percentage: int

class CompareResponse(BaseModel):
    verdict: str                        # "Likely Same Identity" / "Different Users" / "Suspicious Overlap"
    verdict_class: str                  # same / different / suspicious
    overall_similarity: int
    metrics: List[SimilarityMetric]
    profiles: List[dict]
    matched_attributes: List[str]


# ─── DASHBOARD RESPONSE ───
class DashboardStats(BaseModel):
    total_scans: int
    verified_count: int
    fake_count: int
    suspicious_count: int
    verified_pct: float
    fake_pct: float
    suspicious_pct: float
    recent_detections: List[dict]
    latest_blocks: List[dict]


# ─── EVIDENCE UPLOAD RESPONSE ───
class EvidenceResponse(BaseModel):
    filename: str
    sha256_hash: str
    ipfs_cid: str
    tx_hash: str
    block_number: int
    status: str


# ─── HISTORY ITEM ───
class HistoryItem(BaseModel):
    id: str
    query: str
    platform: str
    result: Optional[str]
    trust_score: Optional[float]
    tx_hash: Optional[str]
    created_at: datetime

    model_config = {"from_attributes": True}


# ─── GENERIC MESSAGE ───
class MessageResponse(BaseModel):
    message: str
    detail: Optional[Any] = None
