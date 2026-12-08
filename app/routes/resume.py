import asyncio
import hashlib
import os
import re
from datetime import datetime, timezone
from typing import Optional
from bson import ObjectId
from fastapi import APIRouter, UploadFile, File, Depends, HTTPException, Query
from app.config import settings
from app.database import users_collection, jobs_collection
from app.routes.guard import get_current_user_id
from app.schemas.resume_schema import CustomJDScoreRequest
from app.services.parser import extract_resume_text
from app.services.ai_matcher import analyze_resume_against_jd, rank_jobs_for_resume
from app.utils.response import standard_response

router = APIRouter(prefix="/resume", tags=["Resume"])
ALLOWED_EXTENSIONS = {".pdf", ".docx"}
os.makedirs(settings.UPLOAD_DIR, exist_ok=True)


@router.post("/upload")
async def upload_resume(
    file: UploadFile = File(...),
    user_id: str = Depends(get_current_user_id),
):
    ext = os.path.splitext(file.filename)[1].lower()
    if ext not in ALLOWED_EXTENSIONS:
        raise HTTPException(400, "Only .pdf and .docx files are accepted.")

    safe_filename = f"{user_id}_{file.filename}"
    file_path = os.path.join(settings.UPLOAD_DIR, safe_filename)

    try:
        content = await file.read()
        with open(file_path, "wb") as f:
            f.write(content)

        extracted_text = extract_resume_text(file_path)
        if not extracted_text:
            raise HTTPException(422, "Could not extract text from file.")

        resume_doc = {
            "resume_id": str(ObjectId()),
            "filename": file.filename,
            "text": extracted_text,
            "text_preview": extracted_text[:500],
            "character_count": len(extracted_text),
            "uploaded_at": datetime.now(timezone.utc),
        }

        await users_collection.update_one(
            {"_id": ObjectId(user_id)},
            {
                "$push": {"resumes": resume_doc},
                "$set": {
                    "active_resume_id": resume_doc["resume_id"],
                    "updated_at": datetime.now(timezone.utc),
                },
            },
        )

        return standard_response(
            success=True,
            message="Resume uploaded successfully.",
            data=resume_doc,
        )

    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(500, f"Resume processing failed: {str(e)}")


@router.get("/all")
async def get_all_resumes(user_id: str = Depends(get_current_user_id)):
    """Returns all uploaded resumes for the user with the active one flagged."""
    user = await users_collection.find_one({"_id": ObjectId(user_id)})
    if not user:
        raise HTTPException(404, "User not found.")

    resumes = user.get("resumes", [])
    active_id = user.get("active_resume_id")

    # Flag which one is active, strip the full text to keep response light
    result = []
    for r in resumes:
        result.append({
            "resume_id": r["resume_id"],
            "filename": r["filename"],
            "character_count": r.get("character_count", 0),
            "uploaded_at": r.get("uploaded_at"),
            "is_active": r["resume_id"] == active_id,
        })

    return standard_response(
        success=True,
        message=f"Found {len(result)} resume(s).",
        data=result,
    )


@router.patch("/set-active/{resume_id}")
async def set_active_resume(
    resume_id: str,
    user_id: str = Depends(get_current_user_id),
):
    """Sets a specific resume as the active one for ATS scoring."""
    user = await users_collection.find_one({"_id": ObjectId(user_id)})
    if not user:
        raise HTTPException(404, "User not found.")

    # Verify the resume belongs to this user
    exists = any(r["resume_id"] == resume_id for r in user.get("resumes", []))
    if not exists:
        raise HTTPException(404, "Resume not found.")

    await users_collection.update_one(
        {"_id": ObjectId(user_id)},
        {"$set": {"active_resume_id": resume_id, "updated_at": datetime.now(timezone.utc)}},
    )

    return standard_response(success=True, message="Active resume updated.")


@router.get("/current")
async def get_current_resume(user_id: str = Depends(get_current_user_id)):
    user = await users_collection.find_one({"_id": ObjectId(user_id)})
    if not user or not user.get("active_resume_id"):
        return standard_response(success=False, message="No active resume found.")

    active = next(
        (r for r in user.get("resumes", []) if r["resume_id"] == user["active_resume_id"]),
        None,
    )
    return standard_response(success=True, message="Current resume retrieved.", data=active)


