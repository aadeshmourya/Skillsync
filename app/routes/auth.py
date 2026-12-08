from datetime import datetime, timezone
from fastapi import APIRouter, HTTPException, status
from app.database import users_collection
from app.schemas.auth_schema import OTPRequestSchema, OTPVerifySchema, AuthResponseSchema
from app.services.otp_service import OTPService
from app.services.email_service import send_otp_email
from app.utils.jwt_handler import create_access_token
from app.utils.response import standard_response

router = APIRouter(prefix="/auth", tags=["Authentication"])


@router.post("/request-otp")
async def request_otp(payload: OTPRequestSchema):
    """
    Generates a 6-digit OTP and emails it to the user via Resend.
    Creates the user document if this is their first login.
    """
    email = payload.email.lower().strip()
    otp = OTPService.generate_otp()

    try:
        # Ensure user document exists; only set created_at on first insert
        await users_collection.update_one(
            {"email": email},
            {
                "$setOnInsert": {
                    "created_at": datetime.now(timezone.utc),
                    "resume_text": None,
                },
            },
            upsert=True,
        )
        # Save OTP with proper 5-minute expiry
        await OTPService.save_otp(email, otp)

        # Send OTP via email
        sent = await send_otp_email(email, otp)

        if not sent:
            # Fall back to console log if email fails
            print(f"\n🔑 [OTP FALLBACK] {email} → {otp}\n")

        return standard_response(
            success=True,
            message="OTP sent to your email address.",
        )
    except Exception as e:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Failed to generate OTP: {str(e)}",
        )


@router.post("/verify-otp", response_model=AuthResponseSchema)
async def verify_otp(payload: OTPVerifySchema):
    """
    Validates the OTP. On success, returns a signed JWT for all protected routes.
    """
    email = payload.email.lower().strip()

    is_valid = await OTPService.verify_otp(email, payload.otp.strip())
    if not is_valid:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid or expired OTP.",
        )

    user = await users_collection.find_one({"email": email})
    user_id = str(user["_id"])
    token = create_access_token({"email": email, "user_id": user_id})

    return {
        "token": token,
        "token_type": "bearer",
        "user": {"id": user_id, "email": email},
    }