<div align="center">

# CampusOS

**Unified local-first AI campus platform: Academic ERP, Hybrid RRF Syllabus RAG, commerce queue, and scholarship matching.**

Consolidates `sandip-university-erp`, `zwinkit`, and `bharat-civic-scheme-rag` behind one async FastAPI backend and React 19 PWA tuned for a 16 GB Apple Silicon RAM budget.

<p>
  <a href="https://satyamkumar.me/campus-os/"><img src="https://img.shields.io/badge/Website-satyamkumar.me%2Fcampus--os-c29547?style=for-the-badge&labelColor=11110e" alt="Website" /></a>
  <a href="https://github.com/Satyamjha108/campus-os/releases/latest"><img src="https://img.shields.io/github/v/release/Satyamjha108/campus-os?style=for-the-badge&color=7f8f7d&labelColor=11110e&label=Release" alt="Latest Release" /></a>
  <a href="https://github.com/Satyamjha108/campus-os/actions/workflows/ci.yml"><img src="https://img.shields.io/github/actions/workflow/status/Satyamjha108/campus-os/ci.yml?style=for-the-badge&color=7f8f7d&labelColor=11110e&label=CI" alt="CI Status" /></a>
  <a href="./LICENSE"><img src="https://img.shields.io/badge/License-MIT-eae6dc?style=for-the-badge&labelColor=11110e" alt="MIT License" /></a>
</p>

<p>
  <img src="https://img.shields.io/badge/Backend-FastAPI%20Async-181713?style=flat-square" alt="FastAPI Async" />
  <img src="https://img.shields.io/badge/RAG-BM25%20%2B%20Dense%20RRF-181713?style=flat-square" alt="Hybrid RRF RAG" />
  <img src="https://img.shields.io/badge/Frontend-React%2019%20PWA-181713?style=flat-square" alt="React 19 PWA" />
  <img src="https://img.shields.io/badge/Android-Capacitor%20APK-181713?style=flat-square" alt="Capacitor Android APK" />
</p>

</div>

---

## Downloads & Live Demo

- **Web App:** [satyamkumar.me/campus-os](https://satyamkumar.me/campus-os/)
- **Android APK:** Download the latest pinned build from [GitHub Releases](https://github.com/Satyamjha108/campus-os/releases/latest) (release tags attach the built debug APK permanently instead of expiring Actions artifacts).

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

# Frontend (separate terminal)
cd frontend
npm install && npm run build && npm run dev
```

## API Endpoints
- `GET /health`
- `GET /api/v1/erp/dashboard`, `POST /api/v1/erp/assignments`, `PATCH /api/v1/erp/assignments/{id}/toggle`
- `POST /api/v1/rag/ingest`, `POST /api/v1/rag/query`, `GET /api/v1/rag/quiz`
- `GET /api/v1/commerce/catalog`, `GET/POST /api/v1/commerce/orders`, `GET/POST /api/v1/commerce/print-jobs`
- `POST /api/v1/schemes/eligibility`

## Testing & Governance
- Backend tests live in `backend/tests/` covering API routes, hybrid RAG retrieval, and production readiness.
- See [PRODUCTION_READINESS.md](./PRODUCTION_READINESS.md), [CHANGELOG.md](./CHANGELOG.md), [CONTRIBUTING.md](./CONTRIBUTING.md), [SECURITY.md](./SECURITY.md), and [LICENSE](./LICENSE).
