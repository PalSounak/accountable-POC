from datetime import datetime

from fastapi.testclient import TestClient
from sqlalchemy import event, func, select

from backend.app import auth as auth_module
from backend.app.database import (
    create_database_engine,
    database_engine_options,
    engine,
    set_sqlite_pragmas,
)
from backend.app.main import app
from backend.app.models import activities, contacts, deals, organizations
from backend.app.services.seed import reset_database

client = TestClient(
    app,
    headers={"Authorization": "Bearer test:alex-rivera:Alex Rivera"},
)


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


def test_contact_create_returns_detail_after_commit():
    reset_database(engine)
    with engine.connect() as conn:
        organization_id = conn.execute(select(organizations.c.id)).scalar()

    response = client.post(
        "/api/contacts",
        json={
            "name": "New Contact",
            "email": None,
            "phone": None,
            "job_title": None,
            "organization_id": organization_id,
            "status": "Lead",
        },
    )

    assert response.status_code == 201
    assert response.json()["name"] == "New Contact"
    assert response.json()["organization"]["id"] == organization_id


def test_deal_create_returns_detail_after_commit():
    reset_database(engine)
    with engine.connect() as conn:
        deal = conn.execute(
            select(deals.c.organization_id, deals.c.main_contact_id)
        ).first()
        assert deal is not None
        organization_id, main_contact_id = deal

    response = client.post(
        "/api/deals",
        json={
            "name": "New Deal",
            "organization_id": organization_id,
            "main_contact_id": main_contact_id,
            "stage": "New",
            "value_usd": 1000,
            "probability": 25,
        },
    )

    assert response.status_code == 201
    assert response.json()["name"] == "New Deal"
    assert response.json()["organization"]["id"] == organization_id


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


def test_list_endpoints_batch_related_queries():
    reset_database(engine)
    select_statements = []

    def count_selects(_conn, _cursor, statement, _parameters, _context, _executemany):
        if statement.lstrip().upper().startswith("SELECT"):
            select_statements.append(statement)

    endpoints = (
        ("/api/organizations", 1),
        ("/api/contacts", 2),
        ("/api/deals", 3),
        ("/api/dashboard", 5),
    )
    event.listen(engine, "before_cursor_execute", count_selects)
    try:
        for path, maximum_queries in endpoints:
            select_statements.clear()
            response = client.get(path)
            assert response.status_code == 200
            assert len(select_statements) <= maximum_queries
    finally:
        event.remove(engine, "before_cursor_execute", count_selects)


def test_attribution_and_global_search():
    reset_database(engine)
    response = client.post(
        "/api/organizations",
        json={
            "name": "Mixed Case Search Co",
            "website": None,
            "industry": "Technology",
            "notes": None,
        },
    )
    assert response.status_code == 201
    created = response.json()
    assert created["created_by_name"] == "Alex Rivera"

    response = client.put(
        f"/api/organizations/{created['id']}",
        json={
            "name": "Mixed Case Search Co",
            "website": None,
            "industry": "Technology",
            "notes": "Updated",
        },
    )
    assert response.status_code == 200
    assert response.json()["updated_by_name"] == "Alex Rivera"

    search = client.get("/api/search?q=search co")
    assert search.status_code == 200
    assert any(
        row["name"] == "Mixed Case Search Co" and row["kind"] == "organization"
        for row in search.json()
    )


def test_protected_route_requires_authorization_in_test_mode():
    unauthenticated = TestClient(app)
    assert unauthenticated.get("/api/organizations").status_code == 401


def test_supabase_auth_reuses_http_client(monkeypatch):
    class AuthResponse:
        status_code = 200

        @staticmethod
        def json():
            return {"id": "user-id", "email": "user@example.com"}

    class AuthClient:
        def __init__(self):
            self.calls = 0

        def get(self, url, headers):
            self.calls += 1
            assert url == "https://project.supabase.co/auth/v1/user"
            assert headers == {
                "Authorization": "Bearer access-token",
                "apikey": "publishable-key",
            }
            return AuthResponse()

    client_stub = AuthClient()
    monkeypatch.setattr(auth_module, "test_auth_enabled", lambda: False)
    monkeypatch.setattr(auth_module, "supabase_auth_client", client_stub)
    monkeypatch.setenv("SUPABASE_URL", "https://project.supabase.co")
    monkeypatch.setenv("SUPABASE_PUBLISHABLE_KEY", "publishable-key")

    identity = auth_module.require_auth("Bearer access-token")

    assert client_stub.calls == 1
    assert identity.id == "user-id"


def test_auth_config_requires_supabase_outside_test_mode(monkeypatch):
    monkeypatch.delenv("ACCOUNTABLE_TEST_DATABASE", raising=False)
    monkeypatch.delenv("ACCOUNTABLE_AUTH_MODE", raising=False)
    monkeypatch.delenv("SUPABASE_URL", raising=False)
    monkeypatch.delenv("SUPABASE_PUBLISHABLE_KEY", raising=False)

    response = client.get("/api/auth/config")

    assert response.status_code == 503
    assert "Supabase authentication is not configured" in response.json()["detail"]


def test_postgres_urls_use_pg8000_and_translate_supabase_sslmode():
    postgres_url, connect_args = database_engine_options(
        "postgresql+psycopg://user:password@localhost/accountable"
        "?sslmode=require&application_name=accountable"
    )
    assert postgres_url.drivername == "postgresql+pg8000"
    assert "sslmode" not in postgres_url.query
    assert postgres_url.query["application_name"] == "accountable"
    assert connect_args == {"ssl_context": True}


def test_sqlite_pragmas_are_only_registered_for_sqlite_engines():
    sqlite_engine = create_database_engine("sqlite://")
    postgres_engine = create_database_engine(
        "postgresql://user:password@localhost/accountable"
    )
    try:
        assert event.contains(sqlite_engine, "connect", set_sqlite_pragmas)
        assert not event.contains(postgres_engine, "connect", set_sqlite_pragmas)
        with sqlite_engine.connect() as conn:
            assert conn.exec_driver_sql("PRAGMA foreign_keys").scalar() == 1
    finally:
        sqlite_engine.dispose()
        postgres_engine.dispose()


def test_locale_preferences_require_authentication_and_isolate_users():
    unauthenticated = TestClient(app)
    assert unauthenticated.get("/api/preferences").status_code == 401

    alex = TestClient(
        app,
        headers={"Authorization": "Bearer test:alex-rivera:Alex Rivera"},
    )
    jordan = TestClient(
        app,
        headers={"Authorization": "Bearer test:jordan-kim:Jordan Kim"},
    )

    assert alex.get("/api/preferences").json()["locale"] is None
    assert alex.put("/api/preferences", json={"locale": "es-ES"}).status_code == 200
    assert jordan.get("/api/preferences").json()["locale"] is None
    assert jordan.put("/api/preferences", json={"locale": "ja-JP"}).status_code == 200
    assert alex.get("/api/preferences").json()["locale"] == "es-ES"
    assert jordan.get("/api/preferences").json()["locale"] == "ja-JP"


def test_locale_preferences_reject_unsupported_locale():
    response = client.put("/api/preferences", json={"locale": "fr-FR"})
    assert response.status_code == 422
