"""The dashboard: every figure in one reply, worked out from current data on each call (H1 to H7)."""

from datetime import date, datetime
from typing import Any

from fastapi import APIRouter
from sqlalchemy import Connection, func, select

from accountable.core import clock
from accountable.core.db import Conn
from accountable.crm import activities as activity_module
from accountable.crm.pipeline import OPEN_STAGES, expected_revenue, is_late
from accountable.crm.tables import activities, contacts, deals, organizations

router = APIRouter(prefix="/api/dashboard", tags=["dashboard"])

MONTHS = 6
FUNNEL_STAGES = [*OPEN_STAGES, "won"]


def month_start(day: date, back: int = 0) -> date:
    """First day of the month `back` months before `day`'s month."""
    index = day.year * 12 + (day.month - 1) - back
    return date(index // 12, index % 12 + 1, 1)


def month_key(day: date) -> str:
    return f"{day.year:04d}-{day.month:02d}"


def months_window(today: date) -> list[str]:
    return [month_key(month_start(today, back)) for back in range(MONTHS - 1, -1, -1)]


def funnel(conn: Connection, since: date) -> list[dict[str, Any]]:
    """Decision 4: value reaching each open stage and Won, for deals created since `since`.

    An open deal reaches its stage and every open stage before it; a won deal reaches them all;
    a lost deal reaches the stage it was in just before Lost (New if there's no record).
    """
    rows = (
        conn.execute(
            select(deals.c.id, deals.c.stage, deals.c.value).where(
                deals.c.created_at >= datetime.combine(since, datetime.min.time())
            )
        )
        .mappings()
        .all()
    )
    lost_ids = [r["id"] for r in rows if r["stage"] == "lost"]
    before_lost: dict[int, str] = {}
    if lost_ids:
        entries = conn.execute(
            select(activities.c.deal_id, activities.c.from_stage)
            .where(
                activities.c.kind == "stage_change",
                activities.c.to_stage == "lost",
                activities.c.deal_id.in_(lost_ids),
            )
            .order_by(activities.c.occurred_at, activities.c.id)
        )
        for deal_id, from_stage in entries:
            before_lost[deal_id] = from_stage  # the latest one wins

    value = dict.fromkeys(FUNNEL_STAGES, 0)
    count = dict.fromkeys(FUNNEL_STAGES, 0)
    for r in rows:
        if r["stage"] == "won":
            reached = len(FUNNEL_STAGES)
        elif r["stage"] == "lost":
            last = before_lost.get(r["id"], "new")
            reached = FUNNEL_STAGES.index(last) + 1 if last in OPEN_STAGES else 1
        else:
            reached = FUNNEL_STAGES.index(r["stage"]) + 1
        for stage in FUNNEL_STAGES[:reached]:
            value[stage] += r["value"]
            count[stage] += 1
    return [{"stage": s, "value": value[s], "count": count[s]} for s in FUNNEL_STAGES]


def follow_ups(conn: Connection, today: date) -> list[dict[str, Any]]:
    """Every follow-up not done, soonest date first, so overdue ones come first (H6)."""
    contact = contacts.alias("fu_contact")
    deal = deals.alias("fu_deal")
    contact_org = organizations.alias("fu_contact_org")
    deal_org = organizations.alias("fu_deal_org")
    rows = conn.execute(
        select(
            activities.c.id,
            activities.c.kind,
            activities.c.description,
            activities.c.follow_up_date,
            activities.c.contact_id,
            activities.c.deal_id,
            contact.c.name.label("contact_name"),
            deal.c.name.label("deal_name"),
            func.coalesce(contact_org.c.name, deal_org.c.name).label("organization_name"),
        )
        .select_from(
            activities.outerjoin(contact, activities.c.contact_id == contact.c.id)
            .outerjoin(deal, activities.c.deal_id == deal.c.id)
            .outerjoin(contact_org, contact.c.organization_id == contact_org.c.id)
            .outerjoin(deal_org, deal.c.organization_id == deal_org.c.id)
        )
        .where(
            activities.c.follow_up_date.is_not(None),
            activities.c.follow_up_done.is_(False),
            activities.c.kind != "stage_change",
        )
        .order_by(activities.c.follow_up_date, activities.c.occurred_at, activities.c.id)
    ).mappings()
    result = []
    for r in rows:
        item = dict(r)
        item["days"] = (r["follow_up_date"] - today).days
        item["overdue"] = item["days"] < 0
        item["linked"] = r["contact_id"] is not None or r["deal_id"] is not None
        result.append(item)
    return result


def dashboard(conn: Connection) -> dict[str, Any]:
    today = clock.today()
    window_start = month_start(today, MONTHS - 1)
    this_month, last_month = month_key(today), month_key(month_start(today, 1))
    keys = months_window(today)

    all_deals = conn.execute(
        select(deals.c.stage, deals.c.value, deals.c.probability, deals.c.close_date)
    ).all()
    open_deals = [d for d in all_deals if d.stage in OPEN_STAGES]

    revenue, won, lost = (dict.fromkeys(keys, 0) for _ in range(3))
    for d in all_deals:
        key = month_key(d.close_date) if d.close_date is not None else None
        if key not in revenue:
            continue
        if d.stage == "won":
            revenue[key] += d.value
            won[key] += 1
        elif d.stage == "lost":
            lost[key] += 1
    won6, lost6 = sum(won.values()), sum(lost.values())

    last = {"revenue": 0, "won": 0}
    for d in all_deals:
        if d.stage == "won" and d.close_date is not None and month_key(d.close_date) == last_month:
            last["revenue"] += d.value
            last["won"] += 1

    upcoming = follow_ups(conn, today)
    return {
        "today": today,
        "open_value": sum(d.value for d in open_deals),
        "open_count": len(open_deals),
        "expected_revenue": sum(expected_revenue(d.value, d.probability) for d in open_deals),
        "late_count": sum(1 for d in open_deals if is_late(d.stage, d.close_date, today)),
        "overdue_follow_up_count": sum(1 for f in upcoming if f["overdue"]),
        "won_this_month": {
            "revenue": revenue[this_month],
            "count": won[this_month],
        },
        "won_last_month": {"month": last_month, **last},
        "win_rate": {
            "rate": round(won6 * 100 / (won6 + lost6)) if won6 + lost6 else None,
            "won": won6,
            "lost": lost6,
        },
        "months": [
            {"month": k, "revenue": revenue[k], "won": won[k], "lost": lost[k]} for k in keys
        ],
        "funnel": funnel(conn, window_start),
        "follow_ups": upcoming,
        "recent": activity_module.recent(conn, 10),
    }


@router.get("")
def read_dashboard(conn: Conn):
    return dashboard(conn)
