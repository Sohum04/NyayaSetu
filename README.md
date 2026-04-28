# LegalMind — AI-Powered Legal Advisor for India

LegalMind is a full-stack AI legal advisory platform built for Indian law. It combines a Retrieval-Augmented Generation (RAG) chatbot, AI-driven case outcome prediction, a lawyer directory, and court guidance — all in one responsive web app.

---

## Table of Contents

- [Features](#features)
- [Architecture](#architecture)
- [Tech Stack](#tech-stack)
- [System Design](#system-design)
  - [1. Legal Chatbot (RAG Pipeline)](#1-legal-chatbot-rag-pipeline)
  - [2. Case Outcome Prediction](#2-case-outcome-prediction)
  - [3. Lawyer Recommendation](#3-lawyer-recommendation)
  - [4. Court Guidance Engine](#4-court-guidance-engine)
  - [5. Conversation Memory](#5-conversation-memory)
- [Project Structure](#project-structure)
- [Setup & Installation](#setup--installation)
- [API Reference](#api-reference)
- [Data Sources](#data-sources)

---

## Features

| Feature | Description |
|---------|-------------|
| **Legal Chatbot** | Ask questions about Indian law (IPC, CPC, family law, property, consumer rights). Uses RAG with ChromaDB + Gemini for accurate, citation-backed answers. |
| **Streaming Responses** | Real-time token-by-token streaming via Server-Sent Events (SSE). Responses render as formatted Markdown. |
| **Case Outcome Prediction** | Enter case details and get an AI prediction (favourable / unfavourable / unclear) with confidence score, plain-English explanation, and key factor analysis. |
| **Explainable Factors** | Visual bar chart showing which factors push the prediction positive or negative, powered by Gemini's structured analysis. |
| **Lawyer Directory** | Browse lawyers filtered by specialization (criminal, civil, family, etc.) and location. Sorted by win rate. |
| **Court Guidance** | Rule-based engine that recommends the correct court based on case type and dispute amount, with address and filing instructions. |
| **Conversation Memory** | Chat history persisted in Supabase. The chatbot uses last 10 messages as context for follow-up questions. |
| **Session Tracking** | Each browser session gets a unique ID (UUID). All chats and predictions are linked to the session. |
| **Responsive Design** | Mobile-friendly layout with collapsible navigation. Works on desktop, tablet, and phone. |

---

## Architecture

```
┌─────────────────────────────────────────────────────────┐
│                     Frontend (React)                     │
│  Home │ Chat │ Predict │ Lawyers │ Courts                │
│  Vite + Tailwind CSS + React Router + Recharts           │
└────────────────────┬────────────────────────────────────┘
                     │ HTTP / SSE (via Vite proxy)
                     ▼
┌─────────────────────────────────────────────────────────┐
│                   Backend (Flask)                         │
│                                                          │
│  /api/chat ──────► RAG Service ──► ChromaDB (vectors)    │
│                        │                                 │
│                        ▼                                 │
│                   Gemini API (streaming)                  │
│                                                          │
│  /api/predict ───► Prediction Service ──► Gemini API     │
│                        │                                 │
│                        ▼                                 │
│                   RAG Context (legal references)         │
│                                                          │
│  /api/lawyers ───► Supabase (PostgreSQL)                 │
│  /api/court ─────► Rule Engine (in-memory)               │
│                                                          │
│  Supabase ◄────── Messages, Predictions, Lawyers, Courts│
└─────────────────────────────────────────────────────────┘
```

---

## Tech Stack

### Frontend
| Technology | Purpose |
|-----------|---------|
| **React 19** | UI framework |
| **Vite 7** | Build tool & dev server |
| **Tailwind CSS 4** | Utility-first styling (via `@tailwindcss/vite` plugin) |
| **React Router 7** | Client-side routing |
| **Recharts** | Bar charts for factor visualization |
| **Lucide React** | Icon library |
| **react-markdown** | Markdown rendering for chat responses |

### Backend
| Technology | Purpose |
|-----------|---------|
| **Flask** | Web framework & API server |
| **Google Gemini API** (`google-genai`) | LLM for chat, prediction analysis, and embeddings |
| **ChromaDB** | Vector database for legal document retrieval |
| **Supabase** (PostgreSQL) | Persistent storage for messages, predictions, lawyers, courts |

### AI Models
| Model | Usage |
|-------|-------|
| `gemini-2.0-flash` | Chat responses, case analysis, prediction reasoning |
| `gemini-embedding-001` | Document and query embeddings for RAG |

---

## System Design

### 1. Legal Chatbot (RAG Pipeline)

The chatbot uses Retrieval-Augmented Generation to provide accurate, cited legal answers.

**How it works:**

```
User Question
     │
     ▼
Embed query (gemini-embedding-001)
     │
     ▼
ChromaDB cosine similarity search (top 5 docs)
     │
     ▼
Build prompt: system instructions + legal references + conversation history + question
     │
     ▼
Gemini 2.0 Flash (streaming)
     │
     ▼
SSE chunks → Frontend renders as Markdown
```

**Key components:**
- **`services/rag_service.py`** — Handles vector search and prompt construction. Queries ChromaDB with the embedded user question, retrieves the top 5 relevant legal documents, builds a prompt with conversation history, and streams the response.
- **`services/gemini_service.py`** — Wrapper around Google's `genai` client. Provides `chat_stream()` for SSE, `chat()` for single responses, and `get_embedding()` for document/query embedding. Includes retry logic with exponential backoff.
- **ChromaDB** — Stores 25 legal documents covering IPC sections (302, 376, 420, 498A), CPC procedures, Hindu Marriage Act, property law, consumer protection, bail provisions, FIR process, tenant rights, cyber crime, labor law, DV Act, RTI, cheque bounce (Section 138 NI Act), motor accident claims, arbitration, POSH Act, and land acquisition.

**Streaming implementation:**
- Backend uses Flask's `Response(generate(), mimetype="text/event-stream")` to stream SSE
- Each event follows the format: `data: {"type": "sources"|"chunk"|"done", ...}\n\n`
- Frontend reads with `ReadableStream` reader, parsing SSE line-by-line
- Messages update in real-time as tokens arrive

**Conversation memory:**
- Last 10 messages from Supabase are included in the prompt as context
- Enables follow-up questions like "What about Section 376?" after asking about IPC
- Session ID links all messages in a conversation

---

### 2. Case Outcome Prediction

The prediction system uses **Gemini + RAG** to analyze case details and predict outcomes with explainable reasoning.

**How it works:**

```
Case Details (type, description, court level, opposing party)
     │
     ▼
RAG search: retrieve relevant legal references from ChromaDB
     │
     ▼
Build structured prompt with case details + legal context
     │
     ▼
Gemini returns JSON: { prediction, confidence, explanation, factors[] }
     │
     ▼
Frontend displays: outcome badge + confidence + explanation + factor chart
```

**Key components:**
- **`services/prediction_service.py`** — Sends case details + RAG context to Gemini with a structured prompt. Gemini returns a JSON object with:
  - `prediction` — favourable, unfavourable, or unclear
  - `confidence` — score between 0.4 and 0.95
  - `explanation` — 2-3 sentence plain-English reasoning
  - `factors` — 5 key factors with positive (helps case) or negative (hurts case) importance values
- **`components/ShapChart.jsx`** — Recharts horizontal bar chart. Positive factors shown in indigo, negative in red.

**Why RAG + LLM instead of traditional ML:**
- Traditional ML (TF-IDF + RandomForest) achieved only ~60% accuracy on 315 training cases — too few for reliable NLP classification.
- Gemini with legal context from RAG produces logically sound predictions with human-readable reasoning.
- Factors are meaningful legal concepts ("Strong evidence", "Expired limitation") instead of opaque TF-IDF tokens.

**Prediction outcomes:**
| Outcome | Meaning | UI Color |
|---------|---------|----------|
| `favourable` | Likely to win | Green |
| `unfavourable` | Likely to lose | Red |
| `unclear` | Could go either way | Amber |

---

### 3. Lawyer Recommendation

- Lawyers stored in Supabase `lawyers` table with: name, specialization, experience_years, win_rate, jurisdiction, location, contact.
- Frontend provides filters for case type and location.
- Backend queries Supabase with optional filters, results ordered by `win_rate DESC`.
- 10 lawyers across Pune, Mumbai, Delhi, and Bangalore covering criminal, civil, family, property, consumer, and corporate law.

**API flow:**
```
GET /api/lawyers?case_type=criminal&location=pune
     │
     ▼
Supabase: SELECT * FROM lawyers
          WHERE specialization='criminal'
          AND location ILIKE '%pune%'
          ORDER BY win_rate DESC LIMIT 10
     │
     ▼
JSON response: { lawyers: [...] }
```

---

### 4. Court Guidance Engine

A **rule-based engine** (no AI required) that recommends the correct court based on case type and dispute amount.

**Rules:**

| Case Type | Amount Range | Court |
|-----------|-------------|-------|
| Civil | Up to Rs 20 lakh | District Court |
| Civil | Rs 20 lakh – 2 crore | High Court |
| Civil | Above Rs 2 crore | Supreme Court |
| Criminal | Minor offences | District Court |
| Criminal | Serious offences | Sessions Court |
| Family | All | Family Court |
| Consumer | Up to Rs 1 crore | District Consumer Forum |
| Consumer | Rs 1–10 crore | State Commission |
| Consumer | Above Rs 10 crore | National Commission |
| Property | All | District Court |

Each recommendation includes:
- **Court name** and type
- **Address** (Pune-focused, with Mumbai/Delhi for higher courts)
- **Filing instructions** (required documents, fees, e-filing portals)

---

### 5. Conversation Memory

**How sessions work:**
1. When the app loads, `crypto.randomUUID()` generates a unique session ID.
2. Every user message and assistant response is saved to Supabase `messages` table with the session ID.
3. Before answering, the backend fetches the last 10 messages for context.
4. Predictions are also saved to Supabase `predictions` table with the session ID.

**Database schema:**

```sql
messages    (id, session_id, role, content, sources, created_at)
predictions (id, session_id, case_type, description, prediction, confidence, shap_data, created_at)
lawyers     (id, name, specialization, experience_years, win_rate, jurisdiction, location, contact)
courts      (id, name, type, jurisdiction, address, case_types)
```

---

## Project Structure

```
legal-advisor/
├── package.json              # Root: runs both servers via concurrently
├── .env                      # API keys (Gemini, Supabase)
├── .env.example              # Template for environment variables
│
├── frontend/
│   ├── package.json
│   ├── vite.config.js        # Proxy /api → localhost:5001
│   ├── index.html
│   └── src/
│       ├── main.jsx          # React entry point (BrowserRouter)
│       ├── index.css          # Tailwind CSS imports
│       ├── App.jsx            # Routing + navigation bar
│       ├── pages/
│       │   ├── Home.jsx       # Landing page with chat box + feature cards
│       │   ├── Chat.jsx       # Streaming chat interface
│       │   ├── Predict.jsx    # Case prediction with results
│       │   ├── Lawyers.jsx    # Lawyer directory with filters
│       │   └── Courts.jsx     # Court guidance form
│       └── components/
│           ├── MessageBubble.jsx   # Chat message (Markdown rendering for AI)
│           ├── PredictionForm.jsx  # Case details input form
│           ├── ShapChart.jsx       # Factor importance bar chart (Recharts)
│           └── LawyerCard.jsx      # Lawyer profile card
│
├── backend/
│   ├── app.py                 # Flask app: all API endpoints
│   ├── seed.py                # Seed script (ChromaDB + Supabase + model)
│   ├── requirements.txt       # Python dependencies
│   ├── services/
│   │   ├── gemini_service.py      # Gemini API: chat, stream, embed
│   │   ├── rag_service.py         # RAG: ChromaDB search + prompt building
│   │   └── prediction_service.py  # Case prediction via RAG + Gemini
│   ├── data/
│   │   ├── legal_docs.json    # 25 Indian law documents for RAG
│   │   ├── lawyers.json       # 10 lawyer profiles
│   │   └── cases.json         # 315 case examples
│   └── chroma_db/             # ChromaDB persistent vector storage
```

---

## Setup & Installation

### Prerequisites

Before starting, install the following:

| Software | Download Link | Notes |
|----------|--------------|-------|
| **Python 3.10+** | [python.org/downloads](https://www.python.org/downloads/) | **Windows:** Check "Add Python to PATH" during installation |
| **Node.js 18+** | [nodejs.org](https://nodejs.org/) | LTS version recommended. Includes npm. |
You also need (free tier is sufficient):
- A **Google Gemini API key** — get one at [aistudio.google.com/app/apikey](https://aistudio.google.com/app/apikey)
- A **Supabase** project — create one at [supabase.com](https://supabase.com)

---

### Step 1 — Extract the ZIP

Extract the `legal-lawer.zip` file, then open a terminal inside the extracted `legal-lawer` folder.

---

### Step 2 — Set up the Backend (Python)

**Windows (Command Prompt):**
```cmd
cd backend
python -m venv venv
venv\Scripts\activate
pip install -r requirements.txt
```

**macOS / Linux:**
```bash
cd backend
python3 -m venv venv
source venv/bin/activate
pip install -r requirements.txt
```

> **Windows PowerShell users:** If you get a "scripts is disabled" error, run this first:
> ```powershell
> Set-ExecutionPolicy -Scope CurrentUser -ExecutionPolicy RemoteSigned
> ```

---

### Step 3 — Set up the Frontend (Node.js)

Open a **new terminal** and run:

```bash
cd legal-lawer/frontend
npm install
```

Then go back to the project root and install root dependencies:

```bash
cd ..
npm install
```

---

### Step 4 — Configure environment variables

Create a `.env` file in the **project root** (next to `package.json`):

**Windows:**
```cmd
copy .env.example .env
```

**macOS / Linux:**
```bash
cp .env.example .env
```

Open `.env` in any text editor and fill in your keys:

```
GEMINI_API_KEY=your_gemini_api_key_here
SUPABASE_URL=https://your-project-id.supabase.co
SUPABASE_KEY=your_supabase_anon_key_here
```

**Where to find these:**
- **Gemini API Key:** [aistudio.google.com/app/apikey](https://aistudio.google.com/app/apikey) → Create API Key
- **Supabase URL & Key:** Supabase Dashboard → Project Settings → API → Copy `Project URL` and `anon/public` key

---

### Step 5 — Create Supabase tables

Generate the SQL setup script:

```bash
cd backend
python seed.py --sql
```

Copy the entire printed SQL output and run it in your Supabase dashboard:
1. Go to **Supabase Dashboard** → **SQL Editor** → **New Query**
2. Paste the SQL and click **Run**

This creates the `messages`, `predictions`, `lawyers`, and `courts` tables.

---

### Step 6 — Seed the database

Make sure your virtual environment is activated, then:

```bash
cd backend
python seed.py
```

This will:
1. Embed 25 legal documents and store them in ChromaDB
2. Insert 10 lawyers and 8 courts into Supabase
3. Verify the prediction model loads correctly

---

### Step 7 — Run the app

From the **project root** directory:

```bash
npm run dev
```

This starts both servers simultaneously:
- **Frontend:** http://localhost:5173
- **Backend:** http://localhost:5001

The Vite dev server proxies all `/api/*` requests to Flask automatically.

> **Alternatively**, you can run them separately in two terminals:
>
> **Terminal 1 (Backend):**
> ```bash
> cd backend
> venv\Scripts\activate   # Windows
> # source venv/bin/activate  # macOS/Linux
> python app.py
> ```
>
> **Terminal 2 (Frontend):**
> ```bash
> cd frontend
> npm run dev
> ```

---

### Troubleshooting

| Problem | Solution |
|---------|----------|
| `npm: scripts is disabled` (Windows) | Run `Set-ExecutionPolicy -Scope CurrentUser -ExecutionPolicy RemoteSigned` in PowerShell |
| `No API key was provided` | Check your `.env` file has a valid `GEMINI_API_KEY` |
| `ModuleNotFoundError` | Make sure the virtual environment is activated (`venv\Scripts\activate`) |
| `Cannot import train_model` | Make sure you have the latest version of the ZIP |
| Supabase errors on seed | Make sure you ran the SQL from Step 5 first |
| Port already in use | Kill the existing process or change the port in `app.py` / `vite.config.js` |

---

## API Reference

### `POST /api/chat`
Streaming legal Q&A with RAG.

**Request:**
```json
{
  "message": "What is Section 498A of IPC?",
  "session_id": "uuid-string"
}
```

**Response:** Server-Sent Events stream
```
data: {"type": "sources", "sources": [{"title": "...", "section": "498A", "act": "IPC"}]}
data: {"type": "chunk", "content": "Section 498A deals with..."}
data: {"type": "chunk", "content": " cruelty by husband..."}
data: {"type": "done"}
```

---

### `POST /api/predict`
AI-powered case outcome prediction.

**Request:**
```json
{
  "case_type": "Criminal",
  "description": "Accused of robbery at gunpoint. Victim identified the accused.",
  "court_level": "District Court",
  "opposing_party": "Individual",
  "session_id": "uuid-string"
}
```

**Response:**
```json
{
  "prediction": "unfavourable",
  "confidence": 0.85,
  "explanation": "The presence of victim identification and physical evidence strongly suggests conviction.",
  "factors": [
    {"feature": "Victim identification", "importance": 0.9},
    {"feature": "Physical evidence", "importance": 0.85},
    {"feature": "Multiple witnesses", "importance": 0.7},
    {"feature": "Serious offence", "importance": -0.6},
    {"feature": "First time offender", "importance": 0.2}
  ]
}
```

---

### `GET /api/lawyers`
Fetch lawyers with optional filters.

**Query params:** `case_type` (optional), `location` (optional)

**Response:**
```json
{
  "lawyers": [
    {
      "name": "Adv. Rajesh Sharma",
      "specialization": "criminal",
      "experience_years": 18,
      "win_rate": 0.78,
      "location": "Pune",
      "contact": "+91 98765 43210"
    }
  ]
}
```

---

### `GET /api/court`
Get court recommendation based on case type and dispute amount.

**Query params:** `case_type` (default: civil), `amount` (default: 0)

**Response:**
```json
{
  "court_name": "District Court",
  "type": "District Court",
  "address": "Shivajinagar, Pune 411005",
  "filing_info": "File a plaint with court fees at the filing counter. Required: plaint copies, vakalatnama, ID proof, supporting documents."
}
```

---

### `GET /api/health`
Health check endpoint.

**Response:** `{"status": "ok"}`

---

## Data Sources

### Legal Documents (RAG Knowledge Base)
25 detailed Indian law documents covering:
- **Criminal Law:** IPC Sections 302 (Murder), 376 (Rape), 420 (Cheating), 498A (Cruelty), Bail provisions, FIR process, Cyber crime
- **Civil Law:** CPC procedures, Property transfer, Land acquisition, Arbitration
- **Family Law:** Hindu Marriage Act (divorce, maintenance, custody), Domestic Violence Act
- **Consumer Law:** Consumer Protection Act 2019, Cheque bounce (Section 138 NI Act)
- **Other:** RTI Act, Motor accident claims, POSH Act, Tenant rights, Labor law

### Lawyer Profiles
10 lawyers across Pune, Mumbai, Delhi, and Bangalore covering criminal, civil, family, property, consumer, and corporate specializations.

### Case Dataset
315 Indian legal case descriptions across 6 categories (criminal, civil, family, property, consumer, corporate) with outcomes (favourable, unfavourable, unclear).
