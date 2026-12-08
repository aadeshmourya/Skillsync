from typing import Optional
from pydantic_settings import BaseSettings


class Settings(BaseSettings):
    MONGO_URI: str
    JWT_SECRET: str
    DB_NAME: str = "skillsync"
    JWT_ALGORITHM: str = "HS256"
    JWT_EXPIRE_DAYS: int = 7
    UPLOAD_DIR: str = "uploads"
    SCRAPER_INTERVAL_HOURS: int = 6
    GMAIL_USER: str = ""
    GMAIL_APP_PASSWORD: str = ""
    RESEND_API_KEY: Optional[str] = None
    RESEND_FROM_EMAIL: str = "SkillSync <onboarding@resend.dev>"
    BREVO_API_KEY: Optional[str] = None
    FRONTEND_URL: str = "http://localhost:5173"
    ALLOWED_ORIGINS: str = "http://localhost:5173"
    ALLOW_LOCALHOST_CORS: bool = True

    @property
    def cors_origins(self) -> list[str]:
        origins = [o.strip().rstrip("/") for o in self.ALLOWED_ORIGINS.split(",") if o.strip()]
        frontend = self.FRONTEND_URL.strip().rstrip("/")
        if frontend and frontend not in origins:
            origins.append(frontend)
        return origins

    class Config:
        env_file = ".env"


settings = Settings()