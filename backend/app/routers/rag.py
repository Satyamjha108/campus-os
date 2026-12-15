from __future__ import annotations

from fastapi import APIRouter, File, Form, HTTPException, Query, UploadFile

from app.schemas import QuizResponse, RagQueryRequest, RagQueryResponse
from app.services.hybrid_rag import rag_engine

router = APIRouter(prefix="/api/v1/rag", tags=["Hybrid RAG"])


@router.get("/stats")
async def get_rag_stats() -> dict:
    sources = sorted({ch.source for ch in rag_engine.chunks})
    return {"total_chunks": len(rag_engine.chunks), "indexed_sources": sources}


@router.post("/ingest")
async def ingest_document(
    file: UploadFile = File(...),
    course: str | None = Form(default=None),
    chunk_size: int = Form(default=450),
    overlap: int = Form(default=80),
) -> dict:
    filename = file.filename or "uploaded_note.txt"
    if not filename.lower().endswith((".pdf", ".md", ".txt")):
        raise HTTPException(status_code=400, detail="Only .pdf, .md, and .txt files are supported")
    content = await file.read()
    chunks_added = rag_engine.ingest_bytes(
        filename,
        content,
        course=course,
        chunk_size=chunk_size,
        overlap=overlap,
    )
    return {"filename": filename, "chunks_added": chunks_added, "total_chunks": len(rag_engine.chunks)}


@router.post("/query", response_model=RagQueryResponse)
async def query_notes(payload: RagQueryRequest) -> RagQueryResponse:
    answer, model_used, latency_ms, citations = await rag_engine.query(
        payload.query,
        mode=payload.mode,
        top_k=payload.top_k,
        course_filter=payload.course_filter,
    )
    return RagQueryResponse(
        query=payload.query,
        mode=payload.mode,
        answer=answer,
        model_used=model_used,
        latency_ms=latency_ms,
        citations=citations,
    )


@router.get("/quiz", response_model=QuizResponse)
async def generate_quiz(topic: str = Query(..., min_length=2), count: int = Query(default=3, ge=1, le=5)) -> QuizResponse:
    questions = rag_engine.generate_quiz(topic=topic, count=count)
    return QuizResponse(topic=topic, questions=questions)
