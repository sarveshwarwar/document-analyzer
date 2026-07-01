# AI Notes App

A full-stack AI-powered notes application built with React, FastAPI, SQLite, and Claude AI.

## Features

- **Authentication** — Register/login with JWT-secured sessions
- **Notes** — Create, edit, delete, search, filter by category, pin notes, add tags
- **Markdown** — Write in Markdown with live preview
- **AI Summary** — Summarize long notes with one click
- **AI Title** — Auto-generate titles from content
- **AI Chat** — Ask questions about any note in a chat interface
- **AI Quiz** — Generate MCQ quizzes with answers & explanations
- **Dark Mode** — Toggle light/dark theme
- **Responsive** — Mobile-friendly sidebar layout

---

## Quick Start

### 1. Prerequisites

- Python 3.10+
- Node.js 18+
- An [Anthropic API key](https://console.anthropic.com/)

### 2. Backend Setup

```bash
cd backend
python -m venv venv

# Windows
venv\Scripts\activate

# macOS/Linux
source venv/bin/activate

pip install -r requirements.txt
```

Edit `backend/.env` and set your API key:

```env
ANTHROPIC_API_KEY=sk-ant-...
SECRET_KEY=your-random-secret-key-here
```

Start the backend:

```bash
uvicorn main:app --reload --port 8000
```

API docs available at: http://localhost:8000/docs

### 3. Frontend Setup

```bash
cd frontend
npm install
npm run dev
```

App available at: http://localhost:3000

### 4. One-click Start (Windows)

Right-click `start.ps1` → **Run with PowerShell**

---

## Project Structure

```
notes-app/
├── backend/
│   ├── main.py              # FastAPI app entry point
│   ├── database.py          # SQLAlchemy setup
│   ├── models.py            # ORM models
│   ├── schemas.py           # Pydantic schemas
│   ├── auth.py              # JWT auth helpers
│   ├── routers/
│   │   ├── auth.py          # /api/auth routes
│   │   ├── notes.py         # /api/notes routes
│   │   └── ai.py            # /api/ai routes
│   ├── requirements.txt
│   └── .env
├── frontend/
│   ├── src/
│   │   ├── App.jsx
│   │   ├── pages/
│   │   │   ├── Login.jsx
│   │   │   ├── Register.jsx
│   │   │   ├── Dashboard.jsx
│   │   │   ├── Notes.jsx
│   │   │   ├── NoteEditor.jsx
│   │   │   ├── AiAssistant.jsx
│   │   │   └── Profile.jsx
│   │   ├── components/
│   │   │   ├── Layout.jsx
│   │   │   ├── Sidebar.jsx
│   │   │   ├── NoteCard.jsx
│   │   │   └── ProtectedRoute.jsx
│   │   ├── context/
│   │   │   ├── AuthContext.jsx
│   │   │   └── ThemeContext.jsx
│   │   ├── hooks/
│   │   │   └── useNotes.js
│   │   └── utils/
│   │       └── api.js
│   ├── package.json
│   ├── vite.config.js
│   └── tailwind.config.js
├── start.ps1
└── README.md
```

## API Reference

| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | /api/auth/register | Register new user |
| POST | /api/auth/login | Login, returns JWT |
| GET | /api/auth/me | Get current user |
| GET | /api/notes | List notes (search, category, tag filters) |
| POST | /api/notes | Create note |
| GET | /api/notes/{id} | Get single note |
| PUT | /api/notes/{id} | Update note |
| DELETE | /api/notes/{id} | Delete note |
| GET | /api/notes/{id}/chat-history | Get AI chat history |
| POST | /api/ai/summarize | AI summarize note |
| POST | /api/ai/generate-title | AI generate title |
| POST | /api/ai/chat | AI chat with note |
| POST | /api/ai/quiz | AI generate quiz |

## Environment Variables

### Backend (`backend/.env`)

| Variable | Default | Description |
|----------|---------|-------------|
| `SECRET_KEY` | — | JWT signing key (change this!) |
| `ALGORITHM` | `HS256` | JWT algorithm |
| `ACCESS_TOKEN_EXPIRE_MINUTES` | `10080` | Token lifetime (7 days) |
| `DATABASE_URL` | `sqlite:///./notes.db` | Database connection |
| `ANTHROPIC_API_KEY` | — | Claude API key |
| `CORS_ORIGINS` | `http://localhost:3000,...` | Allowed frontend origins |

## Deployment

### Backend (e.g. Railway, Render)

```bash
pip install -r requirements.txt
uvicorn main:app --host 0.0.0.0 --port $PORT
```

Set all `.env` variables as environment variables on the platform.

### Frontend (e.g. Vercel, Netlify)

```bash
npm run build
```

Deploy the `dist/` folder. Set `VITE_API_URL` to your backend URL.
