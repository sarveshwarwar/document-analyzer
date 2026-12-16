import os
import uuid
from pathlib import Path
from fastapi import APIRouter, Depends, HTTPException, UploadFile, File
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


@router.post("/upload", response_model=schemas.DocumentResponse, status_code=201)
async def upload_document(
    file: UploadFile = File(...),
    current_user: models.User = Depends(auth_utils.get_current_user),
    db: Session = Depends(get_db),
):
    ext = file.filename.rsplit(".", 1)[-1].lower() if "." in file.filename else ""
    if ext not in ALLOWED_TYPES:
        raise HTTPException(400, detail=f"Unsupported file type. Allowed: {', '.join(ALLOWED_TYPES)}")

    content = await file.read()
    if len(content) > MAX_FILE_SIZE:
        raise HTTPException(400, detail="File exceeds 20 MB limit.")
    if len(content) == 0:
        raise HTTPException(400, detail="Uploaded file is empty.")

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
        processing_status="processing",
    )
    db.add(doc)
    db.commit()
    db.refresh(doc)

    # Process synchronously — Vercel kills background tasks after response is sent
    try:
        result = document_processor.process_document(str(dest), ext)
        chunks = result["chunks"]
        rag_service.build_index(current_user.id, doc.id, chunks, db=db)
        doc.processing_status = "completed"
        doc.chunk_count = len(chunks)
        doc.page_count = result["page_count"]
    except Exception as e:
        doc.processing_status = "failed"
        doc.error_message = str(e)[:500]
    db.commit()
    db.refresh(doc)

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


@router.get("/{doc_id}/debug")
def debug_document(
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
    chunk_count = db.query(models.DocumentChunk).filter(
        models.DocumentChunk.document_id == doc_id
    ).count()
    first_chunk = db.query(models.DocumentChunk).filter(
        models.DocumentChunk.document_id == doc_id
    ).first()
    return {
        "doc_id": doc_id,
        "status": doc.processing_status,
        "chunk_count_in_db": chunk_count,
        "doc_chunk_count": doc.chunk_count,
        "first_chunk_preview": first_chunk.text[:200] if first_chunk else None,
        "error": doc.error_message,
    }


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
