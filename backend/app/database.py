import os
from pathlib import Path

from sqlalchemy import create_engine, event, Engine
from sqlalchemy.engine import Engine as EngineType

ROOT = Path(__file__).resolve().parents[2]
TEST_DATABASE = os.getenv("ACCOUNTABLE_TEST_DATABASE")
DATABASE_PATH = Path(os.getenv("ACCOUNTABLE_DATABASE", ROOT / "accountable.db"))


def database_url(path: Path) -> str:
    return f"sqlite:///{path.as_posix()}"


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
