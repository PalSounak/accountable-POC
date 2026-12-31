from typing import Literal

from fastapi import APIRouter, Depends
from pydantic import BaseModel
from sqlalchemy import select

from backend.app.auth import AuthIdentity, require_auth
from backend.app.database import engine
from backend.app.models import user_preferences

router = APIRouter(prefix="/api/preferences", tags=["preferences"])
AUTH_DEPENDENCY = Depends(require_auth)


class PreferencePayload(BaseModel):
    locale: Literal["en-US", "es-ES", "ja-JP"]


@router.get("")
def get_preference(identity: AuthIdentity = AUTH_DEPENDENCY):
    with engine.connect() as conn:
        row = conn.execute(
            select(user_preferences.c.locale).where(
                user_preferences.c.user_id == identity.id
            )
        ).scalar()
    return {"locale": row}


@router.put("")
def put_preference(
    payload: PreferencePayload,
    identity: AuthIdentity = AUTH_DEPENDENCY,
):
    with engine.begin() as conn:
        existing = conn.execute(
            select(user_preferences.c.user_id).where(
                user_preferences.c.user_id == identity.id
            )
        ).scalar()
        values = {"locale": payload.locale}
        if existing:
            conn.execute(
                user_preferences.update()
                .where(user_preferences.c.user_id == identity.id)
                .values(**values)
            )
        else:
            conn.execute(
                user_preferences.insert().values(
                    user_id=identity.id,
                    **values,
                )
            )
    return {"locale": payload.locale}
