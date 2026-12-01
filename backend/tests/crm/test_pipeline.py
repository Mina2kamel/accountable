from datetime import datetime

import pytest

from accountable.crm import pipeline

PATHS = ["patch", "move"]


def change_stage(client, deal_id: int, stage: str, path: str, **extra) -> dict:
    if path == "patch":
        response = client.patch(f"/api/deals/{deal_id}", json={"stage": stage, **extra})
    else:
        response = client.post(f"/api/deals/{deal_id}/move", json={"stage": stage, "index": 0})
    assert response.status_code == 200, response.text
    return response.json()


def column(client, stage: str) -> list[dict]:
    return [d for d in client.get("/api/deals").json() if d["stage"] == stage]


def names(client, stage: str) -> list[str]:
    return [d["name"] for d in column(client, stage)]


# ---------- stage rules, through both PATCH and move ----------


@pytest.mark.parametrize("path", PATHS)
def test_probability_resets_on_stage_change(client, make, path):
    deal = make.deal(stage="new", probability=33)
    assert change_stage(client, deal["id"], "proposal", path)["probability"] == 50


def test_probability_typed_in_the_same_save_is_kept(client, make):
    deal = make.deal(stage="new")
    assert (
        change_stage(client, deal["id"], "proposal", "patch", probability=65)["probability"] == 65
    )


def test_probability_typed_equal_to_the_stored_one_is_kept_on_a_stage_change(client, make):
    deal = make.deal(stage="new", probability=33)
    assert (
        change_stage(client, deal["id"], "proposal", "patch", probability=33)["probability"] == 33
    )


def test_hand_set_probability_is_kept_while_the_stage_stays(client, make):
    deal = make.deal(stage="qualified")
    client.patch(f"/api/deals/{deal['id']}", json={"probability": 40})
    updated = client.patch(
        f"/api/deals/{deal['id']}", json={"name": "Renamed", "stage": "qualified"}
    ).json()
    assert updated["probability"] == 40
    moved = client.post(
        f"/api/deals/{deal['id']}/move", json={"stage": "qualified", "index": 0}
    ).json()
    assert moved["probability"] == 40


@pytest.mark.parametrize("path", PATHS)
def test_stage_change_entry_with_text_and_time(client, make, path, fixed_clock):
    deal = make.deal(stage="proposal")
    updated = change_stage(client, deal["id"], "negotiation", path)
    [entry] = updated["timeline"]
    assert entry["kind"] == "stage_change"
    assert entry["description"] == "Moved from Proposal to Negotiation"
    assert entry["from_stage"] == "proposal"
    assert entry["to_stage"] == "negotiation"
    assert datetime.fromisoformat(entry["occurred_at"]) == fixed_clock


@pytest.mark.parametrize("path", PATHS)
def test_no_entry_when_the_stage_does_not_change(client, make, path):
    deal = make.deal(stage="proposal")
    assert change_stage(client, deal["id"], "proposal", path)["timeline"] == []


@pytest.mark.parametrize("path", PATHS)
@pytest.mark.parametrize("stage", ["won", "lost"])
@pytest.mark.parametrize(
    ("close", "expected"),
    [
        (None, "2026-11-30"),
        ("2027-01-15", "2026-11-30"),
        ("2026-11-30", "2026-11-30"),
        ("2026-10-02", "2026-10-02"),
    ],
)
def test_won_or_lost_sets_an_empty_or_future_close_date_to_today(
    client, make, path, stage, close, expected
):
    deal = make.deal(stage="negotiation", close_date=close)
    assert change_stage(client, deal["id"], stage, path)["close_date"] == expected


def test_close_date_typed_in_the_same_save_follows_the_same_rule(client, make):
    deal = make.deal(stage="negotiation")
    assert (
        change_stage(client, deal["id"], "won", "patch", close_date="2026-11-10")["close_date"]
        == "2026-11-10"
    )
    other = make.deal(stage="negotiation")
    assert (
        change_stage(client, other["id"], "won", "patch", close_date="2026-12-10")["close_date"]
        == "2026-11-30"
    )


def test_open_stages_leave_the_close_date_alone(client, make):
    deal = make.deal(stage="new", close_date="2027-02-01")
    assert change_stage(client, deal["id"], "proposal", "patch")["close_date"] == "2027-02-01"


