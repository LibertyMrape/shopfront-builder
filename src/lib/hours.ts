import { DAYS, type Day, type HoursEntry } from "./schema";

export const DAY_LABELS: Record<Day, string> = {
  mon: "Monday",
  tue: "Tuesday",
  wed: "Wednesday",
  thu: "Thursday",
  fri: "Friday",
  sat: "Saturday",
  sun: "Sunday",
};

const WEEKDAY_TO_DAY: Record<string, Day> = {
  Mon: "mon",
  Tue: "tue",
  Wed: "wed",
  Thu: "thu",
  Fri: "fri",
  Sat: "sat",
  Sun: "sun",
};

/** Day + "HH:MM" for an instant in a given IANA timezone. */
export function localDayTime(now: Date, timezone: string): { day: Day; time: string } {
  let parts: Intl.DateTimeFormatPart[];
  try {
    parts = new Intl.DateTimeFormat("en-US", {
      timeZone: timezone,
      weekday: "short",
      hour: "2-digit",
      minute: "2-digit",
      hourCycle: "h23",
    }).formatToParts(now);
  } catch {
    return localDayTime(now, "UTC");
  }
  const get = (t: string) => parts.find((p) => p.type === t)?.value ?? "";
  return { day: WEEKDAY_TO_DAY[get("weekday")] ?? "mon", time: `${get("hour")}:${get("minute")}` };
}

export function isOpenAt(hours: HoursEntry[], timezone: string, now: Date = new Date()): boolean {
  const { day, time } = localDayTime(now, timezone);
  const today = hours.find((h) => h.day === day);
  if (!today || today.closed) return false;
  return time >= today.open && time < today.close;
}

export function makeHours(
  weekday: [string, string] | null,
  saturday: [string, string] | null,
  sunday: [string, string] | null,
): HoursEntry[] {
  return DAYS.map((day) => {
    const span = day === "sat" ? saturday : day === "sun" ? sunday : weekday;
    return span
      ? { day, open: span[0], close: span[1], closed: false }
      : { day, open: "08:00", close: "17:00", closed: true };
  });
}

/** Compact summary such as "Mon–Fri 08:00–17:00 · Sat 08:00–13:00 · Sun closed". */
export function summariseHours(hours: HoursEntry[]): string {
  const ordered = DAYS.map((d) => hours.find((h) => h.day === d)!).filter(Boolean);
  const groups: { from: Day; to: Day; label: string }[] = [];
  for (const h of ordered) {
    const label = h.closed ? "closed" : `${h.open}–${h.close}`;
    const last = groups[groups.length - 1];
    if (last && last.label === label) last.to = h.day;
    else groups.push({ from: h.day, to: h.day, label });
  }
  const short = (d: Day) => DAY_LABELS[d].slice(0, 3);
  return groups
    .map((g) => `${g.from === g.to ? short(g.from) : `${short(g.from)}–${short(g.to)}`} ${g.label}`)
    .join(" · ");
}
