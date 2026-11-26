"""Deals: list with expected revenue and late flag (E1, E2, E5, Decision 3), read with timeline (E3),
create, update and move (through crm/pipeline.py), delete and delete-impact (D3, Decision 5)."""

from typing import Any

from fastapi import APIRouter, Depends
from sqlalchemy import Connection, and_, case, delete, func, insert, select

from accountable.core.db import get_conn
from accountable.crm import pipeline
from accountable.crm.activities import deal_timeline
from accountable.crm.common import check_link, get_row
from accountable.crm.schemas import DealCreate, DealMove, DealUpdate, changes
from accountable.crm.tables import activities, contacts, deals, organizations

router = APIRouter(prefix="/api/deals", tags=["deals"])

_stage_order = case({s: i for i, s in enumerate(pipeline.STAGES)}, value=deals.c.stage)


def _list_query():
    return (
        select(
            deals,
            organizations.c.name.label("organization_name"),
            contacts.c.name.label("contact_name"),
        )
        .select_from(
            deals
            .outerjoin(organizations, deals.c.organization_id == organizations.c.id)
            .outerjoin(contacts, deals.c.contact_id == contacts.c.id)
        )
        .order_by(_stage_order, deals.c.position, deals.c.id)
    )


def with_figures(row: Any) -> dict[str, Any]:
    deal = dict(row)
    deal["expected_revenue"] = pipeline.expected_revenue(deal["value"], deal["probability"])
    deal["late"] = pipeline.is_late(deal["stage"], deal["close_date"])
    return deal


def _read(conn: Connection, deal_id: int) -> dict[str, Any]:
    row = conn.execute(_list_query().where(deals.c.id == deal_id)).mappings().first()
    if row is None:
        get_row(conn, deals, deal_id, "Deal")  # raises 404
    deal = with_figures(row)
    deal["timeline"] = deal_timeline(conn, deal_id)
    return deal


def _check_links(conn: Connection, values: dict[str, Any]) -> None:
    check_link(conn, organizations, values.get("organization_id"), "organization_id", "organization")
    check_link(conn, contacts, values.get("contact_id"), "contact_id", "contact")


@router.get("")
def list_deals(conn: Connection = Depends(get_conn)):
    return [with_figures(r) for r in conn.execute(_list_query()).mappings()]


@router.post("", status_code=201)
def create_deal(body: DealCreate, conn: Connection = Depends(get_conn)):
    values = body.model_dump()
    _check_links(conn, values)
    if values["probability"] is None:
        values["probability"] = pipeline.USUAL_PROBABILITY[values["stage"]]
    values["close_date"] = pipeline.closing_date(values["stage"], values["close_date"])
    deal_id = conn.execute(insert(deals).values(**values, position=0)).inserted_primary_key[0]
    pipeline.top_of_column(conn, values["stage"], deal_id)  # P5
    conn.commit()
    return _read(conn, deal_id)


@router.get("/{deal_id}")
def read_deal(deal_id: int, conn: Connection = Depends(get_conn)):
    return _read(conn, deal_id)


@router.patch("/{deal_id}")
def update_deal(deal_id: int, body: DealUpdate, conn: Connection = Depends(get_conn)):
    current = get_row(conn, deals, deal_id, "Deal")
    values = changes(body)
    _check_links(conn, values)
    pipeline.apply_update(conn, current, values)
    conn.commit()
    return _read(conn, deal_id)


@router.post("/{deal_id}/move")
def move_deal(deal_id: int, body: DealMove, conn: Connection = Depends(get_conn)):
    current = get_row(conn, deals, deal_id, "Deal")
    pipeline.move(conn, current, body.stage, body.index)
    conn.commit()
    return _read(conn, deal_id)


def delete_impact(conn: Connection, deal_id: int) -> dict:
    mine = activities.c.deal_id == deal_id
    is_stage = activities.c.kind == "stage_change"
    return {
        "activities": conn.scalar(select(func.count()).where(and_(mine, ~is_stage))),
        "stage_changes": conn.scalar(select(func.count()).where(and_(mine, is_stage))),
    }


@router.get("/{deal_id}/delete-impact")
def deal_delete_impact(deal_id: int, conn: Connection = Depends(get_conn)):
    get_row(conn, deals, deal_id, "Deal")
    return delete_impact(conn, deal_id)


@router.delete("/{deal_id}", status_code=204)
def delete_deal(deal_id: int, conn: Connection = Depends(get_conn)):
    """D3, Decision 5: stage changes go with the deal; notes, calls and emails stay, unlinked."""
    current = get_row(conn, deals, deal_id, "Deal")
    conn.execute(delete(activities).where(activities.c.deal_id == deal_id, activities.c.kind == "stage_change"))
    conn.execute(delete(deals).where(deals.c.id == deal_id))
    pipeline.renumber(conn, pipeline.column_ids(conn, current["stage"]))
    conn.commit()
