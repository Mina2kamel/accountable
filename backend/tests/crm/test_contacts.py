def test_create_and_read_with_organization_deals_and_timeline(client, make):
    org = make.org("Acme Ltd")
    person = make.contact(
        "Ada Lane", email="ada@acme.com", job_title="Buyer", phone="123", organization_id=org["id"]
    )
    deal = make.deal("Shop fit-out", contact_id=person["id"])
    make.activity("Intro call", contact_id=person["id"])

    read = client.get(f"/api/contacts/{person['id']}").json()
    assert read["organization_name"] == "Acme Ltd"
    assert read["organization_id"] == org["id"]
    assert [d["id"] for d in read["deals"]] == [deal["id"]]
    assert [e["description"] for e in read["timeline"]] == ["Intro call"]

    rows = client.get("/api/contacts").json()
    assert rows[0]["organization_name"] == "Acme Ltd"


def test_status_defaults_to_lead(make):
    assert make.contact("Ada")["status"] == "lead"
    assert make.contact("Bo", status="customer")["status"] == "customer"


def test_bad_status_and_bad_email_are_refused(client):
    assert client.post("/api/contacts", json={"name": "A", "status": "friend"}).status_code == 422
    for email in ("not-an-email", "a@b", "a b@c.com"):
        response = client.post("/api/contacts", json={"name": "A", "email": email})
        assert response.status_code == 422, email
        assert response.json()["detail"][0]["loc"][-1] == "email"
    assert client.post("/api/contacts", json={"name": "A", "email": ""}).status_code == 201


def test_name_is_required(client):
    assert client.post("/api/contacts", json={"name": ""}).status_code == 422
    assert client.post("/api/contacts", json={"email": "a@b.com"}).status_code == 422


def test_update(client, make):
    person = make.contact("Ada")
    updated = client.patch(
        f"/api/contacts/{person['id']}", json={"status": "qualified", "phone": "555"}
    ).json()
    assert updated["status"] == "qualified"
    assert updated["phone"] == "555"
    assert (
        client.patch(f"/api/contacts/{person['id']}", json={"organization_id": 999}).status_code
        == 422
    )
