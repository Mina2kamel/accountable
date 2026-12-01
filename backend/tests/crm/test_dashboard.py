from datetime import datetime

import pytest
from sqlalchemy import update

from accountable.crm.dashboard import month_start
from accountable.crm.tables import deals

# Today is Monday 30 November 2026 in the tests.


@pytest.fixture
def known(client, make):
    """A small data set with figures worked out by hand."""
    make.deal("A", stage="new", value=1000)
    make.deal("B", stage="proposal", value=4000)
    make.deal("C", stage="negotiation", value=10000, close_date="2026-11-01")  # late
    make.deal("W1", stage="won", value=5000, close_date="2026-11-10")
    make.deal("W2", stage="won", value=3000, close_date="2026-10-05")
    make.deal("W3", stage="won", value=9999, close_date="2026-04-15")  # before the 6 months
    lost = make.deal("L1", stage="negotiation", value=2000)
    client.post(f"/api/deals/{lost['id']}/move", json={"stage": "lost", "index": 0})  # closes today
    make.deal("L2", stage="lost", value=700, close_date="2026-08-03")  # no history: reached New
    return client.get("/api/dashboard").json()


def test_hero_figures(known):
    assert known["today"] == "2026-11-30"
    assert known["open_value"] == 15000
    assert known["open_count"] == 3
    assert known["expected_revenue"] == 100 + 2000 + 7500
    assert known["late_count"] == 1
    assert known["won_this_month"] == {"revenue": 5000, "count": 1}
    assert known["won_last_month"] == {"month": "2026-10", "revenue": 3000, "won": 1}
    assert known["win_rate"] == {"rate": 50, "won": 2, "lost": 2}


def test_six_months_including_this_one(known):
    assert known["months"] == [
        {"month": "2026-06", "revenue": 0, "won": 0, "lost": 0},
        {"month": "2026-07", "revenue": 0, "won": 0, "lost": 0},
        {"month": "2026-08", "revenue": 0, "won": 0, "lost": 1},
        {"month": "2026-09", "revenue": 0, "won": 0, "lost": 0},
        {"month": "2026-10", "revenue": 3000, "won": 1, "lost": 0},
        {"month": "2026-11", "revenue": 5000, "won": 1, "lost": 1},
    ]


def test_funnel_values_and_counts(known):
    assert known["funnel"] == [
        {"stage": "new", "value": 35699, "count": 8},
        {"stage": "qualified", "value": 33999, "count": 6},
        {"stage": "proposal", "value": 33999, "count": 6},
        {"stage": "negotiation", "value": 29999, "count": 5},  # includes L1, lost from Negotiation
        {"stage": "won", "value": 17999, "count": 3},
    ]


def test_funnel_only_counts_deals_created_in_the_last_6_months(client, make):
    old = make.deal("Old", stage="new", value=500)
    make.deal("Fresh", stage="new", value=100)
    with client.app.state.engine.begin() as conn:
        conn.execute(
            update(deals)
            .where(deals.c.id == old["id"])
            .values(created_at=datetime(2026, 5, 31, 23, 0))
        )
    funnel = client.get("/api/dashboard").json()["funnel"]
    assert funnel[0] == {"stage": "new", "value": 100, "count": 1}


def test_empty_database(client):
    data = client.get("/api/dashboard").json()
    assert data["open_value"] == 0
    assert data["win_rate"] == {"rate": None, "won": 0, "lost": 0}
    assert [f["value"] for f in data["funnel"]] == [0, 0, 0, 0, 0]
    assert data["follow_ups"] == []
    assert data["recent"] == []


def test_recent_is_the_latest_10_with_unlinked_ones_marked(client, make):
    person = make.contact("Gone")
    keep = make.contact("Kept")
    for day in range(1, 13):
        make.activity(
            f"Call {day}", contact_id=keep["id"], occurred_at=f"2026-11-{day:02d}T09:00:00"
        )
    make.activity("Orphan", contact_id=person["id"], occurred_at="2026-11-20T09:00:00")
    client.delete(f"/api/contacts/{person['id']}")

    recent = client.get("/api/dashboard").json()["recent"]
    assert len(recent) == 10
    assert recent[0]["description"] == "Orphan"
    assert recent[0]["linked"] is False
    assert recent[1]["description"] == "Call 12"
    assert recent[1]["contact_name"] == "Kept"
    assert recent[1]["linked"] is True
    assert recent[-1]["description"] == "Call 4"


def test_recent_includes_stage_changes(client, make):
    deal = make.deal("Shop", stage="proposal")
    client.post(f"/api/deals/{deal['id']}/move", json={"stage": "negotiation", "index": 0})
    [entry] = client.get("/api/dashboard").json()["recent"]
    assert entry["description"] == "Moved from Proposal to Negotiation"
    assert entry["deal_name"] == "Shop"


def test_follow_ups_overdue_first_then_soonest_with_unlinked_ones(client, make):
    org = make.org("Acme")
    person = make.contact("Ada", organization_id=org["id"])
    gone = make.contact("Gone")
    deal = make.deal("Shop", organization_id=org["id"])
    make.activity("Later", contact_id=person["id"], follow_up_date="2026-12-02")
    make.activity("Five days late", deal_id=deal["id"], follow_up_date="2026-11-25")
    make.activity(
        "Done already", contact_id=person["id"], follow_up_date="2026-11-28", follow_up_done=True
    )
    make.activity("Yesterday", contact_id=person["id"], follow_up_date="2026-11-29")
    make.activity("Orphan", contact_id=gone["id"], follow_up_date="2026-12-01")
    make.activity("No follow-up", contact_id=person["id"])
    client.delete(f"/api/contacts/{gone['id']}")

    items = client.get("/api/dashboard").json()["follow_ups"]
    assert [f["description"] for f in items] == ["Five days late", "Yesterday", "Orphan", "Later"]
    assert [f["overdue"] for f in items] == [True, True, False, False]
    assert [f["days"] for f in items] == [-5, -1, 1, 2]
    assert items[0]["deal_name"] == "Shop"
    assert items[0]["organization_name"] == "Acme"
    assert items[1]["contact_name"] == "Ada"
    assert items[2]["linked"] is False
    assert client.get("/api/dashboard").json()["overdue_follow_up_count"] == 2


def test_figures_change_after_marking_a_deal_won_and_adding_a_follow_up(client, make, known):
    deal = make.deal("Closing now", stage="negotiation", value=20000)
    before = client.get("/api/dashboard").json()
    client.post(f"/api/deals/{deal['id']}/move", json={"stage": "won", "index": 0})
    person = make.contact()
    make.activity("Send contract", contact_id=person["id"], follow_up_date="2026-12-04")
    after = client.get("/api/dashboard").json()

    assert after["won_this_month"] == {"revenue": 25000, "count": 2}
    assert after["open_value"] == before["open_value"] - 20000
    assert after["months"][-1]["revenue"] == 25000
    assert after["win_rate"]["won"] == before["win_rate"]["won"] + 1
    assert after["recent"][0]["description"] in ("Send contract", "Moved from Negotiation to Won")
    assert "Send contract" in [f["description"] for f in after["follow_ups"]]


def test_month_start_across_year_boundaries():
    from datetime import date

    assert month_start(date(2026, 2, 28), 5) == date(2025, 9, 1)
    assert month_start(date(2026, 1, 31), 1) == date(2025, 12, 1)
    assert month_start(date(2026, 12, 1), 0) == date(2026, 12, 1)
