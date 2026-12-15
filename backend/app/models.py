from __future__ import annotations

from datetime import UTC, datetime

from sqlalchemy import Boolean, DateTime, Float, Integer, String, Text
from sqlalchemy.orm import Mapped, mapped_column

from app.db import Base


def _utcnow() -> datetime:
    return datetime.now(UTC)


class CourseRecord(Base):
    __tablename__ = "courses"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    code: Mapped[str] = mapped_column(String(24), unique=True, index=True)
    name: Mapped[str] = mapped_column(String(120))
    credits: Mapped[int] = mapped_column(Integer, default=4)
    attended_classes: Mapped[int] = mapped_column(Integer, default=0)
    total_classes: Mapped[int] = mapped_column(Integer, default=0)
    grade_points: Mapped[float] = mapped_column(Float, default=9.0)


class TimetableSlot(Base):
    __tablename__ = "timetable_slots"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    day: Mapped[str] = mapped_column(String(16), index=True)
    time_range: Mapped[str] = mapped_column(String(32))
    course_code: Mapped[str] = mapped_column(String(24))
    room: Mapped[str] = mapped_column(String(32))
    instructor: Mapped[str] = mapped_column(String(80))


class Assignment(Base):
    __tablename__ = "assignments"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    course_code: Mapped[str] = mapped_column(String(24), index=True)
    title: Mapped[str] = mapped_column(String(160))
    due_date: Mapped[str] = mapped_column(String(32))
    completed: Mapped[bool] = mapped_column(Boolean, default=False)


class CampusOrder(Base):
    __tablename__ = "campus_orders"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    student_name: Mapped[str] = mapped_column(String(80))
    delivery_point: Mapped[str] = mapped_column(String(120))
    items_json: Mapped[str] = mapped_column(Text)
    total_inr: Mapped[float] = mapped_column(Float)
    status: Mapped[str] = mapped_column(String(32), default="placed")
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=_utcnow)


class PrintJob(Base):
    __tablename__ = "print_jobs"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    student_name: Mapped[str] = mapped_column(String(80))
    filename: Mapped[str] = mapped_column(String(160))
    pages: Mapped[int] = mapped_column(Integer, default=1)
    copies: Mapped[int] = mapped_column(Integer, default=1)
    color_mode: Mapped[str] = mapped_column(String(16), default="bw")
    pickup_hub: Mapped[str] = mapped_column(String(80), default="Central Library Print Desk")
    cost_inr: Mapped[float] = mapped_column(Float)
    status: Mapped[str] = mapped_column(String(32), default="queued")
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=_utcnow)
