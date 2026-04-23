# ════════════════════════════════════════════
# services/twitter_api.py
# Real Twitter API + Mock Fallback
# ════════════════════════════════════════════

import tweepy
import os
import httpx
from dotenv import load_dotenv
from datetime import datetime, timezone

load_dotenv()

BEARER_TOKEN = os.getenv("TWITTER_BEARER_TOKEN", "")


# ─── REAL TWITTER FETCH ───
async def fetch_twitter_profile(username: str) -> dict | None:
    """
    Twitter API v2 la irundhu real profile data fetch pannudhu.
    Bearer token இல்லன்னா None return pannudhu → mock fallback use aagum.
    """
    if not BEARER_TOKEN or BEARER_TOKEN == "your_bearer_token_here":
        print("⚠ No Twitter Bearer Token — using mock fallback")
        return None

    clean = username.lstrip("@")

    try:
        client = tweepy.AsyncClient(bearer_token=BEARER_TOKEN, wait_on_rate_limit=False)

        user = await client.get_user(
            username=clean,
            user_fields=[
                "public_metrics",
                "created_at",
                "description",
                "verified",
                "profile_image_url",
                "entities",
                "location",
                "url",
            ]
        )

        if not user.data:
            return None

        u = user.data
        metrics = u.public_metrics or {}
        created = u.created_at

        # Account age calculate pannrom
        if created:
            now = datetime.now(timezone.utc)
            days = (now - created).days
            if days < 30:
                age_str = f"{days} days"
            elif days < 365:
                age_str = f"{days // 30} months"
            else:
                age_str = f"{days // 365} years"
        else:
            age_str = "Unknown"

        return {
            "username": u.username,
            "display_name": u.name,
            "followers": metrics.get("followers_count", 0),
            "following": metrics.get("following_count", 0),
            "tweet_count": metrics.get("tweet_count", 0),
            "listed_count": metrics.get("listed_count", 0),
            "account_age": age_str,
            "created_at": created.isoformat() if created else None,
            "verified": u.verified or False,
            "description": u.description or "",
            "profile_image": u.profile_image_url,
            "is_real_data": True,
            "platform": "twitter",
        }

    except tweepy.TooManyRequests:
        print("⚠ Twitter rate limit hit — using mock fallback")
        return None
    except tweepy.Unauthorized:
        print("⚠ Twitter unauthorized — check bearer token")
        return None
    except Exception as e:
        print(f"⚠ Twitter API error: {e} — using mock fallback")
        return None


# ─── MOCK FALLBACK DATABASE ───
MOCK_PROFILES = {
    "satoshi_real":     {"username": "satoshi_real",    "followers": 482000,  "account_age": "8 years",   "verified": True,  "tweet_count": 1240,  "description": "Bitcoin creator. Pseudonymous."},
    "vitalik_eth":      {"username": "vitalik_eth",     "followers": 5100000, "account_age": "10 years",  "verified": True,  "tweet_count": 18000, "description": "Ethereum founder."},
    "elonmusk_nft":     {"username": "elonmusk_nft",    "followers": 120,     "account_age": "3 days",    "verified": False, "tweet_count": 12,    "description": "FREE NFT GIVEAWAY click link"},
    "crypto_whale99":   {"username": "crypto_whale99",  "followers": 880,     "account_age": "6 months",  "verified": False, "tweet_count": 340,   "description": "Crypto signals, DM for calls"},
    "nft_scammer_2024": {"username": "nft_scammer_2024","followers": 55,      "account_age": "5 days",    "verified": False, "tweet_count": 8,     "description": "LIMITED NFT DROP send ETH now"},
    "alice_blockchain": {"username": "alice_blockchain","followers": 12300,   "account_age": "4 years",   "verified": False, "tweet_count": 2100,  "description": "Web3 developer. Building on Ethereum."},
}


def get_mock_profile(username: str) -> dict:
    """
    Real API fail aana, idha use pannuvom.
    Known profiles → exact data
    Unknown profiles → dynamically generate pannuvom
    """
    clean = username.lower().lstrip("@")

    if clean in MOCK_PROFILES:
        data = MOCK_PROFILES[clean].copy()
        data["is_real_data"] = False
        data["platform"] = "twitter"
        return data

    # Unknown profile → simulate
    import random
    suspicious_words = ["free", "nft", "giveaway", "real", "official", "drop", "pump", "clone", "airdrop"]
    has_suspicious = any(w in clean for w in suspicious_words)
    has_number_suffix = clean[-2:].isdigit()

    followers = random.randint(50, 800000)
    days_old = random.randint(1, 3000)
    if days_old < 30:
        age = f"{days_old} days"
    elif days_old < 365:
        age = f"{days_old // 30} months"
    else:
        age = f"{days_old // 365} years"

    return {
        "username": clean,
        "followers": followers,
        "account_age": age,
        "verified": False,
        "tweet_count": random.randint(5, 5000),
        "description": "No description" if has_suspicious else "Regular user",
        "is_real_data": False,
        "platform": "twitter",
        "_simulated": True,
        "_has_suspicious_name": has_suspicious,
        "_has_number_suffix": has_number_suffix,
        "_days_old": days_old,
    }
