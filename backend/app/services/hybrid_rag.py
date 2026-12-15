from __future__ import annotations

import logging
import math
import re
import time
from collections import Counter
from dataclasses import dataclass
from io import BytesIO
from pathlib import Path

import httpx
from pypdf import PdfReader

from app.config import settings
from app.schemas import Citation, QuizQuestion

_TOKEN_RE = re.compile(r"[a-z0-9]+")


def _tokenize(text: str) -> list[str]:
    return _TOKEN_RE.findall(text.lower())


def _char_ngrams(text: str, n: int = 3) -> Counter[str]:
    cleaned = re.sub(r"\s+", " ", text.lower()).strip()
    if len(cleaned) < n:
        return Counter({cleaned: 1}) if cleaned else Counter()
    return Counter(cleaned[i : i + n] for i in range(len(cleaned) - n + 1))


def _cosine(a: Counter[str], b: Counter[str]) -> float:
    if not a or not b:
        return 0.0
    shared = set(a) & set(b)
    if not shared:
        return 0.0
    dot = sum(a[k] * b[k] for k in shared)
    norm_a = math.sqrt(sum(v * v for v in a.values()))
    norm_b = math.sqrt(sum(v * v for v in b.values()))
    if norm_a == 0.0 or norm_b == 0.0:
        return 0.0
    return dot / (norm_a * norm_b)


@dataclass
class IndexedChunk:
    chunk_id: str
    source: str
    page: int
    text: str
    course: str | None
    tokens: list[str]
    tf: Counter[str]
    ngrams: Counter[str]


