# DocuMind AI — Intelligent Document Assistant

A production-ready AI-powered document management and question-answering platform built with FastAPI + React + RAG.

## Features

- **Document Upload** — PDF, DOCX, TXT (up to 20 MB)
- **RAG Pipeline** — Sentence Transformers embeddings + FAISS vector search
- **AI Chat** — Ask questions about documents, get cited answers
- **Document Tools** — Summarize, Key Points, Q&A Generator, Explain Simply
- **Document Comparison** — Compare two documents side-by-side
- **Conversation History** — Persistent chat history per document
- **Authentication** — JWT-based auth, user-scoped document access

## Tech Stack

| Layer | Technology |
|-------|-----------|
| Frontend | React 18 + Vite + Tailwind CSS |
| Backend | FastAPI + SQLAlchemy + SQLite |
| Embeddings | Sentence Transformers (`all-MiniLM-L6-v2`) |
| Vector DB | FAISS |
| LLM | Groq (`llama-3.1-8b-instant`) |
| PDF | PyMuPDF |
| DOCX | python-docx |

## Project Structure

```
documind-ai/
├── backend/
│   ├── main.py              # FastAPI app entry point
│   ├── models.py            # SQLAlchemy models
│   ├── schemas.py           # Pydantic schemas
│   ├── auth.py              # JWT auth utilities
│   ├── database.py          # DB connection
│   ├── requirements.txt
│   ├── .env                 # Environment variables
│   ├── uploads/             # Uploaded documents
│   ├── vector_store/        # FAISS indexes
│   ├── routers/
│   │   ├── auth.py          # /api/auth/*
│   │   ├── documents.py     # /api/documents/*
│   │   ├── ai_chat.py       # /api/ai/*
│   │   └── conversations.py # /api/conversations/*
│   └── services/
│       ├── document_processor.py  # PDF/DOCX/TXT extraction + chunking
│       ├── rag_service.py         # FAISS index management
│       └── ai_service.py          # Groq LLM integration
└── frontend/
    └── src/
        ├── pages/           # Dashboard, Documents, AIAssistant, etc.
        ├── components/      # Layout, Sidebar, ProtectedRoute
        ├── context/         # AuthContext
        └── services/        # API client (axios)
```

## RAG Pipeline

```
Upload → Extract Text (PyMuPDF/python-docx) → Clean & Chunk (500 words)
       → Embed (all-MiniLM-L6-v2) → Store in FAISS

Query  → Embed Query → FAISS Similarity Search (top-5)
       → Build Prompt with Context → Groq LLM → Answer + Citations
```

## Setup

### Prerequisites
- Python 3.10+
- Node.js 18+
- Groq API key (free at https://console.groq.com)

### Backend

```bash
cd backend
pip install -r requirements.txt
# Edit .env and set your GROQ_API_KEY
uvicorn main:app --reload --port 8000
```

### Frontend

```bash
cd frontend
npm install
npm run dev
```

### Quick Start (Windows)

```powershell
.\start.ps1
```

## Environment Variables

```env
SECRET_KEY=your-jwt-secret
GROQ_API_KEY=your-groq-api-key
GROQ_MODEL=llama-3.1-8b-instant
DATABASE_URL=sqlite:///./documind.db
CORS_ORIGINS=http://localhost:5173
```

## API Endpoints

| Method | Path | Description |
|--------|------|-------------|
| POST | `/api/auth/register` | Register |
| POST | `/api/auth/login` | Login |
| GET | `/api/auth/me` | Current user |
| POST | `/api/documents/upload` | Upload document |
| GET | `/api/documents` | List documents |
| DELETE | `/api/documents/:id` | Delete document |
| GET | `/api/documents/:id/download` | Download document |
| POST | `/api/ai/chat` | Chat with document |
| POST | `/api/ai/summarize` | Summarize document |
| POST | `/api/ai/key-points` | Extract key points |
| POST | `/api/ai/generate-questions` | Generate Q&A |
| POST | `/api/ai/compare` | Compare two documents |
| POST | `/api/ai/explain` | Explain simply |
| GET | `/api/conversations` | List conversations |
| DELETE | `/api/conversations/:id` | Delete conversation |

Interactive API docs: http://localhost:8000/docs
