from datetime import datetime, timezone
from typing import Optional
from pydantic import BaseModel, Field


class JobModel(BaseModel):
    id: Optional[str] = Field(None, alias="_id")
    job_id: str = Field(..., description="MD5 hash of title+company — prevents duplicate inserts")
    title: str
    company: str
    description: str
    location: Optional[str] = "Remote"
    url: Optional[str] = None
    source: str = "Scraper Feed"
    scraped_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))

    model_config = {
        "populate_by_name": True,
        "json_schema_extra": {
            "example": {
                "job_id": "a3f1c...",
                "title": "Backend Developer (FastAPI)",
                "company": "Tech Solutions Inc",
                "description": "Looking for a Python engineer with MongoDB experience.",
                "location": "Remote, India",
            }
        },
    }
