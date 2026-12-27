import { describe, expect, it } from "vitest";
import { parseDateTimeLocalValue, toDateTimeLocalValue } from "./datetime";

describe("toDateTimeLocalValue", () => {
  it("formats a date using local time rather than UTC", () => {
    const date = new Date(2024, 0, 2, 3, 4, 5);

    expect(toDateTimeLocalValue(date)).toBe("2024-01-02T03:04");
    expect(toDateTimeLocalValue(date, true)).toBe("2024-01-02T03:04:05");
  });

  it("pads every component", () => {
    expect(toDateTimeLocalValue(new Date(2024, 10, 9, 8, 7, 6), true)).toBe("2024-11-09T08:07:06");
  });

  it("returns an empty string for an invalid date", () => {
    expect(toDateTimeLocalValue(new Date(Number.NaN))).toBe("");
  });
});


describe("native local date-time input", () => {
  it("pads early positive years and preserves milliseconds", () => {
    const date = new Date(0);
    date.setFullYear(999, 0, 2);
    date.setHours(3, 4, 5, 6);
    expect(toDateTimeLocalValue(date, true, true)).toBe("0999-01-02T03:04:05.006");
    expect(parseDateTimeLocalValue("0999-01-02T03:04:05.006")?.getTime()).toBe(date.getTime());
  });
  it("round-trips expanded positive years and rejects calendar rollover", () => {
    const value = "10000-01-02T03:04:05.123";
    const date = parseDateTimeLocalValue(value);
    expect(date && toDateTimeLocalValue(date, true, true)).toBe(value);
    expect(parseDateTimeLocalValue("2023-02-29T12:00")).toBeNull();
    expect(parseDateTimeLocalValue("0000-01-01T00:00")).toBeNull();
  });
});
