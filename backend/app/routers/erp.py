from __future__ import annotations

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.db import get_db
from app.models import Assignment, CourseRecord, TimetableSlot
from app.schemas import (
    AssignmentCreate,
    AssignmentOut,
    CourseOut,
    ERPDashboardOut,
    TimetableSlotOut,
)

router = APIRouter(prefix="/api/v1/erp", tags=["ERP"])


@router.get("/dashboard", response_model=ERPDashboardOut)
async def get_dashboard(db: AsyncSession = Depends(get_db)) -> ERPDashboardOut:
    courses = (await db.execute(select(CourseRecord).order_by(CourseRecord.code))).scalars().all()
    slots = (await db.execute(select(TimetableSlot).order_by(TimetableSlot.id))).scalars().all()
    assignments = (await db.execute(select(Assignment).order_by(Assignment.id))).scalars().all()

    total_attended = sum(c.attended_classes for c in courses)
    total_classes = sum(c.total_classes for c in courses)
    overall_pct = round((total_attended / total_classes) * 100, 1) if total_classes else 0.0

    total_credits = sum(c.credits for c in courses)
    sgpa = round(sum(c.credits * c.grade_points for c in courses) / total_credits, 2) if total_credits else 0.0

    return ERPDashboardOut(
        student_name="Satyam Kumar",
        program="B.Tech Artificial Intelligence & Machine Learning",
        semester=6,
        overall_attendance_pct=overall_pct,
        sgpa=sgpa,
        courses=[
            CourseOut(
                id=c.id,
                code=c.code,
                name=c.name,
                credits=c.credits,
                attended_classes=c.attended_classes,
                total_classes=c.total_classes,
                attendance_pct=round((c.attended_classes / c.total_classes) * 100, 1) if c.total_classes else 0.0,
                grade_points=c.grade_points,
            )
            for c in courses
        ],
        timetable=[
            TimetableSlotOut(
                id=s.id, day=s.day, time_range=s.time_range, course_code=s.course_code, room=s.room, instructor=s.instructor
            )
            for s in slots
        ],
        assignments=[
            AssignmentOut(
                id=a.id, course_code=a.course_code, title=a.title, due_date=a.due_date, completed=a.completed
            )
            for a in assignments
        ],
    )


@router.post("/assignments", response_model=AssignmentOut, status_code=201)
async def create_assignment(payload: AssignmentCreate, db: AsyncSession = Depends(get_db)) -> AssignmentOut:
    row = Assignment(course_code=payload.course_code, title=payload.title, due_date=payload.due_date, completed=False)
    db.add(row)
    await db.commit()
    await db.refresh(row)
    return AssignmentOut(id=row.id, course_code=row.course_code, title=row.title, due_date=row.due_date, completed=row.completed)


@router.patch("/assignments/{assignment_id}/toggle", response_model=AssignmentOut)
async def toggle_assignment(assignment_id: int, db: AsyncSession = Depends(get_db)) -> AssignmentOut:
    row = await db.get(Assignment, assignment_id)
    if row is None:
        raise HTTPException(status_code=404, detail="Assignment not found")
    row.completed = not row.completed
    await db.commit()
    await db.refresh(row)
    return AssignmentOut(id=row.id, course_code=row.course_code, title=row.title, due_date=row.due_date, completed=row.completed)
