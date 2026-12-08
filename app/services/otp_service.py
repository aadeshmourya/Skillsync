import secrets
from datetime import datetime, timedelta, timezone
from app.database import users_collection


class OTPService:

    @staticmethod
    def generate_otp() -> str:
        """Generates a cryptographically secure 6-digit OTP."""
        return str(secrets.randbelow(900000) + 100000)

    @staticmethod
    async def save_otp(email: str, otp: str) -> None:
        """
        Persists the OTP with a 5-minute expiry window.
        Upserts so it works for both new and returning users.
        """
        expiry = datetime.now(timezone.utc) + timedelta(minutes=5)
        await users_collection.update_one(
            {"email": email.lower().strip()},
            {
                "$set": {
                    "otp": otp,
                    "otp_expires_at": expiry,
                    "updated_at": datetime.now(timezone.utc),
                }
            },
            upsert=True,
        )

    @staticmethod
    async def verify_otp(email: str, input_otp: str) -> bool:
        """
        Validates OTP against the stored value and expiry.
        Deletes the OTP on success to prevent reuse.
        """
        user = await users_collection.find_one({"email": email.lower().strip()})

        if not user or "otp" not in user or "otp_expires_at" not in user:
            return False

        expiry: datetime = user["otp_expires_at"]
        if expiry.tzinfo is None:
            expiry = expiry.replace(tzinfo=timezone.utc)

        if user["otp"] != input_otp or datetime.now(timezone.utc) > expiry:
            return False

        # Consume OTP immediately — prevents replay attacks
        await users_collection.update_one(
            {"email": email.lower().strip()},
            {"$unset": {"otp": "", "otp_expires_at": ""}},
        )
        return True
