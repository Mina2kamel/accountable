"""Contacts: list with organization name, read with organization, deals and timeline (C3, C4),
create, update, delete and delete-impact (D2, D3)."""

from fastapi import APIRouter
from sqlalchemy import Connection, delete, func, select, update

from accountable.core.db import Conn
from accountable.core.errors import not_found
from accountable.crm.activities import contact_timeline
from accountable.crm.common import check_link, get_row, insert_row
from accountable.crm.pipeline import expected_revenue, is_late
from accountable.crm.schemas import ContactCreate, ContactUpdate, changes
from accountable.crm.tables import activities, contacts, deals, organizations

router = APIRouter(prefix="/api/contacts", tags=["contacts"])


def _list_query():
    return (
        select(contacts, organizations.c.name.label("organization_name"))
        .select_from(
            contacts.outerjoin(organizations, contacts.c.organization_id == organizations.c.id)
        )
        .order_by(contacts.c.name)
    )


def _read(conn: Connection, contact_id: int) -> dict:
    row = conn.execute(_list_query().where(contacts.c.id == contact_id)).mappings().first()
    if row is None:
        raise not_found("Contact")
    contact = dict(row)
    contact["deals"] = [
        {
            **dict(r),
            "expected_revenue": expected_revenue(r["value"], r["probability"]),
            "late": is_late(r["stage"], r["close_date"]),
        }
        for r in conn.execute(
            select(
                deals.c.id,
                deals.c.name,
                deals.c.stage,
                deals.c.value,
                deals.c.probability,
                deals.c.close_date,
            )
            .where(deals.c.contact_id == contact_id)
            .order_by(deals.c.name)
        ).mappings()
    ]
    contact["timeline"] = contact_timeline(conn, contact_id)
    return contact


@router.get("")
def list_contacts(conn: Conn):
    return [dict(r) for r in conn.execute(_list_query()).mappings()]


@router.post("", status_code=201)
def create_contact(body: ContactCreate, conn: Conn):
    check_link(conn, organizations, body.organization_id, "organization_id", "organization")
    contact_id = insert_row(conn, contacts, **body.model_dump())
    conn.commit()
    return _read(conn, contact_id)


@router.get("/{contact_id}")
def read_contact(contact_id: int, conn: Conn):
    return _read(conn, contact_id)


@router.patch("/{contact_id}")
def update_contact(contact_id: int, body: ContactUpdate, conn: Conn):
    get_row(conn, contacts, contact_id, "Contact")
    values = changes(body)
    check_link(
        conn, organizations, values.get("organization_id"), "organization_id", "organization"
    )
    if values:
        conn.execute(update(contacts).where(contacts.c.id == contact_id).values(**values))
        conn.commit()
    return _read(conn, contact_id)


def delete_impact(conn: Connection, contact_id: int) -> dict:
    return {
        "deals": conn.scalar(select(func.count()).where(deals.c.contact_id == contact_id)),
        "activities": conn.scalar(
            select(func.count()).where(activities.c.contact_id == contact_id)
        ),
    }


@router.get("/{contact_id}/delete-impact")
def contact_delete_impact(contact_id: int, conn: Conn):
    get_row(conn, contacts, contact_id, "Contact")
    return delete_impact(conn, contact_id)


@router.delete("/{contact_id}", status_code=204)
def delete_contact(contact_id: int, conn: Conn):
    """D2, D3: deals stay with no main contact; activities stay, unlinked (ON DELETE SET NULL)."""
    get_row(conn, contacts, contact_id, "Contact")
    conn.execute(delete(contacts).where(contacts.c.id == contact_id))
    conn.commit()
