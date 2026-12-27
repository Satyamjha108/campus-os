# Production Readiness

## Stack

- Backend: FastAPI + Uvicorn + Pydantic v2 + SQLAlchemy Async (`aiosqlite`) (`backend/app/main.py`)
- Hybrid RAG service (`backend/app/services/hybrid_rag.py`) with PDF ingestion (`pypdf`)
- Frontend: Node.js 22 web app (`frontend/`)
- CI pipeline: `.github/workflows/ci.yml` (`ruff check app tests`, `pytest -v`, `npm run build`)

## Implemented

- Zero-dependency pure ASGI hardening middleware (`backend/app/production_middleware.py`)
- Security headers, `X-Request-ID` propagation, and structured JSON request logging
- Rolling latency window metrics (`p50`, `p95`, `p99`, `request_count`, `error_count`) at `GET /metrics`
- Sliding-window per-IP rate limiter (`RATE_LIMIT_MAX`, default 120 req/min) returning HTTP `429` + `Retry-After`
- `GZipMiddleware(minimum_size=1024)` for response compression
- Safe global exception handler hiding internal tracebacks
- Regression tests in `backend/tests/test_production_readiness.py`

## Planned for Scale

- Migrate from SQLite (`aiosqlite`) to PostgreSQL with Alembic migrations and connection pooling
- Add user authentication, session management, and RBAC across ERP/commerce/RAG/schemes routers
- Replace in-memory rate limiter with Redis-backed distributed limiter
- Export Prometheus/OpenTelemetry metrics and readiness probe checking database connectivity
