# ════════════════════════════════════════════
# models.py — PostgreSQL Table Definitions
# ════════════════════════════════════════════

from sqlalchemy import Column, String, Integer, Float, Boolean, DateTime, Text, JSON
from sqlalchemy.sql import func
from database import Base
import uuid


def gen_uuid():
    return str(uuid.uuid4())


# ─── PROFILE TABLE ───
class Profile(Base):
    """
    Verified / flagged profile record.
    Every verification result idha save aagum.
    """
    __tablename__ = "profiles"

    id            = Column(String, primary_key=True, default=gen_uuid)
    username      = Column(String(100), nullable=False, index=True)
    platform      = Column(String(50), nullable=False)          # twitter / instagram / telegram / discord
    wallet        = Column(String(100), nullable=True)
    followers     = Column(Integer, default=0)
    account_age   = Column(String(50), nullable=True)           # "3 years", "2 months"
    trust_score   = Column(Float, default=50.0)
    status        = Column(String(20), default="pending")       # verified / suspicious / flagged
    risk_level    = Column(String(10), default="medium")        # low / medium / high
    report_count  = Column(Integer, default=0)
    linked_platforms = Column(JSON, default=list)               # ["instagram", "telegram"]
    risk_flags    = Column(JSON, default=list)
    positive_evidence = Column(JSON, default=list)
    tx_hash       = Column(String(200), nullable=True)          # blockchain tx
    block_number  = Column(Integer, nullable=True)
    ipfs_cid      = Column(String(200), nullable=True)
    is_real_data  = Column(Boolean, default=False)              # Twitter API la irundhu vandhadha?
    raw_data      = Column(JSON, default=dict)                  # API response store
    created_at    = Column(DateTime(timezone=True), server_default=func.now())
    updated_at    = Column(DateTime(timezone=True), onupdate=func.now())


# ─── REPORT TABLE ───
class Report(Base):
    """
    Community reports — oru profile-ஐ யாரோ report பண்ணா idha save aagum
    """
    __tablename__ = "reports"

    id          = Column(String, primary_key=True, default=gen_uuid)
    profile_id  = Column(String, nullable=False, index=True)
    username    = Column(String(100), nullable=False)
    platform    = Column(String(50), nullable=False)
    reason      = Column(Text, nullable=True)
    reporter_ip = Column(String(50), nullable=True)
    created_at  = Column(DateTime(timezone=True), server_default=func.now())


# ─── VERIFICATION HISTORY TABLE ───
class VerificationHistory(Base):
    """
    Every single verification request — log vachu vaikrom
    """
    __tablename__ = "verification_history"

    id          = Column(String, primary_key=True, default=gen_uuid)
    query       = Column(String(200), nullable=False)     # user typed input
    platform    = Column(String(50), nullable=False)
    result      = Column(String(20), nullable=True)       # verified / flagged / suspicious
    trust_score = Column(Float, nullable=True)
    tx_hash     = Column(String(200), nullable=True)
    scan_depth  = Column(String(20), default="quick")     # quick / deep / crossplatform
    created_at  = Column(DateTime(timezone=True), server_default=func.now())


# ─── BLOCKCHAIN BLOCKS TABLE ───
class BlockchainBlock(Base):
    """
    Mock blockchain block records — dashboard la show aagum
    """
    __tablename__ = "blockchain_blocks"

    id           = Column(String, primary_key=True, default=gen_uuid)
    block_number = Column(Integer, nullable=False, unique=True)
    block_hash   = Column(String(200), nullable=False)
    prev_hash    = Column(String(200), nullable=True)
    tx_count     = Column(Integer, default=0)
    miner        = Column(String(100), nullable=True)
    created_at   = Column(DateTime(timezone=True), server_default=func.now())


# ─── UPLOADED EVIDENCE TABLE ───
class Evidence(Base):
    """
    Upload page la upload pannina files — hash + IPFS record
    """
    __tablename__ = "evidence"

    id          = Column(String, primary_key=True, default=gen_uuid)
    filename    = Column(String(200), nullable=False)
    file_size   = Column(Integer, nullable=True)
    sha256_hash = Column(String(200), nullable=False)
    ipfs_cid    = Column(String(200), nullable=True)
    tx_hash     = Column(String(200), nullable=True)
    block_number= Column(Integer, nullable=True)
    created_at  = Column(DateTime(timezone=True), server_default=func.now())
