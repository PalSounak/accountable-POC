import os
import tempfile

with tempfile.NamedTemporaryFile(suffix=".db", delete=False) as test_database:
    test_database_path = test_database.name
os.environ["ACCOUNTABLE_TEST_DATABASE"] = test_database_path

import pytest

from backend.app.database import engine
from backend.app.models import metadata


@pytest.fixture(autouse=True)
def isolated_database():
    metadata.drop_all(engine)
    metadata.create_all(engine)
    yield