class HybridRagEngine:
    """In-memory Hybrid RAG engine using BM25Plus + Dense n-gram cosine + Reciprocal Rank Fusion."""

    def __init__(self, rrf_k: int = 60, bm25_k1: float = 1.5, bm25_b: float = 0.75) -> None:
        self.rrf_k = rrf_k
        self.bm25_k1 = bm25_k1
        self.bm25_b = bm25_b
        self.chunks: list[IndexedChunk] = []
        self._doc_freq: Counter[str] = Counter()
        self._avg_dl: float = 1.0

    def _rebuild_stats(self) -> None:
        self._doc_freq.clear()
        total_len = 0
        for ch in self.chunks:
            total_len += len(ch.tokens)
            for tok in set(ch.tokens):
                self._doc_freq[tok] += 1
        self._avg_dl = (total_len / len(self.chunks)) if self.chunks else 1.0

    def ingest_pages(
        self,
        source: str,
        pages: list[tuple[int, str]],
        *,
        course: str | None = None,
        chunk_size: int = 450,
        overlap: int = 80,
    ) -> int:
        """Split page texts into overlapping chunks and index them."""
        added = 0
        step = max(50, chunk_size - overlap)
        for page_num, raw_text in pages:
            cleaned = " ".join(raw_text.split())
            if not cleaned:
                continue
            for start in range(0, len(cleaned), step):
                segment = cleaned[start : start + chunk_size].strip()
                if not segment:
                    continue
                tokens = _tokenize(segment)
                if not tokens:
                    continue
                self.chunks.append(
                    IndexedChunk(
                        chunk_id=f"{source}:p{page_num}:{start}",
                        source=source,
                        page=page_num,
                        text=segment,
                        course=course,
                        tokens=tokens,
                        tf=Counter(tokens),
                        ngrams=_char_ngrams(segment),
                    )
                )
                added += 1
                if start + chunk_size >= len(cleaned):
                    break
        self._rebuild_stats()
        return added

    def ingest_bytes(
        self,
        filename: str,
        content: bytes,
        *,
        course: str | None = None,
        chunk_size: int = 450,
        overlap: int = 80,
    ) -> int:
        """Parse .pdf, .md, or .txt bytes into page-tracked chunks."""
        lower = filename.lower()
        pages: list[tuple[int, str]] = []
        if lower.endswith(".pdf"):
            reader = PdfReader(BytesIO(content))
            for idx, page in enumerate(reader.pages, start=1):
                pages.append((idx, page.extract_text() or ""))
        else:
            text = content.decode("utf-8", errors="replace")
            # Split markdown/text into logical pseudo-pages on `---` or every ~1800 chars
            sections = [s.strip() for s in text.split("\n---\n") if s.strip()]
            if not sections:
                sections = [text]
            for idx, sec in enumerate(sections, start=1):
                pages.append((idx, sec))
        return self.ingest_pages(filename, pages, course=course, chunk_size=chunk_size, overlap=overlap)

    def load_directory(self, directory: Path) -> int:
        """Load all .md, .txt, and .pdf files from a directory."""
        if not directory.exists():
            return 0
        total = 0
        for path in sorted(directory.iterdir()):
            if path.is_file() and path.suffix.lower() in {".md", ".txt", ".pdf"}:
                total += self.ingest_bytes(path.name, path.read_bytes())
        return total

    def _bm25_score(self, query_tokens: list[str], chunk: IndexedChunk) -> float:
        n_docs = len(self.chunks)
        if n_docs == 0 or not query_tokens:
            return 0.0
        dl = len(chunk.tokens)
        score = 0.0
        for tok in query_tokens:
            df = self._doc_freq.get(tok, 0)
            if df == 0:
                continue
            idf = math.log((n_docs - df + 0.5) / (df + 0.5) + 1.0)
            tf = chunk.tf.get(tok, 0)
            if tf == 0:
                continue
            denom = tf + self.bm25_k1 * (1.0 - self.bm25_b + self.bm25_b * (dl / self._avg_dl))
            score += idf * (((tf * (self.bm25_k1 + 1.0)) / denom) + 1.0)
        return score

    def retrieve(
        self,
        query: str,
        *,
        mode: str = "hybrid",
        top_k: int = 3,
        course_filter: str | None = None,
    ) -> list[tuple[IndexedChunk, float]]:
        """Retrieve top_k chunks using bm25, dense, or hybrid RRF."""
        candidates = [
            ch for ch in self.chunks if not course_filter or (ch.course and course_filter.lower() in ch.course.lower())
        ]
        if not candidates:
            return []

        q_tokens = _tokenize(query)
        q_ngrams = _char_ngrams(query)

        bm25_ranked = sorted(
            ((ch, self._bm25_score(q_tokens, ch)) for ch in candidates),
            key=lambda x: x[1],
            reverse=True,
        )
        dense_ranked = sorted(
            ((ch, _cosine(q_ngrams, ch.ngrams)) for ch in candidates),
            key=lambda x: x[1],
            reverse=True,
        )

        if mode == "bm25":
            return [(ch, round(score, 6)) for ch, score in bm25_ranked[:top_k] if score > 0]
        if mode == "dense":
            return [(ch, round(score, 6)) for ch, score in dense_ranked[:top_k] if score > 0]

        rrf_scores: dict[str, float] = {}
        chunk_map: dict[str, IndexedChunk] = {ch.chunk_id: ch for ch in candidates}
        for rank, (ch, score) in enumerate(bm25_ranked, start=1):
            if score > 0:
                rrf_scores[ch.chunk_id] = rrf_scores.get(ch.chunk_id, 0.0) + 1.0 / (self.rrf_k + rank)
        for rank, (ch, score) in enumerate(dense_ranked, start=1):
            if score > 0:
                rrf_scores[ch.chunk_id] = rrf_scores.get(ch.chunk_id, 0.0) + 1.0 / (self.rrf_k + rank)

        fused = sorted(rrf_scores.items(), key=lambda x: x[1], reverse=True)[:top_k]
        return [(chunk_map[cid], round(score, 6)) for cid, score in fused]

    async def _resolve_ollama_model(self, client: httpx.AsyncClient) -> str:
        """Return configured Ollama model if available, otherwise first installed completion model."""
        tags_resp = await client.get(f"{settings.ollama_base_url}/api/tags")
        if tags_resp.status_code != 200:
            return settings.ollama_model
        models = [
            m.get("name", "")
            for m in tags_resp.json().get("models", [])
            if m.get("name") and "embed" not in m.get("name", "").lower()
        ]
        if settings.ollama_model in models or not models:
            return settings.ollama_model
        return models[0]

    async def _synthesize_with_ollama(self, query: str, contexts: list[tuple[IndexedChunk, float]]) -> tuple[str, str]:
        context_block = "\n".join(
            f"[{ch.source} p.{ch.page}] {ch.text}" for ch, _ in contexts
        )
        prompt = (
            "Answer the student's question concisely using ONLY the provided syllabus excerpts. "
            "Cite sources inline like [filename p.N].\n\n"
            f"Excerpts:\n{context_block}\n\nQuestion: {query}\nAnswer:"
        )
        try:
            async with httpx.AsyncClient(timeout=4.0) as client:
                model_name = await self._resolve_ollama_model(client)
                resp = await client.post(
                    f"{settings.ollama_base_url}/api/generate",
                    json={"model": model_name, "prompt": prompt, "stream": False},
                )
                if resp.status_code == 200:
                    text = resp.json().get("response", "").strip()
                    if text:
                        return text, model_name
        except httpx.HTTPError as exc:
            logging.getLogger(__name__).debug("Ollama unavailable, using grounded fallback: %s", exc)

        lead = " ".join(f"[{ch.source} p.{ch.page}] {ch.text}" for ch, _ in contexts[:2])
        return f"Grounded summary from indexed notes: {lead}", "extractive-grounded-fallback"

    async def query(
        self,
        query: str,
        *,
        mode: str = "hybrid",
        top_k: int = 3,
        course_filter: str | None = None,
    ) -> tuple[str, str, float, list[Citation]]:
        t0 = time.perf_counter()
        hits = self.retrieve(query, mode=mode, top_k=top_k, course_filter=course_filter)
        if not hits:
            elapsed = round((time.perf_counter() - t0) * 1000, 2)
            return "No matching syllabus passages found. Try uploading lecture notes first.", "none", elapsed, []

        answer, model_used = await self._synthesize_with_ollama(query, hits)
        citations = [
            Citation(
                source=ch.source,
                page=ch.page,
                snippet=ch.text[:240],
                rrf_score=score,
            )
            for ch, score in hits
        ]
        elapsed = round((time.perf_counter() - t0) * 1000, 2)
        return answer, model_used, elapsed, citations

    def generate_quiz(self, topic: str, count: int = 3) -> list[QuizQuestion]:
        """Generate grounded multiple-choice practice questions from retrieved chunks."""
        hits = self.retrieve(topic, mode="hybrid", top_k=max(count, 3))
        questions: list[QuizQuestion] = []
        for idx, (ch, _) in enumerate(hits[:count]):
            sentences = [s.strip() for s in re.split(r"(?<=[.!?])\s+", ch.text) if len(s.strip()) > 20]
            core = sentences[0] if sentences else ch.text[:160]
            questions.append(
                QuizQuestion(
                    question=f"According to {ch.source} (p.{ch.page}), which statement best describes '{topic}'?",
                    options=[
                        core[:140],
                        f"{topic} disables all local caching and drops metadata provenance.",
                        f"{topic} requires cloud-only GPU clusters with zero fallback.",
                        "None of the above statements are supported by the syllabus.",
                    ],
                    correct_index=0,
                    source=ch.source,
                    page=ch.page,
                )
            )
        return questions


rag_engine = HybridRagEngine()
