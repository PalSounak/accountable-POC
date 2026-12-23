from datetime import date, timedelta

from fastapi import APIRouter
from sqlalchemy import select

from backend.app.database import engine
from backend.app.models import activities, contacts, deals

router = APIRouter(prefix="/api/dashboard", tags=["dashboard"])


@router.get("")
def dashboard():
    today = date.today()
    months = []
    cursor = today.replace(day=1)
    for offset in range(-11, 1):
        year = cursor.year
        month = cursor.month - 1 + offset
        year += month // 12
        month = month % 12 + 1
        first = date(year, month, 1)
        if month == 12:
            next_month = date(year + 1, 1, 1)
        else:
            next_month = date(year, month + 1, 1)
        months.append(
            {
                "key": first.isoformat(),
                "label": first.strftime("%b"),
                "start": first,
                "end": next_month,
            }
        )

    with engine.connect() as conn:
        all_deals = (
            conn.execute(select(deals).order_by(deals.c.position)).mappings().all()
        )
        open_deals = [dict(r) for r in all_deals if r["stage"] not in ("Won", "Lost")]
        open_value = sum(r["value_usd"] for r in open_deals)
        open_expected = sum(
            round(r["value_usd"] * r["probability"] / 100) for r in open_deals
        )

        funnel = []
        for stage in ("New", "Qualified", "Proposal", "Negotiation"):
            stage_deals = [r for r in open_deals if r["stage"] == stage]
            value = sum(r["value_usd"] for r in stage_deals)
            expected = sum(
                round(r["value_usd"] * r["probability"] / 100) for r in stage_deals
            )
            funnel.append(
                {
                    "stage": stage,
                    "value": value,
                    "expected": expected,
                    "count": len(stage_deals),
                }
            )

        monthly = []
        won_count = 0
        lost_count = 0
        total_won = 0
        for month in months:
            won = [
                r
                for r in all_deals
                if r["stage"] == "Won"
                and r["actual_close_date"]
                and month["start"] <= r["actual_close_date"] < month["end"]
            ]
            lost = [
                r
                for r in all_deals
                if r["stage"] == "Lost"
                and r["actual_close_date"]
                and month["start"] <= r["actual_close_date"] < month["end"]
            ]
            won_value = sum(r["value_usd"] for r in won)
            monthly.append(
                {
                    "month": month["label"],
                    "key": month["key"],
                    "won": won_value,
                    "won_count": len(won),
                    "lost_count": len(lost),
                }
            )
            won_count += len(won)
            lost_count += len(lost)
            total_won += won_value

        recent = (
            conn.execute(
                select(activities)
                .order_by(activities.c.happened_at.desc(), activities.c.id.desc())
                .limit(5)
            )
            .mappings()
            .all()
        )
        recent_items = []
        for row in recent:
            data = dict(row)
            record_name = None
            record_type = "deal" if row["deal_id"] else "contact"
            record_id = row["deal_id"] or row["contact_id"]
            if record_id:
                table = deals if row["deal_id"] else contacts
                record = conn.execute(
                    select(table.c.name).where(table.c.id == record_id)
                ).scalar()
                record_name = record
            data["record_name"] = record_name
            data["record_type"] = record_type
            recent_items.append(data)

        upcoming = []
        overdue = []
        followups = (
            conn.execute(
                select(activities)
                .where(
                    activities.c.done == False,
                    activities.c.follow_up_date.is_not(None),
                )
                .order_by(activities.c.follow_up_date, activities.c.id)
            )
            .mappings()
            .all()
        )
        for row in followups:
            follow = row["follow_up_date"]
            if follow > today + timedelta(days=30):
                continue
            record_type = "deal" if row["deal_id"] else "contact"
            record_id = row["deal_id"] or row["contact_id"]
            table = deals if row["deal_id"] else contacts
            record_name = conn.execute(
                select(table.c.name).where(table.c.id == record_id)
            ).scalar()
            item = {**dict(row), "record_name": record_name, "record_type": record_type}
            if follow < today:
                overdue.append(item)
            elif follow <= today + timedelta(days=30):
                upcoming.append(item)

    return {
        "won_revenue": {"months": monthly, "total": total_won},
        "closed_deals": {
            "months": monthly,
            "won_count": won_count,
            "lost_count": lost_count,
        },
        "open_pipeline": {
            "count": len(open_deals),
            "value": open_value,
            "expected": open_expected,
        },
        "funnel": funnel,
        "recent_activity": recent_items,
        "upcoming": upcoming,
        "overdue": overdue,
    }
