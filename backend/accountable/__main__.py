"""`python -m accountable` runs the server on this computer only (G8)."""

import uvicorn

from accountable.core.config import HOST, PORT


def run() -> None:
    uvicorn.run("accountable.main:app", host=HOST, port=PORT, log_level="warning")


if __name__ == "__main__":
    run()
