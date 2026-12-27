export type TimestampUnit = "auto" | "seconds" | "milliseconds";
export type ExplicitTimestampUnit = Exclude<TimestampUnit, "auto">;

/** Parse whole-number epochs; auto is the existing magnitude heuristic, not a unit guarantee. */
export function parseUnixTimestamp(
  raw: string,
  unit: TimestampUnit,
): { date: Date; unit: ExplicitTimestampUnit } | null {
  const trimmed = raw.trim();
  if (!/^-?\d+$/.test(trimmed)) return null;
  const numeric = Number(trimmed);
  if (!Number.isSafeInteger(numeric)) return null;
  const resolved = unit === "auto"
    ? Math.abs(numeric) >= 1_000_000_000_000 ? "milliseconds" : "seconds"
    : unit;
  const date = new Date(resolved === "milliseconds" ? numeric : numeric * 1000);
  return Number.isNaN(date.getTime()) ? null : { date, unit: resolved };
}

export function formatUnixTimestamp(date: Date, unit: ExplicitTimestampUnit): string {
  return String(unit === "milliseconds" ? date.getTime() : Math.floor(date.getTime() / 1000));
}
