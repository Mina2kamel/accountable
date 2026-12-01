import {
  dueLabel,
  formatDate,
  formatLongDay,
  formatWhen,
  monthLabel,
  parseDate,
  toIsoDate,
} from "./dates";

const now = new Date(2026, 10, 25, 15, 0); // Wednesday 25 November 2026, 15:00

describe("dates", () => {
  it("formats a date", () => {
    expect(formatDate("2026-12-12")).toBe("12 Dec 2026");
    expect(formatDate("2027-01-05")).toBe("5 Jan 2027");
    expect(formatDate(null)).toBe("");
  });

  it("reads a date as a local date, with no time zone shift", () => {
    expect(toIsoDate(parseDate("2026-03-01"))).toBe("2026-03-01");
  });

  it("formats when something happened", () => {
    expect(formatWhen("2026-11-25T10:42:00", now)).toBe("Today, 10:42");
    expect(formatWhen("2026-11-24T16:30:00", now)).toBe("Yesterday, 16:30");
    expect(formatWhen("2026-11-23T14:20:00", now)).toBe("23 Nov, 14:20");
    expect(formatWhen("2025-11-23T09:05:00", now)).toBe("23 Nov 2025, 09:05");
  });

  it("labels due dates", () => {
    expect(dueLabel(-7)).toBe("7 days overdue");
    expect(dueLabel(-1)).toBe("1 day overdue");
    expect(dueLabel(0)).toBe("Today");
    expect(dueLabel(1)).toBe("Tomorrow");
    expect(dueLabel(3)).toBe("In 3 days");
  });

  it("formats the greeting day and month labels", () => {
    expect(formatLongDay("2026-11-25")).toBe("Wednesday, 25 November");
    expect(monthLabel("2026-06")).toBe("Jun");
  });
});
