from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles
from fastapi.responses import FileResponse, HTMLResponse
from dotenv import load_dotenv
import os
from pathlib import Path

load_dotenv()

from database import engine, Base
import models  # noqa: F401
from routers import auth, documents, ai_chat, conversations

Base.metadata.create_all(bind=engine)

app = FastAPI(
    title="DocuMind AI API",
    version="2.0.0",
    description="Intelligent Document Assistant powered by RAG",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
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


# Serve React frontend static files
FRONTEND_DIST = Path(__file__).parent / "static"
ASSETS_DIR = FRONTEND_DIST / "assets"

if ASSETS_DIR.exists():
    app.mount("/assets", StaticFiles(directory=str(ASSETS_DIR)), name="assets")


@app.get("/{full_path:path}")
def serve_spa(full_path: str):
    index = FRONTEND_DIST / "index.html"
    if index.exists():
        return FileResponse(
            str(index),
            headers={"Cache-Control": "no-cache, no-store, must-revalidate"},
        )
    return HTMLResponse("<h1>DocuMind AI API</h1><p>Use /health to check status.</p>")
