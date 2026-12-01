"""Small query helpers shared by the CRM modules."""

from typing import Any

from sqlalchemy import Connection, Table, insert, select

from accountable.core.errors import invalid, not_found


def insert_row(conn: Connection, table: Table, **values: Any) -> int:
    """Insert one row and return its new id."""
    return conn.execute(insert(table).values(**values).returning(table.c.id)).scalar_one()


def get_row(conn: Connection, table: Table, row_id: int, what: str) -> dict[str, Any]:
    row = conn.execute(select(table).where(table.c.id == row_id)).mappings().first()
    if row is None:
        raise not_found(what)
    return dict(row)


def check_link(conn: Connection, table: Table, row_id: int | None, field: str, what: str) -> None:
    """A linked id must point at a record that exists."""
    if row_id is not None and conn.scalar(select(table.c.id).where(table.c.id == row_id)) is None:
        raise invalid(field, f"That {what} no longer exists")
