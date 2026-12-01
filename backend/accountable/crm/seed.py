"""Sample data with dates relative to today (S1 to S3, Decision 12).

Run `uv run python -m accountable.crm.seed` (or `npm run seed`) to wipe the database and refill it.
For a given "today" and time, the data is always the same.
"""

import calendar
from datetime import date, datetime, time, timedelta
from itertools import pairwise

from sqlalchemy import Engine, insert

from accountable.core import clock
from accountable.core.config import db_path
from accountable.core.db import make_engine, metadata
from accountable.crm.common import insert_row
from accountable.crm.pipeline import STAGES, USUAL_PROBABILITY, stage_change_text
from accountable.crm.tables import activities, contacts, deals, organizations

ORGANIZATIONS = [
    (
        "Northwind Logistics",
        "Logistics",
        "northwindlogistics.com",
        "Regional freight and warehousing. Runs 14 depots.",
    ),
    (
        "Bluepeak Health",
        "Healthcare",
        "bluepeakhealth.org",
        "Group of 9 clinics. Decisions go through the operations board.",
    ),
    (
        "Lumen Retail Group",
        "Retail",
        "lumenretail.com",
        "Fashion and home stores across the north west.",
    ),
    (
        "Harbor & Finch Legal",
        "Legal",
        "harborfinch.law",
        "Mid-size law firm. Careful buyers, long reviews.",
    ),
    ("Cobalt Foods", "Food and drink", "cobaltfoods.co", "Restaurant group with central kitchens."),
    ("Arden Manufacturing", "Manufacturing", "ardenmfg.com", "Precision parts. Two plants."),
    ("Marlow Hotels", "Hospitality", "marlowhotels.com", "Boutique hotels, 6 sites."),
    (
        "Sable Analytics",
        "Software",
        "sable-analytics.io",
        "Data consultancy. Long-standing customer.",
    ),
    ("Tideway Energy", "Energy", "tidewayenergy.com", "Grid services and solar farms."),
    ("Kestrel Software", "Software", "kestrelsoftware.dev", None),
]

# name, organization, job title, status, phone
CONTACTS = [
    ("Marcus Hale", "Cobalt Foods", "Head of Operations", "customer", "+1 415 555 0142"),
    ("Elena Ruiz", "Cobalt Foods", "Executive Chef", "qualified", "+1 415 555 0178"),
    ("Priya Raman", "Sable Analytics", "Chief Data Officer", "customer", "+1 646 555 0110"),
    ("Daniel Brooks", "Sable Analytics", "Finance Director", "qualified", None),
    ("Tom Becker", "Tideway Energy", "Procurement Lead", "customer", "+1 303 555 0191"),
    ("Nadia Petrov", "Tideway Energy", "Grid Operations Manager", "lead", None),
    ("Ana Silva", "Lumen Retail Group", "Store Operations Lead", "lead", "+1 312 555 0133"),
    ("James Whitfield", "Lumen Retail Group", "CIO", "customer", "+1 312 555 0167"),
    ("Grace Okafor", "Bluepeak Health", "Practice Manager", "qualified", "+1 617 555 0125"),
    ("Samuel Ortiz", "Bluepeak Health", "IT Director", "customer", None),
    ("Helen Marsh", "Harbor & Finch Legal", "Managing Partner", "qualified", "+1 202 555 0156"),
    ("Oliver Grant", "Harbor & Finch Legal", "Knowledge Manager", "customer", None),
    ("Ruth Adeyemi", "Northwind Logistics", "Fleet Manager", "qualified", "+1 206 555 0119"),
    ("Liam Carter", "Northwind Logistics", "Warehouse Director", "customer", "+1 206 555 0184"),
    (
        "Sofia Lindqvist",
        "Marlow Hotels",
        "Guest Experience Director",
        "qualified",
        "+1 305 555 0102",
    ),
    ("Ben Howell", "Marlow Hotels", "Facilities Manager", "lead", None),
    ("Kenji Watanabe", "Arden Manufacturing", "Plant Manager", "qualified", "+1 734 555 0147"),
    ("Claire Dubois", "Arden Manufacturing", "Operations Director", "lead", None),
    ("Rachel Kim", "Kestrel Software", "VP Sales", "customer", "+1 512 555 0163"),
    ("Mateo Rossi", "Kestrel Software", "Sales Ops Analyst", "lead", None),
    ("Fatima Noor", "Bluepeak Health", "Clinic Lead, Eastside", "lead", None),
    ("Owen Price", "Tideway Energy", "Sustainability Manager", "lead", None),
    ("Isla Morgan", "Lumen Retail Group", "Head of Loyalty", "qualified", None),
    ("Jordan Pike", None, "Independent consultant", "lead", "+1 503 555 0170"),
    ("Sam Ortega", None, "Event organiser", "qualified", None),
]

