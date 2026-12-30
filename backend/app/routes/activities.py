from datetime import datetime

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy import select

from backend.app.auth import AuthIdentity, require_auth
from backend.app.database import engine, inserted_id
from backend.app.models import activities, contacts, deals
from backend.app.schemas import ActivityInput

router = APIRouter(prefix="/api/activities", tags=["activities"])
AUTH_DEPENDENCY = Depends(require_auth)


@router.get("")
def list_activities(contact_id: int | None = None, deal_id: int | None = None):
    stmt = select(activities).order_by(
        activities.c.happened_at.desc(), activities.c.id.desc()
    )
    if contact_id is not None:
        stmt = stmt.where(activities.c.contact_id == contact_id)
    if deal_id is not None:
        stmt = stmt.where(activities.c.deal_id == deal_id)
    with engine.connect() as conn:
        return [dict(r) for r in conn.execute(stmt).mappings().all()]


@router.post("", status_code=201)
def create_activity(payload: ActivityInput, identity: AuthIdentity = AUTH_DEPENDENCY):
    if (payload.contact_id is None) == (payload.deal_id is None):
        raise HTTPException(422, "Activity must relate to exactly one contact or deal")
    now = datetime.now()
    with engine.begin() as conn:
        if (
            payload.contact_id
            and not conn.execute(
                select(contacts.c.id).where(contacts.c.id == payload.contact_id)
            ).first()
        ):
            raise HTTPException(400, "Contact not found")
        if (
            payload.deal_id
            and not conn.execute(
                select(deals.c.id).where(deals.c.id == payload.deal_id)
            ).first()
        ):
            raise HTTPException(400, "Deal not found")
        values = payload.dict()
        result = conn.execute(
            activities.insert().values(
                **values,
                created_by_id=identity.id,
                created_by_name=identity.name,
                updated_by_id=identity.id,
                updated_by_name=identity.name,
                created_at=now,
                updated_at=now,
            )
        )
        return {"id": inserted_id(result), **values}


@router.put("/{activity_id}")
def update_activity(
    activity_id: int,
    payload: ActivityInput,
    identity: AuthIdentity = AUTH_DEPENDENCY,
):
    if (payload.contact_id is None) == (payload.deal_id is None):
        raise HTTPException(422, "Activity must relate to exactly one contact or deal")
    with engine.begin() as conn:
        values = payload.dict()
        result = conn.execute(
            activities.update()
            .where(activities.c.id == activity_id)
            .values(
                **values,
                updated_by_id=identity.id,
                updated_by_name=identity.name,
                updated_at=datetime.now(),
            )
        )
        if result.rowcount == 0:
            raise HTTPException(404, "Activity not found")
    return {"id": activity_id, **payload.dict()}


@router.delete("/{activity_id}")
def delete_activity(activity_id: int):
    with engine.begin() as conn:
        result = conn.execute(activities.delete().where(activities.c.id == activity_id))
        if result.rowcount == 0:
            raise HTTPException(404, "Activity not found")
    return {"deleted": True}
