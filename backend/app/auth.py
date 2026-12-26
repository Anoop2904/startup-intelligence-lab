from typing import Annotated

import httpx
from fastapi import Depends, Header, HTTPException, status
from sqlalchemy import text
from sqlalchemy.orm import Session

from .config import settings
from .db import get_db


def _unauthorized() -> HTTPException:
    return HTTPException(
        status_code=status.HTTP_401_UNAUTHORIZED,
        detail="A valid Startup Intelligence Lab sign-in is required.",
        headers={"WWW-Authenticate": "Bearer"},
    )


async def require_member(
    authorization: Annotated[str | None, Header()] = None,
    db: Session = Depends(get_db),
) -> dict:
    if not settings.supabase_url or not settings.supabase_publishable_key:
        raise HTTPException(status_code=503, detail="Supabase authentication is not configured on the API.")

    if not authorization or not authorization.lower().startswith("bearer "):
        raise _unauthorized()

    token = authorization.split(" ", 1)[1].strip()
    if not token:
        raise _unauthorized()

    try:
        async with httpx.AsyncClient(timeout=8.0) as client:
            response = await client.get(
                f"{settings.supabase_url.rstrip('/')}/auth/v1/user",
                headers={
                    "apikey": settings.supabase_publishable_key,
                    "Authorization": f"Bearer {token}",
                },
            )
        if response.status_code != 200:
            raise _unauthorized()
        user = response.json()
        email = user.get("email")
        if not email:
            raise _unauthorized()
    except httpx.HTTPError:
        raise HTTPException(status_code=503, detail="Supabase authentication service is temporarily unavailable.")

    member = db.execute(
        text("""
            select email, role
            from public.app_members
            where lower(email) = lower(:email) and is_active = true
            limit 1
        """),
        {"email": email},
    ).mappings().first()

    if not member:
        raise HTTPException(status_code=403, detail="This account has not been granted access to Startup Intelligence Lab.")

    return {"email": member["email"], "role": member["role"], "user_id": user.get("id")}


async def require_admin(member: dict = Depends(require_member)) -> dict:
    if member["role"] != "admin":
        raise HTTPException(status_code=403, detail="Administrator access is required.")
    return member
