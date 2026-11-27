from unittest import mock

from accountable import __main__ as entry
from accountable.core import config


def test_server_binds_to_this_computer_only():
    assert config.HOST == "127.0.0.1"
    with mock.patch("uvicorn.run") as run:
        entry.run()
    assert run.call_args.kwargs["host"] == "127.0.0.1"
    assert run.call_args.kwargs["port"] == config.PORT


def test_requests_for_another_host_are_refused(client):
    assert client.get("/api/health").status_code == 200
    assert client.get("/api/health", headers={"host": "localhost:5173"}).status_code == 200
    assert client.get("/api/health", headers={"host": "attacker.example"}).status_code == 400
