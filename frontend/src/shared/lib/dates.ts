// Date labels. Dates without a time come from the API as "YYYY-MM-DD"; times as
// "YYYY-MM-DDTHH:MM:SS" in the computer's local time. Both are read as local dates.

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const LONG_MONTHS = [
  "January",
  "February",
  "March",
  "April",
  "May",
  "June",
  "July",
  "August",
  "September",
  "October",
  "November",
  "December",
];
const DAYS = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];

/** "2026-12-12" or a Date to a local Date at midnight. */
export function parseDate(value: string | Date): Date {
  if (value instanceof Date)
    return new Date(value.getFullYear(), value.getMonth(), value.getDate());
  const [y, m, d] = value.slice(0, 10).split("-").map(Number);
  return new Date(y, m - 1, d);
}

/** "2026-11-25T10:42:00" to a local Date. */
export function parseDateTime(value: string): Date {
  const [datePart, timePart = "00:00:00"] = value.split("T");
  const [y, m, d] = datePart.split("-").map(Number);
  const [hh, mm, ss] = timePart.split(":").map((x) => parseInt(x, 10));
  return new Date(y, m - 1, d, hh || 0, mm || 0, ss || 0);
}

const pad = (n: number) => String(n).padStart(2, "0");

/** A local Date to "YYYY-MM-DD". */
export function toIsoDate(date: Date): string {
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

/** A local Date to "YYYY-MM-DDTHH:MM", the value a datetime-local input takes. */
export function toLocalInput(date: Date): string {
  return `${toIsoDate(date)}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

/** "12 Dec 2026". */
export function formatDate(value: string | Date | null | undefined): string {
  if (!value) return "";
  const d = parseDate(value);
  return `${d.getDate()} ${MONTHS[d.getMonth()]} ${d.getFullYear()}`;
}

/** "Wednesday, 25 November". */
export function formatLongDay(value: string | Date): string {
  const d = parseDate(value);
  return `${DAYS[d.getDay()]}, ${d.getDate()} ${LONG_MONTHS[d.getMonth()]}`;
}

/** "Nov" for "2026-11". */
export function monthLabel(month: string): string {
  return MONTHS[Number(month.slice(5, 7)) - 1];
}

/** Whole days from `from` to `to`, by calendar date. */
export function daysBetween(from: Date, to: Date): number {
  const a = Date.UTC(from.getFullYear(), from.getMonth(), from.getDate());
  const b = Date.UTC(to.getFullYear(), to.getMonth(), to.getDate());
  return Math.round((b - a) / 86_400_000);
}

/** "Today, 10:42", "Yesterday, 16:30", "23 Nov, 14:20", or "23 Nov 2025, 14:20" in another year. */
export function formatWhen(value: string, now: Date = new Date()): string {
  const d = parseDateTime(value);
  const time = `${pad(d.getHours())}:${pad(d.getMinutes())}`;
  const diff = daysBetween(d, now);
  if (diff === 0) return `Today, ${time}`;
  if (diff === 1) return `Yesterday, ${time}`;
  const day = `${d.getDate()} ${MONTHS[d.getMonth()]}`;
  return d.getFullYear() === now.getFullYear()
    ? `${day}, ${time}`
    : `${day} ${d.getFullYear()}, ${time}`;
}

/** Days until a due date: "7 days overdue", "1 day overdue", "Today", "Tomorrow", "In 3 days". */
export function dueLabel(days: number): string {
  if (days < -1) return `${-days} days overdue`;
  if (days === -1) return "1 day overdue";
  if (days === 0) return "Today";
  if (days === 1) return "Tomorrow";
  return `In ${days} days`;
}

/** Day and short month for a calendar tile: { day: "18", month: "Nov" }. */
export function calendarTile(value: string): { day: string; month: string } {
  const d = parseDate(value);
  return { day: String(d.getDate()), month: MONTHS[d.getMonth()] };
}
