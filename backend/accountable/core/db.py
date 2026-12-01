"""The database engine, the one MetaData every area's tables join, and the connection dependency."""

from collections.abc import Iterator
from pathlib import Path
from typing import Annotated

from fastapi import Depends, Request
from sqlalchemy import Connection, Engine, MetaData, create_engine, event

metadata = MetaData()


def make_engine(path: Path) -> Engine:
    path.parent.mkdir(parents=True, exist_ok=True)
    engine = create_engine(f"sqlite:///{path.as_posix()}")

    @event.listens_for(engine, "connect")
    def _foreign_keys_on(dbapi_conn, _record):
        cursor = dbapi_conn.cursor()
        cursor.execute("PRAGMA foreign_keys=ON")
        cursor.close()

    return engine


def create_tables(engine: Engine) -> None:
    # Import the table modules so their tables are on the MetaData.
    from accountable.crm import tables  # noqa: F401

    metadata.create_all(engine)


def get_conn(request: Request) -> Iterator[Connection]:
    """A connection per request. Routes that write call conn.commit() before replying."""
    with request.app.state.engine.connect() as conn:
        yield conn


# A route parameter typed `Conn` gets the request's connection.
Conn = Annotated[Connection, Depends(get_conn)]
