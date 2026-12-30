from datetime import date, datetime

from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel
from sqlalchemy import func, select

from backend.app.auth import AuthIdentity, require_auth
from backend.app.database import engine, inserted_id
from backend.app.models import activities, contacts, deals, organizations
from backend.app.schemas import DealInput, Stage
from backend.app.utils.dates import is_late
from backend.app.utils.probability import STAGE_PROBABILITY

router = APIRouter(prefix="/api/deals", tags=["deals"])
AUTH_DEPENDENCY = Depends(require_auth)


class MoveInput(BaseModel):
    stage: Stage
    position: int = 0


def deal_row(row):
    if not row:
        return None
    data = dict(row)
    data["late"] = is_late(data.get("expected_close_date"), date.today(), data["stage"])
    return data


@router.get("")
def list_deals(search: str = "", sort: str = "close", direction: str = "asc"):
    stmt = select(deals)
    if search:
        pattern = f"%{search.lower()}%"
        stmt = stmt.where(func.lower(deals.c.name).contains(pattern.lower()))
    with engine.connect() as conn:
        rows = conn.execute(stmt).mappings().all()
        organization_ids = {row["organization_id"] for row in rows}
        contact_ids = {row["main_contact_id"] for row in rows}
        organization_rows = (
            conn.execute(
                select(organizations).where(organizations.c.id.in_(organization_ids))
            )
            .mappings()
            .all()
            if organization_ids
            else []
        )
        contact_rows = (
            conn.execute(select(contacts).where(contacts.c.id.in_(contact_ids)))
            .mappings()
            .all()
            if contact_ids
            else []
        )
        organizations_by_id = {row["id"]: dict(row) for row in organization_rows}
        contacts_by_id = {row["id"]: dict(row) for row in contact_rows}
        result = []
        for row in rows:
            data = deal_row(row)
            data["organization"] = organizations_by_id.get(row["organization_id"])
            data["main_contact"] = contacts_by_id.get(row["main_contact_id"])
            result.append(data)

        def key(item):
            late = item["late"]
            close = item["expected_close_date"] or date.max
            if sort in (
                "name",
                "stage",
                "value_usd",
                "probability",
                "expected_close_date",
            ):
                value = item.get(sort)
            else:
                value = close
            if sort == "organization":
                value = item["organization"]["name"] if item["organization"] else ""
            if sort == "main_contact":
                value = item["main_contact"]["name"] if item["main_contact"] else ""
            if sort == "close":
                value = close
            return (0 if late else 1, close if sort == "close" else value, item["name"])

        reverse = direction == "desc"
        result.sort(key=key, reverse=reverse)
        return result


@router.get("/{deal_id}")
def deal_detail(deal_id: int):
    with engine.connect() as conn:
        row = (
            conn.execute(select(deals).where(deals.c.id == deal_id)).mappings().first()
        )
        if not row:
            raise HTTPException(404, "Deal not found")
        org = (
            conn.execute(
                select(organizations).where(
                    organizations.c.id == row["organization_id"]
                )
            )
            .mappings()
            .first()
        )
        contact = (
            conn.execute(
                select(contacts).where(contacts.c.id == row["main_contact_id"])
            )
            .mappings()
            .first()
        )
        timeline = (
            conn.execute(
                select(activities)
                .where(activities.c.deal_id == deal_id)
                .order_by(activities.c.happened_at.desc(), activities.c.id.desc())
            )
            .mappings()
            .all()
        )
        data = deal_row(row)
        data["organization"] = dict(org) if org else None
        data["main_contact"] = dict(contact) if contact else None
        data["timeline"] = [dict(r) for r in timeline]
        return data


def validate_relationship(conn, organization_id: int, contact_id: int):
    org = conn.execute(
        select(organizations.c.id).where(organizations.c.id == organization_id)
    ).first()
    if not org:
        raise HTTPException(400, "Organization not found")
    contact = conn.execute(
        select(contacts.c.id).where(
            contacts.c.id == contact_id, contacts.c.organization_id == organization_id
        )
    ).first()
    if not contact:
        raise HTTPException(
            400, "Main contact must belong to the selected organization"
        )


@router.post("", status_code=201)
def create_deal(payload: DealInput, identity: AuthIdentity = AUTH_DEPENDENCY):
    now = datetime.now()
    probability = STAGE_PROBABILITY[payload.stage]
    with engine.begin() as conn:
        validate_relationship(conn, payload.organization_id, payload.main_contact_id)
        values = payload.dict()
        values["probability"] = probability
        max_pos = (
            conn.execute(
                select(func.max(deals.c.position)).where(deals.c.stage == payload.stage)
            ).scalar()
            or 0
        )
        values["position"] = max_pos + 1
        if payload.stage == "Won" and not payload.actual_close_date:
            values["actual_close_date"] = date.today()
        if payload.stage == "Lost" and not payload.actual_close_date:
            values["actual_close_date"] = date.today()
        result = conn.execute(
            deals.insert().values(
                **values,
                created_by_id=identity.id,
                created_by_name=identity.name,
                updated_by_id=identity.id,
                updated_by_name=identity.name,
                created_at=now,
                updated_at=now,
            )
        )
        deal_id = inserted_id(result)
    return deal_detail(deal_id)


