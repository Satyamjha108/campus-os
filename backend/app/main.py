from __future__ import annotations

from contextlib import asynccontextmanager
from pathlib import Path

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.config import settings
from app.db import AsyncSessionLocal, init_db
from app.production_middleware import install_production_middleware
from app.routers import commerce, erp, rag, schemes
from app.services.hybrid_rag import rag_engine
from app.services.seed import seed_demo_data

_SYLLABUS_DIR = Path(__file__).resolve().parents[1] / "data" / "syllabus"


@asynccontextmanager
async def lifespan(_: FastAPI):
    await init_db()
    async with AsyncSessionLocal() as session:
        await seed_demo_data(session)
    if not rag_engine.chunks:
        rag_engine.load_directory(_SYLLABUS_DIR)
    yield


app = FastAPI(title=settings.app_name, version="1.0.0", lifespan=lifespan)

app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.cors_origins,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)
install_production_middleware(app, service_name="campus-os")

app.include_router(erp.router)
app.include_router(rag.router)
app.include_router(commerce.router)
app.include_router(schemes.router)


@app.get("/health")
async def health() -> dict:
    return {
        "status": "ok",
        "service": "campus-os",
        "indexed_chunks": len(rag_engine.chunks),
        "ollama_model": settings.ollama_model,
    }
