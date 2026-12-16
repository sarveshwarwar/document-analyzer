from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles
from fastapi.responses import FileResponse
from dotenv import load_dotenv
import os
from pathlib import Path

load_dotenv()

from database import engine, Base
import models  # noqa: F401
from routers import auth, documents, ai_chat, conversations

Base.metadata.create_all(bind=engine)

logger = logging.getLogger(__name__)


app = FastAPI(
    title="DocuMind AI API",
    version="2.0.0",
    description="Intelligent Document Assistant powered by RAG",
)

origins = os.getenv("CORS_ORIGINS", "http://localhost:5173,http://localhost:3000,http://localhost:8000").split(",")

app.add_middleware(
    CORSMiddleware,
    allow_origins=origins,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(auth.router)
app.include_router(documents.router)
app.include_router(ai_chat.router)
app.include_router(conversations.router)


@app.get("/health")
def health():
    return {"status": "ok", "app": "DocuMind AI"}


# Serve React frontend
FRONTEND_DIST = Path(__file__).parent / "static"
if not FRONTEND_DIST.exists():
    FRONTEND_DIST = Path(__file__).parent.parent / "frontend" / "dist"

if FRONTEND_DIST.exists():
    app.mount("/assets", StaticFiles(directory=FRONTEND_DIST / "assets"), name="assets")

    @app.get("/{full_path:path}")
    def serve_spa(full_path: str):
        return FileResponse(FRONTEND_DIST / "index.html")
