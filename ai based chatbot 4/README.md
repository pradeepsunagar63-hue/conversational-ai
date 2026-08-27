# ConversaAI - Production-Quality Conversational AI Assistant

ConversaAI is an intelligent, full-stack Conversational AI Chatbot built using **HTML5, CSS3, Vanilla JavaScript, Python Flask, NLP preprocessing, and Google Gemini API**.

---

## 🏗️ 1. Architecture Flow

```text
┌──────────────────────────┐
│     ConversaAI Frontend  │
│   HTML + CSS + JS        │
└────────────┬─────────────┘
             │
             │ REST API / JSON
             ▼
┌──────────────────────────┐
│       Flask Backend      │
│      API / Routing       │
└────────────┬─────────────┘
             │
             ▼
┌──────────────────────────┐
│       NLP Service        │
│                          │
│ • Text Cleaning          │
│ • Intent Detection       │
│ • Topic Extraction       │
│ • Context Processing     │
└────────────┬─────────────┘
             │
             ▼
┌──────────────────────────┐
│      Gemini Service      │
└────────────┬─────────────┘
             │
             ▼
┌──────────────────────────┐
│       Gemini API         │
└──────────────────────────┘
```

---

## ✨ 2. Key Features

- **Backend-Only Security**: 0% frontend Gemini key exposure. All requests are proxied securely through Python Flask.
- **3-Column SaaS Interface**:
  - Left Sidebar (~280px): Brand header, status indicator (`● AI Online`), search box, past conversation history (*Today*, *Yesterday*) with select/rename/delete actions.
  - Center Conversation Viewport: Welcome screen with 4 suggestion cards (*AI & LLM*, *Data Engineering*, *Python*, *NLP*), dynamic markdown message bubbles, formatted code blocks with language labels and instant copy buttons.
  - Right AI Context Panel: Live NLP metadata displaying Detected Intent, Detected Topics, Conversation Statistics, and animated Pipeline Processing steps (`User Input → Normalization → Intent → Topic → Context → Gemini → Response`).
- **NLP Preprocessing Engine**: Built-in intent classification (`technical_question`, `coding_question`, `greeting`, etc.), topic extraction, and message statistics.
- **Multi-Turn Conversation Context**: Multi-turn history management supported by server-side in-memory memory & client-side LocalStorage.
- **Theme System**: Dark (`#0B0D12`) and Light (`#F7F8FA`) modes with preference saved in `localStorage`.

---

## 🛠️ 3. Technology Stack

- **Frontend**: HTML5, CSS3 (Vanilla Glassmorphic styling), Vanilla JavaScript, Fetch API, LocalStorage.
- **Backend**: Python 3.11+, Flask, Flask-CORS, python-dotenv, Gunicorn.
- **AI / NLP**: Google Gemini API (`gemini-1.5-flash`), NLP rule-based intent classification & topic extraction.

---

## 📁 4. Project Structure

```text
conversa-ai/
│
├── app/
│   ├── __init__.py
│   ├── routes/
│   │   ├── chat.py
│   │   └── health.py
│   │
│   ├── services/
│   │   ├── nlp_service.py
│   │   ├── gemini_service.py
│   │   └── conversation_service.py
│   │
│   ├── models/
│   │   └── chat_models.py
│   │
│   └── utils/
│       └── helpers.py
│
├── frontend/
│   ├── index.html
│   ├── css/
│   │   └── style.css
│   └── js/
│       └── app.js
│
├── run.py
├── .env
├── .env.example
├── .gitignore
├── requirements.txt
└── README.md
```

---

## 🚀 5. Installation & Setup

### Step 1: Create Virtual Environment

#### Windows
```bash
python -m venv venv
venv\Scripts\activate
```

#### Linux / macOS
```bash
python3 -m venv venv
source venv/bin/activate
```

---

### Step 2: Install Dependencies

```bash
pip install -r requirements.txt
```

---

### Step 3: Configure Gemini API Key

Copy `.env.example` to `.env`:
```bash
cp .env.example .env
```

Open `.env` and enter your Google Gemini API key from [Google AI Studio](https://aistudio.google.com/):
```env
GEMINI_API_KEY=your_actual_gemini_api_key_here
FLASK_ENV=development
PORT=5000
SECRET_KEY=conversa_ai_secret_key_prod_2026
```

---

### Step 4: Run Flask Server

```bash
python run.py
```

Open your browser and navigate to:
```text
http://127.0.0.1:5000
```

---

## 📡 6. API Endpoints

### `POST /api/chat`
Processes user prompt through NLP pipeline and generates AI response.

**Request Payload:**
```json
{
  "message": "Explain how RAG works",
  "conversation_id": "conv-123"
}
```

**Response JSON:**
```json
{
  "response": "### Understanding Retrieval-Augmented Generation...",
  "conversation_id": "conv-123",
  "title": "Explain how RAG works",
  "intent": "technical_question",
  "topics": ["RAG", "LLM", "Python"],
  "char_count": 21,
  "word_count": 4,
  "stats": {
    "total_messages": 2,
    "user_messages": 1,
    "ai_messages": 1
  }
}
```

---

### `GET /api/health`
Health check status endpoint.

**Response JSON:**
```json
{
  "status": "healthy",
  "gemini": "connected",
  "gemini_api_configured": true,
  "nlp_engine": "ready",
  "service": "ConversaAI Engine v1.0"
}
```

---

### Additional Endpoints:
- `GET /api/conversations` - List all conversation threads.
- `GET /api/conversations/<id>` - Retrieve thread detail.
- `PATCH /api/conversations/<id>` - Rename conversation thread title (`{"title": "..."}`).
- `DELETE /api/conversations/<id>` - Delete thread.
- `POST /api/conversations/clear` - Clear all conversations memory.

---

## 🛡️ 7. Security Notes

- **Never Expose Gemini API Key**: The `GEMINI_API_KEY` is loaded exclusively inside `app/services/gemini_service.py` via environment variables on the backend.
- **Input Sanitization**: User input is cleaned of script tags and validated against maximum character thresholds before execution.
- **Safe Error Reporting**: Raw exceptions and sensitive stack traces are logged server-side and never sent to client JSON.

---

## 🚢 8. Production Deployment

To run in production using Gunicorn:
```bash
gunicorn run:app --workers 4 --bind 0.0.0.0:5000
```
