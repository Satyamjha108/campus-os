# Unit 1: Hybrid RAG & Reciprocal Rank Fusion (RRF)

Retrieval-Augmented Generation (RAG) grounds Large Language Models in external verifiable documents instead of relying purely on parametric memory.

## Why Hybrid Retrieval?
Dense vector embeddings capture semantic similarity (e.g., "scholarship financial aid" matches "tuition fee waiver"), whereas BM25Plus excels at exact lexical tokens such as course codes (`CS301`), acronyms (`RRF`, `ADWIN`), and error codes.

---

## Reciprocal Rank Fusion Formula
Reciprocal Rank Fusion (RRF) merges ranked lists without requiring score calibration:
`RRF(d) = sum(1 / (k + rank_i(d)))` where `k = 60` by default.

## Grounded Citations
Every generated answer must return exact source filename, page number, and quoted snippet so hallucinations are eliminated.
