def test_create_read_update_delete(client, make):
    org = make.org("Acme Ltd", website="acme.com", industry="Retail", notes="Met at a trade fair")
    assert org["name"] == "Acme Ltd"
    assert org["website"] == "acme.com"

    person = make.contact("Ada Lane", organization_id=org["id"])
    deal = make.deal("Shop fit-out", organization_id=org["id"], value=5000)

    read = client.get(f"/api/organizations/{org['id']}").json()
    assert [c["name"] for c in read["contacts"]] == ["Ada Lane"]
    assert [d["name"] for d in read["deals"]] == ["Shop fit-out"]
    assert read["deals"][0]["expected_revenue"] == 500

    updated = client.patch(
        f"/api/organizations/{org['id']}", json={"industry": "Hospitality", "notes": ""}
    ).json()
    assert updated["industry"] == "Hospitality"
    assert updated["notes"] is None
    assert updated["name"] == "Acme Ltd"

    assert client.delete(f"/api/organizations/{org['id']}").status_code == 204
    assert client.get(f"/api/organizations/{org['id']}").status_code == 404
    assert client.get(f"/api/contacts/{person['id']}").json()["organization_id"] is None
    assert client.get(f"/api/deals/{deal['id']}").json()["organization_id"] is None


def test_list_has_counts_and_open_value(client, make):
    org = make.org("Acme Ltd")
    make.org("Empty Co")
    make.contact("A", organization_id=org["id"])
    make.contact("B", organization_id=org["id"])
    make.deal("Open 1", stage="new", value=1000, organization_id=org["id"])
    make.deal("Open 2", stage="negotiation", value=2500, organization_id=org["id"])
    make.deal("Won", stage="won", value=9000, organization_id=org["id"])
    make.deal("Lost", stage="lost", value=7000, organization_id=org["id"])

    rows = {o["name"]: o for o in client.get("/api/organizations").json()}
    assert rows["Acme Ltd"]["contact_count"] == 2
    assert rows["Acme Ltd"]["open_deal_count"] == 2
    assert rows["Acme Ltd"]["open_value"] == 3500
    assert rows["Empty Co"]["contact_count"] == 0
    assert rows["Empty Co"]["open_deal_count"] == 0
    assert rows["Empty Co"]["open_value"] == 0


def test_name_is_required(client):
    for body in ({}, {"name": ""}, {"name": "   "}):
        response = client.post("/api/organizations", json=body)
        assert response.status_code == 422
        assert response.json()["detail"][0]["loc"][-1] == "name"
    org = client.post("/api/organizations", json={"name": "Acme"}).json()
    assert client.patch(f"/api/organizations/{org['id']}", json={"name": ""}).status_code == 422
    assert client.patch(f"/api/organizations/{org['id']}", json={"name": None}).status_code == 422


def test_unknown_organization_is_404(client):
    assert client.get("/api/organizations/999").status_code == 404
    assert client.patch("/api/organizations/999", json={"name": "X"}).status_code == 404
    assert client.delete("/api/organizations/999").status_code == 404
