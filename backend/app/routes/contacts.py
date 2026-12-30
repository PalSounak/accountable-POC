from datetime import datetime

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy import func, select

from backend.app.auth import AuthIdentity, require_auth
from backend.app.database import engine, inserted_id
from backend.app.models import activities, contacts, deals, organizations
from backend.app.schemas import ContactInput

router = APIRouter(prefix="/api/contacts", tags=["contacts"])
AUTH_DEPENDENCY = Depends(require_auth)


@router.get("")
def list_contacts(
    search: str = "", status: str = "All", sort: str = "name", direction: str = "asc"
):
    stmt = select(contacts)
    if status != "All":
        stmt = stmt.where(contacts.c.status == status)
    if search:
        pattern = f"%{search.lower()}%"
        stmt = stmt.where(
            func.lower(func.coalesce(contacts.c.name, "")).contains(pattern.lower())
            | func.lower(func.coalesce(contacts.c.email, "")).contains(pattern.lower())
            | func.lower(func.coalesce(contacts.c.phone, "")).contains(pattern.lower())
        )
    sort_column = contacts.c.get(sort, contacts.c.name)
    stmt = stmt.order_by(
        sort_column.asc() if direction == "asc" else sort_column.desc(),
        contacts.c.name.asc(),
    )
    with engine.connect() as conn:
        rows = conn.execute(stmt).mappings().all()
        organization_ids = {
            row["organization_id"] for row in rows if row["organization_id"] is not None
        }
        organization_rows = (
            conn.execute(
                select(organizations).where(organizations.c.id.in_(organization_ids))
            )
            .mappings()
            .all()
            if organization_ids
            else []
        )
        organizations_by_id = {row["id"]: dict(row) for row in organization_rows}
        return [
            {
                **dict(row),
                "organization": organizations_by_id.get(row["organization_id"]),
            }
            for row in rows
        ]


@router.get("/{contact_id}")
def contact_detail(contact_id: int):
    with engine.connect() as conn:
        row = (
            conn.execute(select(contacts).where(contacts.c.id == contact_id))
            .mappings()
            .first()
        )
        if not row:
            raise HTTPException(404, "Contact not found")
        org = None
        if row["organization_id"]:
            org = (
                conn.execute(
                    select(organizations).where(
                        organizations.c.id == row["organization_id"]
                    )
                )
                .mappings()
                .first()
            )
        timeline = (
            conn.execute(
                select(activities)
                .where(activities.c.contact_id == contact_id)
                .order_by(activities.c.happened_at.desc(), activities.c.id.desc())
            )
            .mappings()
            .all()
        )
        linked_deals = (
            conn.execute(select(deals).where(deals.c.main_contact_id == contact_id))
            .mappings()
            .all()
        )
        return {
            **dict(row),
            "organization": dict(org) if org else None,
            "timeline": [dict(r) for r in timeline],
            "deals": [dict(r) for r in linked_deals],
        }


@router.post("", status_code=201)
def create_contact(payload: ContactInput, identity: AuthIdentity = AUTH_DEPENDENCY):
    now = datetime.now()
    with engine.begin() as conn:
        if (
            payload.organization_id
            and not conn.execute(
                select(organizations.c.id).where(
                    organizations.c.id == payload.organization_id
                )
            ).first()
        ):
            raise HTTPException(400, "Organization not found")
        result = conn.execute(
            contacts.insert().values(
                **payload.dict(),
                created_by_id=identity.id,
                created_by_name=identity.name,
                updated_by_id=identity.id,
                updated_by_name=identity.name,
                created_at=now,
                updated_at=now,
            )
        )
        contact_id = inserted_id(result)
    return contact_detail(contact_id)


@router.put("/{contact_id}")
def update_contact(
    contact_id: int,
    payload: ContactInput,
    identity: AuthIdentity = AUTH_DEPENDENCY,
):
    with engine.begin() as conn:
        if (
            payload.organization_id
            and not conn.execute(
                select(organizations.c.id).where(
                    organizations.c.id == payload.organization_id
                )
            ).first()
        ):
            raise HTTPException(400, "Organization not found")
        result = conn.execute(
            contacts.update()
            .where(contacts.c.id == contact_id)
            .values(
                **payload.dict(),
                updated_by_id=identity.id,
                updated_by_name=identity.name,
                updated_at=datetime.now(),
            )
        )
        if result.rowcount == 0:
            raise HTTPException(404, "Contact not found")
    return contact_detail(contact_id)


@router.delete("/{contact_id}")
def delete_contact(contact_id: int):
    with engine.begin() as conn:
        contact_activities = (
            conn.execute(
                select(activities.c.id, activities.c.description).where(
                    activities.c.contact_id == contact_id
                )
            )
            .mappings()
            .all()
        )
        main_deals = (
            conn.execute(
                select(deals.c.id, deals.c.name).where(
                    deals.c.main_contact_id == contact_id
                )
            )
            .mappings()
            .all()
        )
        if contact_activities or main_deals:
            raise HTTPException(
                409,
                detail={
                    "message": "Contact is linked to other records",
                    "activities": [dict(r) for r in contact_activities],
                    "deals": [dict(r) for r in main_deals],
                },
            )
        result = conn.execute(contacts.delete().where(contacts.c.id == contact_id))
        if result.rowcount == 0:
            raise HTTPException(404, "Contact not found")
    return {"deleted": True}
