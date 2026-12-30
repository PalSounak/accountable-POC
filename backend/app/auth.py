import os
from atexit import register
from dataclasses import dataclass

import httpx
from fastapi import Header, HTTPException

supabase_auth_client = httpx.Client(timeout=5.0)
register(supabase_auth_client.close)


@dataclass(frozen=True)
class AuthIdentity:
    id: str
    name: str
    email: str


def test_auth_enabled() -> bool:
    return bool(
        os.getenv("ACCOUNTABLE_TEST_DATABASE")
        or os.getenv("ACCOUNTABLE_AUTH_MODE") == "test"
    )


def supabase_auth_enabled() -> bool:
    return bool(
        not test_auth_enabled()
        and os.getenv("SUPABASE_URL")
        and os.getenv("SUPABASE_PUBLISHABLE_KEY")
    )


def get_auth_config() -> dict[str, object]:
    if test_auth_enabled():
        return {
            "mode": "test",
            "users": [
                {
                    "id": "alex-rivera",
                    "name": "Alex Rivera",
                    "email": "alex@example.com",
                },
                {
                    "id": "jordan-kim",
                    "name": "Jordan Kim",
                    "email": "jordan@example.com",
                },
            ],
        }
    if not supabase_auth_enabled():
        raise HTTPException(
            503,
            "Supabase authentication is not configured. Set SUPABASE_URL and "
            "SUPABASE_PUBLISHABLE_KEY, then restart the app.",
        )
    return {
        "mode": "supabase",
        "url": os.getenv("SUPABASE_URL"),
        "publishable_key": os.getenv("SUPABASE_PUBLISHABLE_KEY"),
    }


def require_auth(
    authorization: str | None = Header(default=None),
) -> AuthIdentity:
    if test_auth_enabled():
        if not authorization:
            raise HTTPException(401, "Authentication required")
        scheme, _, credentials = authorization.partition(" ")
        if scheme.lower() != "bearer" or not credentials.startswith("test:"):
            raise HTTPException(401, "Authentication required")
        parts = credentials.split(":", 2)
        if len(parts) != 3:
            raise HTTPException(401, "Authentication required")
        _, user_id, name = parts
        return AuthIdentity(
            id=user_id,
            name=name,
            email=f"{user_id}@example.com",
        )

    if not supabase_auth_enabled():
        raise HTTPException(503, "Authentication is not configured")
    if not authorization:
        raise HTTPException(401, "Authentication required")
    scheme, _, token = authorization.partition(" ")
    if scheme.lower() != "bearer" or not token:
        raise HTTPException(401, "Authentication required")
    try:
        response = supabase_auth_client.get(
            f"{os.environ['SUPABASE_URL'].rstrip('/')}/auth/v1/user",
            headers={
                "Authorization": f"Bearer {token}",
                "apikey": os.environ["SUPABASE_PUBLISHABLE_KEY"],
            },
        )
    except httpx.HTTPError as error:
        raise HTTPException(503, "Could not verify authentication") from error
    if response.status_code != 200:
        raise HTTPException(401, "Invalid or expired authentication")
    user = response.json()
    metadata = user.get("user_metadata") or {}
    name = (
        metadata.get("full_name")
        or metadata.get("name")
        or user.get("email")
        or "Accountable user"
    )
    return AuthIdentity(
        id=str(user["id"]),
        name=str(name),
        email=str(user.get("email") or ""),
    )
