from pydantic import BaseModel, EmailStr, field_validator
from typing import Optional, List, Any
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


# ── Documents ─────────────────────────────────────────────────────────────────

class DocumentResponse(BaseModel):
    id: int
    filename: str
    original_filename: str
    file_type: str
    file_size: int
    processing_status: str
    chunk_count: int
    page_count: int
    error_message: Optional[str]
    uploaded_at: datetime

    model_config = {"from_attributes": True}


# ── Messages ──────────────────────────────────────────────────────────────────

class MessageResponse(BaseModel):
    id: int
    role: str
    content: str
    sources: Optional[str]
    created_at: datetime

    model_config = {"from_attributes": True}


# ── Conversations ─────────────────────────────────────────────────────────────

class ConversationResponse(BaseModel):
    id: int
    document_id: Optional[int]
    title: str
    created_at: datetime
    updated_at: datetime
    messages: List[MessageResponse] = []

    model_config = {"from_attributes": True}


class ConversationListItem(BaseModel):
    id: int
    document_id: Optional[int]
    title: str
    created_at: datetime
    updated_at: datetime
    message_count: int = 0

    model_config = {"from_attributes": True}


# ── AI Requests ───────────────────────────────────────────────────────────────

class ChatRequest(BaseModel):
    document_id: int
    question: str
    conversation_id: Optional[int] = None


class SummarizeRequest(BaseModel):
    document_id: int
    length: str = "medium"  # short, medium, detailed


class KeyPointsRequest(BaseModel):
    document_id: int


class GenerateQuestionsRequest(BaseModel):
    document_id: int


class CompareRequest(BaseModel):
    document_id_1: int
    document_id_2: int


class ExplainRequest(BaseModel):
    document_id: int
    text: Optional[str] = None


# ── AI Responses ──────────────────────────────────────────────────────────────

class SourceReference(BaseModel):
    page: Optional[int]
    chunk_index: int
    text_preview: str


class ChatResponse(BaseModel):
    answer: str
    sources: List[SourceReference]
    conversation_id: int


class AIResponse(BaseModel):
    result: str
    document_id: int
