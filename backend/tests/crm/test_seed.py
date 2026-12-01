import os
import subprocess
import sys
from collections import Counter
from datetime import date, timedelta
from itertools import pairwise

from sqlalchemy import select

from accountable.core.db import make_engine
from accountable.crm.pipeline import STAGES
from accountable.crm.seed import seed
from accountable.crm.tables import activities, contacts, deals, organizations

TODAY = date(2026, 11, 30)


def load(tmp_path):
    engine = make_engine(tmp_path / "seed.db")
    counts = seed(engine)
    with engine.connect() as conn:
        data = {
            t.name: [dict(r) for r in conn.execute(select(t)).mappings()]
            for t in (organizations, contacts, deals, activities)
        }
    engine.dispose()
    return counts, data


def test_counts_and_spread(tmp_path):
    _, data = load(tmp_path)
    orgs, people, sales, acts = (
        data["organizations"],
        data["contacts"],
        data["deals"],
        data["activities"],
    )
    assert 8 <= len(orgs) <= 12
    assert len({o["industry"] for o in orgs}) >= 5
    assert 20 <= len(people) <= 30
    assert set(Counter(p["status"] for p in people)) == {"lead", "qualified", "customer"}
    assert 18 <= len(sales) <= 24
    assert {d["stage"] for d in sales} == set(STAGES)
    late = [d for d in sales if d["stage"] not in ("won", "lost") and d["close_date"] < TODAY]
    assert len(late) >= 3
    assert any(
        d["stage"] not in ("won", "lost") and d["close_date"] > TODAY + timedelta(days=30)
        for d in sales
    )
    # Won and lost deals spread over the past 6 months.
    closed_months = {
        (d["close_date"].year, d["close_date"].month)
        for d in sales
        if d["stage"] in ("won", "lost")
    }
    assert len(closed_months) == 6
    assert all(d["close_date"] <= TODAY for d in sales if d["stage"] in ("won", "lost"))

    everyday = [a for a in acts if a["kind"] != "stage_change"]
    assert 50 <= len(everyday) <= 70
    assert {a["kind"] for a in everyday} == {"note", "call", "email"}
    open_fu = [a for a in everyday if a["follow_up_date"] and not a["follow_up_done"]]
    assert sum(1 for a in open_fu if a["follow_up_date"] < TODAY) >= 3
    assert sum(1 for a in open_fu if TODAY <= a["follow_up_date"] <= TODAY + timedelta(days=7)) >= 3

    # S3: a few contacts and deals have no organization.
    assert any(p["organization_id"] is None for p in people)
    assert any(d["organization_id"] is None for d in sales)


def test_dates_are_relative_to_today(tmp_path, fixed_clock):
    _, data = load(tmp_path)
    for a in data["activities"]:
        assert a["occurred_at"] <= fixed_clock
        assert a["occurred_at"] >= fixed_clock - timedelta(days=200)
    newest = max(a["occurred_at"] for a in data["activities"])
    assert fixed_clock - newest < timedelta(days=1)


def test_seed_is_the_same_for_the_same_today(tmp_path):
    _, first = load(tmp_path)
    (tmp_path / "seed.db").unlink()
    _, second = load(tmp_path)
    strip = lambda rows: [{k: v for k, v in r.items()} for r in rows]
    for table in first:
        assert strip(first[table]) == strip(second[table])


def test_every_deal_past_new_has_stage_history(tmp_path):
    _, data = load(tmp_path)
    changes = [a for a in data["activities"] if a["kind"] == "stage_change"]
    for d in data["deals"]:
        mine = sorted(
            (a for a in changes if a["deal_id"] == d["id"]), key=lambda a: a["occurred_at"]
        )
        if d["stage"] == "new":
            assert mine == []
        else:
            assert mine, d["name"]
            assert mine[0]["from_stage"] == "new"
            assert mine[-1]["to_stage"] == d["stage"]
            for a, b in pairwise(mine):
                assert a["to_stage"] == b["from_stage"]


def test_positions_run_from_zero_in_each_column(tmp_path):
    _, data = load(tmp_path)
    for stage in STAGES:
        positions = sorted(d["position"] for d in data["deals"] if d["stage"] == stage)
        assert positions == list(range(len(positions)))


def test_a_missing_database_is_created_and_seeded_at_start_up(seeded_client, db_file):
    assert db_file.exists()
    assert len(seeded_client.get("/api/deals").json()) >= 18
    assert len(seeded_client.get("/api/organizations").json()) >= 8


def test_an_existing_database_is_not_reseeded(client):
    assert client.get("/api/deals").json() == []


def test_seed_module_resets_changed_data(seeded_client, db_file):
    deal = seeded_client.get("/api/deals").json()[0]
    seeded_client.delete(f"/api/deals/{deal['id']}")
    seeded_client.post("/api/organizations", json={"name": "Temporary Org"})

    env = {**os.environ, "ACCOUNTABLE_DB": str(db_file)}
    result = subprocess.run(
        [sys.executable, "-m", "accountable.crm.seed"],
        env=env,
        capture_output=True,
        text=True,
        check=False,
    )
    assert result.returncode == 0, result.stderr
    assert "Sample data loaded" in result.stdout

    names = [o["name"] for o in seeded_client.get("/api/organizations").json()]
    assert "Temporary Org" not in names
    assert deal["name"] in [d["name"] for d in seeded_client.get("/api/deals").json()]
