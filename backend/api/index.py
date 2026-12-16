import sys
import os
from pathlib import Path

# Add backend root to path
sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

# Use /tmp for uploads and vector store on Vercel (writable directory)
os.environ.setdefault("UPLOAD_DIR", "/tmp/uploads")
os.environ.setdefault("VECTOR_STORE_DIR", "/tmp/vector_store")
os.environ.setdefault("DATABASE_URL", "sqlite:////tmp/documind.db")

try:
    Path("/tmp/uploads").mkdir(parents=True, exist_ok=True)
    Path("/tmp/vector_store").mkdir(parents=True, exist_ok=True)
except Exception:
    pass

try:
    from main import app
except Exception as e:
    # Fallback app that shows the import error
    from fastapi import FastAPI
    from fastapi.responses import JSONResponse

    app = FastAPI()

    _error = str(e)

    @app.get("/{path:path}")
    def error_handler(path: str):
        return JSONResponse({"error": _error, "type": type(e).__name__}, status_code=500)
