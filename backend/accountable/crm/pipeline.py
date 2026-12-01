"""Stages, usual probabilities and the stage rules (E4, E6, E7), plus positions on the board.

Deal create, deal update and the move endpoint all come through here, so every path
behaves the same.
"""

from datetime import date
from typing import Any

from sqlalchemy import Connection, func, insert, select, update

from accountable.core import clock
from accountable.crm.tables import activities, deals

STAGES = ["new", "qualified", "proposal", "negotiation", "won", "lost"]
OPEN_STAGES = ["new", "qualified", "proposal", "negotiation"]
CLOSED_STAGES = ["won", "lost"]
LABELS = {
    "new": "New",
    "qualified": "Qualified",
    "proposal": "Proposal",
    "negotiation": "Negotiation",
    "won": "Won",
    "lost": "Lost",
}
USUAL_PROBABILITY = {
    "new": 10,
    "qualified": 25,
    "proposal": 50,
    "negotiation": 75,
    "won": 100,
    "lost": 0,
}


def expected_revenue(value: int, probability: int) -> int:
    """E5: value × probability ÷ 100, in whole dollars."""
    return round(value * probability / 100)


def is_late(stage: str, close_date: date | None, today: date | None = None) -> bool:
    """Decision 3: open, with a close date before today."""
    if stage in CLOSED_STAGES or close_date is None:
        return False
    return close_date < (today or clock.today())


def stage_change_text(from_stage: str, to_stage: str) -> str:
    return f"Moved from {LABELS[from_stage]} to {LABELS[to_stage]}"


def closing_date(new_stage: str, close_date: date | None) -> date | None:
    """E7, Decision 2: on Won or Lost, an empty or future close date becomes today."""
    today = clock.today()
    if new_stage in CLOSED_STAGES and (close_date is None or close_date > today):
        return today
    return close_date


def stage_rules(current: dict[str, Any], changes: dict[str, Any]) -> dict[str, Any]:
    """Work out the full set of column changes for an edit that may change the stage.

    `current` is the deal as stored; `changes` holds only the fields being saved.
    A probability counts as typed when the save includes one, even if it equals the stored one
    (Decision 6): the deal form only sends it when the user typed it. Returns the changes with
    probability and close date settled.
    """
    result = dict(changes)
    new_stage = changes.get("stage", current["stage"])
    if new_stage == current["stage"]:
        result.pop("stage", None)
        return result
    typed = changes.get("probability") is not None
    if not typed:
        result["probability"] = USUAL_PROBABILITY[new_stage]
    close = changes["close_date"] if "close_date" in changes else current["close_date"]
    new_close = closing_date(new_stage, close)
    if new_close != current["close_date"] or "close_date" in changes:
        result["close_date"] = new_close
    return result


def record_stage_change(conn: Connection, deal_id: int, from_stage: str, to_stage: str) -> None:
    """E6: a stage-change entry with the time."""
    conn.execute(
        insert(activities).values(
            kind="stage_change",
            deal_id=deal_id,
            contact_id=None,
            description=stage_change_text(from_stage, to_stage),
            from_stage=from_stage,
            to_stage=to_stage,
            occurred_at=clock.now(),
            follow_up_date=None,
            follow_up_done=False,
        )
    )


# ---------- positions ----------


def column_ids(conn: Connection, stage: str, exclude: int | None = None) -> list[int]:
    query = select(deals.c.id).where(deals.c.stage == stage).order_by(deals.c.position, deals.c.id)
    if exclude is not None:
        query = query.where(deals.c.id != exclude)
    return list(conn.scalars(query))


def renumber(conn: Connection, ids: list[int]) -> None:
    """Positions 0..n-1 in the given order."""
    for position, deal_id in enumerate(ids):
        conn.execute(update(deals).where(deals.c.id == deal_id).values(position=position))


def top_of_column(conn: Connection, stage: str, deal_id: int) -> None:
    """Put a deal at the top of its column and renumber the rest (P5, P7)."""
    renumber(conn, [deal_id, *column_ids(conn, stage, exclude=deal_id)])


def next_position(conn: Connection, stage: str) -> int:
    return conn.scalar(select(func.count()).select_from(deals).where(deals.c.stage == stage)) or 0


def apply_update(conn: Connection, current: dict[str, Any], changes: dict[str, Any]) -> None:
    """Save an edit from a form (PATCH), with the stage rules. A stage change goes to the top (P7)."""
    values = stage_rules(current, changes)
    deal_id = current["id"]
    if values:
        conn.execute(update(deals).where(deals.c.id == deal_id).values(**values))
    if "stage" in values:
        record_stage_change(conn, deal_id, current["stage"], values["stage"])
        top_of_column(conn, values["stage"], deal_id)
        renumber(conn, column_ids(conn, current["stage"]))


def move(conn: Connection, current: dict[str, Any], stage: str, index: int) -> None:
    """Put a deal at `index` in `stage`'s column and renumber both columns (P3).

    The caller commits, so the whole move is one transaction.
    """
    deal_id = current["id"]
    target = column_ids(conn, stage, exclude=deal_id)
    index = max(0, min(index, len(target)))
    target.insert(index, deal_id)
    if stage != current["stage"]:
        values = stage_rules(current, {"stage": stage})
        conn.execute(update(deals).where(deals.c.id == deal_id).values(**values))
        record_stage_change(conn, deal_id, current["stage"], stage)
        renumber(conn, column_ids(conn, current["stage"], exclude=deal_id))
    renumber(conn, target)
