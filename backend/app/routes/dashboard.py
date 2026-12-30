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
        relevant_followups = [
            row
            for row in followups
            if row["follow_up_date"] <= today + timedelta(days=30)
        ]
        record_rows = [*recent, *relevant_followups]
        deal_ids = {row["deal_id"] for row in record_rows if row["deal_id"]}
        contact_ids = {row["contact_id"] for row in record_rows if row["contact_id"]}
        deal_names = (
            {
                row["id"]: row["name"]
                for row in conn.execute(
                    select(deals.c.id, deals.c.name).where(deals.c.id.in_(deal_ids))
                ).mappings()
            }
            if deal_ids
            else {}
        )
        contact_names = (
            {
                row["id"]: row["name"]
                for row in conn.execute(
                    select(contacts.c.id, contacts.c.name).where(
                        contacts.c.id.in_(contact_ids)
                    )
                ).mappings()
            }
            if contact_ids
            else {}
        )

        def activity_record_name(row):
            if row["deal_id"]:
                return deal_names.get(row["deal_id"])
            return contact_names.get(row["contact_id"])

        recent_items = [
            {
                **dict(row),
                "record_name": activity_record_name(row),
                "record_type": "deal" if row["deal_id"] else "contact",
            }
            for row in recent
        ]
        upcoming = []
        overdue = []
        for row in relevant_followups:
            follow = row["follow_up_date"]
            record_type = "deal" if row["deal_id"] else "contact"
            item = {
                **dict(row),
                "record_name": activity_record_name(row),
                "record_type": record_type,
            }
            if follow < today:
                overdue.append(item)
            else:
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