# name, organization, main contact, stage, value, probability (None: usual), close date rule
# Close date rules: ("days", n) from today, or ("month", months back, day of month).
DEALS = [
    (
        "Fleet tracking pilot",
        "Northwind Logistics",
        "Ruth Adeyemi",
        "new",
        18000,
        None,
        ("days", 66),
    ),
    (
        "Clinic scheduling rollout",
        "Bluepeak Health",
        "Grace Okafor",
        "new",
        24000,
        None,
        ("days", 81),
    ),
    ("Website refresh", None, "Jordan Pike", "new", 9500, None, ("days", 51)),
    (
        "Contract review suite",
        "Harbor & Finch Legal",
        "Helen Marsh",
        "qualified",
        32000,
        None,
        ("days", 24),
    ),
    (
        "Kitchen ops platform",
        "Cobalt Foods",
        "Marcus Hale",
        "qualified",
        27500,
        None,
        ("days", -11),
    ),
    (
        "Plant maintenance plan",
        "Arden Manufacturing",
        "Kenji Watanabe",
        "proposal",
        64000,
        None,
        ("days", 17),
    ),
    ("Guest app redesign", "Marlow Hotels", "Sofia Lindqvist", "proposal", 41000, 60, ("days", -5)),
    (
        "Data platform renewal",
        "Sable Analytics",
        "Priya Raman",
        "negotiation",
        46500,
        None,
        ("days", -4),
    ),
    (
        "Grid monitoring licence",
        "Tideway Energy",
        "Tom Becker",
        "negotiation",
        88000,
        None,
        ("days", 10),
    ),
    (
        "Warehouse sensors",
        "Northwind Logistics",
        "Liam Carter",
        "won",
        47500,
        None,
        ("month", 0, 6),
    ),
    ("Patient portal", "Bluepeak Health", "Samuel Ortiz", "won", 61000, None, ("month", 1, 22)),
    ("Menu pricing tool", "Cobalt Foods", "Marcus Hale", "won", 36000, None, ("month", 2, 25)),
    ("Sales dashboards", "Kestrel Software", "Rachel Kim", "won", 48500, None, ("month", 2, 10)),
    (
        "Matter tracking",
        "Harbor & Finch Legal",
        "Oliver Grant",
        "won",
        29000,
        None,
        ("month", 3, 19),
    ),
    ("Loyalty program", "Lumen Retail Group", "Isla Morgan", "won", 52500, None, ("month", 4, 28)),
    ("Energy audit app", "Tideway Energy", "Tom Becker", "won", 38000, None, ("month", 5, 17)),
    ("Room sensor pilot", "Marlow Hotels", "Ben Howell", "lost", 22000, None, ("month", 0, 3)),
    ("ERP connector", "Arden Manufacturing", "Claire Dubois", "lost", 34000, None, ("month", 1, 9)),
    ("Billing migration", "Sable Analytics", "Daniel Brooks", "lost", 18500, None, ("month", 3, 5)),
    ("Pop-up shop kiosks", None, "Sam Ortega", "lost", 15000, None, ("month", 4, 14)),
]

# The stage a lost deal was in just before Lost.
LOST_FROM = {
    "Room sensor pilot": "proposal",
    "ERP connector": "negotiation",
    "Billing migration": "qualified",
    "Pop-up shop kiosks": "new",
}

