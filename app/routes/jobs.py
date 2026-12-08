from fastapi import APIRouter, Depends, Query
from app.database import jobs_collection
from app.routes.guard import get_current_user_id
from app.utils.response import standard_response

router = APIRouter(prefix="/jobs", tags=["Jobs"])


@router.get("/")
async def get_jobs(
    user_id: str = Depends(get_current_user_id),
    skip: int = Query(0, ge=0, description="Number of records to skip"),
    limit: int = Query(20, ge=1, le=100, description="Max records to return"),
):
    """
    Returns scraped job listings sorted newest-first.
    Supports pagination via skip/limit query params.
    """
    jobs_list = []
    cursor = jobs_collection.find().sort("scraped_at", -1).skip(skip).limit(limit)

    async for job in cursor:
        job["_id"] = str(job["_id"])
        jobs_list.append(job)

    total = await jobs_collection.count_documents({})

    return standard_response(
        success=True,
        message=f"Returned {len(jobs_list)} job(s).",
        data=jobs_list,
        meta={"total": total, "skip": skip, "limit": limit},
    )
