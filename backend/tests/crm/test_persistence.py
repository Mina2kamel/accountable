from fastapi.testclient import TestClient

from accountable.main import create_app


def test_changes_are_there_after_a_fresh_app_opens_the_same_file(empty_db):
    with TestClient(create_app(empty_db)) as first:
        org = first.post("/api/organizations", json={"name": "Acme"}).json()
        deal = first.post("/api/deals", json={"name": "Big", "stage": "new", "value": 100}).json()
        first.post(f"/api/deals/{deal['id']}/move", json={"stage": "proposal", "index": 0})
        first.patch(f"/api/organizations/{org['id']}", json={"industry": "Retail"})

    with TestClient(create_app(empty_db)) as second:
        assert second.get(f"/api/organizations/{org['id']}").json()["industry"] == "Retail"
        kept = second.get(f"/api/deals/{deal['id']}").json()
        assert kept["stage"] == "proposal"
        assert kept["timeline"][0]["description"] == "Moved from New to Proposal"
