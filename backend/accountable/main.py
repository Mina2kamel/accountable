"""Builds the FastAPI app. At start-up it creates the tables, and seeds a new database file (S4)."""

from contextlib import asynccontextmanager
from pathlib import Path

from fastapi import FastAPI
from fastapi.middleware.trustedhost import TrustedHostMiddleware

from accountable.core.config import ALLOWED_HOSTS, db_path
from accountable.core.db import create_tables, make_engine
from accountable.crm import activities, contacts, dashboard, deals, organizations
from accountable.crm.seed import seed


def seed_new_database(path: Path) -> None:
    """Seed into a temporary file and move it into place only when done, so a seed that fails
    partway leaves no file behind and the next start tries again (S4)."""
    temporary = path.with_name(path.name + ".seeding")
    temporary.unlink(missing_ok=True)
    engine = make_engine(temporary)
    try:
        seed(engine)
    finally:
        engine.dispose()
    temporary.replace(path)


def create_app(database: Path | None = None) -> FastAPI:
    path = database or db_path()

    @asynccontextmanager
    async def lifespan(app: FastAPI):
        if not path.exists():
            seed_new_database(path)
        engine = make_engine(path)
        create_tables(engine)
        app.state.engine = engine
        yield
        engine.dispose()

    app = FastAPI(title="Accountable", lifespan=lifespan)
    # Answer only requests addressed to this computer, so a web page can't reach the API
    # through DNS rebinding (the server already listens on 127.0.0.1 only, G8).
    app.add_middleware(TrustedHostMiddleware, allowed_hosts=ALLOWED_HOSTS)

    @app.get("/api/health")
    def health():
        return {"ok": True}

    for module in (organizations, contacts, deals, activities, dashboard):
        app.include_router(module.router)
    return app


app = create_app()