# Activities with a story: kind, contact or deal ("c:" / "d:" / None for unlinked), description,
# minutes before now that it happened, follow-up days from today (None: no follow-up), done.
STORY = [
    ("call", "c:Priya Raman", "Agreed renewal terms, waiting on legal sign-off", 95, None, False),
    ("email", "c:Tom Becker", "Sent revised licence quote", 60 * 18, 1, False),
    ("note", "d:Guest app redesign", "Budget confirmed for Q1", 60 * 29, None, False),
    ("call", "c:Elena Ruiz", "Discussed kitchen rollout timeline", 60 * 50, None, False),
    ("note", None, "Asked for references from other clinics", 60 * 24 * 5, None, False),
    ("email", "c:Grace Okafor", "Shared case study and pricing sheet", 60 * 24 * 7, None, False),
    ("call", "c:Marcus Hale", "Call back about kitchen rollout", 60 * 24 * 10, -7, False),
    ("email", "d:Guest app redesign", "Send proposal draft", 60 * 24 * 9, -4, False),
    ("note", "d:Data platform renewal", "Chase legal sign-off on renewal", 60 * 24 * 3, -1, False),
    (
        "call",
        "d:Clinic scheduling rollout",
        "Product demo for clinic managers",
        60 * 24 * 2,
        3,
        False,
    ),
    ("email", "c:Ana Silva", "Intro call with store ops lead", 60 * 24 * 1 + 200, 6, False),
    ("note", "c:Helen Marsh", "Send security questionnaire answers", 60 * 24 * 12, -9, True),
    (
        "call",
        "c:Kenji Watanabe",
        "Walked through maintenance plan options",
        60 * 24 * 6,
        None,
        False,
    ),
    (
        "email",
        "d:Plant maintenance plan",
        "Sent proposal with three service tiers",
        60 * 24 * 4,
        12,
        False,
    ),
    ("call", "c:Ruth Adeyemi", "First call about tracking 120 vans", 60 * 24 * 14, None, False),
]

TEMPLATES = {
    "note": [
        "Prefers email over phone for anything with numbers",
        "Budget review happens at the start of each quarter",
        "Mentioned a competitor quote, about 10% lower",
        "Wants a reference from a similar business",
        "New decision maker joining next month",
        "Happy with onboarding so far",
    ],
    "call": [
        "Check-in call about current needs",
        "Talked through pricing and contract length",
        "Answered questions about data security",
        "Agreed next steps and a date for the demo",
        "Quick call to confirm the start date",
        "Discussed rollout to a second site",
    ],
    "email": [
        "Sent product overview and case study",
        "Followed up on last week's call",
        "Shared draft statement of work",
        "Sent meeting notes and next steps",
        "Replied to questions on support hours",
        "Sent invoice and welcome pack",
    ],
}


def _close_date(rule: tuple, today: date) -> date:
    if rule[0] == "days":
        return today + timedelta(days=rule[1])
    _, back, day = rule
    index = today.year * 12 + (today.month - 1) - back
    year, month = index // 12, index % 12 + 1
    day = min(day, calendar.monthrange(year, month)[1])
    result = date(year, month, day)
    return min(result, today)


def _path(stage: str, name: str) -> list[str]:
    """The stages a deal went through, from New to where it is now."""
    if stage == "lost":
        before = LOST_FROM[name]
        return [*STAGES[: STAGES.index(before) + 1], "lost"]
    return STAGES[: STAGES.index(stage) + 1]


def _working_hours(when: datetime, latest: datetime) -> datetime:
    """Keep sample times between 08:00 and 18:59, as a salesperson's day, and never in the future."""
    if when.hour < 8 or when.hour > 18:
        when = when.replace(hour=8 + when.hour % 11)
    return min(when, latest).replace(microsecond=0)


