from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles
from fastapi.responses import FileResponse
from dotenv import load_dotenv
import os
from pathlib import Path

load_dotenv()

from database import engine, Base
import models  # noqa: F401 — registers all models before create_all
from routers import auth, notes, ai

Base.metadata.create_all(bind=engine)

app = FastAPI(title="AI Notes API", version="1.0.0", description="Full-stack AI-powered notes application")

origins = os.getenv("CORS_ORIGINS", "http://localhost:8000,http://localhost:3000").split(",")

app.add_middleware(
    CORSMiddleware,
    allow_origins=origins,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(auth.router)
app.include_router(notes.router)
app.include_router(ai.router)


@app.get("/health")
def health():
    return {"status": "ok"}


# Serve React frontend — check both local dev path and bundled static path
FRONTEND_DIST = Path(__file__).parent / "static"
if not FRONTEND_DIST.exists():
    FRONTEND_DIST = Path(__file__).parent.parent / "frontend" / "dist"

if FRONTEND_DIST.exists():
    app.mount("/assets", StaticFiles(directory=FRONTEND_DIST / "assets"), name="assets")

    @app.get("/{full_path:path}")
    def serve_spa(full_path: str):
        return FileResponse(FRONTEND_DIST / "index.html")
