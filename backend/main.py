# ════════════════════════════════════════════
# main.py — TruthChain FastAPI Backend
# Run: uvicorn main:app --reload --port 8000
# ════════════════════════════════════════════

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
from contextlib import asynccontextmanager
import os
from dotenv import load_dotenv

from database import init_db
from routes.verify import router as verify_router
from routes.reports import router as reports_router
from routes.dashboard import router as dashboard_router
from routes.upload import router as upload_router

load_dotenv()

FRONTEND_URL = os.getenv("FRONTEND_URL", "http://localhost:5500")


# ─── STARTUP / SHUTDOWN ───
@asynccontextmanager
async def lifespan(app: FastAPI):
    print("🚀 TruthChain Backend starting...")
    await init_db()
    print("✅ Ready at http://localhost:8000")
    print("📖 API Docs: http://localhost:8000/docs")
    yield
    print("👋 TruthChain Backend shutting down...")


# ─── FASTAPI APP ───
app = FastAPI(
    title="TruthChain API",
    description="Blockchain-Based Fake Social Media Profile Detection API",
    version="1.0.0",
    docs_url="/docs",
    redoc_url="/redoc",
    lifespan=lifespan,
)


# ─── CORS (Frontend connect aaga) ───
app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        FRONTEND_URL,
        "http://localhost:5500",   # Live Server
        "http://127.0.0.1:5500",
        "http://localhost:3000",
        "http://127.0.0.1:8080",
    ],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


# ─── ROUTES ───
app.include_router(verify_router)
app.include_router(reports_router)
app.include_router(dashboard_router)
app.include_router(upload_router)


# ─── ROOT ───
@app.get("/")
async def root():
    return {
        "app": "TruthChain",
        "version": "1.0.0",
        "status": "running",
        "docs": "/docs",
        "endpoints": {
            "verify":    "POST /api/verify",
            "compare":   "POST /api/verify/compare",
            "history":   "GET  /api/verify/history",
            "report":    "POST /api/reports",
            "dashboard": "GET  /api/dashboard/stats",
            "upload":    "POST /api/upload",
        }
    }


# ─── HEALTH CHECK ───
@app.get("/health")
async def health():
    return {"status": "healthy", "service": "TruthChain API"}


# ─── GLOBAL ERROR HANDLER ───
@app.exception_handler(Exception)
async def global_exception_handler(request, exc):
    return JSONResponse(
        status_code=500,
        content={"detail": "Internal server error", "error": str(exc)}
    )