async def _get_active_resume_or_400(user_id: str) -> dict:
    """Fetches the authenticated user's active resume or raises HTTP 400."""
    user = await users_collection.find_one({"_id": ObjectId(user_id)})
    if not user or not user.get("active_resume_id"):
        raise HTTPException(400, "No active resume found. Please upload a resume.")

    active_resume = next(
        (r for r in user.get("resumes", []) if r["resume_id"] == user["active_resume_id"]),
        None,
    )
    if not active_resume:
        raise HTTPException(400, "Active resume not found.")
    return active_resume


@router.get("/recommendations")
async def get_recommended_jobs(
    category: Optional[str] = Query(default=None, description="Optional category filter"),
    limit: int = Query(default=12, ge=1, le=50),
    user_id: str = Depends(get_current_user_id),
):
    """Auto-ranks recent jobs by semantic ATS score against the user's active resume."""
    active_resume = await _get_active_resume_or_400(user_id)

    query = {}
    if category and category.strip() and category.strip().lower() != "all":
        escaped = re.escape(category.strip())
        query = {
            "$or": [
                {"title": {"$regex": escaped, "$options": "i"}},
                {"description": {"$regex": escaped, "$options": "i"}},
            ]
        }

    jobs = []
    cursor = jobs_collection.find(query).sort("scraped_at", -1).limit(150)
    async for job in cursor:
        jobs.append(job)

    ranked = await asyncio.to_thread(rank_jobs_for_resume, active_resume["text"], jobs, limit)
    return standard_response(
        success=True,
        message=f"Ranked top {len(ranked)} job match(es).",
        data=ranked,
    )


@router.post("/score-custom")
async def score_custom_job(
    payload: CustomJDScoreRequest,
    user_id: str = Depends(get_current_user_id),
):
    """Scores the active resume against any externally pasted job description."""
    active_resume = await _get_active_resume_or_400(user_id)

    title = payload.job_title.strip() or "Custom Role"
    company = payload.company.strip() or "External Posting"
    description = payload.job_description.strip()
    job_url = payload.job_url.strip() if payload.job_url else None

    analysis = await asyncio.to_thread(analyze_resume_against_jd, active_resume["text"], description)

    raw_id = f"{title.lower()}::{company.lower()}::{description[:200].lower()}"
    job_id = hashlib.md5(raw_id.encode()).hexdigest()

    if payload.save_to_jobs:
        await jobs_collection.update_one(
            {"job_id": job_id},
            {
                "$setOnInsert": {
                    "job_id": job_id,
                    "title": title,
                    "company": company,
                    "description": description[:3000],
                    "location": "External",
                    "url": job_url,
                    "source": "External Paste",
                    "scraped_at": datetime.now(timezone.utc),
                }
            },
            upsert=True,
        )

    return standard_response(
        success=True,
        message="Custom ATS match score calculated.",
        data={
            "job_id": job_id if payload.save_to_jobs else None,
            "job_title": title,
            "company": company,
            "url": job_url,
            "ats_score": analysis["score"],
            "feedback": analysis["feedback"],
            "matched_skills": analysis["matched_skills"],
            "missing_skills": analysis["missing_skills"],
        },
    )


@router.get("/score/{job_id}")
async def get_ats_score(job_id: str, user_id: str = Depends(get_current_user_id)):
    active_resume = await _get_active_resume_or_400(user_id)

    job = await jobs_collection.find_one({"job_id": job_id})
    if not job:
        raise HTTPException(404, "Job not found.")

    analysis = await asyncio.to_thread(analyze_resume_against_jd, active_resume["text"], job["description"])

    return standard_response(
        success=True,
        message="ATS match score calculated.",
        data={
            "job_id": job_id,
            "job_title": job["title"],
            "company": job.get("company", "Unknown"),
            "ats_score": analysis["score"],
            "feedback": analysis["feedback"],
            "matched_skills": analysis["matched_skills"],
            "missing_skills": analysis["missing_skills"],
            "location": job.get("location"),
            "url": job.get("url"),
        },
    )