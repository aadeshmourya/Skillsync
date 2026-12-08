from typing import Any, Optional


def standard_response(
    success: bool,
    message: str,
    data: Optional[Any] = None,
    meta: Optional[dict] = None,
) -> dict:
    """Wraps all API responses in a consistent envelope."""
    body: dict = {"success": success, "message": message}
    if data is not None:
        body["data"] = data
    if meta is not None:
        body["meta"] = meta
    return body
