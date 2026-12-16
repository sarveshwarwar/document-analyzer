import sys
import os
import traceback
from pathlib import Path
from fastapi import FastAPI
from fastapi.responses import JSONResponse

app = FastAPI()

# Add backend root to path
sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

# Use /tmp for uploads, vector store, and SQLite on Vercel
# Force these paths — Vercel's ephemeral env vars may have stale values
os.environ["UPLOAD_DIR"] = os.environ.get("UPLOAD_DIR", "/tmp/uploads")
os.environ["VECTOR_STORE_DIR"] = os.environ.get("VECTOR_STORE_DIR", "/tmp/vector_store")
# Always use /tmp for SQLite on Vercel (writable path)
os.environ["DATABASE_URL"] = "sqlite:////tmp/documind.db"

for d in ["/tmp/uploads", "/tmp/vector_store"]:
    Path(d).mkdir(parents=True, exist_ok=True)

_startup_error = None

try:
    from main import app as _real_app
    app = _real_app
except Exception as e:
    _startup_error = traceback.format_exc()

    @app.get("/health")
    def health_error():
        return JSONResponse({"error": _startup_error}, status_code=500)

    @app.get("/{path:path}")
    def catch_all(path: str):
        return JSONResponse({"error": _startup_error}, status_code=500)
