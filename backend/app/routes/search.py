from fastapi import APIRouter
from sqlalchemy import func, select

from backend.app.database import engine
from backend.app.models import contacts, deals, organizations

router = APIRouter(prefix="/api/search", tags=["search"])


@router.get("")
def global_search(q: str = ""):
    query = q.strip().lower()
    if not query:
        return []
    pattern = f"%{query}%"
    results = []
    with engine.connect() as conn:
        organizations_found = (
            conn.execute(
                select(organizations.c.id, organizations.c.name)
                .where(
                    func.lower(func.coalesce(organizations.c.name, "")).contains(
                        pattern
                    )
                )
                .order_by(organizations.c.name)
            )
            .mappings()
            .all()
        )
        contacts_found = (
            conn.execute(
                select(contacts.c.id, contacts.c.name)
                .where(func.lower(func.coalesce(contacts.c.name, "")).contains(pattern))
                .order_by(contacts.c.name)
            )
            .mappings()
            .all()
        )
        deals_found = (
            conn.execute(
                select(deals.c.id, deals.c.name)
                .where(func.lower(func.coalesce(deals.c.name, "")).contains(pattern))
                .order_by(deals.c.name)
            )
            .mappings()
            .all()
        )
    results.extend(
        {"id": row["id"], "name": row["name"], "kind": "organization"}
        for row in organizations_found
    )
    results.extend(
        {"id": row["id"], "name": row["name"], "kind": "contact"}
        for row in contacts_found
    )
    results.extend(
        {"id": row["id"], "name": row["name"], "kind": "deal"} for row in deals_found
    )
    return results
