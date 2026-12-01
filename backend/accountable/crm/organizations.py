"""Organizations: list with counts and open value (O1), read with contacts and deals (O2),
create, update, delete and delete-impact (D1)."""

from fastapi import APIRouter
from sqlalchemy import Connection, case, delete, func, select, update

from accountable.core.db import Conn
from accountable.core.errors import not_found
from accountable.crm.common import get_row, insert_row
from accountable.crm.pipeline import OPEN_STAGES, expected_revenue, is_late
from accountable.crm.schemas import OrganizationCreate, OrganizationUpdate, changes
from accountable.crm.tables import contacts, deals, organizations

router = APIRouter(prefix="/api/organizations", tags=["organizations"])


def _list_query():
    contact_counts = (
        select(contacts.c.organization_id, func.count().label("n"))
        .group_by(contacts.c.organization_id)
        .subquery()
    )
    is_open = deals.c.stage.in_(OPEN_STAGES)
    deal_figures = (
        select(
            deals.c.organization_id,
            func.sum(case((is_open, 1), else_=0)).label("open_deals"),
            func.sum(case((is_open, deals.c.value), else_=0)).label("open_value"),
        )
        .group_by(deals.c.organization_id)
        .subquery()
    )
    return (
        select(
            organizations,
            func.coalesce(contact_counts.c.n, 0).label("contact_count"),
            func.coalesce(deal_figures.c.open_deals, 0).label("open_deal_count"),
            func.coalesce(deal_figures.c.open_value, 0).label("open_value"),
        )
        .select_from(
            organizations.outerjoin(
                contact_counts, contact_counts.c.organization_id == organizations.c.id
            ).outerjoin(deal_figures, deal_figures.c.organization_id == organizations.c.id)
        )
        .order_by(organizations.c.name)
    )


def _read(conn: Connection, org_id: int) -> dict:
    row = conn.execute(_list_query().where(organizations.c.id == org_id)).mappings().first()
    if row is None:
        raise not_found("Organization")
    org = dict(row)
    org["contacts"] = [
        dict(r)
        for r in conn.execute(
            select(
                contacts.c.id,
                contacts.c.name,
                contacts.c.job_title,
                contacts.c.email,
                contacts.c.status,
            )
            .where(contacts.c.organization_id == org_id)
            .order_by(contacts.c.name)
        ).mappings()
    ]
    org["deals"] = [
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
            .where(deals.c.organization_id == org_id)
            .order_by(deals.c.name)
        ).mappings()
    ]
    return org


@router.get("")
def list_organizations(conn: Conn):
    return [dict(r) for r in conn.execute(_list_query()).mappings()]


@router.post("", status_code=201)
def create_organization(body: OrganizationCreate, conn: Conn):
    org_id = insert_row(conn, organizations, **body.model_dump())
    conn.commit()
    return _read(conn, org_id)


@router.get("/{org_id}")
def read_organization(org_id: int, conn: Conn):
    return _read(conn, org_id)


@router.patch("/{org_id}")
def update_organization(org_id: int, body: OrganizationUpdate, conn: Conn):
    get_row(conn, organizations, org_id, "Organization")
    values = changes(body)
    if values:
        conn.execute(update(organizations).where(organizations.c.id == org_id).values(**values))
        conn.commit()
    return _read(conn, org_id)


def delete_impact(conn: Connection, org_id: int) -> dict:
    return {
        "contacts": conn.scalar(select(func.count()).where(contacts.c.organization_id == org_id)),
        "deals": conn.scalar(select(func.count()).where(deals.c.organization_id == org_id)),
    }


@router.get("/{org_id}/delete-impact")
def organization_delete_impact(org_id: int, conn: Conn):
    get_row(conn, organizations, org_id, "Organization")
    return delete_impact(conn, org_id)


@router.delete("/{org_id}", status_code=204)
def delete_organization(org_id: int, conn: Conn):
    """D1: contacts and deals stay, with no organization (ON DELETE SET NULL)."""
    get_row(conn, organizations, org_id, "Organization")
    conn.execute(delete(organizations).where(organizations.c.id == org_id))
    conn.commit()
