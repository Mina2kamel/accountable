// Sample records for page tests: each builder gives a complete record, and overrides change it.

import type { TimelineEntry } from "../features/activities/api";
import type { Contact, ContactDetail } from "../features/contacts/api";
import type { Dashboard, FollowUp } from "../features/dashboard/api";
import type { Deal, DealDetail } from "../features/deals/api";
import type { LinkedDeal, Organization, OrganizationDetail } from "../features/organizations/api";
import { toIsoDate } from "../shared/lib/dates";

/** Today as YYYY-MM-DD, so won and lost deals fall in "the last 6 months". */
export const today = () => toIsoDate(new Date());

export function makeOrganization(extra: Partial<Organization> = {}): Organization {
  return {
    id: 1,
    name: "Acme Ltd",
    website: "acme.example",
    industry: "Retail",
    notes: null,
    contact_count: 1,
    open_deal_count: 1,
    open_value: 5000,
    ...extra,
  };
}

export function makeLinkedDeal(extra: Partial<LinkedDeal> = {}): LinkedDeal {
  return {
    id: 10,
    name: "Shop fit-out",
    stage: "proposal",
    value: 5000,
    probability: 50,
    close_date: "2099-01-15",
    expected_revenue: 2500,
    late: false,
    ...extra,
  };
}

export function makeOrganizationDetail(
  extra: Partial<OrganizationDetail> = {},
): OrganizationDetail {
  return {
    ...makeOrganization(),
    notes: "Met at the trade fair.",
    contacts: [
      { id: 2, name: "Ada Lane", job_title: "Buyer", email: "ada@acme.example", status: "lead" },
    ],
    deals: [makeLinkedDeal()],
    ...extra,
  };
}

export function makeContact(extra: Partial<Contact> = {}): Contact {
  return {
    id: 2,
    name: "Ada Lane",
    email: "ada@acme.example",
    phone: "555 0100",
    job_title: "Buyer",
    organization_id: 1,
    organization_name: "Acme Ltd",
    status: "lead",
    ...extra,
  };
}

export function makeEntry(extra: Partial<TimelineEntry> = {}): TimelineEntry {
  return {
    id: 100,
    kind: "call",
    description: "Called about pricing",
    occurred_at: "2026-11-20T09:00:00",
    follow_up_date: null,
    follow_up_done: false,
    contact_id: 2,
    contact_name: "Ada Lane",
    deal_id: null,
    deal_name: null,
    from_stage: null,
    to_stage: null,
    linked: true,
    ...extra,
  };
}

export function makeContactDetail(extra: Partial<ContactDetail> = {}): ContactDetail {
  return { ...makeContact(), deals: [makeLinkedDeal()], timeline: [makeEntry()], ...extra };
}

export function makeDeal(extra: Partial<Deal> = {}): Deal {
  return {
    id: 10,
    name: "Shop fit-out",
    organization_id: 1,
    organization_name: "Acme Ltd",
    contact_id: 2,
    contact_name: "Ada Lane",
    stage: "proposal",
    value: 5000,
    probability: 50,
    close_date: "2099-01-15",
    position: 0,
    expected_revenue: 2500,
    late: false,
    ...extra,
  };
}

export function makeDealDetail(extra: Partial<DealDetail> = {}): DealDetail {
  return {
    ...makeDeal(),
    timeline: [makeEntry({ contact_id: null, contact_name: null, deal_id: 10 })],
    ...extra,
  };
}

export function makeFollowUp(extra: Partial<FollowUp> = {}): FollowUp {
  return {
    id: 200,
    kind: "call",
    description: "Call back about the quote",
    follow_up_date: "2026-11-30",
    contact_id: 2,
    contact_name: "Ada Lane",
    deal_id: null,
    deal_name: null,
    organization_name: "Acme Ltd",
    days: -1,
    overdue: true,
    linked: true,
    ...extra,
  };
}

export function makeDashboard(extra: Partial<Dashboard> = {}): Dashboard {
  const months = ["2026-07", "2026-08", "2026-09", "2026-10", "2026-11", "2026-12"];
  return {
    today: "2026-12-01",
    open_value: 42000,
    open_count: 7,
    expected_revenue: 18500,
    late_count: 2,
    overdue_follow_up_count: 1,
    won_this_month: { revenue: 9000, count: 1 },
    won_last_month: { month: "2026-11", revenue: 12000, won: 2 },
    win_rate: { rate: 60, won: 3, lost: 2 },
    months: months.map((month, i) => ({ month, revenue: i * 1000, won: i % 2, lost: i % 3 })),
    funnel: [
      { stage: "new", value: 30000, count: 8 },
      { stage: "qualified", value: 20000, count: 5 },
      { stage: "proposal", value: 12000, count: 3 },
      { stage: "negotiation", value: 8000, count: 2 },
      { stage: "won", value: 5000, count: 1 },
    ],
    follow_ups: [
      makeFollowUp(),
      makeFollowUp({
        id: 201,
        description: "Send the contract",
        days: 3,
        overdue: false,
        contact_id: null,
        contact_name: null,
        deal_id: 10,
        deal_name: "Shop fit-out",
      }),
    ],
    recent: [
      makeEntry(),
      makeEntry({
        id: 101,
        kind: "stage_change",
        description: "Moved from New to Qualified",
        contact_id: null,
        contact_name: null,
        deal_id: 10,
        deal_name: "Shop fit-out",
      }),
      makeEntry({
        id: 102,
        kind: "note",
        description: "Old note",
        contact_id: null,
        contact_name: null,
        linked: false,
      }),
    ],
    ...extra,
  };
}
