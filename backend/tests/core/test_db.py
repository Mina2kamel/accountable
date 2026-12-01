from pathlib import Path

from sqlalchemy import inspect, text

from accountable.core import config
from accountable.core.db import create_tables, make_engine

EXPECTED = {
    "organizations": {"id", "name", "website", "industry", "notes", "created_at", "updated_at"},
    "contacts": {
        "id",
        "name",
        "email",
        "phone",
        "job_title",
        "organization_id",
        "status",
        "created_at",
        "updated_at",
    },
    "deals": {
        "id",
        "name",
        "organization_id",
        "contact_id",
        "stage",
        "value",
        "probability",
        "close_date",
        "position",
        "created_at",
        "updated_at",
    },
    "activities": {
        "id",
        "kind",
        "contact_id",
        "deal_id",
        "description",
        "from_stage",
        "to_stage",
        "occurred_at",
        "follow_up_date",
        "follow_up_done",
        "created_at",
        "updated_at",
    },
}


def test_tables_match_the_data_model(tmp_path: Path):
    engine = make_engine(tmp_path / "a.db")
    create_tables(engine)
    inspector = inspect(engine)
    assert set(inspector.get_table_names()) == set(EXPECTED)
    for table, columns in EXPECTED.items():
        assert {c["name"] for c in inspector.get_columns(table)} == columns

    def on_delete(table: str) -> dict[str, str | None]:
        return {
            fk["referred_table"]: fk["options"].get("ondelete")
            for fk in inspector.get_foreign_keys(table)
        }

    assert on_delete("contacts") == {"organizations": "SET NULL"}
    assert on_delete("deals") == {"organizations": "SET NULL", "contacts": "SET NULL"}
    assert on_delete("activities") == {"contacts": "SET NULL", "deals": "SET NULL"}
    engine.dispose()


def test_foreign_keys_are_on_for_every_connection(tmp_path: Path):
    engine = make_engine(tmp_path / "b.db")
    for _ in range(2):
        with engine.connect() as conn:
            assert conn.execute(text("PRAGMA foreign_keys")).scalar() == 1
    engine.dispose()


def test_accountable_db_points_to_a_separate_file(tmp_path: Path, monkeypatch):
    target = tmp_path / "elsewhere.db"
    monkeypatch.setenv("ACCOUNTABLE_DB", str(target))
    assert config.db_path() == target.resolve()
    monkeypatch.delenv("ACCOUNTABLE_DB")
    assert config.db_path() == config.DEFAULT_DB_PATH
    assert config.DEFAULT_DB_PATH.parts[-3:] == ("backend", "data", "accountable.db")
