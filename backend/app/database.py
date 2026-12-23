import os
from pathlib import Path
from typing import Any

from sqlalchemy import Engine, create_engine, event
from sqlalchemy.engine import CursorResult
from sqlalchemy.engine import Engine as EngineType

ROOT = Path(__file__).resolve().parents[2]
TEST_DATABASE = os.getenv("ACCOUNTABLE_TEST_DATABASE")
DATABASE_PATH = Path(os.getenv("ACCOUNTABLE_DATABASE", ROOT / "accountable.db"))


def database_url(path: Path) -> str:
    return f"sqlite:///{path.as_posix()}"


def inserted_id(result: CursorResult[Any]) -> int:
    primary_key = result.inserted_primary_key
    if not primary_key or not isinstance(primary_key[0], int):
        raise RuntimeError("Database insert did not return an integer primary key")
    return primary_key[0]


engine: EngineType = create_engine(
    database_url(Path(TEST_DATABASE) if TEST_DATABASE else DATABASE_PATH),
    connect_args={"check_same_thread": False},
)


@event.listens_for(Engine, "connect")
def set_sqlite_pragmas(dbapi_connection, _connection_record):
    cursor = dbapi_connection.cursor()
    cursor.execute("PRAGMA foreign_keys=ON")
    cursor.execute("PRAGMA journal_mode=WAL")
    cursor.close()
