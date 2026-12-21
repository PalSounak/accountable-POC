import os
import tempfile
from pathlib import Path

_test_database = tempfile.NamedTemporaryFile(suffix=".db", delete=False)
_test_database.close()
os.environ["ACCOUNTABLE_TEST_DATABASE"] = _test_database.name

import pytest
from backend.app.database import engine
from backend.app.models import metadata


@pytest.fixture(autouse=True)
def isolated_database():
    metadata.drop_all(engine)
    metadata.create_all(engine)
    yield
