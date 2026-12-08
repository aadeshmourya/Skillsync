from datetime import datetime, timezone
from bson import ObjectId
from bson.errors import InvalidId
from fastapi import APIRouter, Depends, HTTPException, status
from pymongo.errors import DuplicateKeyError
from app.database import applications_collection, users_collection
from app.routes.guard import get_current_user_id
from app.schemas.application_schema import TrackApplicationRequest, UpdateStatusRequest
from app.utils.response import standard_response

router = APIRouter(prefix="/tracker", tags=["Application Tracker"])


@router.post("/add")
async def add_application(
    payload: TrackApplicationRequest,
    user_id: str = Depends(get_current_user_id),
):
    """Adds a new job to the user's application tracker with resume attachment."""
    
    # Get user's active resume if none specified
    user = await users_collection.find_one({"_id": ObjectId(user_id)})
    resume_id = getattr(payload, 'resume_id', None) or user.get("active_resume_id")
    
    resume_filename = None
    if resume_id:
        resume = next((r for r in user.get("resumes", []) if r.get("resume_id") == resume_id), None)
        if resume:
            resume_filename = resume.get("filename")

    document = {
        "user_id": user_id,
        "job_id": payload.job_id,
        "resume_id": resume_id,
        "resume_filename": resume_filename,
        "status": payload.status.value,
        "notes": payload.notes,
        "updated_at": datetime.now(timezone.utc),
        "created_at": datetime.now(timezone.utc),
    }

    try:
        result = await applications_collection.insert_one(document)
        return standard_response(
            success=True,
            message="Application added to tracker.",
            data={"inserted_id": str(result.inserted_id)},
        )
    except DuplicateKeyError:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="You are already tracking this job.",
        )


@router.get("/applications")
async def get_user_applications(user_id: str = Depends(get_current_user_id)):
    """Returns all tracked applications for the authenticated user."""
    records = []
    async for record in applications_collection.find({"user_id": user_id}).sort("created_at", -1):
        record["_id"] = str(record["_id"])
        records.append(record)
    return standard_response(
        success=True,
        message=f"Found {len(records)} application(s).",
        data=records,
    )


@router.patch("/update/{application_id}")
async def update_application_status(
    application_id: str,
    payload: UpdateStatusRequest,
    user_id: str = Depends(get_current_user_id),
):
    """Updates the status of a tracked application."""
    try:
        obj_id = ObjectId(application_id)
    except InvalidId:
        raise HTTPException(400, "Invalid application ID format.")

    result = await applications_collection.update_one(
        {"_id": obj_id, "user_id": user_id},
        {
            "$set": {
                "status": payload.status.value,
                "updated_at": datetime.now(timezone.utc),
            }
        },
    )

    if result.matched_count == 0:
        raise HTTPException(404, "Application not found or no permission.")

    return standard_response(
        success=True,
        message=f"Status updated to '{payload.status.value}'.",
    )


@router.delete("/remove/{application_id}")
async def remove_application(
    application_id: str,
    user_id: str = Depends(get_current_user_id),
):
    """Removes a tracked application."""
    try:
        obj_id = ObjectId(application_id)
    except InvalidId:
        raise HTTPException(400, "Invalid application ID format.")

    result = await applications_collection.delete_one({"_id": obj_id, "user_id": user_id})
    if result.deleted_count == 0:
        raise HTTPException(404, "Application not found or no permission.")

    return standard_response(success=True, message="Application removed from tracker.")