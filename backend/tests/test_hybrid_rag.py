from __future__ import annotations

from app.services.hybrid_rag import HybridRagEngine


def test_hybrid_rrf_retrieves_grounded_page_citations():
    engine = HybridRagEngine()
    added = engine.ingest_pages(
        "lecture_notes.md",
        [
            (1, "Reciprocal Rank Fusion combines BM25 lexical scores with dense vector rankings using k=60."),
            (2, "Banker's algorithm prevents operating system deadlocks by checking safe sequences."),
        ],
    )
    assert added == 2

    hits = engine.retrieve("Reciprocal Rank Fusion BM25", mode="hybrid", top_k=2)
    assert len(hits) >= 1
    top_chunk, top_score = hits[0]
    assert top_chunk.source == "lecture_notes.md"
    assert top_chunk.page == 1
    assert top_score > 0


def test_quiz_generation_returns_grounded_questions():
    engine = HybridRagEngine()
    engine.ingest_pages(
        "os_notes.md",
        [(3, "Circular wait is one of the four Coffman conditions required for a resource deadlock to occur.")],
    )
    questions = engine.generate_quiz("Coffman conditions", count=1)
    assert len(questions) == 1
    assert questions[0].source == "os_notes.md"
    assert questions[0].page == 3
    assert questions[0].correct_index == 0
