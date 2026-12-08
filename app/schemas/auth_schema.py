from pydantic import BaseModel, EmailStr, Field


class OTPRequestSchema(BaseModel):
    email: EmailStr


class OTPVerifySchema(BaseModel):
    email: EmailStr
    otp: str = Field(..., min_length=6, max_length=6, pattern=r"^\d{6}$")


class AuthResponseSchema(BaseModel):
    token: str
    token_type: str = "bearer"
    user: dict
