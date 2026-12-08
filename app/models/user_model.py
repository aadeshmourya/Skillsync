from datetime import datetime, timezone
from typing import Optional, List
from pydantic import BaseModel, Field, EmailStr

class ResumeDoc(BaseModel):
    resume_id: str
    filename: str
    text: str
    character_count: int
    uploaded_at: datetime

class UserModel(BaseModel):
    id: Optional[str] = Field(None, alias="_id")
    email: EmailStr
    otp: Optional[str] = None
    otp_expires_at: Optional[datetime] = None
    
    # Multiple Resumes Support
    resumes: List[dict] = Field(default_factory=list)
    active_resume_id: Optional[str] = None
    
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))
    updated_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))

    model_config = {
        "populate_by_name": True,
        "json_schema_extra": {
            "example": {
                "email": "user@example.com",
                "resumes": [],
                "active_resume_id": None
            }
        },
    }