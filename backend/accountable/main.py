"""Builds the FastAPI app. At start-up it creates the tables, and seeds a new database file (S4)."""

from contextlib import asynccontextmanager
from pathlib import Path

from fastapi import FastAPI

from accountable.core.config import db_path
from accountable.core.db import create_tables, make_engine
from accountable.crm import activities, contacts, dashboard, deals, organizations
from accountable.crm.seed import seed


def create_app(database: Path | None = None) -> FastAPI:
    path = database or db_path()

    @asynccontextmanager
    async def lifespan(app: FastAPI):
        is_new = not path.exists()
        engine = make_engine(path)
        if is_new:
            seed(engine)
        else:
            create_tables(engine)
        app.state.engine = engine
        yield
        engine.dispose()

    app = FastAPI(title="Accountable", lifespan=lifespan)

    @app.get("/api/health")
    def health():
        return {"ok": True}

    for module in (organizations, contacts, deals, activities, dashboard):
        app.include_router(module.router)
    return app


app = create_app()
