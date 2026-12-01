"""Request and reply models for the CRM, with the validation rules V1 to V3."""

import re
from datetime import date, datetime
from typing import Annotated, Literal

from pydantic import (
    BaseModel,
    BeforeValidator,
    ConfigDict,
    Field,
    StrictInt,
    field_validator,
    model_validator,
)

from accountable.core.errors import invalid

Stage = Literal["new", "qualified", "proposal", "negotiation", "won", "lost"]
Status = Literal["lead", "qualified", "customer"]
Kind = Literal["note", "call", "email"]

EMAIL = re.compile(r"^[^@\s]+@[^@\s]+\.[^@\s]+$")


def _blank_to_none(value: object) -> object:
    if isinstance(value, str):
        value = value.strip()
        return value or None
    return value


def _strip(value: object) -> object:
    return value.strip() if isinstance(value, str) else value


Optional = Annotated[str | None, BeforeValidator(_blank_to_none)]
OptionalDate = Annotated[date | None, BeforeValidator(_blank_to_none)]
Required = Annotated[str, BeforeValidator(_strip), Field(min_length=1)]
Money = Annotated[StrictInt, Field(ge=0)]
Percent = Annotated[StrictInt, Field(ge=0, le=100)]


def _check_email(value: str | None) -> str | None:
    if value is not None and not EMAIL.match(value):
        raise ValueError("Enter an email address like name@example.com")
    return value


class Strict(BaseModel):
    model_config = ConfigDict(extra="forbid")


# ---------- organizations ----------


class OrganizationCreate(Strict):
    name: Required
    website: Optional = None
    industry: Optional = None
    notes: Optional = None


class OrganizationUpdate(Strict):
    name: Required | None = None
    website: Optional = None
    industry: Optional = None
    notes: Optional = None


# ---------- contacts ----------


class ContactCreate(Strict):
    name: Required
    email: Optional = None
    phone: Optional = None
    job_title: Optional = None
    organization_id: int | None = None
    status: Status = "lead"

    _email = field_validator("email")(_check_email)


class ContactUpdate(Strict):
    name: Required | None = None
    email: Optional = None
    phone: Optional = None
    job_title: Optional = None
    organization_id: int | None = None
    status: Status | None = None

    _email = field_validator("email")(_check_email)


# ---------- deals ----------


class DealCreate(Strict):
    name: Required
    stage: Stage
    value: Money
    probability: Percent | None = None
    close_date: OptionalDate = None
    organization_id: int | None = None
    contact_id: int | None = None


class DealUpdate(Strict):
    name: Required | None = None
    stage: Stage | None = None
    value: Money | None = None
    probability: Percent | None = None
    close_date: OptionalDate = None
    organization_id: int | None = None
    contact_id: int | None = None


class DealMove(Strict):
    stage: Stage
    index: Annotated[StrictInt, Field(ge=0)]


# ---------- activities ----------


class ActivityCreate(Strict):
    kind: Kind
    description: Required
    occurred_at: datetime | None = None
    follow_up_date: OptionalDate = None
    follow_up_done: bool = False
    contact_id: int | None = None
    deal_id: int | None = None

    @model_validator(mode="after")
    def _one_link(self) -> "ActivityCreate":
        if (self.contact_id is None) == (self.deal_id is None):
            raise ValueError("Log an activity on a contact or a deal, not both")
        return self


class ActivityUpdate(Strict):
    kind: Kind | None = None
    description: Required | None = None
    occurred_at: datetime | None = None
    follow_up_date: OptionalDate = None
    follow_up_done: bool | None = None


NOT_NULL = {
    "name",
    "stage",
    "value",
    "probability",
    "status",
    "kind",
    "description",
    "occurred_at",
    "follow_up_done",
}


def changes(model: BaseModel) -> dict:
    """The fields the client sent. Required columns can't be cleared with null."""
    data = model.model_dump(exclude_unset=True)
    for key in sorted(NOT_NULL & data.keys()):
        if data[key] is None:
            raise invalid(key, "This field can't be empty")
    return data