def test_form_stage_change_puts_the_deal_at_the_top_of_the_new_column(client, make):
    make.deal("P1", stage="proposal")
    make.deal("P2", stage="proposal")
    mover = make.deal("Mover", stage="new")
    make.deal("N1", stage="new")
    client.patch(f"/api/deals/{mover['id']}", json={"stage": "proposal"})
    assert names(client, "proposal") == ["Mover", "P2", "P1"]
    assert [d["position"] for d in column(client, "proposal")] == [0, 1, 2]
    assert [d["position"] for d in column(client, "new")] == [0]


# ---------- move and renumber ----------


def setup_board(make) -> dict[str, dict]:
    """Proposal column A, B, C, D top to bottom; Negotiation X, Y."""
    deals = {}
    for name in ["D", "C", "B", "A"]:
        deals[name] = make.deal(name, stage="proposal")
    for name in ["Y", "X"]:
        deals[name] = make.deal(name, stage="negotiation")
    return deals


def move(client, deal: dict, stage: str, index: int) -> dict:
    response = client.post(f"/api/deals/{deal['id']}/move", json={"stage": stage, "index": index})
    assert response.status_code == 200, response.text
    return response.json()


def assert_positions(client):
    for stage in pipeline.STAGES:
        assert [d["position"] for d in column(client, stage)] == list(
            range(len(column(client, stage)))
        )


def test_move_within_a_column_down_and_up(client, make):
    deals = setup_board(make)
    assert names(client, "proposal") == ["A", "B", "C", "D"]
    move(client, deals["A"], "proposal", 2)
    assert names(client, "proposal") == ["B", "C", "A", "D"]
    move(client, deals["D"], "proposal", 0)
    assert names(client, "proposal") == ["D", "B", "C", "A"]
    assert_positions(client)


def test_move_within_a_column_keeps_the_timeline_empty(client, make):
    deals = setup_board(make)
    assert move(client, deals["B"], "proposal", 3)["timeline"] == []


@pytest.mark.parametrize(
    ("index", "expected"), [(0, ["B", "X", "Y"]), (1, ["X", "B", "Y"]), (2, ["X", "Y", "B"])]
)
def test_move_to_another_column_at_top_middle_and_end(client, make, index, expected):
    deals = setup_board(make)
    moved = move(client, deals["B"], "negotiation", index)
    assert moved["stage"] == "negotiation"
    assert moved["probability"] == 75
    assert names(client, "negotiation") == expected
    assert names(client, "proposal") == ["A", "C", "D"]
    assert_positions(client)


def test_index_past_the_end_goes_last(client, make):
    deals = setup_board(make)
    move(client, deals["A"], "negotiation", 99)
    assert names(client, "negotiation") == ["X", "Y", "A"]
    move(client, deals["C"], "proposal", 99)
    assert names(client, "proposal") == ["B", "D", "C"]
    assert_positions(client)


def test_move_to_an_empty_column(client, make):
    deals = setup_board(make)
    move(client, deals["C"], "won", 0)
    assert names(client, "won") == ["C"]
    assert_positions(client)


def test_bad_move_is_refused(client, make):
    deals = setup_board(make)
    assert (
        client.post(
            f"/api/deals/{deals['A']['id']}/move", json={"stage": "maybe", "index": 0}
        ).status_code
        == 422
    )
    assert (
        client.post(
            f"/api/deals/{deals['A']['id']}/move", json={"stage": "won", "index": -1}
        ).status_code
        == 422
    )
    assert client.post("/api/deals/999/move", json={"stage": "won", "index": 0}).status_code == 404


def test_the_whole_move_is_one_transaction(client, make, monkeypatch):
    deals = setup_board(make)

    def fail(*args, **kwargs):
        raise RuntimeError("disk full")

    # Fail after the deal row and the old column have been changed, before the entry is written.
    monkeypatch.setattr(pipeline, "record_stage_change", fail)
    with pytest.raises(RuntimeError):
        move(client, deals["B"], "negotiation", 1)

    assert names(client, "proposal") == ["A", "B", "C", "D"]
    assert names(client, "negotiation") == ["X", "Y"]
    assert client.get(f"/api/deals/{deals['B']['id']}").json()["probability"] == 50
    assert_positions(client)
