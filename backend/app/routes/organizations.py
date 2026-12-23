from fastapi import APIRouter, HTTPException
from sqlalchemy import func, select

from backend.app.database import engine, inserted_id
from backend.app.models import contacts, deals, organizations
from backend.app.schemas import OrganizationInput

router = APIRouter(prefix="/api/organizations", tags=["organizations"])


@router.get("")
def list_organizations(search: str = "", sort: str = "name", direction: str = "asc"):
    stmt = select(organizations)
    if search:
        pattern = f"%{search.lower()}%"
        stmt = stmt.where(
            func.lower(func.coalesce(organizations.c.name, "")).contains(
                pattern.lower()
            )
            | func.lower(func.coalesce(organizations.c.website, "")).contains(
                pattern.lower()
            )
            | func.lower(func.coalesce(organizations.c.industry, "")).contains(
                pattern.lower()
            )
        )
    sort_column = organizations.c.get(sort, organizations.c.name)
    stmt = stmt.order_by(
        sort_column.asc() if direction == "asc" else sort_column.desc(),
        organizations.c.name.asc(),
    )
    with engine.connect() as conn:
        rows = conn.execute(stmt).mappings().all()
        result = []
        for row in rows:
            oid = row["id"]
            cc = conn.execute(
                select(func.count())
                .select_from(contacts)
                .where(contacts.c.organization_id == oid)
            ).scalar()
            dc = conn.execute(
                select(func.count())
                .select_from(deals)
                .where(deals.c.organization_id == oid)
            ).scalar()
            result.append({**dict(row), "contact_count": cc, "deal_count": dc})
        return result


@router.get("/{organization_id}")
def organization_detail(organization_id: int):
    with engine.connect() as conn:
        row = (
            conn.execute(
                select(organizations).where(organizations.c.id == organization_id)
            )
            .mappings()
            .first()
        )
        if not row:
            raise HTTPException(404, "Organization not found")
        linked_contacts = (
            conn.execute(
                select(contacts)
                .where(contacts.c.organization_id == organization_id)
                .order_by(contacts.c.name)
            )
            .mappings()
            .all()
        )
        linked_deals = (
            conn.execute(
                select(deals)
                .where(deals.c.organization_id == organization_id)
                .order_by(deals.c.name)
            )
            .mappings()
            .all()
        )
        return {
            **dict(row),
            "contacts": [dict(r) for r in linked_contacts],
            "deals": [dict(r) for r in linked_deals],
        }


@router.post("", status_code=201)
def create_organization(payload: OrganizationInput):
    from datetime import datetime

    now = datetime.now()
    with engine.begin() as conn:
        values = payload.dict()
        result = conn.execute(
            organizations.insert().values(**values, created_at=now, updated_at=now)
        )
        return dict(values, id=inserted_id(result))


@router.put("/{organization_id}")
def update_organization(organization_id: int, payload: OrganizationInput):
    from datetime import datetime

    with engine.begin() as conn:
        result = conn.execute(
            organizations.update()
            .where(organizations.c.id == organization_id)
            .values(**payload.dict(), updated_at=datetime.now())
        )
        if result.rowcount == 0:
            raise HTTPException(404, "Organization not found")
    return organization_detail(organization_id)


@router.delete("/{organization_id}")
def delete_organization(organization_id: int):
    with engine.begin() as conn:
        linked_contacts = (
            conn.execute(
                select(contacts.c.id, contacts.c.name).where(
                    contacts.c.organization_id == organization_id
                )
            )
            .mappings()
            .all()
        )
        linked_deals = (
            conn.execute(
                select(deals.c.id, deals.c.name).where(
                    deals.c.organization_id == organization_id
                )
            )
            .mappings()
            .all()
        )
        if linked_contacts or linked_deals:
            raise HTTPException(
                409,
                detail={
                    "message": "Organization is linked to other records",
                    "contacts": [dict(r) for r in linked_contacts],
                    "deals": [dict(r) for r in linked_deals],
                },
            )
        result = conn.execute(
            organizations.delete().where(organizations.c.id == organization_id)
        )
        if result.rowcount == 0:
            raise HTTPException(404, "Organization not found")
    return {"deleted": True}
