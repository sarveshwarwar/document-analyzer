import json
import logging
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from database import get_db
import models
import schemas
import auth as auth_utils
from services import rag_service, ai_service

logger = logging.getLogger(__name__)
router = APIRouter(prefix="/api/ai", tags=["ai"])


def _get_doc_or_404(doc_id: int, user_id: int, db: Session) -> models.Document:
    doc = db.query(models.Document).filter(
        models.Document.id == doc_id,
        models.Document.user_id == user_id,
    ).first()
    if not doc:
        raise HTTPException(404, detail="Document not found.")
    if doc.processing_status != "completed":
        raise HTTPException(400, detail=f"Document is not ready (status: {doc.processing_status}).")
    return doc


def _safe_search(user_id: int, doc_id: int, query: str, top_k: int = 20, db=None):
    try:
        return rag_service.search(user_id, doc_id, query, top_k=top_k, db=db)
    except Exception as e:
        logger.error(f"RAG search error: {e}", exc_info=True)
        raise HTTPException(500, detail=f"Failed to search document index: {str(e)}")


@router.post("/chat", response_model=schemas.ChatResponse)
def chat(
    request: schemas.ChatRequest,
    current_user: models.User = Depends(auth_utils.get_current_user),
    db: Session = Depends(get_db),
):
    doc = _get_doc_or_404(request.document_id, current_user.id, db)

    # Get or create conversation
    if request.conversation_id:
        conv = db.query(models.Conversation).filter(
            models.Conversation.id == request.conversation_id,
            models.Conversation.user_id == current_user.id,
        ).first()
        if not conv:
            raise HTTPException(404, detail="Conversation not found.")
    else:
        title = request.question[:60] + ("..." if len(request.question) > 60 else "")
        conv = models.Conversation(
            user_id=current_user.id,
            document_id=doc.id,
            title=title,
        )
        db.add(conv)
        db.commit()
        db.refresh(conv)

    history_messages = (
        db.query(models.Message)
        .filter(models.Message.conversation_id == conv.id)
        .order_by(models.Message.created_at.asc())
        .all()
    )
    history = [{"role": m.role, "content": m.content} for m in history_messages]

    chunks = _safe_search(current_user.id, doc.id, request.question, top_k=5, db=db)

    try:
        answer = ai_service.answer_question(request.question, chunks, history)
    except Exception as e:
        logger.error(f"AI answer error: {e}", exc_info=True)
        raise HTTPException(503, detail=f"AI service error: {str(e)}")

    sources = [
        schemas.SourceReference(
            page=c.get("page"),
            chunk_index=c["chunk_index"],
            text_preview=c["text"][:150] + "..." if len(c["text"]) > 150 else c["text"],
        )
        for c in chunks
    ]

    sources_json = json.dumps([s.model_dump() for s in sources])
    db.add(models.Message(conversation_id=conv.id, role="user", content=request.question))
    db.add(models.Message(conversation_id=conv.id, role="assistant", content=answer, sources=sources_json))
    db.commit()

    return schemas.ChatResponse(answer=answer, sources=sources, conversation_id=conv.id)


@router.post("/summarize", response_model=schemas.AIResponse)
def summarize(
    request: schemas.SummarizeRequest,
    current_user: models.User = Depends(auth_utils.get_current_user),
    db: Session = Depends(get_db),
):
    _get_doc_or_404(request.document_id, current_user.id, db)
    chunks = _safe_search(current_user.id, request.document_id, "main topic summary overview", top_k=20, db=db)
    if not chunks:
        raise HTTPException(400, detail="No content found in document index. Try re-uploading.")
    try:
        result = ai_service.summarize_document(chunks, request.length)
    except Exception as e:
        logger.error(f"Summarize error: {e}", exc_info=True)
        raise HTTPException(503, detail=f"AI service error: {str(e)}")
    return schemas.AIResponse(result=result, document_id=request.document_id)


@router.post("/key-points", response_model=schemas.AIResponse)
def key_points(
    request: schemas.KeyPointsRequest,
    current_user: models.User = Depends(auth_utils.get_current_user),
    db: Session = Depends(get_db),
):
    _get_doc_or_404(request.document_id, current_user.id, db)
    chunks = _safe_search(current_user.id, request.document_id, "important facts conclusions key information", top_k=20, db=db)
    if not chunks:
        raise HTTPException(400, detail="No content found.")
    try:
        result = ai_service.extract_key_points(chunks)
    except Exception as e:
        logger.error(f"Key points error: {e}", exc_info=True)
        raise HTTPException(503, detail=f"AI service error: {str(e)}")
    return schemas.AIResponse(result=result, document_id=request.document_id)


@router.post("/generate-questions", response_model=schemas.AIResponse)
def generate_questions(
    request: schemas.GenerateQuestionsRequest,
    current_user: models.User = Depends(auth_utils.get_current_user),
    db: Session = Depends(get_db),
):
    _get_doc_or_404(request.document_id, current_user.id, db)
    chunks = _safe_search(current_user.id, request.document_id, "content questions concepts", top_k=20, db=db)
    if not chunks:
        raise HTTPException(400, detail="No content found.")
    try:
        result = ai_service.generate_questions(chunks)
    except Exception as e:
        logger.error(f"Q gen error: {e}", exc_info=True)
        raise HTTPException(503, detail=f"AI service error: {str(e)}")
    return schemas.AIResponse(result=result, document_id=request.document_id)


@router.post("/compare", response_model=schemas.AIResponse)
def compare_documents(
    request: schemas.CompareRequest,
    current_user: models.User = Depends(auth_utils.get_current_user),
    db: Session = Depends(get_db),
):
    doc1 = _get_doc_or_404(request.document_id_1, current_user.id, db)
    doc2 = _get_doc_or_404(request.document_id_2, current_user.id, db)
    chunks1 = _safe_search(current_user.id, doc1.id, "main content overview", top_k=15, db=db)
    chunks2 = _safe_search(current_user.id, doc2.id, "main content overview", top_k=15, db=db)
    try:
        result = ai_service.compare_documents(chunks1, chunks2, doc1.original_filename, doc2.original_filename)
    except Exception as e:
        logger.error(f"Compare error: {e}", exc_info=True)
        raise HTTPException(503, detail=f"AI service error: {str(e)}")
    return schemas.AIResponse(result=result, document_id=request.document_id_1)


@router.post("/explain", response_model=schemas.AIResponse)
def explain(
    request: schemas.ExplainRequest,
    current_user: models.User = Depends(auth_utils.get_current_user),
    db: Session = Depends(get_db),
):
    _get_doc_or_404(request.document_id, current_user.id, db)
    if request.text:
        chunks = [{"text": request.text, "page": None, "chunk_index": 0}]
    else:
        chunks = _safe_search(current_user.id, request.document_id, "explain overview concept", top_k=10, db=db)
    try:
        result = ai_service.explain_simply(chunks, request.text)
    except Exception as e:
        logger.error(f"Explain error: {e}", exc_info=True)
        raise HTTPException(503, detail=f"AI service error: {str(e)}")
    return schemas.AIResponse(result=result, document_id=request.document_id)
