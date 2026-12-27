import { describe, expect, it } from "vitest";
import { formatUnixTimestamp, parseUnixTimestamp } from "./unixTimestamp";

describe("Unix timestamp units", () => {
  it("retains the old automatic heuristic and allows explicit historical milliseconds", () => {
    expect(parseUnixTimestamp("1700000000", "auto")?.unit).toBe("seconds");
    expect(parseUnixTimestamp("1700000000123", "auto")?.unit).toBe("milliseconds");
    expect(parseUnixTimestamp("946684800000", "milliseconds")?.date.toISOString()).toBe("2000-01-01T00:00:00.000Z");
    expect(parseUnixTimestamp("946684800000", "auto")?.unit).toBe("seconds");
  });

  it("preserves negative and small millisecond values, including their fraction of a second", () => {
    const parsed = parseUnixTimestamp("-123", "milliseconds")!;
    expect(parsed.date.toISOString()).toBe("1969-12-31T23:59:59.877Z");
    expect(formatUnixTimestamp(parsed.date, "milliseconds")).toBe("-123");
    expect(formatUnixTimestamp(parsed.date, "seconds")).toBe("-1");
    expect(parseUnixTimestamp("12", "milliseconds")?.date.getTime()).toBe(12);
    expect(parseUnixTimestamp("12", "seconds")?.date.getTime()).toBe(12000);
  });

  it("rejects invalid values and dates beyond the representable range", () => {
    for (const value of ["", "1.2", "1e3", "NaN", "9007199254740992"]) {
      expect(parseUnixTimestamp(value, "milliseconds")).toBeNull();
    }
    expect(parseUnixTimestamp("8640000000000001", "milliseconds")).toBeNull();
    expect(parseUnixTimestamp("999999999999", "seconds")).not.toBeNull();
  });
});