@router.put("/{deal_id}")
def update_deal(
    deal_id: int, payload: DealInput, identity: AuthIdentity = AUTH_DEPENDENCY
):
    now = datetime.now()
    with engine.begin() as conn:
        validate_relationship(conn, payload.organization_id, payload.main_contact_id)
        old = (
            conn.execute(select(deals).where(deals.c.id == deal_id)).mappings().first()
        )
        if not old:
            raise HTTPException(404, "Deal not found")
        values = payload.dict()
        if old["stage"] != payload.stage:
            values["probability"] = STAGE_PROBABILITY[payload.stage]
            if payload.stage in ("Won", "Lost"):
                values["actual_close_date"] = payload.actual_close_date or date.today()
            conn.execute(
                activities.insert().values(
                    type="StageChange",
                    deal_id=deal_id,
                    description=f"Moved from {old['stage']} to {payload.stage}",
                    happened_at=now,
                    done=False,
                    created_by_id=identity.id,
                    created_by_name=identity.name,
                    updated_by_id=identity.id,
                    updated_by_name=identity.name,
                    created_at=now,
                    updated_at=now,
                )
            )
        conn.execute(
            deals.update()
            .where(deals.c.id == deal_id)
            .values(
                **values,
                updated_by_id=identity.id,
                updated_by_name=identity.name,
                updated_at=now,
            )
        )
    return deal_detail(deal_id)


@router.post("/{deal_id}/move")
def move_deal(
    deal_id: int, payload: MoveInput, identity: AuthIdentity = AUTH_DEPENDENCY
):
    now = datetime.now()
    with engine.begin() as conn:
        old = (
            conn.execute(select(deals).where(deals.c.id == deal_id)).mappings().first()
        )
        if not old:
            raise HTTPException(404, "Deal not found")
        stage = payload.stage
        stage_deals = (
            conn.execute(
                select(deals.c.id, deals.c.position)
                .where(deals.c.stage == stage)
                .order_by(deals.c.position, deals.c.id)
            )
            .mappings()
            .all()
        )
        positions = [row["position"] for row in stage_deals if row["id"] != deal_id]
        position = max(0, min(payload.position, len(positions)))
        positions.insert(position, old["position"])
        for index, row in enumerate(sorted(stage_deals, key=lambda r: r["position"])):
            pass
        reordered_ids = [r["id"] for r in stage_deals if r["id"] != deal_id]
        reordered_ids.insert(position, deal_id)
        for index, rid in enumerate(reordered_ids):
            conn.execute(
                deals.update()
                .where(deals.c.id == rid)
                .values(
                    position=index,
                    stage=stage,
                    updated_by_id=identity.id,
                    updated_by_name=identity.name,
                    updated_at=now,
                )
            )
        if old["stage"] != stage:
            conn.execute(
                deals.update()
                .where(deals.c.id == deal_id)
                .values(
                    probability=STAGE_PROBABILITY[stage],
                    actual_close_date=(
                        date.today()
                        if stage in ("Won", "Lost")
                        else old["actual_close_date"]
                    ),
                    updated_by_id=identity.id,
                    updated_by_name=identity.name,
                    updated_at=now,
                )
            )
            conn.execute(
                activities.insert().values(
                    type="StageChange",
                    deal_id=deal_id,
                    description=f"Moved from {old['stage']} to {stage}",
                    happened_at=now,
                    done=False,
                    created_by_id=identity.id,
                    created_by_name=identity.name,
                    updated_by_id=identity.id,
                    updated_by_name=identity.name,
                    created_at=now,
                    updated_at=now,
                )
            )
            source_rows = conn.execute(
                select(deals.c.id)
                .where(deals.c.stage == old["stage"])
                .order_by(deals.c.position, deals.c.id)
            ).all()
            for index, source_row in enumerate(source_rows):
                conn.execute(
                    deals.update()
                    .where(deals.c.id == source_row[0])
                    .values(position=index, updated_at=now)
                )
    return deal_detail(deal_id)


@router.delete("/{deal_id}")
def delete_deal(deal_id: int):
    with engine.begin() as conn:
        linked = (
            conn.execute(
                select(activities.c.id, activities.c.description).where(
                    activities.c.deal_id == deal_id
                )
            )
            .mappings()
            .all()
        )
        if linked:
            raise HTTPException(
                409,
                detail={
                    "message": "Deal is linked to activities",
                    "activities": [dict(r) for r in linked],
                },
            )
        result = conn.execute(deals.delete().where(deals.c.id == deal_id))
        if result.rowcount == 0:
            raise HTTPException(404, "Deal not found")
    return {"deleted": True}
