# 🎓 LIV Edu — Smart AI Learning System

A full-stack AI-powered Learning Management System (LMS) built for students and lecturers, featuring AI tutoring, course management, document analysis, productivity tracking, and discussion forums.

---

## ✨ Features

### For Students
- 📚 **Course Enrollment** — Browse and enroll in courses
- 🎬 **Lesson Viewer** — Watch video explanations, read notes, download materials
- 🤖 **AI Tutor Chat** — Ask academic questions powered by local LLM (Ollama)
- 📝 **AI Quiz Generator** — Auto-generate quizzes from any topic
- 📄 **Document Analyzer** — Upload PDFs and get AI summaries
- 💬 **Discussion Forum** — Ask questions and get answers per course
- ⚡ **Productivity Tracker** — Tasks, focus sessions, study streaks
- 📊 **Analytics** — Track progress, XP points, and study hours

### For Lecturers
- ➕ **Create Courses** — Set lessons count, category, level, tags
- 📤 **Upload Materials** — Add video explanations and PDF documents per lesson
- 💬 **Forum Management** — Mark answers, resolve questions, post announcements

### For Admins
- 👥 **User Management** — View and manage all users
- 🛡️ **Admin Panel** — Platform-wide controls

---

## 🛠️ Tech Stack

| Layer | Technology |
|-------|-----------|
| **Frontend** | React 18, Vite, TailwindCSS |
| **Backend** | FastAPI (Python), Uvicorn |
| **Database** | MongoDB (Motor async driver) |
| **AI Engine** | Ollama (local LLM - llama3.2:1b) |
| **Vector DB** | ChromaDB (RAG Assistant) |
| **Auth** | JWT Tokens |

---

## 🚀 Getting Started

### Prerequisites
- [Node.js](https://nodejs.org/) 18+
- [Python](https://www.python.org/) 3.10+
- [MongoDB](https://www.mongodb.com/) running locally
- [Ollama](https://ollama.ai/) installed

### 1. Clone the Repository
```bash
git clone https://github.com/YOUR_USERNAME/AI_Learning_system.git
cd AI_Learning_system
```

### 2. Pull the AI Model
```bash
ollama pull llama3.2:1b
```

### 3. Setup Backend
```bash
cd backend
python -m venv venv
.\venv\Scripts\activate      # Windows
# source venv/bin/activate   # Mac/Linux

pip install -r requirements.txt

# Create your .env file
copy .env.example .env
# Edit .env and set your SECRET_KEY
```

### 4. Setup Frontend
```bash
cd frontend
npm install
```

---

## ▶️ Running the App

Open **3 separate terminals**:

**Terminal 1 — AI Engine:**
```bash
ollama serve
```

**Terminal 2 — Backend:**
```bash
cd backend
.\venv\Scripts\activate
uvicorn main:app --reload
```

**Terminal 3 — Frontend:**
```bash
cd frontend
npm run dev
```

Open your browser at: **http://localhost:5173**

---

## 📁 Project Structure

```
AI_Learning_system/
├── backend/
│   ├── app/
│   │   ├── core/          # DB, config, security
│   │   ├── models/        # Pydantic schemas
│   │   ├── routers/       # API endpoints
│   │   └── services/      # AI service
│   ├── main.py
│   ├── requirements.txt
│   └── .env.example       # ← Copy to .env
├── frontend/
│   ├── src/
│   │   ├── components/    # Layout, shared UI
│   │   ├── pages/         # All page components
│   │   ├── context/       # Auth context
│   │   └── api/           # Axios config
│   └── package.json
└── .gitignore
```

---

## 🔐 Environment Variables

Copy `backend/.env.example` to `backend/.env` and configure:

| Variable | Description |
|----------|-------------|
| `MONGODB_URL` | MongoDB connection string |
| `SECRET_KEY` | JWT secret (use a random string) |
| `OLLAMA_BASE_URL` | Ollama server URL |
| `OLLAMA_MODEL` | AI model name |

---

## 📄 License

MIT License — free to use and modify.
