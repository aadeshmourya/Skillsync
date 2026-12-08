from datetime import datetime, timezone
from pydantic import BaseModel, Field
from typing import Optional

class ApplicationModel(BaseModel):
    user_id: str = Field(..., description="Stringified user ObjectId")
    job_id: str = Field(..., description="job_id string from the jobs collection")
    
    # Resume Attachment
    resume_id: Optional[str] = None
    resume_filename: Optional[str] = None
    
    status: str = Field(default="Applied", description="Applied | Interviewing | Offer | Rejected")
    ats_match_score: float = Field(0.0, ge=0.0, le=100.0)
    notes: str = ""
    updated_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))

    model_config = {
        "json_schema_extra": {
            "example": {
                "user_id": "65f1a2b3...",
                "job_id": "a3f1c...",
                "resume_id": "67a9b2c...",
                "resume_filename": "John_Doe_Resume_v2.pdf",
                "status": "Interviewing",
                "ats_match_score": 85.5,
            }
        }
    }