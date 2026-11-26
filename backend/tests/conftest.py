"""Shared test setup: a temporary database per test, a fixed clock, the app and small factories."""

from collections.abc import Iterator
from datetime import datetime
from pathlib import Path

import pytest
from fastapi.testclient import TestClient

from accountable.core import clock
from accountable.core.db import create_tables, make_engine
from accountable.main import create_app

# A Monday near a month's end, to catch month-boundary mistakes.
NOW = datetime(2026, 11, 30, 10, 15)


@pytest.fixture(autouse=True)
def fixed_clock() -> Iterator[datetime]:
    clock.fix(NOW)
    yield NOW
    clock.fix(None)


@pytest.fixture
def db_file(tmp_path: Path) -> Path:
    return tmp_path / "test.db"


@pytest.fixture
def empty_db(db_file: Path) -> Path:
    """A database file with tables but no data, so start-up doesn't seed it."""
    engine = make_engine(db_file)
    create_tables(engine)
    engine.dispose()
    return db_file


@pytest.fixture
def client(empty_db: Path) -> Iterator[TestClient]:
    with TestClient(create_app(empty_db)) as test_client:
        yield test_client


@pytest.fixture
def seeded_client(db_file: Path) -> Iterator[TestClient]:
    """A new database file, so start-up seeds it (S4)."""
    with TestClient(create_app(db_file)) as test_client:
        yield test_client


class Factory:
    def __init__(self, client: TestClient):
        self.client = client

    def _post(self, path: str, body: dict) -> dict:
        response = self.client.post(path, json=body)
        assert response.status_code == 201, response.text
        return response.json()

    def org(self, name: str = "Acme Ltd", **fields) -> dict:
        return self._post("/api/organizations", {"name": name, **fields})

    def contact(self, name: str = "Ada Lane", **fields) -> dict:
        return self._post("/api/contacts", {"name": name, **fields})

    def deal(self, name: str = "Big deal", stage: str = "new", value: int = 1000, **fields) -> dict:
        return self._post("/api/deals", {"name": name, "stage": stage, "value": value, **fields})

    def activity(self, description: str = "Called", kind: str = "call", **fields) -> dict:
        return self._post("/api/activities", {"kind": kind, "description": description, **fields})


@pytest.fixture
def make(client: TestClient) -> Factory:
    return Factory(client)
