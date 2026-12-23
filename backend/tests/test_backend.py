from datetime import datetime

from fastapi.testclient import TestClient
from sqlalchemy import func, select

from backend.app.database import engine
from backend.app.main import app
from backend.app.models import activities, contacts, deals, organizations
from backend.app.services.seed import reset_database

client = TestClient(app)


def test_seed_counts_and_reset():
    reset_database(engine)
    with engine.connect() as conn:
        assert (
            conn.execute(select(func.count()).select_from(organizations)).scalar() == 12
        )
        assert conn.execute(select(func.count()).select_from(contacts)).scalar() == 24
        assert conn.execute(select(func.count()).select_from(deals)).scalar() == 18
        assert conn.execute(select(func.count()).select_from(activities)).scalar() == 40


def test_activity_requires_exactly_one_record():
    reset_database(engine)
    response = client.post(
        "/api/activities",
        json={
            "type": "Call",
            "contact_id": None,
            "deal_id": None,
            "description": "Invalid",
            "happened_at": datetime.now().isoformat(),
        },
    )
    assert response.status_code == 422


def test_delete_organization_lists_linked_records():
    reset_database(engine)
    with engine.connect() as conn:
        organization_id = conn.execute(select(organizations.c.id)).scalar()
    response = client.delete(f"/api/organizations/{organization_id}")
    assert response.status_code == 409
    detail = response.json()["detail"]
    assert detail["contacts"] or detail["deals"]


def test_stage_move_applies_probability_and_entries():
    reset_database(engine)
    with engine.connect() as conn:
        deal_id = conn.execute(
            select(deals.c.id).where(deals.c.stage == "New")
        ).scalar()
    response = client.post(
        f"/api/deals/{deal_id}/move", json={"stage": "Proposal", "position": 0}
    )
    assert response.status_code == 200
    with engine.connect() as conn:
        row = (
            conn.execute(select(deals).where(deals.c.id == deal_id)).mappings().first()
        )
        entry = (
            conn.execute(
                select(activities)
                .where(
                    activities.c.deal_id == deal_id,
                    activities.c.type == "StageChange",
                )
                .order_by(activities.c.id.desc())
            )
            .mappings()
            .first()
        )
    assert row is not None
    assert entry is not None
    assert row["stage"] == "Proposal"
    assert row["probability"] == 50
    assert entry["description"] == "Moved from New to Proposal"


def test_dashboard_live_totals_and_followup_cards():
    reset_database(engine)
    data = client.get("/api/dashboard").json()
    assert data["open_pipeline"]["count"] > 0
    assert data["won_revenue"]["total"] >= 0
    assert len(data["won_revenue"]["months"]) == 12
    assert len(data["funnel"]) == 4
