import os
import ssl
from pathlib import Path
from typing import Any

from sqlalchemy import Engine, create_engine, event, inspect, text
from sqlalchemy.engine import URL, CursorResult, make_url

ROOT = Path(__file__).resolve().parents[2]
TEST_DATABASE = os.getenv("ACCOUNTABLE_TEST_DATABASE")
DATABASE_PATH = Path(os.getenv("ACCOUNTABLE_DATABASE", ROOT / "accountable.db"))
DATABASE_URL = os.getenv("DATABASE_URL")


def database_url(path: Path) -> str:
    return f"sqlite:///{path.as_posix()}"


def inserted_id(result: CursorResult[Any]) -> int:
    primary_key = result.inserted_primary_key
    if not primary_key or not isinstance(primary_key[0], int):
        raise RuntimeError("Database insert did not return an integer primary key")
    return primary_key[0]


def set_sqlite_pragmas(dbapi_connection, _connection_record):
    cursor = dbapi_connection.cursor()
    cursor.execute("PRAGMA foreign_keys=ON")
    cursor.execute("PRAGMA journal_mode=WAL")
    cursor.close()


def database_engine_options(url: str) -> tuple[URL, dict[str, Any]]:
    parsed_url = make_url(url)
    connect_args: dict[str, Any] = {}
    if parsed_url.get_backend_name() == "sqlite":
        connect_args["check_same_thread"] = False
    elif parsed_url.get_backend_name() == "postgresql":
        query = dict(parsed_url.query)
        ssl_mode = query.pop("sslmode", None)
        parsed_url = parsed_url.set(
            drivername="postgresql+pg8000",
            query=query,
        )
        if ssl_mode == "disable":
            connect_args["ssl_context"] = False
        elif ssl_mode == "require":
            connect_args["ssl_context"] = True
        elif ssl_mode == "verify-ca":
            ssl_context = ssl.create_default_context()
            ssl_context.check_hostname = False
            connect_args["ssl_context"] = ssl_context
        elif ssl_mode == "verify-full":
            connect_args["ssl_context"] = ssl.create_default_context()
        elif ssl_mode not in (None, "prefer"):
            raise ValueError(f"Unsupported PostgreSQL sslmode: {ssl_mode}")
    return parsed_url, connect_args


def create_database_engine(url: str) -> Engine:
    parsed_url, connect_args = database_engine_options(url)
    db_engine = create_engine(parsed_url, connect_args=connect_args)
    if db_engine.dialect.name == "sqlite":
        event.listen(db_engine, "connect", set_sqlite_pragmas)
    return db_engine


if TEST_DATABASE:
    engine = create_database_engine(database_url(Path(TEST_DATABASE)))
elif DATABASE_URL:
    engine = create_database_engine(DATABASE_URL)
else:
    engine = create_database_engine(database_url(DATABASE_PATH))


ATTRIBUTION_COLUMNS = (
    "created_by_id",
    "created_by_name",
    "updated_by_id",
    "updated_by_name",
)


def run_migrations(db_engine: Engine) -> None:
    metadata_module = __import__("backend.app.models", fromlist=["metadata"])
    metadata_module.metadata.create_all(db_engine)
    inspector = inspect(db_engine)
    if db_engine.dialect.name == "sqlite":
        for table_name in ("organizations", "contacts", "deals", "activities"):
            existing = {column["name"] for column in inspector.get_columns(table_name)}
            missing = [
                column for column in ATTRIBUTION_COLUMNS if column not in existing
            ]
            if missing:
                with db_engine.begin() as conn:
                    for column in missing:
                        conn.execute(
                            text(
                                f'ALTER TABLE "{table_name}" ADD COLUMN "{column}" VARCHAR'
                            )
                        )
    elif db_engine.dialect.name == "postgresql":
        for table_name in ("organizations", "contacts", "deals", "activities"):
            existing = {column["name"] for column in inspector.get_columns(table_name)}
            with db_engine.begin() as conn:
                for column in ATTRIBUTION_COLUMNS:
                    if column not in existing:
                        conn.execute(
                            text(
                                f'ALTER TABLE "{table_name}" ADD COLUMN "{column}" VARCHAR'
                            )
                        )
                migration = (
                    Path(__file__).resolve().parent
                    / "migrations"
                    / "0001_multi_user.sql"
                )
                for statement in migration.read_text().split(";"):
                    if statement.strip():
                        conn.execute(text(statement))
                preference_migration = (
                    Path(__file__).resolve().parent
                    / "migrations"
                    / "0002_user_preferences.sql"
                )
                for statement in preference_migration.read_text().split(";"):
                    if statement.strip():
                        conn.execute(text(statement))
