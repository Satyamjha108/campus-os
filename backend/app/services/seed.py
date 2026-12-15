from __future__ import annotations

import json

from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.models import Assignment, CampusOrder, CourseRecord, PrintJob, TimetableSlot


async def seed_demo_data(db: AsyncSession) -> None:
    """Populate initial campus ERP, commerce, and print-queue records if empty."""
    existing = await db.execute(select(CourseRecord).limit(1))
    if existing.scalar_one_or_none() is not None:
        return

    courses = [
        CourseRecord(code="AI301", name="Applied NLP & Hybrid RAG", credits=4, attended_classes=34, total_classes=38, grade_points=9.5),
        CourseRecord(code="CS302", name="Operating Systems & Concurrency", credits=4, attended_classes=30, total_classes=36, grade_points=9.0),
        CourseRecord(code="ML305", name="Edge Vision & Quantized Inference", credits=3, attended_classes=26, total_classes=28, grade_points=9.2),
        CourseRecord(code="SE308", name="Distributed Systems & MLOps", credits=3, attended_classes=24, total_classes=30, grade_points=8.8),
    ]
    slots = [
        TimetableSlot(day="Mon", time_range="09:30 - 10:30", course_code="AI301", room="SOET-204", instructor="Dr. A. Deshmukh"),
        TimetableSlot(day="Mon", time_range="11:00 - 12:00", course_code="CS302", room="SOET-108", instructor="Prof. R. Kulkarni"),
        TimetableSlot(day="Tue", time_range="10:00 - 11:30", course_code="ML305", room="AI-Lab-2", instructor="Dr. P. Patil"),
        TimetableSlot(day="Wed", time_range="14:00 - 15:30", course_code="SE308", room="SOET-301", instructor="Prof. S. Joshi"),
    ]
    assignments = [
        Assignment(course_code="AI301", title="Implement RRF Hybrid Retriever + Page Citations", due_date="2026-12-20", completed=False),
        Assignment(course_code="ML305", title="Benchmark FP32 vs INT8 ONNX Latency", due_date="2026-12-22", completed=False),
        Assignment(course_code="CS302", title="Deadlock Avoidance Banker's Algorithm Lab", due_date="2026-12-18", completed=True),
    ]
    orders = [
        CampusOrder(
            student_name="Satyam Kumar",
            delivery_point="Hostel Block B · Room 312",
            items_json=json.dumps([{"item_id": "c1", "name": "Cold Coffee + Paneer Wrap", "qty": 1, "price_inr": 110}]),
            total_inr=110.0,
            status="out_for_delivery",
        )
    ]
    print_jobs = [
        PrintJob(
            student_name="Satyam Kumar",
            filename="AI301_Hybrid_RAG_Lab_Record.pdf",
            pages=18,
            copies=1,
            color_mode="bw",
            pickup_hub="Central Library Print Desk",
            cost_inr=36.0,
            status="ready_for_pickup",
        )
    ]
    db.add_all([*courses, *slots, *assignments, *orders, *print_jobs])
    await db.commit()
