from pydantic import BaseModel, Field
from typing import Optional
from enum import Enum

class ApplicationStatus(str, Enum):
    applied = "Applied"
    interviewing = "Interviewing"
    offer = "Offer"
    rejected = "Rejected"

class TrackApplicationRequest(BaseModel):
    job_id: str
    resume_id: Optional[str] = None
    status: Optional[ApplicationStatus] = ApplicationStatus.applied
    notes: Optional[str] = ""

class UpdateStatusRequest(BaseModel):
    status: ApplicationStatus = Field(..., description="Applied | Interviewing | Offer | Rejected")