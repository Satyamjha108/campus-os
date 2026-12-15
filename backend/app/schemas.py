from __future__ import annotations

from typing import Literal

from pydantic import BaseModel, Field


class CourseOut(BaseModel):
    id: int
    code: str
    name: str
    credits: int
    attended_classes: int
    total_classes: int
    attendance_pct: float
    grade_points: float


class TimetableSlotOut(BaseModel):
    id: int
    day: str
    time_range: str
    course_code: str
    room: str
    instructor: str


class AssignmentCreate(BaseModel):
    course_code: str = Field(..., min_length=2, max_length=24)
    title: str = Field(..., min_length=2, max_length=160)
    due_date: str = Field(..., min_length=4, max_length=32)


class AssignmentOut(BaseModel):
    id: int
    course_code: str
    title: str
    due_date: str
    completed: bool


class ERPDashboardOut(BaseModel):
    student_name: str
    program: str
    semester: int
    overall_attendance_pct: float
    sgpa: float
    courses: list[CourseOut]
    timetable: list[TimetableSlotOut]
    assignments: list[AssignmentOut]


class RagQueryRequest(BaseModel):
    query: str = Field(..., min_length=2, max_length=500)
    mode: Literal["hybrid", "bm25", "dense"] = "hybrid"
    top_k: int = Field(default=3, ge=1, le=10)
    course_filter: str | None = None


class Citation(BaseModel):
    source: str
    page: int
    snippet: str
    rrf_score: float


class RagQueryResponse(BaseModel):
    query: str
    mode: str
    answer: str
    model_used: str
    latency_ms: float
    citations: list[Citation]


class QuizQuestion(BaseModel):
    question: str
    options: list[str]
    correct_index: int
    source: str
    page: int


class QuizResponse(BaseModel):
    topic: str
    questions: list[QuizQuestion]


class OrderItemInput(BaseModel):
    item_id: str
    name: str
    qty: int = Field(ge=1, le=20)
    price_inr: float = Field(gt=0)


class OrderCreate(BaseModel):
    student_name: str = Field(..., min_length=2, max_length=80)
    delivery_point: str = Field(..., min_length=2, max_length=120)
    items: list[OrderItemInput] = Field(..., min_length=1)


class OrderOut(BaseModel):
    id: int
    student_name: str
    delivery_point: str
    items: list[OrderItemInput]
    total_inr: float
    status: str


class PrintJobCreate(BaseModel):
    student_name: str = Field(..., min_length=2, max_length=80)
    filename: str = Field(..., min_length=3, max_length=160)
    pages: int = Field(ge=1, le=500)
    copies: int = Field(default=1, ge=1, le=50)
    color_mode: Literal["bw", "color"] = "bw"
    pickup_hub: str = "Central Library Print Desk"


class PrintJobOut(BaseModel):
    id: int
    student_name: str
    filename: str
    pages: int
    copies: int
    color_mode: str
    pickup_hub: str
    cost_inr: float
    status: str


class StudentProfileInput(BaseModel):
    state: str = Field(..., min_length=2, max_length=60)
    category: Literal["General", "OBC", "SC", "ST", "EWS"]
    family_income_inr: int = Field(..., ge=0, le=50_000_000)
    degree: Literal["B.Tech", "Diploma", "B.Sc", "M.Tech", "All"] = "B.Tech"
    cgpa: float = Field(..., ge=0.0, le=10.0)
    gender: Literal["Male", "Female", "Other"] = "Male"


class SchemeMatch(BaseModel):
    scheme_id: str
    name: str
    provider: str
    benefit: str
    match_score: float
    reasons: list[str]
    required_documents: list[str]
    application_steps: list[str]
    official_portal: str


class EligibilityResponse(BaseModel):
    eligible_count: int
    matched_schemes: list[SchemeMatch]
