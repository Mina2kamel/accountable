import pytest


def test_create_with_required_fields_only(client):
    response = client.post("/api/deals", json={"name": "Deal", "stage": "proposal", "value": 0})
    assert response.status_code == 201
    deal = response.json()
    assert deal["probability"] == 50
    assert deal["organization_id"] is None
    assert deal["contact_id"] is None
    assert deal["close_date"] is None
    assert deal["timeline"] == []


@pytest.mark.parametrize("missing", ["name", "stage", "value"])
def test_name_stage_and_value_are_required(client, missing):
    body = {"name": "Deal", "stage": "new", "value": 10}
    del body[missing]
    response = client.post("/api/deals", json=body)
    assert response.status_code == 422
    assert response.json()["detail"][0]["loc"][-1] == missing


@pytest.mark.parametrize("value", [-1, 10.5, "abc"])
def test_value_is_whole_and_not_negative(client, value):
    assert (
        client.post("/api/deals", json={"name": "D", "stage": "new", "value": value}).status_code
        == 422
    )


@pytest.mark.parametrize("probability", [-1, 101, 50.5])
def test_probability_is_0_to_100(client, probability):
    body = {"name": "D", "stage": "new", "value": 1, "probability": probability}
    assert client.post("/api/deals", json=body).status_code == 422


def test_new_deal_takes_its_stages_probability_unless_given(make):
    assert make.deal(stage="new")["probability"] == 10
    assert make.deal(stage="qualified")["probability"] == 25
    assert make.deal(stage="negotiation")["probability"] == 75
    assert make.deal(stage="won")["probability"] == 100
    assert make.deal(stage="lost")["probability"] == 0
    assert make.deal(stage="new", probability=40)["probability"] == 40
    assert make.deal(stage="new", probability=0)["probability"] == 0


def test_expected_revenue(make):
    assert make.deal(value=27500, probability=25)["expected_revenue"] == 6875
    assert make.deal(value=41000, probability=60)["expected_revenue"] == 24600
    assert (
        make.deal(value=999, probability=50)["expected_revenue"] == 500
    )  # rounded to whole dollars


def test_late_flag(make):
    # Today is 30 Nov 2026 in the tests.
    assert make.deal(stage="proposal", close_date="2026-11-29")["late"] is True
    assert make.deal(stage="proposal", close_date="2026-11-30")["late"] is False
    assert make.deal(stage="proposal", close_date="2026-12-15")["late"] is False
    assert make.deal(stage="proposal")["late"] is False  # no close date
    assert make.deal(stage="won", close_date="2026-10-01")["late"] is False
    assert make.deal(stage="lost", close_date="2026-10-01")["late"] is False


def test_list_carries_names_expected_revenue_and_late(client, make):
    org = make.org("Acme")
    person = make.contact("Ada")
    make.deal(
        "D1",
        stage="qualified",
        value=1000,
        organization_id=org["id"],
        contact_id=person["id"],
        close_date="2026-11-01",
    )
    row = client.get("/api/deals").json()[0]
    assert row["organization_name"] == "Acme"
    assert row["contact_name"] == "Ada"
    assert row["expected_revenue"] == 250
    assert row["late"] is True


def test_new_deal_goes_to_the_top_of_its_column(client, make):
    first = make.deal("First", stage="proposal")
    second = make.deal("Second", stage="proposal")
    third = make.deal("Third", stage="proposal")
    column = [d for d in client.get("/api/deals").json() if d["stage"] == "proposal"]
    assert [d["id"] for d in column] == [third["id"], second["id"], first["id"]]
    assert [d["position"] for d in column] == [0, 1, 2]


def test_unknown_links_are_refused(client):
    body = {"name": "D", "stage": "new", "value": 1}
    assert client.post("/api/deals", json={**body, "organization_id": 999}).status_code == 422
    assert client.post("/api/deals", json={**body, "contact_id": 999}).status_code == 422


def test_update_plain_fields(client, make):
    deal = make.deal("D", value=100)
    updated = client.patch(
        f"/api/deals/{deal['id']}", json={"name": "Renamed", "value": 300}
    ).json()
    assert updated["name"] == "Renamed"
    assert updated["value"] == 300
    assert updated["timeline"] == []
    assert client.patch(f"/api/deals/{deal['id']}", json={"value": None}).status_code == 422
