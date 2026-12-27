import { useState } from "react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Clock } from "lucide-react";
import { parseDateTimeLocalValue, toDateTimeLocalValue } from "@/lib/datetime";
import { formatUnixTimestamp, parseUnixTimestamp, type TimestampUnit } from "@/lib/unixTimestamp";

const units = [
  { value: "auto", label: "Auto" },
  { value: "seconds", label: "Seconds" },
  { value: "milliseconds", label: "Milliseconds" },
] as const;

const UnixTimestampTool = () => {
  const initialDate = new Date();
  const initialSeconds = Math.floor(initialDate.getTime() / 1000);
  const [unit, setUnit] = useState<TimestampUnit>("auto");
  const [timestamp, setTimestamp] = useState(String(initialSeconds));
  const [dateInput, setDateInput] = useState(toDateTimeLocalValue(initialDate, true));
  const [error, setError] = useState("");

  const parsedTimestamp = parseUnixTimestamp(timestamp, unit);
  const date = parsedTimestamp?.date;
  const resolvedUnit = parsedTimestamp?.unit ?? (unit === "milliseconds" ? "milliseconds" : "seconds");
  const precise = resolvedUnit === "milliseconds";

  const updateFromDate = (date: Date, nextUnit: TimestampUnit) => {
    const explicitUnit = nextUnit === "auto" ? resolvedUnit : nextUnit;
    const value = formatUnixTimestamp(date, explicitUnit);
    // If an edited date no longer fits the auto heuristic, keep its exact interpretation.
    if (nextUnit === "auto" && parseUnixTimestamp(value, "auto")?.unit !== explicitUnit) {
      setUnit(explicitUnit);
    }
    setTimestamp(value);
    const normalized = parseUnixTimestamp(value, explicitUnit)?.date;
    setDateInput(normalized ? toDateTimeLocalValue(normalized, true, explicitUnit === "milliseconds") : "");
    setError("");
  };

  const updateTimestamp = (value: string, nextUnit: TimestampUnit = unit) => {
    setTimestamp(value);
    if (!value.trim()) {
      setDateInput("");
      setError("");
      return;
    }
    const parsed = parseUnixTimestamp(value, nextUnit);
    if (!parsed) {
      setDateInput("");
      setError("Enter a whole-number Unix timestamp in seconds or milliseconds.");
      return;
    }
    setDateInput(toDateTimeLocalValue(parsed.date, true, parsed.unit === "milliseconds"));
    setError("");
  };

  const updateDate = (value: string) => {
    setDateInput(value);
    if (!value) {
      setTimestamp("");
      setError("");
      return;
    }
    const parsed = parseDateTimeLocalValue(value);
    if (!parsed) {
      setTimestamp("");
      setError("Enter a valid date and time.");
      return;
    }
    updateFromDate(parsed, unit);
  };

  const useNow = () => {
    updateFromDate(new Date(), unit);
  };

  return (
    <div className="max-w-xl space-y-4">
      <div>
        <span className="mb-2 block font-mono text-xs text-muted-foreground">Timestamp unit</span>
        <div className="flex flex-wrap gap-2" role="group" aria-label="Timestamp unit">
          {units.map((option) => (
            <button
              key={option.value}
              type="button"
              aria-pressed={unit === option.value}
              onClick={() => {
                setUnit(option.value);
                updateTimestamp(timestamp, option.value);
              }}
              className={`touch-target-y focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background rounded-md border px-3 py-1.5 font-mono text-xs transition-colors duration-150 ${unit === option.value ? "border-primary bg-primary text-primary-foreground" : "border-border bg-secondary text-muted-foreground hover:text-foreground"}`}
            >
              {option.label}
            </button>
          ))}
        </div>
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label htmlFor="unix-timestamp" className="mb-1 block font-mono text-xs text-muted-foreground">
            Unix timestamp
          </label>
          <Input
            id="unix-timestamp"
            inputMode="numeric"
            value={timestamp}
            onChange={(event) => updateTimestamp(event.target.value)}
            placeholder="1700000000"
            className="border-border bg-secondary font-mono"
          />
        </div>
        <div>
          <label htmlFor="unix-date" className="mb-1 block font-mono text-xs text-muted-foreground">
            Date (local time)
          </label>
          <Input
            id="unix-date"
            type="datetime-local"
            step={precise ? 0.001 : 1}
            value={dateInput}
            onChange={(event) => updateDate(event.target.value)}
            className="border-border bg-secondary font-mono"
          />
        </div>
      </div>

      <div className="flex items-center justify-between gap-2">
        <p className="text-xs text-muted-foreground">
          {unit === "auto"
            ? `Auto assumes milliseconds for absolute values of 1 trillion or more; otherwise seconds. Currently interpreted as ${resolvedUnit}. Select a unit to remove ambiguity.`
            : `Input and date edits use ${unit}. Changing the unit reinterprets the entered number.`}
        </p>
        <Button size="sm" variant="outline" onClick={useNow}>
          <Clock className="mr-1 h-3.5 w-3.5" aria-hidden="true" />
          Now
        </Button>
      </div>

      {error && (
        <p role="alert" className="font-mono text-sm text-danger">
          {error}
        </p>
      )}

      {date && !dateInput && (
        <p className="text-xs text-muted-foreground">This date cannot be shown in the native local date field. The numeric and ISO values are still available below.</p>
      )}

      {date && (
        <div className="space-y-2">
          {[
            ["UTC", date.toUTCString()],
            ["Local", date.toLocaleString()],
            ["ISO 8601", date.toISOString()],
            ["Seconds", String(Math.floor(date.getTime() / 1000))],
            ["Milliseconds", String(date.getTime())],
          ].map(([label, value]) => (
            <div
              key={label}
              className="flex flex-col justify-between gap-1 rounded border border-border bg-secondary p-3 font-mono text-sm sm:flex-row sm:items-center"
            >
              <span className="text-muted-foreground">{label}</span>
              <span className="break-all text-foreground">{value}</span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

export default UnixTimestampTool;
