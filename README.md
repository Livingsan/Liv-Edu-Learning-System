# LIV Edu: AI-Powered Learning Platform

A full-stack AI-powered Learning platform designed to improve the learning experience through intelligent tutoring, automated quiz generation, document analysis, and productivity tracking. The platform combines a modern React interface, a FastAPI backend, MongoDB, and locally hosted Large Language Models (LLMs) through Ollama.

## Preview

![LIV Edu Dashboard](screenshots/Dashboard.jpg)

> **Note:** AI-powered features use locally hosted Ollama models. The system also integrates Retrieval-Augmented Generation (RAG) to support context-aware document-based learning.

---

## Features

### 🎓 Student Learning Experience

- **Course Management:** Browse available courses, enroll in courses, and access learning materials.
- **Interactive Lesson Viewer:** Access course lessons and uploaded learning resources, including videos and PDF documents.
- **AI-Powered Tutor:** Interact with an AI tutor to ask questions and receive learning assistance.
- **AI Quiz Generator:** Generate quizzes to practise and evaluate understanding of learning topics.
- **PDF Document Analysis:** Upload and analyse PDF documents using AI-powered document processing.
- **Course Discussion Forums:** Participate in course discussions, ask questions, and interact with other learners.
- **Productivity Tracker:** Manage study tasks, focus sessions, and learning streaks.
- **Learning Analytics:** Track learning progress through study hours, experience points (XP), and course-related statistics.

### 👨‍🏫 Lecturer & Administration

- **Course Creation and Management:** Allow lecturers to create and manage courses.
- **Learning Material Uploads:** Upload lesson videos and PDF resources for enrolled students.
- **Discussion Management:** Manage course discussions, mark answers, and resolve questions.
- **Course Announcements:** Share important updates and announcements with students.
- **User Management:** Provide administrators with user management capabilities through an administration panel.

### ⚙️ AI & Backend Architecture

- **Local AI Integration:** Run AI-powered learning features using Ollama and the Llama 3.2 1B model.
- **Retrieval-Augmented Generation (RAG):** Integrate ChromaDB and LangChain to support document-based retrieval and contextual responses.
- **RESTful Backend:** Use FastAPI to provide backend services for the frontend application.
- **Persistent Data Storage:** Store application data using MongoDB with the asynchronous Motor driver.
- **Authentication:** Use JWT-based authentication to support protected application access.

---

## Screenshots

### Main Dashboard

![LIV Edu Dashboard](screenshots/Dashboard.jpg)

### Courses

![LIV Edu Courses](screenshots/Courses.jpg)

### AI Quiz Generator

![LIV Edu AI Quiz](screenshots/AI%20Quiz.jpg)

### RAG Document Assistant

![LIV Edu RAG Assistant](screenshots/RAG%20Assistant.jpg)

---

## Tech Stack

| Layer | Technology |
|---|---|
| **Frontend** | React 18, Vite, Tailwind CSS |
| **Backend API** | Python, FastAPI, Uvicorn |
| **Database** | MongoDB, Motor |
| **AI Runtime & Model** | Ollama, Llama 3.2 1B |
| **RAG & Document Retrieval** | LangChain, ChromaDB |
| **Authentication** | JSON Web Tokens (JWT) |

---

## Getting Started

### Prerequisites

Install the following software before running the application:

