from sqlalchemy import select

from accountable.crm.tables import activities


def test_delete_impact_counts(client, make):
    org = make.org()
    ada = make.contact("Ada", organization_id=org["id"])
    make.contact("Bo", organization_id=org["id"])
    deal = make.deal("D1", organization_id=org["id"], contact_id=ada["id"])
    make.deal("D2", organization_id=org["id"])
    make.activity("Call", contact_id=ada["id"])
    make.activity("Note", kind="note", deal_id=deal["id"])
    make.activity("Email", kind="email", deal_id=deal["id"])
    client.patch(f"/api/deals/{deal['id']}", json={"stage": "qualified"})

    assert client.get(f"/api/organizations/{org['id']}/delete-impact").json() == {
        "contacts": 2,
        "deals": 2,
    }
    assert client.get(f"/api/contacts/{ada['id']}/delete-impact").json() == {
        "deals": 1,
        "activities": 1,
    }
    assert client.get(f"/api/deals/{deal['id']}/delete-impact").json() == {
        "activities": 2,
        "stage_changes": 1,
    }
    assert client.get("/api/deals/999/delete-impact").status_code == 404


def test_deleting_an_organization_keeps_contacts_and_deals(client, make):
    org = make.org()
    person = make.contact(organization_id=org["id"])
    deal = make.deal(organization_id=org["id"], contact_id=person["id"])
    assert client.delete(f"/api/organizations/{org['id']}").status_code == 204
    assert client.get(f"/api/contacts/{person['id']}").json()["organization_id"] is None
    kept = client.get(f"/api/deals/{deal['id']}").json()
    assert kept["organization_id"] is None
    assert kept["contact_id"] == person["id"]


def test_deleting_a_contact_keeps_their_deals_with_no_main_contact(client, make):
    person = make.contact()
    deal = make.deal(contact_id=person["id"])
    assert client.delete(f"/api/contacts/{person['id']}").status_code == 204
    assert client.get(f"/api/deals/{deal['id']}").json()["contact_id"] is None


def all_activities(client) -> list[dict]:
    with client.app.state.engine.connect() as conn:
        return [dict(r) for r in conn.execute(select(activities)).mappings()]


def test_deleting_a_contact_keeps_its_activities_unlinked(client, make):
    person = make.contact()
    make.activity("Call", contact_id=person["id"], follow_up_date="2026-12-02")
    client.delete(f"/api/contacts/{person['id']}")
    [kept] = all_activities(client)
    assert kept["description"] == "Call"
    assert kept["contact_id"] is None and kept["deal_id"] is None


def test_deleting_a_deal_keeps_notes_calls_and_emails_and_removes_stage_changes(client, make):
    deal = make.deal(stage="new")
    other = make.deal("Other", stage="new")
    make.activity("Call", deal_id=deal["id"])
    make.activity("Note", kind="note", deal_id=deal["id"])
    client.patch(f"/api/deals/{deal['id']}", json={"stage": "qualified"})
    client.patch(f"/api/deals/{other['id']}", json={"stage": "qualified"})

    assert client.delete(f"/api/deals/{deal['id']}").status_code == 204
    assert client.get(f"/api/deals/{deal['id']}").status_code == 404
    rows = all_activities(client)
    assert sorted(r["description"] for r in rows if r["deal_id"] is None) == ["Call", "Note"]
    stage_changes = [r for r in rows if r["kind"] == "stage_change"]
    assert [r["deal_id"] for r in stage_changes] == [other["id"]]


def test_deleting_a_deal_renumbers_its_column(client, make):
    make.deal("C", stage="proposal")
    middle = make.deal("B", stage="proposal")
    make.deal("A", stage="proposal")
    client.delete(f"/api/deals/{middle['id']}")
    column = [d for d in client.get("/api/deals").json() if d["stage"] == "proposal"]
    assert [(d["name"], d["position"]) for d in column] == [("A", 0), ("C", 1)]
