from __future__ import annotations


async def test_health_and_erp_dashboard(client):
    health = await client.get("/health")
    assert health.status_code == 200
    assert health.json()["status"] == "ok"

    dash = await client.get("/api/v1/erp/dashboard")
    assert dash.status_code == 200
    data = dash.json()
    assert data["overall_attendance_pct"] > 0
    assert len(data["courses"]) >= 4

    created = await client.post(
        "/api/v1/erp/assignments",
        json={"course_code": "AI301", "title": "Verify Hybrid RAG", "due_date": "2026-12-28"},
    )
    assert created.status_code == 201
    aid = created.json()["id"]
    toggled = await client.patch(f"/api/v1/erp/assignments/{aid}/toggle")
    assert toggled.status_code == 200
    assert toggled.json()["completed"] is True


async def test_rag_ingest_query_and_quiz(client):
    res = await client.post(
        "/api/v1/rag/ingest",
        files={"file": ("campus_guide.md", b"CampusOS supports Hybrid RRF retrieval on Apple Silicon.", "text/markdown")},
        data={"course": "AI301"},
    )
    assert res.status_code == 200
    assert res.json()["chunks_added"] >= 1

    q = await client.post("/api/v1/rag/query", json={"query": "Reciprocal Rank Fusion", "mode": "hybrid", "top_k": 2})
    assert q.status_code == 200
    payload = q.json()
    assert len(payload["citations"]) >= 1
    assert payload["citations"][0]["page"] >= 1

    quiz = await client.get("/api/v1/rag/quiz", params={"topic": "Reciprocal Rank Fusion", "count": 2})
    assert quiz.status_code == 200
    assert len(quiz.json()["questions"]) >= 1


async def test_commerce_orders_and_print_jobs(client):
    order = await client.post(
        "/api/v1/commerce/orders",
        json={
            "student_name": "Satyam",
            "delivery_point": "Hostel A-101",
            "items": [{"item_id": "c1", "name": "Cold Coffee", "qty": 2, "price_inr": 60}],
        },
    )
    assert order.status_code == 201
    oid = order.json()["id"]
    assert order.json()["total_inr"] == 120.0

    adv = await client.patch(f"/api/v1/commerce/orders/{oid}/advance")
    assert adv.status_code == 200
    assert adv.json()["status"] == "preparing"

    pjob = await client.post(
        "/api/v1/commerce/print-jobs",
        json={"student_name": "Satyam", "filename": "notes.pdf", "pages": 10, "copies": 2, "color_mode": "bw"},
    )
    assert pjob.status_code == 201
    assert pjob.json()["cost_inr"] == 40.0


async def test_scholarship_eligibility_validation_and_matching(client):
    resp = await client.post(
        "/api/v1/schemes/eligibility",
        json={
            "state": "Maharashtra",
            "category": "EWS",
            "family_income_inr": 320000,
            "degree": "B.Tech",
            "cgpa": 8.6,
            "gender": "Female",
        },
    )
    assert resp.status_code == 200
    body = resp.json()
    assert body["eligible_count"] >= 2
    ids = {s["scheme_id"] for s in body["matched_schemes"]}
    assert "aicte-pragati" in ids
    assert "mahadbt-ebcs" in ids

    bad = await client.post(
        "/api/v1/schemes/eligibility",
        json={"state": "Maharashtra", "category": "General", "family_income_inr": -10, "cgpa": 11.0},
    )
    assert bad.status_code == 422
