"""MCP endpoint for Intervu.ai's existing, user-scoped chat lookups."""

import os
from typing import Annotated

from mcp.server import MCPServer
from mcp.server.mcpserver import Context
from mcp.server.mcpserver.exceptions import ToolError
from mcp.server.transport_security import TransportSecuritySettings
from pydantic import Field

from services.auth import AuthenticationError, get_authenticated_user_id
from .tools import (
    search_intervu_help as search_product_help,
    search_user_repositories,
    search_user_resume,
)

mcp = MCPServer(
    "Intervu.ai",
    instructions=(
        "Read-only interview-preparation tools for Intervu.ai. Personal-data tools require "
        "the caller's valid Supabase access token and only return that user's own records."
    ),
)

SearchQuery = Annotated[
    str,
    Field(min_length=2, max_length=250, description="What information to find"),
]


def _user_id_from_context(ctx: Context) -> str:
    headers = ctx.headers or {}
    authorization = next(
        (value for key, value in headers.items() if key.lower() == "authorization"),
        None,
    )
    try:
        return get_authenticated_user_id(authorization)
    except AuthenticationError as exc:
        raise ToolError(str(exc)) from exc


@mcp.tool()
def search_my_resume(query: SearchQuery, ctx: Context) -> str:
    """Look up relevant skills, experience, or projects in the caller's saved resume."""
    return search_user_resume(_user_id_from_context(ctx), query)


@mcp.tool()
def search_my_repository_analyses(query: SearchQuery, ctx: Context) -> str:
    """Look up recent GitHub repository analyses owned by the caller."""
    return search_user_repositories(_user_id_from_context(ctx), query)


@mcp.tool()
def search_intervu_help(query: SearchQuery) -> str:
    """Search verified Intervu.ai guidance about features and website navigation."""
    return search_product_help(query)


_allowed_hosts = [
    item.strip() for item in os.getenv("MCP_ALLOWED_HOSTS", "localhost:*,127.0.0.1:*,[::1]:*").split(",")
    if item.strip()
]
_allowed_origins = [
    item.strip() for item in os.getenv(
        "MCP_ALLOWED_ORIGINS", "http://localhost:*,http://127.0.0.1:*,http://[::1]:*"
    ).split(",") if item.strip()
]

transport_security = TransportSecuritySettings(
    allowed_hosts=_allowed_hosts,
    allowed_origins=_allowed_origins,
)
mcp_app = mcp.streamable_http_app(
    streamable_http_path="/",
    transport_security=transport_security,
)
