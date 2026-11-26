"""Activities (A1, A2), timelines (C4, A3, A4) and recent activity (H5)."""

from typing import Any

from fastapi import APIRouter, Depends
from sqlalchemy import Connection, delete, insert, or_, select, update

from accountable.core import clock
from accountable.core.db import get_conn
from accountable.core.errors import invalid
from accountable.crm.common import check_link, get_row
from accountable.crm.schemas import ActivityCreate, ActivityUpdate, changes
from accountable.crm.tables import activities, contacts, deals

router = APIRouter(prefix="/api/activities", tags=["activities"])

_contact = contacts.alias("activity_contact")
_deal = deals.alias("activity_deal")


def _entries_query():
    return (
        select(
            activities,
            _contact.c.name.label("contact_name"),
            _deal.c.name.label("deal_name"),
        )
        .select_from(
            activities
            .outerjoin(_contact, activities.c.contact_id == _contact.c.id)
            .outerjoin(_deal, activities.c.deal_id == _deal.c.id)
        )
        .order_by(activities.c.occurred_at.desc(), activities.c.id.desc())
    )


def _entry(row: Any) -> dict[str, Any]:
    entry = dict(row)
    entry.pop("created_at", None)
    entry.pop("updated_at", None)
    entry["linked"] = entry["contact_id"] is not None or entry["deal_id"] is not None
    return entry


def deal_timeline(conn: Connection, deal_id: int) -> list[dict[str, Any]]:
    """The deal's activities and stage changes, newest first (E3)."""
    rows = conn.execute(_entries_query().where(activities.c.deal_id == deal_id)).mappings()
    return [_entry(r) for r in rows]


def contact_timeline(conn: Connection, contact_id: int) -> list[dict[str, Any]]:
    """Activities on the contact, plus activities and stage changes of deals where
    they're main contact, newest first (C4, A3). Entries from a deal carry its name."""
    their_deals = select(deals.c.id).where(deals.c.contact_id == contact_id)
    query = _entries_query().where(
        or_(activities.c.contact_id == contact_id, activities.c.deal_id.in_(their_deals))
    )
    return [_entry(r) for r in conn.execute(query).mappings()]


def recent(conn: Connection, limit: int = 10) -> list[dict[str, Any]]:
    """The latest entries of every kind, with unlinked ones marked (H5, Decision 1)."""
    return [_entry(r) for r in conn.execute(_entries_query().limit(limit)).mappings()]


def _read(conn: Connection, activity_id: int) -> dict[str, Any]:
    row = conn.execute(_entries_query().where(activities.c.id == activity_id)).mappings().first()
    return _entry(row)


def _editable(conn: Connection, activity_id: int) -> dict[str, Any]:
    row = get_row(conn, activities, activity_id, "Activity")
    if row["kind"] == "stage_change":
        raise invalid("kind", "Stage changes can't be edited or deleted")
    return row


@router.post("", status_code=201)
def create_activity(body: ActivityCreate, conn: Connection = Depends(get_conn)):
    check_link(conn, contacts, body.contact_id, "contact_id", "contact")
    check_link(conn, deals, body.deal_id, "deal_id", "deal")
    values = body.model_dump()
    values["occurred_at"] = values["occurred_at"] or clock.now()
    activity_id = conn.execute(insert(activities).values(**values)).inserted_primary_key[0]
    conn.commit()
    return _read(conn, activity_id)


@router.patch("/{activity_id}")
def update_activity(activity_id: int, body: ActivityUpdate, conn: Connection = Depends(get_conn)):
    _editable(conn, activity_id)
    values = changes(body)
    if values:
        conn.execute(update(activities).where(activities.c.id == activity_id).values(**values))
        conn.commit()
    return _read(conn, activity_id)


@router.delete("/{activity_id}", status_code=204)
def delete_activity(activity_id: int, conn: Connection = Depends(get_conn)):
    _editable(conn, activity_id)
    conn.execute(delete(activities).where(activities.c.id == activity_id))
    conn.commit()
