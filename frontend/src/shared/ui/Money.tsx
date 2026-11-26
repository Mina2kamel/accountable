import { formatMoney } from "../lib/money";

export function Money({ value, className }: { value: number; className?: string }) {
  return <span className={`mono ${className ?? ""}`.trim()}>{formatMoney(value)}</span>;
}
