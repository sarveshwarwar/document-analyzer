from pydantic import BaseModel, EmailStr, field_validator
from typing import Optional, List
from datetime import datetime


# ── Auth ──────────────────────────────────────────────────────────────────────

class UserRegister(BaseModel):
    name: str
    email: EmailStr
    password: str

    @field_validator("password")
    @classmethod
    def password_strength(cls, v: str) -> str:
        if len(v) < 6:
            raise ValueError("Password must be at least 6 characters")
        return v

    @field_validator("name")
    @classmethod
    def name_not_empty(cls, v: str) -> str:
        if not v.strip():
            raise ValueError("Name cannot be empty")
        return v.strip()


class UserLogin(BaseModel):
    email: EmailStr
    password: str


class UserResponse(BaseModel):
    id: int
    name: str
    email: str
    created_at: datetime

    model_config = {"from_attributes": True}


class Token(BaseModel):
    access_token: str
    token_type: str
    user: UserResponse


# ── Tags ──────────────────────────────────────────────────────────────────────

class TagResponse(BaseModel):
    id: int
    tag_name: str

    model_config = {"from_attributes": True}


# ── Notes ─────────────────────────────────────────────────────────────────────

class NoteCreate(BaseModel):
    title: str = "Untitled"
    content: str = ""
    category: Optional[str] = "General"
    is_pinned: bool = False
    tags: Optional[List[str]] = []


class NoteUpdate(BaseModel):
    title: Optional[str] = None
    content: Optional[str] = None
    summary: Optional[str] = None
    category: Optional[str] = None
    is_pinned: Optional[bool] = None
    tags: Optional[List[str]] = None


class NoteResponse(BaseModel):
    id: int
    user_id: int
    title: str
    content: str
    summary: Optional[str]
    category: Optional[str]
    is_pinned: bool
    created_at: datetime
    updated_at: datetime
    tags: List[TagResponse] = []

    model_config = {"from_attributes": True}


# ── Chat ──────────────────────────────────────────────────────────────────────

class ChatHistoryResponse(BaseModel):
    id: int
    note_id: int
    question: str
    answer: str
    created_at: datetime

    model_config = {"from_attributes": True}


# ── AI Requests ───────────────────────────────────────────────────────────────

class SummarizeRequest(BaseModel):
    note_id: int
    content: str


class GenerateTitleRequest(BaseModel):
    content: str


class ChatRequest(BaseModel):
    note_id: int
    question: str
    note_content: str
    note_title: str


class QuizRequest(BaseModel):
    note_id: int
    content: str
    num_questions: int = 5


# ── AI Responses ──────────────────────────────────────────────────────────────

class SummarizeResponse(BaseModel):
    summary: str


class GenerateTitleResponse(BaseModel):
    title: str


class ChatResponse(BaseModel):
    answer: str
    chat_history_id: int


class QuizQuestion(BaseModel):
    question: str
    options: List[str]
    correct_answer: str
    explanation: str


class QuizResponse(BaseModel):
    questions: List[QuizQuestion]
