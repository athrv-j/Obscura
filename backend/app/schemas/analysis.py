"""Pydantic schemas for Phase 3 AI Brief Analysis structured outputs."""

from datetime import datetime
from typing import Literal
from uuid import UUID

from pydantic import BaseModel, Field

FindingClassification = Literal["CONFIRMED", "UNCLEAR", "MISSING", "INFERRED"]
QuestionPriority = Literal["critical", "important", "optional"]
BriefItemStatus = Literal["To be confirmed", "Confirmed", "Unclear"]


class AnalysisFinding(BaseModel):
    title: str = Field(..., min_length=2, max_length=200)
    category: str = Field(..., min_length=2, max_length=80)
    explanation: str = Field(..., min_length=2, max_length=2000)
    source_quote: str | None = Field(default=None, max_length=1000)
    classification: FindingClassification
    clarification_question: str = Field(default="", max_length=1000)
    # AI estimate only — never presented as statistical certainty
    confidence_estimate: float = Field(default=0.5, ge=0.0, le=1.0)


class AmbiguityFlag(BaseModel):
    phrase: str = Field(..., min_length=1, max_length=200)
    reason: str = Field(..., min_length=2, max_length=1000)
    suggested_clarification: str = Field(default="", max_length=1000)


class ClarificationQuestion(BaseModel):
    priority: QuestionPriority
    category: str = Field(..., min_length=2, max_length=80)
    question: str = Field(..., min_length=4, max_length=1000)
    rationale: str = Field(default="", max_length=1000)


class GeneratedBriefItem(BaseModel):
    id: str = Field(..., min_length=1, max_length=120)
    text: str = Field(..., min_length=1, max_length=2000)
    status: BriefItemStatus = "To be confirmed"


class GeneratedBriefSection(BaseModel):
    id: str = Field(..., min_length=1, max_length=80)
    title: str = Field(..., min_length=1, max_length=120)
    description: str = Field(default="", max_length=400)
    items: list[GeneratedBriefItem] = Field(default_factory=list)


class StructuredAnalysisPayload(BaseModel):
    """Strict JSON schema that every LLM provider response must validate against."""

    summary: str = Field(..., min_length=4, max_length=2000)
    findings: list[AnalysisFinding] = Field(default_factory=list)
    ambiguities: list[AmbiguityFlag] = Field(default_factory=list)
    questions: list[ClarificationQuestion] = Field(default_factory=list)
    generated_brief: list[GeneratedBriefSection] = Field(default_factory=list)


class AnalyzeBriefRequest(BaseModel):
    original_brief: str = Field(..., min_length=15, max_length=50000)


class BriefAnalysisRecord(BaseModel):
    id: UUID | None = None
    project_id: UUID
    original_brief: str
    provider: str
    model: str
    summary: str
    findings: list[AnalysisFinding]
    ambiguities: list[AmbiguityFlag]
    questions: list[ClarificationQuestion]
    generated_brief: list[GeneratedBriefSection]
    created_at: datetime | None = None
    persisted: bool = True
    persistence_note: str | None = None
