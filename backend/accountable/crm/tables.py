"""The CRM's four tables, as in the spec's data model."""

from sqlalchemy import (
    Boolean,
    CheckConstraint,
    Column,
    Date,
    DateTime,
    ForeignKey,
    Integer,
    String,
    Table,
    Text,
)

from accountable.core import clock
from accountable.core.db import metadata


def _timestamps() -> list[Column]:
    return [
        Column("created_at", DateTime, nullable=False, default=clock.utcnow),
        Column("updated_at", DateTime, nullable=False, default=clock.utcnow, onupdate=clock.utcnow),
    ]


organizations = Table(
    "organizations",
    metadata,
    Column("id", Integer, primary_key=True),
    Column("name", String, nullable=False),
    Column("website", String),
    Column("industry", String),
    Column("notes", Text),
    *_timestamps(),
)

contacts = Table(
    "contacts",
    metadata,
    Column("id", Integer, primary_key=True),
    Column("name", String, nullable=False),
    Column("email", String),
    Column("phone", String),
    Column("job_title", String),
    Column("organization_id", Integer, ForeignKey("organizations.id", ondelete="SET NULL")),
    Column("status", String, nullable=False, default="lead"),
    *_timestamps(),
    CheckConstraint("status in ('lead', 'qualified', 'customer')", name="contact_status"),
)

deals = Table(
    "deals",
    metadata,
    Column("id", Integer, primary_key=True),
    Column("name", String, nullable=False),
    Column("organization_id", Integer, ForeignKey("organizations.id", ondelete="SET NULL")),
    Column("contact_id", Integer, ForeignKey("contacts.id", ondelete="SET NULL")),
    Column("stage", String, nullable=False),
    Column("value", Integer, nullable=False),
    Column("probability", Integer, nullable=False),
    Column("close_date", Date),
    Column("position", Integer, nullable=False, default=0),
    *_timestamps(),
    CheckConstraint(
        "stage in ('new', 'qualified', 'proposal', 'negotiation', 'won', 'lost')", name="deal_stage"
    ),
    CheckConstraint("value >= 0", name="deal_value"),
    CheckConstraint("probability between 0 and 100", name="deal_probability"),
)

activities = Table(
    "activities",
    metadata,
    Column("id", Integer, primary_key=True),
    Column("kind", String, nullable=False),
    Column("contact_id", Integer, ForeignKey("contacts.id", ondelete="SET NULL")),
    # Stage changes are deleted with their deal by crm/deals.py; everything else is unlinked.
    Column("deal_id", Integer, ForeignKey("deals.id", ondelete="SET NULL")),
    Column("description", Text, nullable=False),
    Column("from_stage", String),
    Column("to_stage", String),
    Column("occurred_at", DateTime, nullable=False),
    Column("follow_up_date", Date),
    Column("follow_up_done", Boolean, nullable=False, default=False),
    *_timestamps(),
    CheckConstraint("kind in ('note', 'call', 'email', 'stage_change')", name="activity_kind"),
)
