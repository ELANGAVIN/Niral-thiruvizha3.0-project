# ════════════════════════════════════════════
# services/blockchain.py
# Mock Blockchain + IPFS Simulation
# ════════════════════════════════════════════

import hashlib
import random
import string
import time
from datetime import datetime


# ─── HASH GENERATORS ───
def generate_tx_hash() -> str:
    """Realistic Ethereum-style transaction hash"""
    return "0x" + ''.join(random.choices(string.hexdigits[:16], k=64)).lower()


def generate_block_hash() -> str:
    """Realistic block hash"""
    return "0x" + ''.join(random.choices(string.hexdigits[:16], k=40)).lower()


def generate_ipfs_cid(data: str = "") -> str:
    """
    IPFS CIDv0 style hash (Qm...).
    Real IPFS la sha256 + multihash encode pannuvanga,
    idha simulate pannrom.
    """
    if data:
        sha = hashlib.sha256(data.encode()).hexdigest()
        base = sha[:44]
    else:
        base = ''.join(random.choices(string.ascii_letters + string.digits, k=44))
    return "Qm" + base


def compute_sha256(content: bytes) -> str:
    """Real SHA-256 hash for uploaded files"""
    return "0x" + hashlib.sha256(content).hexdigest()


def get_current_block_number() -> int:
    """Simulate current Ethereum block number"""
    base = 21000000
    # Time-based increment — realistic feel
    elapsed_seconds = int(time.time()) - 1700000000
    blocks_elapsed = elapsed_seconds // 12  # ~12 seconds per block
    return base + (blocks_elapsed % 100000)


# ─── ANCHOR VERIFICATION TO BLOCKCHAIN ───
def anchor_verification(
    username: str,
    platform: str,
    status: str,
    trust_score: float
) -> dict:
    """
    Verification result-ஐ blockchain la anchor pannina maari simulate pannudhu.
    Real-ல Ethereum smart contract call aagum.
    """
    block_number = get_current_block_number() + random.randint(1, 5)
    tx_hash = generate_tx_hash()
    block_hash = generate_block_hash()

    # Simulated gas
    gas_used = random.randint(21000, 85000)
    gas_price = random.randint(10, 50)  # gwei

    return {
        "tx_hash": tx_hash,
        "block_number": block_number,
        "block_hash": block_hash,
        "gas_used": gas_used,
        "gas_price_gwei": gas_price,
        "confirmations": random.randint(1, 3),
        "timestamp": datetime.utcnow().isoformat(),
        "network": "Ethereum Mainnet (Simulated)",
        "contract": "0xTruthChain_Contract_Address",
        "status": "confirmed",
        "data_anchored": {
            "username": username,
            "platform": platform,
            "verdict": status,
            "trust_score": trust_score,
        }
    }


# ─── ANCHOR FILE TO IPFS ───
def anchor_file(filename: str, file_content: bytes) -> dict:
    """
    File upload → SHA256 → IPFS CID → Blockchain TX
    """
    sha256 = compute_sha256(file_content)
    ipfs_cid = generate_ipfs_cid(sha256)
    tx_hash = generate_tx_hash()
    block_number = get_current_block_number() + random.randint(1, 3)

    return {
        "filename": filename,
        "sha256_hash": sha256,
        "ipfs_cid": ipfs_cid,
        "tx_hash": tx_hash,
        "block_number": block_number,
        "file_size": len(file_content),
        "status": "pinned",
        "ipfs_gateway_url": f"https://ipfs.io/ipfs/{ipfs_cid}",
        "timestamp": datetime.utcnow().isoformat(),
    }


# ─── GENERATE FAKE BLOCKS FOR DASHBOARD ───
def generate_recent_blocks(count: int = 8) -> list:
    """Dashboard la show pannurom"""
    base = get_current_block_number()
    blocks = []
    for i in range(count):
        block_num = base - i
        blocks.append({
            "block_number": block_num,
            "block_hash": generate_block_hash(),
            "prev_hash": generate_block_hash(),
            "tx_count": random.randint(1, 15),
            "timestamp": datetime.utcnow().isoformat(),
            "miner": "0x" + ''.join(random.choices(string.hexdigits[:16], k=40)).lower(),
        })
    return blocks
