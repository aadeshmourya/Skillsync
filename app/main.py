from contextlib import asynccontextmanager
from datetime import datetime, timedelta, timezone
from fastapi import FastAPI, status
from fastapi.middleware.cors import CORSMiddleware
from apscheduler.schedulers.asyncio import AsyncIOScheduler

from app.config import settings
from app.database import configure_database_indexes, client
from app.services.scraper import run_automated_job_scraper_pipeline
from app.services.notification_service import notify_users_of_new_jobs
from app.routes import auth, resume, jobs, tracker


scheduler = AsyncIOScheduler()


async def scrape_and_notify():
    """
    Runs the scraper and — if new jobs were found — emails all users
    with their top ATS-matched listings.
    """
    new_jobs = await run_automated_job_scraper_pipeline()
    if new_jobs:
        await notify_users_of_new_jobs(new_jobs)


@asynccontextmanager
async def lifespan(app: FastAPI):
    print("\n🏁 [STARTUP] Booting SkillSync AI Backend...")

    try:
        await client.admin.command("ping")
        print("🚀 [DB] Connected to MongoDB Atlas.")
        await configure_database_indexes()
    except Exception as e:
        print(f"❌ [CRITICAL] Database startup failed: {e}")

    # Delay first scrape slightly so Uvicorn opens the port & passes health checks fast
    scheduler.add_job(
        scrape_and_notify,
        "date",
        run_date=datetime.now(timezone.utc) + timedelta(seconds=30),
        id="initial_scrape_and_notify",
    )
    scheduler.add_job(
        scrape_and_notify,
        "interval",
        hours=settings.SCRAPER_INTERVAL_HOURS,
        id="scrape_and_notify"
    )
    scheduler.start()
    print(f"⏰ [SCHEDULER] Initial scrape in 30s, then every {settings.SCRAPER_INTERVAL_HOURS}h.")

    yield

    scheduler.shutdown(wait=False)
    client.close()
    print("\n🛑 [SHUTDOWN] Connections closed cleanly.")


app = FastAPI(
    title="SkillSync AI Engine",
    description="Backend for automated job scraping, resume parsing, ATS scoring, and application tracking.",
    version="1.0.0",
    lifespan=lifespan,
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.cors_origins,
    allow_origin_regex=(
        r"^http://(localhost|127\.0\.0\.1)(:\d+)?$"
        if settings.ALLOW_LOCALHOST_CORS
        else None
    ),
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(auth.router)
app.include_router(resume.router)
app.include_router(jobs.router)
app.include_router(tracker.router)


@app.api_route("/", methods=["GET", "HEAD"], status_code=status.HTTP_200_OK, tags=["Health"])
async def health_check():
    return {
        "service": "SkillSync AI Engine",
        "status": "operational",
        "docs": "/docs",
    }