import sys
from motor.motor_asyncio import AsyncIOMotorClient
from app.config import settings

client = AsyncIOMotorClient(settings.MONGO_URI)
db = client[settings.DB_NAME]

users_collection = db["users"]
jobs_collection = db["jobs"]
applications_collection = db["applications"]


async def configure_database_indexes() -> None:
    """
    Creates performance indexes and unique constraints on startup.
    Safe to run repeatedly — MongoDB ignores already-existing indexes.
    """
    try:
        await users_collection.create_index("email", unique=True)
        await jobs_collection.create_index("job_id", unique=True)
        await jobs_collection.create_index("scraped_at")
        await applications_collection.create_index(
            [("user_id", 1), ("job_id", 1)],
            unique=True
        )
        print("✅ [DB] Indexes configured successfully.")
    except Exception as e:
        print(f"⚠️  [DB] Index setup warning: {e}")


def get_database():
    """FastAPI dependency injection helper — returns the active DB instance."""
    return db
