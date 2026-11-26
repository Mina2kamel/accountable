// Money is whole US dollars, always shown with its currency (Decision 9).

const whole = new Intl.NumberFormat("en-US", { maximumFractionDigits: 0 });

/** Full amount for tables, cards and forms: "$48,500 USD". */
export function formatMoney(value: number): string {
  return `$${whole.format(Math.round(value))} USD`;
}

/** Full amount without the currency, for places where USD is said once nearby. */
export function formatDollars(value: number): string {
  return `$${whole.format(Math.round(value))}`;
}

function trim(n: number, digits: number): string {
  return n.toFixed(digits).replace(/\.?0+$/, "");
}

/** Short form for dashboard tiles and chart axes: "$1.2M", "$40K", "$47.5K".
 *  Pass { currency: true } to add " USD". */
export function shortMoney(value: number, options: { currency?: boolean } = {}): string {
  const n = Math.round(value);
  const abs = Math.abs(n);
  let text: string;
  if (abs >= 1_000_000) text = `$${trim(n / 1_000_000, 2)}M`;
  else if (abs >= 1_000) text = `$${trim(n / 1_000, 1)}K`;
  else text = `$${n}`;
  return options.currency ? `${text} USD` : text;
}

export function expectedRevenue(value: number, probability: number): number {
  return Math.round((value * probability) / 100);
}
