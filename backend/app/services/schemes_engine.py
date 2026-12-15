from __future__ import annotations

import json
from pathlib import Path

from app.schemas import EligibilityResponse, SchemeMatch, StudentProfileInput

_SCHEMES_PATH = Path(__file__).resolve().parents[2] / "data" / "schemes" / "indian_scholarships.json"


def load_schemes() -> list[dict]:
    if not _SCHEMES_PATH.exists():
        return []
    return json.loads(_SCHEMES_PATH.read_text(encoding="utf-8"))


def evaluate_eligibility(profile: StudentProfileInput) -> EligibilityResponse:
    """Match a student profile against curated Indian scholarship & civic schemes."""
    schemes = load_schemes()
    matches: list[SchemeMatch] = []

    for s in schemes:
        states = [st.lower() for st in s.get("states", [])]
        if "all" not in states and profile.state.strip().lower() not in states:
            continue
        if profile.category not in s.get("categories", []):
            continue
        if profile.family_income_inr > s.get("max_income_inr", 0):
            continue
        if profile.cgpa < s.get("min_cgpa", 0.0):
            continue
        degrees = s.get("degrees", [])
        if "All" not in degrees and profile.degree != "All" and profile.degree not in degrees:
            continue
        if profile.gender not in s.get("genders", []):
            continue

        reasons = [
            f"State eligible ({profile.state})",
            f"Category eligible ({profile.category})",
            f"Family income INR {profile.family_income_inr:,} <= INR {s['max_income_inr']:,}",
            f"CGPA {profile.cgpa:.2f} >= {s['min_cgpa']:.1f}",
        ]
        headroom = 1.0 - (profile.family_income_inr / max(1, s["max_income_inr"])) * 0.2
        matches.append(
            SchemeMatch(
                scheme_id=s["scheme_id"],
                name=s["name"],
                provider=s["provider"],
                benefit=s["benefit"],
                match_score=round(min(0.99, max(0.75, headroom)), 2),
                reasons=reasons,
                required_documents=s["required_documents"],
                application_steps=s["application_steps"],
                official_portal=s["official_portal"],
            )
        )

    matches.sort(key=lambda m: m.match_score, reverse=True)
    return EligibilityResponse(eligible_count=len(matches), matched_schemes=matches)