def seed(engine: Engine) -> dict[str, int]:
    """Wipe every table and fill it with the sample data. Returns the counts."""
    metadata.drop_all(engine)
    metadata.create_all(engine)
    now = clock.now()
    today = now.date()
    latest = now - timedelta(minutes=30)
    counts = {"organizations": 0, "contacts": 0, "deals": 0, "activities": 0, "stage_changes": 0}

    with engine.begin() as conn:
        org_ids: dict[str, int] = {}
        for i, (name, industry, website, notes) in enumerate(ORGANIZATIONS):
            created = now - timedelta(days=200 - i * 3)
            org_ids[name] = insert_row(
                conn,
                organizations,
                name=name,
                industry=industry,
                website=website,
                notes=notes,
                created_at=created,
                updated_at=created,
            )
        counts["organizations"] = len(org_ids)

        contact_ids: dict[str, int] = {}
        for i, (name, org, title, status, phone) in enumerate(CONTACTS):
            first, last = name.lower().split(" ", 1)
            domain = next((o[2] for o in ORGANIZATIONS if o[0] == org), "mail.com")
            created = now - timedelta(days=190 - i * 4)
            contact_ids[name] = insert_row(
                conn,
                contacts,
                name=name,
                email=f"{first}.{last.replace(' ', '')}@{domain}",
                phone=phone,
                job_title=title,
                organization_id=org_ids.get(org),
                status=status,
                created_at=created,
                updated_at=created,
            )
        counts["contacts"] = len(contact_ids)

        deal_ids: dict[str, int] = {}
        positions = {s: 0 for s in STAGES}
        for i, (name, org, contact, stage, value, probability, rule) in enumerate(DEALS):
            close = _close_date(rule, today)
            if stage in ("won", "lost"):
                end = datetime.combine(close, time(16, 30)) - timedelta(minutes=i * 7)
                created = end - timedelta(days=38)
            else:
                end = latest - timedelta(days=i % 4, minutes=i * 41)
                created = now - timedelta(days=40 + i * 6)
            end = min(end, latest)
            deal_ids[name] = insert_row(
                conn,
                deals,
                name=name,
                organization_id=org_ids.get(org),
                contact_id=contact_ids[contact],
                stage=stage,
                value=value,
                probability=probability if probability is not None else USUAL_PROBABILITY[stage],
                close_date=close,
                position=positions[stage],
                created_at=created,
                updated_at=end,
            )
            positions[stage] += 1

            # Stage-change history, spread from creation to the last move.
            path = _path(stage, name)
            steps = list(pairwise(path))
            for n, (a, b) in enumerate(steps, start=1):
                when = created + (end - created) * n / len(steps)
                conn.execute(
                    insert(activities).values(
                        kind="stage_change",
                        deal_id=deal_ids[name],
                        description=stage_change_text(a, b),
                        from_stage=a,
                        to_stage=b,
                        occurred_at=_working_hours(when, latest),
                        follow_up_done=False,
                        created_at=when,
                        updated_at=when,
                    )
                )
                counts["stage_changes"] += 1
        counts["deals"] = len(deal_ids)

        def link(ref: str | None) -> dict[str, int | None]:
            if ref is None:
                return {"contact_id": None, "deal_id": None}
            if ref.startswith("c:"):
                return {"contact_id": contact_ids[ref[2:]], "deal_id": None}
            return {"contact_id": None, "deal_id": deal_ids[ref[2:]]}

        def add(
            kind: str, ref: str | None, text: str, when: datetime, follow: int | None, done: bool
        ) -> None:
            conn.execute(
                insert(activities).values(
                    kind=kind,
                    description=text,
                    occurred_at=_working_hours(when, latest),
                    follow_up_date=today + timedelta(days=follow) if follow is not None else None,
                    follow_up_done=done,
                    created_at=when,
                    updated_at=when,
                    **link(ref),
                )
            )
            counts["activities"] += 1

        for kind, ref, text, minutes, follow, done in STORY:
            add(kind, ref, text, now - timedelta(minutes=minutes), follow, done)

        # The rest: everyday notes, calls and emails over the last 6 months, the same each time.
        refs = [f"c:{c[0]}" for c in CONTACTS] + [f"d:{d[0]}" for d in DEALS]
        kinds = ["call", "email", "note"]
        for i in range(45):
            kind = kinds[i % 3]
            ref = refs[(i * 7) % len(refs)]
            text = TEMPLATES[kind][(i // 3) % len(TEMPLATES[kind])]
            when = now - timedelta(
                days=8 + (i * 37) % 170, hours=(i * 5) % 9, minutes=(i * 13) % 60
            )
            follow = -(20 + i) if i % 9 == 0 else None  # a few old follow-ups, already done
            add(kind, ref, text, when, follow, follow is not None)

    return counts


def main() -> None:
    path = db_path()
    engine = make_engine(path)
    counts = seed(engine)
    engine.dispose()
    print(
        f"Sample data loaded into {path}: {counts['organizations']} organizations, {counts['contacts']} contacts, "
        f"{counts['deals']} deals, {counts['activities']} activities."
    )


if __name__ == "__main__":
    main()