- [Node.js 18+](https://nodejs.org/) and npm
- [Python 3.10+](https://www.python.org/downloads/)
- [MongoDB Community Server](https://www.mongodb.com/try/download/community)
- [Ollama](https://ollama.com/)

---

### Installation

**1. Clone the Repository**

```bash
git clone https://github.com/Livingsan/Liv-Edu-Learning-System.git
cd Liv-Edu-Learning-System
```

**2. Pull the Required Ollama Model**

```bash
ollama pull llama3.2:1b
```

**3. Set Up the Backend**

Navigate to the backend directory:

```bash
cd backend
```

Create and activate a Python virtual environment:

```bash
python -m venv venv
```

Windows (PowerShell):

```powershell
.\venv\Scripts\Activate.ps1
```

Windows (Command Prompt):

```cmd
.\venv\Scripts\activate.bat
```

macOS / Linux:

```bash
source venv/bin/activate
```

Install the required Python dependencies:

```bash
pip install -r requirements.txt
```

**4. Configure Environment Variables**

Create `backend/.env` from the backend template:

```bash
copy .env.example .env
```

On macOS / Linux, use `cp .env.example .env`. Generate a persistent JWT secret and replace the example value:

```bash
python -c "import secrets; print(secrets.token_urlsafe(32))"
```

Configure `backend/.env`:

```env
MONGODB_URL=mongodb://localhost:27017
DATABASE_NAME=ai_learning_system
SECRET_KEY=paste_the_generated_value_here
OLLAMA_BASE_URL=http://localhost:11434
OLLAMA_MODEL=llama3.2:1b
```

> Keep your actual `.env` file private. Never commit database credentials or secret keys to version control.
> Password reset emails are disabled until `SMTP_HOST` and `SMTP_FROM_EMAIL` are configured. Set the optional SMTP variables in `backend/.env` to enable the email-based reset flow.

**5. Set Up the Frontend**

Open another terminal and navigate to the frontend directory:

```bash
cd frontend
npm install
```

---

## Running the Application

Start the required services in separate terminal windows.

**1. Terminal 1 — MongoDB**

Make sure your MongoDB service is running (e.g., via MongoDB Compass or local service).

**2. Terminal 2 — Ollama**

```bash
ollama serve
```

**3. Terminal 3 — Backend API**

Navigate to the backend directory, activate the virtual environment, and run:

```bash
uvicorn main:app --reload
```

*(Windows shortcut: you can also double-click `start_backend.bat`)*

**4. Terminal 4 — Frontend Application**

Navigate to the frontend directory and run:

```bash
npm run dev
```

*(Windows shortcut: you can also double-click `start_frontend.bat`)*

Open the application in your browser:

- **Frontend:** `http://localhost:5173`
- **Backend API:** `http://localhost:8000`
- **API Documentation:** `http://localhost:8000/docs`

---

## Project Structure

```text
Liv-Edu-Learning-System/
│
├── backend/
│   ├── main.py                 # FastAPI application entry point
│   ├── requirements.txt        # Python dependencies
│   ├── .env.example            # Environment configuration template
│   │
│   ├── app/
│   │   ├── core/               # Core configuration, database, security
│   │   ├── models/             # Pydantic data models
│   │   ├── routers/            # FastAPI route handlers
│   │   └── services/           # AI and RAG services
│   │
│   └── seed_data.py            # Initial course and user data
│
├── frontend/
│   ├── src/
│   │   ├── api/                # Axios API client (FastAPI on port 8000)
│   │   ├── components/         # Reusable UI components & layouts
│   │   ├── context/            # Authentication context
│   │   └── pages/              # Application pages (Courses, AI, etc.)
│   │
│   ├── package.json
│   ├── vite.config.js          # Vite config & API reverse proxy
│   └── tailwind.config.js
│
├── screenshots/                # Application preview images
│   ├── Dashboard.jpg
│   ├── Courses.jpg
│   ├── AI Quiz.jpg
│   └── RAG Assistant.jpg
│
├── .env.example                # Root environment template
├── .gitignore                  # Git ignore rules
└── README.md
```

---

## Environment Configuration

The backend uses environment variables to manage application configuration:

| Variable | Description | Default |
|---|---|---|
| `APP_NAME` | API application name | `Smart AI Learning System` |
| `MONGODB_URL` | MongoDB connection string | `mongodb://localhost:27017` |
| `DATABASE_NAME` | MongoDB database name | `ai_learning_system` |
| `SECRET_KEY` | Persistent secret key used for JWT authentication; required, at least 32 characters | None |
| `ALGORITHM` | JWT signing algorithm | `HS256` |
| `ACCESS_TOKEN_EXPIRE_MINUTES` | JWT access-token lifetime in minutes | `1440` |
| `OLLAMA_BASE_URL` | Local Ollama service URL | `http://localhost:11434` |
| `OLLAMA_MODEL` | Ollama model used for AI features | `llama3.2:1b` |
| `SMTP_HOST`, `SMTP_PORT`, `SMTP_USERNAME`, `SMTP_PASSWORD`, `SMTP_FROM_EMAIL`, `SMTP_USE_STARTTLS` | Optional SMTP settings for one-time password-reset codes | Disabled unless configured |
| `CHROMA_PERSIST_DIR` | Chroma vector database directory | `./chroma_db` |
| `UPLOAD_DIR` | Uploaded files storage directory | `./uploads` |
| `CORS_ORIGINS` | JSON list of permitted frontend origins | `["http://localhost:5173","http://localhost:3000"]` |

---

## Copyright & Disclaimer

Copyright © 2026 LIVINGSAN. All rights reserved. This project is provided without a license; no permission is granted to copy, modify, distribute, or use this software except as permitted by applicable law or with the copyright holder's written permission.

This project is provided as-is for **learning, development, and demonstration purposes**. AI-generated learning content and explanations should be reviewed for accuracy and should be used as educational assistance rather than a replacement for authoritative learning materials.

---

## Author

**LIVINGSAN**
