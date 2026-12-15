# Intervu.ai 🚀

Your AI-Powered Interview Coach. Master your next interview with personalized preparation, intelligent feedback, and deep insights from your profile.

[![Built With Python](https://img.shields.io/badge/Python-3776AB?style=for-the-badge&logo=python&logoColor=white)](https://www.python.org/)
[![Built With FastAPI](https://img.shields.io/badge/FastAPI-009688?style=for-the-badge&logo=fastapi&logoColor=white)](https://fastapi.tiangolo.com/)
[![Built With React](https://img.shields.io/badge/React-61DAFB?style=for-the-badge&logo=react&logoColor=black)](https://react.dev/)
[![Built With Node.js](https://img.shields.io/badge/Node.js-339933?style=for-the-badge&logo=node.js&logoColor=white)](https://nodejs.org/)
[![Built With LangChain](https://img.shields.io/badge/LangChain-222222?style=for-the-badge&logo=langchain&logoColor=white)](https://www.langchain.com/)
[![Built With Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-06B6D4?style=for-the-badge&logo=tailwindcss&logoColor=white)](https://tailwindcss.com/)
[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg?style=for-the-badge)](https://opensource.org/licenses/MIT)

Intervu.ai is an intelligent platform designed to revolutionize your interview preparation. Leveraging cutting-edge AI, it offers personalized mock interviews, comprehensive resume analysis, and deep insights from your GitHub repositories to ensure you're fully prepared for your next big opportunity.

---

## 🌟 Key Features

*   **Personalized Mock Interviews:** Engage in AI-driven interview sessions tailored specifically to your resume, skills, and even your GitHub projects.
*   **Resume & GitHub Analysis:** Automatically parse your resume and analyze your public GitHub repositories to extract key skills, projects, and experience.
*   **Dynamic Question Generation:** Experience questions generated on-the-fly, adapting to your responses and focusing on areas relevant to your profile.
*   **Speech-to-Text Integration:** Practice speaking your answers naturally with real-time transcription to review your articulation and content.
*   **Intelligent Feedback & Insights:** Receive constructive feedback on your answers, helping you refine your responses and improve your interview technique.
*   **Knowledge Graph Building:** Understand and practice specific skills and concepts identified from your profile, strengthening your foundational knowledge.

---

## 🛠️ Built With

Intervu.ai is built with a modern, scalable, and robust tech stack:

*   **Backend:**
    *   [Python](https://www.python.org/)
    *   [FastAPI](https://fastapi.tiangolo.com/)
    *   [LangChain](https://www.langchain.com/) (for LLM orchestration)
    *   [Node.js](https://nodejs.org/) (for certain backend utilities/scripts)
    *   [Supabase](https://supabase.com/) (Database & Authentication)
    *   **LLMs:** [Ollama](https://ollama.com/) (for local models), [Groq](https://groq.com/), [Google Gemini](https://ai.google.dev/models/gemini)
    *   [Tavily API](https://tavily.com/) (for RAG/search capabilities)
*   **Frontend:**
    *   [React](https://react.dev/)
    *   [Tailwind CSS](https://tailwindcss.com/)
    *   [Vite](https://vitejs.dev/)

---

## 📁 Project Structure

The repository is organized into two main parts: `backend` for the API and AI services, and `frontend` for the user interface.

```
Intervu.ai/
├── backend/                  # FastAPI application, AI services, and database interactions
│   ├── .env.example          # Example environment variables for backend
│   ├── main.py               # Main FastAPI application entry point
│   ├── config.py             # Supabase client initialization
│   ├── routes/               # API endpoint definitions (e.g., chat, interview, resume)
│   ├── services/             # Core AI logic and business services
│   │   ├── chatbot/          # LLM-powered chatbot functionalities
│   │   ├── interview/        # Interview session management and state machine (LangGraph)
│   │   ├── knowledge_builder/# Services for building and querying knowledge graphs
│   │   ├── github_service.py # GitHub repository cloning and analysis
│   │   ├── llm_service.py    # Centralized LLM interaction logic
│   │   ├── resume_parser.py  # Resume parsing and text extraction
│   │   └── ...               # Other specialized services
│   ├── db/                   # Database interaction logic
│   └── requirements.txt      # Python dependencies
└── frontend/                 # React application for the user interface
    ├── .env.example          # Example environment variables for frontend
    ├── index.html            # Main HTML file
    ├── package.json          # Frontend dependencies
    ├── public/               # Static assets
    └── src/                  # React source code (components, pages, hooks, etc.)
```

---

## ⚙️ Installation & Quick Start Guide

Follow these steps to get Intervu.ai up and running on your local machine.

### Prerequisites

Before you begin, ensure you have the following installed:

*   **Python 3.11+** (required by the MCP server SDK)
*   **Node.js 18+** & **npm** (or `yarn`)
*   **Git**
*   **Ollama** (Optional, for running local LLMs like `llama3`)

### 1. Clone the Repository

```bash
git clone https://github.com/your-username/Intervu.ai.git
cd Intervu.ai
```

### 2. Environment Variables

Create `.env` files in both the `backend/` and `frontend/` directories. Use the provided `.env.example` files as a template.

#### `backend/.env`

```env
# Supabase Configuration
SUPABASE_URL="YOUR_SUPABASE_PROJECT_URL"
SUPABASE_SERVICE_ROLE_KEY="YOUR_SUPABASE_SERVICE_ROLE_KEY" # Use the service role key for backend

# LLM Configuration (Choose your preferred setup)
OLLAMA_BASE_URL="http://localhost:11434" # Default Ollama URL
OLLAMA_MODEL="llama3" # e.g., llama3, mistral

GROQ_MODEL="llama3-8b-8192" # e.g., llama3-8b-8192, mixtral-8x7b-32768
GROQ_API_KEY="YOUR_GROQ_API_KEY"

GEMINI_MODEL="gemini-3.5-flash-lite" # Shared default for Gemini-backed features
GEMINI_REPO_MODEL="gemini-3.5-flash-lite" # Optional; repository analysis defaults to this model
GEMINI_API_KEY="YOUR_GEMINI_API_KEY"

# External Services
TAVILY_API_KEY="YOUR_TAVILY_API_KEY" # For RAG/search capabilities

# Frontend URL for CORS
FRONTEND_URL="http://localhost:5173" # Or your deployed frontend URL
```

#### `frontend/.env`

```env
# Supabase Configuration (for frontend)
VITE_SUPABASE_URL="YOUR_SUPABASE_PROJECT_URL"
VITE_SUPABASE_ANON_KEY="YOUR_SUPABASE_ANON_KEY" # Use the anon key for frontend

# Backend API URL
VITE_API_URL="http://localhost:8000" # Or your deployed backend API URL
```

### 3. Backend Setup

```bash
cd backend

# Create and activate a Python virtual environment
python -m venv venv
# On macOS/Linux:
source venv/bin/activate
# On Windows:
.\venv\Scripts\activate

# Install Python dependencies
pip install -r requirements.txt

# Run the FastAPI application
uvicorn main:app --reload
```

The backend API will be running at `http://localhost:8000`.

### 4. Frontend Setup

```bash
cd ../frontend

# Install Node.js dependencies
npm install # or yarn install

# Start the React development server
npm run dev # or yarn dev
```

The frontend application will be accessible at `http://localhost:5173`.

### 5. Ollama Setup (Optional, for Local LLMs)

If you plan to use local LLMs via Ollama:

1.  Download and install [Ollama](https://ollama.com/download).
2.  Pull the desired model (e.g., Llama 3):
    ```bash
    ollama run llama3
    ```
    This will download and start the `llama3` model. Ensure `OLLAMA_BASE_URL` in your `backend/.env` points to your Ollama instance.

---

## 🔌 Core Logic Overview

### Floating chatbot knowledge

The floating chatbot uses the existing `chats` and `messages` tables. Product
knowledge is extracted once at backend startup from
`output/pdf/IntervuAI_Codebase_Architecture_and_Feature_Reference.pdf`, split into
small overlapping passages, and ranked locally for each product-related question.
Only the top matching passages are sent to the model. Keep this PDF in backend
deployments; regenerate it after substantial product/code changes. The lightweight
lexical retrieval needs no embedding service, vector database, copied knowledge
table, or migration. For personal questions, the assistant separately loads bounded
`resume_data` and `repo_analyses` records filtered by the authenticated user's ID.
Repository inventory requests are answered directly from that user's saved rows.

Chat endpoints verify the Supabase access token and match it to the requested user.
The widget's session storage key is also user-specific, so switching accounts in the
same browser does not reuse another account's chat ID. The same existing Supabase
tables remain the source of truth for profile, resume, and repository data.

The existing chat uses a small tool-calling agent. The model can choose among
read-only tools for the signed-in user's resume, saved repository analyses, and
product help; general questions can be answered without a tool. Tool calls are
limited and their arguments are validated. The streaming endpoint sends progress
steps and answer tokens to both chat views. Users can stop generation and retry a
failed response. Tool access uses the authenticated chat owner's ID, not an ID
selected by the model.

The same three read-only lookups are also exposed as MCP tools at the backend's
`/mcp` endpoint over Streamable HTTP. Personal-data tools require a valid Supabase
access token in the `Authorization: Bearer ...` header and derive the user ID from
that verified token. Set `MCP_ALLOWED_HOSTS` and `MCP_ALLOWED_ORIGINS` for the
backend and frontend domains when deploying; local defaults allow localhost.

### LangSmith observability

LangSmith tracing is optional and runs from the backend only. The application
creates traces for the chat agent, interview LangGraph, skill-question LangGraph,
repository analysis, and direct Groq/Gemini calls used by resume and question
generation. Trace text and binary content are redacted before upload, while field
structure, message roles, model and tool names, timings, and provider errors remain
available for debugging.

To enable it during development:

1. Create a LangSmith account and an API key in its settings.
2. Put the key in `backend/.env` as `LANGSMITH_API_KEY` (never in the frontend).
3. Set `LANGSMITH_TRACING=true`, `LANGSMITH_AGENT_ID=default`, and
   `LANGSMITH_AGENT_ENVIRONMENT=local` in that file. Use `production` for the
   deployed backend. Do not set `LANGSMITH_PROJECT` alongside the agent settings.
4. Restart the FastAPI backend.
5. Open the `default` agent in LangSmith, choose the matching environment, and run
   chat, interview, resume, repository, or skill-question flows to see their traces.

If tracing is disabled or no key is set, the app continues to work without sending
traces. For LangSmith Cloud in the US region, set `LANGSMITH_ENDPOINT` to
`https://api.smith.langchain.com`; use your account's regional endpoint otherwise.

### Backend (FastAPI & Python)

The `backend` acts as the intelligent core of Intervu.ai, orchestrating all AI services and data management:

*   **Resume & GitHub Processing:** Parses uploaded resumes, extracts key details, and analyzes linked GitHub repositories to build a comprehensive candidate profile.
*   **LLM Integration:** Leverages `LangChain` to seamlessly interact with various Large Language Models (Ollama, Groq, Gemini) for tasks such as dynamic question generation, conversational AI, and providing detailed feedback.
*   **Interview State Management:** A sophisticated state machine, built with `LangGraph`, manages the entire flow of mock interview sessions. It ensures context-aware interactions, tracks progress, and adapts questions based on user responses.
*   **Speech Processing:** Integrates with speech-to-text services to transcribe user's spoken answers during mock interviews, enabling analysis and feedback on verbal communication.
*   **Knowledge Graph Building:** Services within `knowledge_builder` construct and query knowledge graphs from various sources (resume, GitHub, general knowledge) to generate targeted questions and identify skill gaps.
*   **Data Persistence:** Utilizes Supabase for secure storage of user data, interview sessions, generated questions, and feedback.

### Frontend (React & Tailwind CSS)

The `frontend` provides an intuitive and responsive user interface for Intervu.ai:

*   **User Experience:** Offers a seamless experience for users to upload resumes, link their GitHub profiles, initiate mock interview sessions, and review their performance.
*   **Interactive Interface:** Built with React, it provides dynamic components for real-time interaction during interviews, displaying questions, transcribing answers, and presenting feedback.
*   **API Communication:** Communicates with the FastAPI backend API to power all functionalities, fetching data, sending user inputs, and triggering AI processes.
*   **Styling:** Utilizes Tailwind CSS for a modern, clean, and highly customizable design.

---

## Made by Payal and Palak ✨
