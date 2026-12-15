# CampusOS — Unified AI Campus Super-App

[![🚀 Launch Live Web App](https://img.shields.io/badge/🚀_Launch_Live_Web_App-GitHub_Pages-06B6D4?style=for-the-badge)](https://satyamjha108.github.io/campus-os/)
[![📱 Download Android APK](https://img.shields.io/badge/📱_Download_Android_APK-GitHub_Actions-10B981?style=for-the-badge)](https://github.com/Satyamjha108/campus-os/actions/workflows/deploy-pages-and-apk.yml)

> **📱 Download Android APK:** Built automatically on every push via Capacitor Android (`frontend/android/`) in [GitHub Actions Artifacts](https://github.com/Satyamjha108/campus-os/actions/workflows/deploy-pages-and-apk.yml) (`campus-os-android-debug-apk`).

**CampusOS** consolidates Academic ERP (`sandip-university-erp`), Peer Campus Commerce & Print-on-Demand (`zwinkit`), and Indian Scholarship Eligibility (`bharat-civic-scheme-rag`) with a **Hybrid RRF Syllabus RAG** engine into a single full-stack platform designed to run smoothly within a 16GB Apple Silicon RAM budget using quantized Ollama models (`llama3.2:3b-instruct-q4_K_M`).

## Architecture

```mermaid
flowchart LR
  UI["React 19 + Vite + Tailwind PWA"] --> API["FastAPI Async API"]
  API --> ERP["Academic ERP (SQLAlchemy Async)"]
  API --> RAG["Hybrid RAG (BM25 + Dense + RRF)"]
  API --> COM["Zwinkit Orders & Print Queue"]
  API --> SCH["Indian Scholarship Matcher (Pydantic)"]
  RAG --> OLL["Ollama Q4_K_M (with Extractive Fallback)"]
  API --> DB[("SQLite / PostgreSQL + Redis")]
```

## Core Modules
1. **Academic & ERP Hub** (`/api/v1/erp/*`): Attendance %, SGPA calculation, timetable slots, and assignment tracking.
2. **Syllabus & Exam Prep Hybrid RAG** (`/api/v1/rag/*`): Upload `.pdf`, `.md`, or `.txt` notes, query with **Hybrid RRF**, **BM25**, or **Dense** retrieval, inspect page-level citations, and generate practice MCQs.
3. **Zwinkit Commerce & Print-on-Demand** (`/api/v1/commerce/*`): Canteen/stationery ordering and PDF print-queue tracking.
4. **Civic & Scholarship Eligibility Engine** (`/api/v1/schemes/eligibility`): Strict Pydantic validation matching students against Indian central/state schemes (`PM-USP`, `AICTE Pragati`, `MahaDBT EBC`, `Post-Matric`).

## Quick Start

### Docker Compose
```bash
docker compose up --build
```

### Local Development
```bash
# Backend
cd backend
python3 -m venv .venv && source .venv/bin/activate
pip install -e ".[dev]"
ruff check app tests && pytest -v
uvicorn app.main:app --reload

# Frontend
cd ../frontend
npm install && npm run build && npm run dev
```

## API Endpoints
- `GET /health`
- `GET /api/v1/erp/dashboard`, `POST /api/v1/erp/assignments`, `PATCH /api/v1/erp/assignments/{id}/toggle`
- `POST /api/v1/rag/ingest`, `POST /api/v1/rag/query`, `GET /api/v1/rag/quiz`
- `GET /api/v1/commerce/catalog`, `GET/POST /api/v1/commerce/orders`, `GET/POST /api/v1/commerce/print-jobs`
- `POST /api/v1/schemes/eligibility`
