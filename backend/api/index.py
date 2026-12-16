import sys
import os
from pathlib import Path
from fastapi import FastAPI
from fastapi.responses import JSONResponse

# Add backend root to path
sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

# Use /tmp for uploads and vector store on Vercel
os.environ.setdefault("UPLOAD_DIR", "/tmp/uploads")
os.environ.setdefault("VECTOR_STORE_DIR", "/tmp/vector_store")
os.environ.setdefault("DATABASE_URL", "sqlite:////tmp/documind.db")

for d in ["/tmp/uploads", "/tmp/vector_store"]:
    Path(d).mkdir(parents=True, exist_ok=True)

_import_error = None
try:
    from main import app
except Exception as e:
    _import_error = repr(e)
    app = FastAPI(title="DocuMind AI - Error")

    @app.get("/{path:path}")
    def error_route(path: str):
        return JSONResponse({"startup_error": _import_error}, status_code=500)
