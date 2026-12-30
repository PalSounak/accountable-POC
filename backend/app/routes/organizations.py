from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy import func, select

from backend.app.auth import AuthIdentity, require_auth
from backend.app.database import engine, inserted_id
from backend.app.models import contacts, deals, organizations
from backend.app.schemas import OrganizationInput

router = APIRouter(prefix="/api/organizations", tags=["organizations"])
AUTH_DEPENDENCY = Depends(require_auth)


@router.get("")
def list_organizations(search: str = "", sort: str = "name", direction: str = "asc"):
    contact_counts = (
        select(
            contacts.c.organization_id,
            func.count().label("contact_count"),
        )
        .group_by(contacts.c.organization_id)
        .subquery()
    )
    deal_counts = (
        select(
            deals.c.organization_id,
            func.count().label("deal_count"),
        )
        .group_by(deals.c.organization_id)
        .subquery()
    )
    stmt = select(
        organizations,
        func.coalesce(contact_counts.c.contact_count, 0).label("contact_count"),
        func.coalesce(deal_counts.c.deal_count, 0).label("deal_count"),
    ).select_from(
        organizations.outerjoin(
            contact_counts,
            contact_counts.c.organization_id == organizations.c.id,
        ).outerjoin(
            deal_counts,
            deal_counts.c.organization_id == organizations.c.id,
        )
    )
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
        return [dict(row) for row in conn.execute(stmt).mappings().all()]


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
def create_organization(
    payload: OrganizationInput, identity: AuthIdentity = AUTH_DEPENDENCY
):
    from datetime import datetime

    now = datetime.now()
    with engine.begin() as conn:
        values = payload.dict()
        result = conn.execute(
            organizations.insert().values(
                **values,
                created_by_id=identity.id,
                created_by_name=identity.name,
                updated_by_id=identity.id,
                updated_by_name=identity.name,
                created_at=now,
                updated_at=now,
            )
        )
        organization_id = inserted_id(result)
        return dict(
            values,
            id=organization_id,
            created_by_id=identity.id,
            created_by_name=identity.name,
            updated_by_id=identity.id,
            updated_by_name=identity.name,
        )


@router.put("/{organization_id}")
def update_organization(
    organization_id: int,
    payload: OrganizationInput,
    identity: AuthIdentity = AUTH_DEPENDENCY,
):
    from datetime import datetime

    with engine.begin() as conn:
        result = conn.execute(
            organizations.update()
            .where(organizations.c.id == organization_id)
            .values(
                **payload.dict(),
                updated_by_id=identity.id,
                updated_by_name=identity.name,
                updated_at=datetime.now(),
            )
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
