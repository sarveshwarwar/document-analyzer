import json
import os
import re
import sys
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from database import get_db
import models
import schemas
import auth as auth_utils
from groq import Groq
from dotenv import load_dotenv

load_dotenv()

# Windows SSL fix (only needed locally on Windows)
if sys.platform == "win32":
    try:
        import truststore
        truststore.inject_into_ssl()
    except ImportError:
        pass

router = APIRouter(prefix="/api/ai", tags=["ai"])

MODEL = "llama-3.3-70b-versatile"

_client: Groq | None = None


def get_client() -> Groq:
    global _client
    if _client is None:
        api_key = os.getenv("GROQ_API_KEY")
        if not api_key or api_key == "your-groq-api-key-here":
            raise HTTPException(status_code=503, detail="AI service not configured. Please set GROQ_API_KEY in .env")
        _client = Groq(api_key=api_key)
    return _client


def _ask(system: str, user: str, max_tokens: int = 1024) -> str:
    client = get_client()
    response = client.chat.completions.create(
        model=MODEL,
        max_tokens=max_tokens,
        messages=[
            {"role": "system", "content": system},
            {"role": "user", "content": user},
        ],
    )
    return response.choices[0].message.content


@router.post("/summarize", response_model=schemas.SummarizeResponse)
def summarize_note(
    req: schemas.SummarizeRequest,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(auth_utils.get_current_user),
):
    note = db.query(models.Note).filter(
        models.Note.id == req.note_id, models.Note.user_id == current_user.id
    ).first()
    if not note:
        raise HTTPException(status_code=404, detail="Note not found")

    summary = _ask(
        system="You are a concise summarizer. Summarize the given note in 2-4 clear sentences capturing the key points.",
        user=f"Summarize this note:\n\n{req.content}",
        max_tokens=512,
    )

    note.summary = summary
    db.commit()
    return schemas.SummarizeResponse(summary=summary)


@router.post("/generate-title", response_model=schemas.GenerateTitleResponse)
def generate_title(
    req: schemas.GenerateTitleRequest,
    current_user: models.User = Depends(auth_utils.get_current_user),
):
    if not req.content.strip():
        raise HTTPException(status_code=400, detail="Content cannot be empty")

    title = _ask(
        system="You are a title generator. Generate a concise, descriptive title (max 10 words) for the given note. Return ONLY the title text, no quotes, no explanation.",
        user=f"Generate a title for:\n\n{req.content[:2000]}",
        max_tokens=64,
    )
    return schemas.GenerateTitleResponse(title=title.strip().strip('"\''))


@router.post("/chat", response_model=schemas.ChatResponse)
def chat_with_note(
    req: schemas.ChatRequest,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(auth_utils.get_current_user),
):
    note = db.query(models.Note).filter(
        models.Note.id == req.note_id, models.Note.user_id == current_user.id
    ).first()
    if not note:
        raise HTTPException(status_code=404, detail="Note not found")

    answer = _ask(
        system=(
            "You are a helpful assistant that answers questions about a specific note. "
            "Only use information from the provided note content to answer. "
            "If the answer isn't in the note, say so clearly."
        ),
        user=f"Note Title: {req.note_title}\n\nNote Content:\n{req.note_content}\n\nQuestion: {req.question}",
        max_tokens=1024,
    )

    chat_entry = models.ChatHistory(
        note_id=req.note_id,
        question=req.question,
        answer=answer,
    )
    db.add(chat_entry)
    db.commit()
    db.refresh(chat_entry)

    return schemas.ChatResponse(answer=answer, chat_history_id=chat_entry.id)


@router.post("/quiz", response_model=schemas.QuizResponse)
def generate_quiz(
    req: schemas.QuizRequest,
    current_user: models.User = Depends(auth_utils.get_current_user),
):
    if not req.content.strip():
        raise HTTPException(status_code=400, detail="Content cannot be empty")

    num_q = max(1, min(req.num_questions, 10))

    raw = _ask(
        system=(
            "You are a quiz generator. Generate MCQ questions from the given note content. "
            "Return a valid JSON array only, no markdown, no explanation. "
            'Format: [{"question":"...","options":["A) ...","B) ...","C) ...","D) ..."],'
            '"correct_answer":"A) ...","explanation":"..."}]'
        ),
        user=f"Generate {num_q} MCQ questions from this note:\n\n{req.content[:3000]}",
        max_tokens=2048,
    )

    try:
        json_match = re.search(r'\[.*\]', raw, re.DOTALL)
        if not json_match:
            raise ValueError("No JSON array found")
        questions_data = json.loads(json_match.group())
        questions = [schemas.QuizQuestion(**q) for q in questions_data]
    except Exception:
        raise HTTPException(status_code=500, detail="Failed to parse quiz response. Please try again.")

    return schemas.QuizResponse(questions=questions)
