"""Local "today" and "now" in one place, so tests can fix the date."""

from datetime import date, datetime, timezone

_fixed: datetime | None = None


def fix(moment: datetime | None) -> None:
    """Fix the clock at a local moment (naive datetime), or pass None to use the real time."""
    global _fixed
    _fixed = moment


def now() -> datetime:
    """The computer's local time, without a time zone, to the second."""
    return (_fixed or datetime.now()).replace(microsecond=0)


def today() -> date:
    return now().date()


def utcnow() -> datetime:
    """UTC time for created_at and updated_at. With a fixed clock, local time stands in for UTC."""
    if _fixed is not None:
        return _fixed.replace(microsecond=0)
    return datetime.now(timezone.utc).replace(tzinfo=None, microsecond=0)
