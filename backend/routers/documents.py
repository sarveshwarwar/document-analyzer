import os
import shutil
import uuid
from pathlib import Path
from fastapi import APIRouter, Depends, HTTPException, UploadFile, File, BackgroundTasks
from fastapi.responses import FileResponse
from sqlalchemy.orm import Session
from typing import List

from database import get_db
import models
import schemas
import auth as auth_utils
from services import document_processor, rag_service

router = APIRouter(prefix="/api/documents", tags=["documents"])

UPLOAD_DIR = Path(os.environ.get("UPLOAD_DIR", str(Path(__file__).parent.parent / "uploads")))
UPLOAD_DIR.mkdir(parents=True, exist_ok=True)

ALLOWED_TYPES = {"pdf", "docx", "doc", "txt"}
MAX_FILE_SIZE = 20 * 1024 * 1024  # 20 MB


def _user_upload_dir(user_id: int) -> Path:
    path = UPLOAD_DIR / str(user_id)
    path.mkdir(exist_ok=True)
    return path


def _process_document_background(doc_id: int, user_id: int, file_path: str, file_type: str, db_url: str):
    """Background task: extract, chunk, embed."""
    from sqlalchemy import create_engine
    from sqlalchemy.orm import sessionmaker
    engine = create_engine(db_url, connect_args={"check_same_thread": False})
    SessionLocal = sessionmaker(bind=engine)
    db = SessionLocal()
    try:
        doc = db.query(models.Document).filter(models.Document.id == doc_id).first()
        if not doc:
            return
        doc.processing_status = "processing"
        db.commit()

        result = document_processor.process_document(file_path, file_type)
        chunks = result["chunks"]
        page_count = result["page_count"]

        rag_service.build_index(user_id, doc_id, chunks, db=db)

        doc.processing_status = "completed"
        doc.chunk_count = len(chunks)
        doc.page_count = page_count
        db.commit()
    except Exception as e:
        db = SessionLocal()
        doc = db.query(models.Document).filter(models.Document.id == doc_id).first()
        if doc:
            doc.processing_status = "failed"
            doc.error_message = str(e)[:500]
            db.commit()
    finally:
        db.close()


@router.post("/upload", response_model=schemas.DocumentResponse, status_code=201)
async def upload_document(
    background_tasks: BackgroundTasks,
    file: UploadFile = File(...),
    current_user: models.User = Depends(auth_utils.get_current_user),
    db: Session = Depends(get_db),
):
    # Validate extension
    ext = file.filename.rsplit(".", 1)[-1].lower() if "." in file.filename else ""
    if ext not in ALLOWED_TYPES:
        raise HTTPException(400, detail=f"Unsupported file type. Allowed: {', '.join(ALLOWED_TYPES)}")

    # Read and check size
    content = await file.read()
    if len(content) > MAX_FILE_SIZE:
        raise HTTPException(400, detail="File exceeds 20 MB limit.")
    if len(content) == 0:
        raise HTTPException(400, detail="Uploaded file is empty.")

    # Save file
    safe_name = f"{uuid.uuid4().hex}.{ext}"
    dest = _user_upload_dir(current_user.id) / safe_name
    with open(dest, "wb") as f:
        f.write(content)

    doc = models.Document(
        user_id=current_user.id,
        filename=safe_name,
        original_filename=file.filename,
        file_type=ext,
        file_size=len(content),
        file_path=str(dest),
        processing_status="pending",
    )
    db.add(doc)
    db.commit()
    db.refresh(doc)

    from database import DATABASE_URL
    background_tasks.add_task(
        _process_document_background,
        doc.id, current_user.id, str(dest), ext, DATABASE_URL,
    )

    return doc


@router.get("", response_model=List[schemas.DocumentResponse])
def list_documents(
    current_user: models.User = Depends(auth_utils.get_current_user),
    db: Session = Depends(get_db),
):
    return (
        db.query(models.Document)
        .filter(models.Document.user_id == current_user.id)
        .order_by(models.Document.uploaded_at.desc())
        .all()
    )


@router.get("/{doc_id}", response_model=schemas.DocumentResponse)
def get_document(
    doc_id: int,
    current_user: models.User = Depends(auth_utils.get_current_user),
    db: Session = Depends(get_db),
):
    doc = db.query(models.Document).filter(
        models.Document.id == doc_id,
        models.Document.user_id == current_user.id,
    ).first()
    if not doc:
        raise HTTPException(404, detail="Document not found.")
    return doc


@router.delete("/{doc_id}", status_code=204)
def delete_document(
    doc_id: int,
    current_user: models.User = Depends(auth_utils.get_current_user),
    db: Session = Depends(get_db),
):
    doc = db.query(models.Document).filter(
        models.Document.id == doc_id,
        models.Document.user_id == current_user.id,
    ).first()
    if not doc:
        raise HTTPException(404, detail="Document not found.")

    # Remove file
    try:
        if os.path.exists(doc.file_path):
            os.remove(doc.file_path)
    except OSError:
        pass

    # Remove vector index
    rag_service.delete_index(current_user.id, doc_id, db=db)

    db.delete(doc)
    db.commit()


@router.get("/{doc_id}/download")
def download_document(
    doc_id: int,
    current_user: models.User = Depends(auth_utils.get_current_user),
    db: Session = Depends(get_db),
):
    doc = db.query(models.Document).filter(
        models.Document.id == doc_id,
        models.Document.user_id == current_user.id,
    ).first()
    if not doc:
        raise HTTPException(404, detail="Document not found.")
    if not os.path.exists(doc.file_path):
        raise HTTPException(404, detail="File not found on server.")
    return FileResponse(
        doc.file_path,
        filename=doc.original_filename,
        media_type="application/octet-stream",
    )
