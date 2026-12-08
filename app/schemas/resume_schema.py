from typing import Optional
from pydantic import BaseModel, Field


class ResumeParseResponseSchema(BaseModel):
    filename: str
    status: str = "Parsed Successfully"
    text_preview: str
    character_count: int


class CustomJDScoreRequest(BaseModel):
    job_title: str = Field(default="Custom Role", max_length=160)
    company: str = Field(default="External Posting", max_length=120)
    job_url: Optional[str] = Field(default=None, max_length=500)
    job_description: str = Field(..., min_length=20, max_length=15000)
    save_to_jobs: bool = False
