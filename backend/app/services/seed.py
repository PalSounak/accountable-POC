from datetime import date, datetime, timedelta

from sqlalchemy import delete, select
from sqlalchemy.engine import Engine

from backend.app.database import engine, inserted_id
from backend.app.models import activities, contacts, deals, metadata, organizations

ORG_NAMES = [
    ("Northwind Labs", "northwindlabs.com", "Technology"),
    ("Harbor & Finch", "harborfinch.com", "Retail"),
    ("Atlas Manufacturing", "atlasmanufacturing.com", "Manufacturing"),
    ("Summit Health", "summithealth.example", "Healthcare"),
    ("Cedar Capital", "cedarcapital.com", "Financial Services"),
    ("Greenfield Foods", "greenfieldfoods.com", "Food & Beverage"),
    ("Blue Peak Media", "bluepeakmedia.com", "Media"),
    ("Metro Transit", "metrotransit.example", "Transportation"),
    ("Oak & Ivy Design", "oakivy.design", "Design"),
    ("Redwood Energy", "redwoodenergy.com", "Energy"),
    ("Brightline Education", "brightline.edu", "Education"),
    ("Silver Lake Software", "silverlake.software", "Technology"),
]

STAGES = ["New", "Qualified", "Proposal", "Negotiation", "Won", "Lost"]
PROBABILITY = {
    "New": 10,
    "Qualified": 25,
    "Proposal": 50,
    "Negotiation": 75,
    "Won": 100,
    "Lost": 0,
}


def reset_database(db_engine: Engine = engine) -> None:
    metadata.create_all(db_engine)
    now = datetime.now()
    today = date.today()
    with db_engine.begin() as conn:
        for table in (activities, deals, contacts, organizations):
            conn.execute(delete(table))

        org_ids = []
        for i, (name, website, industry) in enumerate(ORG_NAMES, 1):
            result = conn.execute(
                organizations.insert().values(
                    name=name,
                    website=website,
                    industry=industry,
                    notes=f"Active {industry.lower()} account.",
                    created_by_id="accountable",
                    created_by_name="Accountable",
                    updated_by_id="accountable",
                    updated_by_name="Accountable",
                    created_at=now,
                    updated_at=now,
                )
            )
            org_ids.append(inserted_id(result))

        first_names = [
            "Ava",
            "Ben",
            "Chloe",
            "Daniel",
            "Elena",
            "Felix",
            "Grace",
            "Henry",
            "Iris",
            "Jack",
            "Kira",
            "Leo",
            "Maya",
            "Noah",
            "Olivia",
            "Peter",
            "Quinn",
            "Ravi",
            "Sara",
            "Theo",
            "Uma",
            "Victor",
            "Wendy",
            "Xavier",
        ]
        contact_ids = []
        statuses = ["Lead", "Qualified", "Customer", "Lead", "Customer"]
        for i, name in enumerate(first_names):
            org_id = org_ids[i % len(org_ids)]
            status = statuses[i % len(statuses)]
            result = conn.execute(
                contacts.insert().values(
                    name=f"{name} {['Morgan', 'Lee', 'Patel', 'Chen', 'Wilson', 'Kim', 'Adams'][i % 7]}",
                    email=f"{name.lower()}@example.com",
                    phone=f"555-{100 + i:03d}-{1000 + i:04d}",
                    job_title=[
                        "Operations Director",
                        "Sales Manager",
                        "Founder",
                        "Procurement Lead",
                        "VP of Sales",
                    ][i % 5],
                    organization_id=org_id,
                    status=status,
                    created_by_id="accountable",
                    created_by_name="Accountable",
                    updated_by_id="accountable",
                    updated_by_name="Accountable",
                    created_at=now,
                    updated_at=now,
                )
            )
            contact_ids.append((inserted_id(result), org_id))

        deal_names = [
            "Annual platform renewal",
            "Data warehouse expansion",
            "Fleet management pilot",
            "Health portal rollout",
            "Brand campaign",
            "Supply chain optimization",
            "Learning suite",
            "Transit analytics",
            "Energy efficiency audit",
            "Regional expansion",
            "Customer success package",
            "Compliance review",
            "Website redesign",
            "Mobile field service",
            "Security assessment",
            "Product strategy",
            "Support consolidation",
            "Executive advisory",
        ]
        for i, name in enumerate(deal_names):
            stage = STAGES[i % len(STAGES)]
            org_index = i % len(org_ids)
            contact_id = next(
                cid for cid, oid in contact_ids if oid == org_ids[org_index]
            )
            if stage in ("Won", "Lost"):
                close = today.replace(day=1) - timedelta(days=(i % 12) * 30)
                expected = None
                actual = close
            else:
                offset = -20 if i % 7 == 0 else 5 + i * 2
                close = today + timedelta(days=offset)
                expected = close
                actual = None
            value = 75000 + i * 12500
            conn.execute(
                deals.insert().values(
                    name=name,
                    organization_id=org_ids[org_index],
                    main_contact_id=contact_id,
                    stage=stage,
                    value_usd=value,
                    probability=PROBABILITY[stage],
                    expected_close_date=expected,
                    actual_close_date=actual,
                    position=i % 5,
                    created_by_id="accountable",
                    created_by_name="Accountable",
                    updated_by_id="accountable",
                    updated_by_name="Accountable",
                    created_at=now,
                    updated_at=now,
                )
            )

        all_deal_ids = [row[0] for row in conn.execute(select(deals.c.id)).all()]
        for i in range(40):
            if i % 4 == 0:
                contact_id = contact_ids[i % len(contact_ids)][0]
                deal_id = None
            else:
                contact_id = None
                deal_id = all_deal_ids[i % len(all_deal_ids)]
            happened = datetime.combine(
                today - timedelta(days=i % 20), datetime.min.time()
            ) + timedelta(hours=i % 8)
            if i % 10 == 0:
                follow = today - timedelta(days=3)
            elif i % 9 == 0:
                follow = today
            elif i % 8 == 0:
                follow = today + timedelta(days=12)
            elif i % 7 == 0:
                follow = today + timedelta(days=40)
            else:
                follow = None
            conn.execute(
                activities.insert().values(
                    type=["Note", "Call", "Email"][i % 3],
                    contact_id=contact_id,
                    deal_id=deal_id,
                    description=[
                        "Checked in about next steps",
                        "Discussed requirements and timeline",
                        "Sent proposal and implementation overview",
                        "Confirmed stakeholders and budget",
                    ][i % 4],
                    happened_at=happened,
                    follow_up_date=follow,
                    done=(i % 11 == 0),
                    created_by_id="accountable",
                    created_by_name="Accountable",
                    updated_by_id="accountable",
                    updated_by_name="Accountable",
                    created_at=happened,
                    updated_at=happened,
                )
            )
