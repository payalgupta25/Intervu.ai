"""Authentication helpers shared by the HTTP API and MCP tools."""

from config import supabase


class AuthenticationError(ValueError):
    """Raised when a Supabase access token is missing or invalid."""


def get_authenticated_user_id(authorization: str | None) -> str:
    if not authorization or not authorization.lower().startswith("bearer "):
        raise AuthenticationError("Authentication required")

    try:
        user = supabase.auth.get_user(authorization[7:].strip()).user
    except Exception as exc:
        raise AuthenticationError("Invalid or expired session") from exc

    if not user:
        raise AuthenticationError("Invalid or expired session")
    return str(user.id)
