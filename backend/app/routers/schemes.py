from __future__ import annotations

from fastapi import APIRouter

from app.schemas import EligibilityResponse, StudentProfileInput
from app.services.schemes_engine import evaluate_eligibility, load_schemes

router = APIRouter(prefix="/api/v1/schemes", tags=["Civic & Scholarship Eligibility"])


@router.get("/")
async def list_all_schemes() -> list[dict]:
    return load_schemes()


@router.post("/eligibility", response_model=EligibilityResponse)
async def check_eligibility(profile: StudentProfileInput) -> EligibilityResponse:
    return evaluate_eligibility(profile)
