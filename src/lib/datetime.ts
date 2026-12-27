/** Formats a Date for an <input type="datetime-local"> in local time. */
export function toDateTimeLocalValue(date: Date, includeSeconds = false, includeMilliseconds = false): string {
  if (Number.isNaN(date.getTime())) return "";

  if (date.getFullYear() <= 0) return ""; // HTML datetime-local has no BCE/year zero.

  const pad = (value: number) => String(value).padStart(2, "0");
  const base = `${String(date.getFullYear()).padStart(4, "0")}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(
    date.getHours()
  )}:${pad(date.getMinutes())}`;

  const withSeconds = `${base}:${pad(date.getSeconds())}`;
  if (includeMilliseconds) return `${withSeconds}.${String(date.getMilliseconds()).padStart(3, "0")}`;
  return includeSeconds ? withSeconds : base;
}


/** Parse native local datetime values without Date.parse's expanded-year ambiguity. */
export function parseDateTimeLocalValue(value: string): Date | null {
  const match = /^(\d{4,})-(\d{2})-(\d{2})T(\d{2}):(\d{2})(?::(\d{2})(?:\.(\d{1,3}))?)?$/.exec(value);
  if (!match) return null;
  const [, yearText, monthText, dayText, hourText, minuteText, secondText = "0", fraction = ""] = match;
  const [year, month, day, hour, minute, second, ms] = [
    yearText, monthText, dayText, hourText, minuteText, secondText, fraction.padEnd(3, "0"),
  ].map(Number);
  if (!Number.isSafeInteger(year) || year <= 0) return null;
  const date = new Date(0);
  date.setFullYear(year, month - 1, day);
  date.setHours(hour, minute, second, ms);
  return date.getFullYear() === year && date.getMonth() === month - 1 && date.getDate() === day &&
    date.getHours() === hour && date.getMinutes() === minute && date.getSeconds() === second &&
    date.getMilliseconds() === ms ? date : null;
}
