from fastapi import Header, HTTPException, status
from app.utils.jwt_handler import decode_access_token


async def get_current_user_id(
    authorization: str = Header(..., description="Bearer <JWT_TOKEN>")
) -> str:
    """
    Route dependency that validates the Authorization header and returns the user_id.
    Raises HTTP 401 if the token is missing, malformed, or expired.
    """
    scheme, _, token = authorization.partition(" ")

    if scheme.lower() != "bearer" or not token:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Authorization header must be: Bearer <token>",
        )

    payload = decode_access_token(token)

    user_id = payload.get("user_id")
    if not user_id:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Token payload is missing user identity.",
        )

    return user_id
