from sqlalchemy import (
    Boolean,
    CheckConstraint,
    Column,
    Date,
    DateTime,
    ForeignKey,
    Integer,
    MetaData,
    String,
    Table,
    Text,
)

metadata = MetaData()

organizations = Table(
    "organizations",
    metadata,
    Column("id", Integer, primary_key=True),
    Column("name", String, nullable=False),
    Column("website", String),
    Column("industry", String),
    Column("notes", Text),
    Column("created_by_id", String),
    Column("created_by_name", String),
    Column("updated_by_id", String),
    Column("updated_by_name", String),
    Column("created_at", DateTime, nullable=False),
    Column("updated_at", DateTime, nullable=False),
)

contacts = Table(
    "contacts",
    metadata,
    Column("id", Integer, primary_key=True),
    Column("name", String, nullable=False),
    Column("email", String),
    Column("phone", String),
    Column("job_title", String),
    Column("organization_id", Integer, ForeignKey("organizations.id")),
    Column("status", String, nullable=False),
    Column("created_by_id", String),
    Column("created_by_name", String),
    Column("updated_by_id", String),
    Column("updated_by_name", String),
    Column("created_at", DateTime, nullable=False),
    Column("updated_at", DateTime, nullable=False),
    CheckConstraint("status in ('Lead','Qualified','Customer')"),
)

deals = Table(
    "deals",
    metadata,
    Column("id", Integer, primary_key=True),
    Column("name", String, nullable=False),
    Column("organization_id", Integer, ForeignKey("organizations.id"), nullable=False),
    Column("main_contact_id", Integer, ForeignKey("contacts.id"), nullable=False),
    Column("stage", String, nullable=False),
    Column("value_usd", Integer, nullable=False),
    Column("probability", Integer, nullable=False),
    Column("expected_close_date", Date),
    Column("actual_close_date", Date),
    Column("position", Integer, nullable=False, default=0),
    Column("created_by_id", String),
    Column("created_by_name", String),
    Column("updated_by_id", String),
    Column("updated_by_name", String),
    Column("created_at", DateTime, nullable=False),
    Column("updated_at", DateTime, nullable=False),
    CheckConstraint(
        "stage in ('New','Qualified','Proposal','Negotiation','Won','Lost')"
    ),
    CheckConstraint("probability >= 0 and probability <= 100"),
)

activities = Table(
    "activities",
    metadata,
    Column("id", Integer, primary_key=True),
    Column("type", String, nullable=False),
    Column("contact_id", Integer, ForeignKey("contacts.id")),
    Column("deal_id", Integer, ForeignKey("deals.id")),
    Column("description", String, nullable=False),
    Column("happened_at", DateTime, nullable=False),
    Column("follow_up_date", Date),
    Column("done", Boolean, nullable=False, default=False),
    Column("created_by_id", String),
    Column("created_by_name", String),
    Column("updated_by_id", String),
    Column("updated_by_name", String),
    Column("created_at", DateTime, nullable=False),
    Column("updated_at", DateTime, nullable=False),
    CheckConstraint("type in ('Note','Call','Email','StageChange')"),
    CheckConstraint(
        "(contact_id IS NULL) <> (deal_id IS NULL)", name="exactly_one_activity_record"
    ),
)

user_preferences = Table(
    "user_preferences",
    metadata,
    Column("user_id", String, primary_key=True),
    Column("locale", String, nullable=False),
    CheckConstraint("locale in ('en-US','es-ES','ja-JP')"),
)
