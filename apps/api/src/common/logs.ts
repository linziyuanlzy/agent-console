export interface LogLine {
  time: string;
  source: string;
  level: "info" | "warn" | "error";
  message: string;
}

export function normalizeLogBlock(raw: string, source: string): LogLine[] {
  return raw
    .split("\n")
    .filter(Boolean)
    .slice(-500)
    .map((line) => {
      const text = line.trim();
      const lower = text.toLowerCase();
      const level = lower.includes("error") ? "error" : lower.includes("warn") ? "warn" : "info";
      return {
        time: new Date().toISOString(),
        source,
        level,
        message: text,
      };
    });
}
