import sys
import os
from pathlib import Path

# Add backend root to path
sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

# Use /tmp for uploads and vector store on Vercel (writable directory)
os.environ.setdefault("UPLOAD_DIR", "/tmp/uploads")
os.environ.setdefault("VECTOR_STORE_DIR", "/tmp/vector_store")
os.environ.setdefault("DATABASE_URL", "sqlite:////tmp/documind.db")

Path("/tmp/uploads").mkdir(exist_ok=True)
Path("/tmp/vector_store").mkdir(exist_ok=True)

from main import app
