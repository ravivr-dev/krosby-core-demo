// Structured logs. Rule: ids and event names only, never personal data
// (names, emails, phone numbers, free text from guests).
export interface LogEvent {
  event: string;
  tenantId: string;
  [key: string]: string | number | boolean;
}

export const logs: LogEvent[] = [];

export function log(e: LogEvent): void {
  logs.push(e);
  if (process.env.NODE_ENV !== "test") console.log(JSON.stringify(e));
}
