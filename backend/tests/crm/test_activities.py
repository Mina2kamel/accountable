from datetime import datetime


def test_create_on_a_contact_or_a_deal(client, make, fixed_clock):
    person = make.contact()
    deal = make.deal()
    on_contact = make.activity("Called Ada", contact_id=person["id"])
    assert on_contact["contact_id"] == person["id"]
    assert on_contact["contact_name"] == "Ada Lane"
    assert datetime.fromisoformat(on_contact["occurred_at"]) == fixed_clock  # defaults to now
    on_deal = make.activity(
        "Sent quote", kind="email", deal_id=deal["id"], follow_up_date="2026-12-03"
    )
    assert on_deal["deal_id"] == deal["id"]
    assert on_deal["follow_up_date"] == "2026-12-03"
    assert on_deal["follow_up_done"] is False


def test_not_both_and_not_neither(client, make):
    person = make.contact()
    deal = make.deal()
    body = {"kind": "note", "description": "x"}
    assert client.post("/api/activities", json=body).status_code == 422
    assert (
        client.post(
            "/api/activities", json={**body, "contact_id": person["id"], "deal_id": deal["id"]}
        ).status_code
        == 422
    )


def test_bad_kind_and_empty_description_are_refused(client, make):
    person = make.contact()
    assert (
        client.post(
            "/api/activities",
            json={"kind": "meeting", "description": "x", "contact_id": person["id"]},
        ).status_code
        == 422
    )
    assert (
        client.post(
            "/api/activities",
            json={"kind": "stage_change", "description": "x", "contact_id": person["id"]},
        ).status_code
        == 422
    )
    assert (
        client.post(
            "/api/activities", json={"kind": "note", "description": " ", "contact_id": person["id"]}
        ).status_code
        == 422
    )


def test_edit_delete_and_follow_up_toggle(client, make):
    person = make.contact()
    act = make.activity("Called", contact_id=person["id"], follow_up_date="2026-12-01")
    edited = client.patch(
        f"/api/activities/{act['id']}",
        json={"description": "Called twice", "kind": "note", "occurred_at": "2026-11-28T09:00:00"},
    ).json()
    assert edited["description"] == "Called twice"
    assert edited["kind"] == "note"
    assert edited["occurred_at"] == "2026-11-28T09:00:00"

    assert (
        client.patch(f"/api/activities/{act['id']}", json={"follow_up_done": True}).json()[
            "follow_up_done"
        ]
        is True
    )
    assert (
        client.patch(f"/api/activities/{act['id']}", json={"follow_up_done": False}).json()[
            "follow_up_done"
        ]
        is False
    )
    cleared = client.patch(f"/api/activities/{act['id']}", json={"follow_up_date": None}).json()
    assert cleared["follow_up_date"] is None

    assert client.delete(f"/api/activities/{act['id']}").status_code == 204
    assert client.get(f"/api/contacts/{person['id']}").json()["timeline"] == []
    assert client.delete(f"/api/activities/{act['id']}").status_code == 404


def test_stage_changes_cannot_be_edited_or_deleted(client, make):
    deal = make.deal(stage="new")
    entry = client.patch(f"/api/deals/{deal['id']}", json={"stage": "qualified"}).json()[
        "timeline"
    ][0]
    assert (
        client.patch(f"/api/activities/{entry['id']}", json={"description": "Hacked"}).status_code
        == 422
    )
    assert client.delete(f"/api/activities/{entry['id']}").status_code == 422
    assert (
        client.get(f"/api/deals/{deal['id']}").json()["timeline"][0]["description"]
        == "Moved from New to Qualified"
    )


# ---------- timelines ----------


def test_deal_timeline_is_activities_and_stage_changes_newest_first(client, make):
    deal = make.deal(stage="new")
    make.activity("Old note", kind="note", deal_id=deal["id"], occurred_at="2026-11-01T09:00:00")
    client.patch(f"/api/deals/{deal['id']}", json={"stage": "qualified"})  # at 30 Nov 10:15
    make.activity("Yesterday call", deal_id=deal["id"], occurred_at="2026-11-29T15:00:00")
    timeline = client.get(f"/api/deals/{deal['id']}").json()["timeline"]
    assert [e["description"] for e in timeline] == [
        "Moved from New to Qualified",
        "Yesterday call",
        "Old note",
    ]


def test_contact_timeline_adds_their_deals_entries_each_naming_the_deal(client, make):
    person = make.contact("Ada")
    other = make.contact("Bo")
    deal = make.deal("Shop fit-out", stage="new", contact_id=person["id"])
    make.deal("Not hers", stage="new", contact_id=other["id"])
    make.activity("On Ada", contact_id=person["id"], occurred_at="2026-11-20T09:00:00")
    make.activity(
        "On the deal", kind="email", deal_id=deal["id"], occurred_at="2026-11-25T09:00:00"
    )
    make.activity("On Bo", contact_id=other["id"], occurred_at="2026-11-26T09:00:00")
    client.patch(f"/api/deals/{deal['id']}", json={"stage": "proposal"})

    timeline = client.get(f"/api/contacts/{person['id']}").json()["timeline"]
    assert [e["description"] for e in timeline] == [
        "Moved from New to Proposal",
        "On the deal",
        "On Ada",
    ]
    assert timeline[0]["deal_name"] == "Shop fit-out"
    assert timeline[1]["deal_name"] == "Shop fit-out"
    assert timeline[2]["deal_id"] is None


def test_changing_a_deals_main_contact_moves_its_entries(client, make):
    ada = make.contact("Ada")
    bo = make.contact("Bo")
    deal = make.deal("Shop fit-out", contact_id=ada["id"])
    make.activity("On the deal", deal_id=deal["id"])
    assert len(client.get(f"/api/contacts/{ada['id']}").json()["timeline"]) == 1

    client.patch(f"/api/deals/{deal['id']}", json={"contact_id": bo["id"]})
    assert client.get(f"/api/contacts/{ada['id']}").json()["timeline"] == []
    assert [
        e["description"] for e in client.get(f"/api/contacts/{bo['id']}").json()["timeline"]
    ] == ["On the deal"]
