"""Settings every area needs: where the database lives and where the server listens."""

import os
from pathlib import Path

BACKEND_DIR = Path(__file__).resolve().parents[2]
DEFAULT_DB_PATH = BACKEND_DIR / "data" / "accountable.db"

# The server only listens on this computer (G8).
HOST = "127.0.0.1"
PORT = int(os.environ.get("ACCOUNTABLE_PORT", "8000"))
# Host names a request may be addressed to. "testserver" is the name FastAPI's TestClient uses.
ALLOWED_HOSTS = ["127.0.0.1", "localhost", "testserver"]


def db_path() -> Path:
    """The SQLite file to use. Tests set ACCOUNTABLE_DB so they never touch real data."""
    value = os.environ.get("ACCOUNTABLE_DB")
    return Path(value).resolve() if value else DEFAULT_DB_PATH
