export const TZ = "Africa/Blantyre";
/** The day this batch of chickens was bought (a Wednesday). Counts as day 1. */
export const BATCH_START = "2026-12-23";

const dayOf = (d: Date) => new Intl.DateTimeFormat("en-CA", { timeZone: TZ }).format(d);

export function batchAge(now = new Date()) {
  const day = Math.floor((Date.parse(dayOf(now)) - Date.parse(BATCH_START)) / 86_400_000) + 1;
  return { day, week: Math.floor((day - 1) / 7) + 1, dayOfWeek: ((day - 1) % 7) + 1 };
}

export const formatStamp = (iso: string | Date) =>
  new Intl.DateTimeFormat("en-GB", {
    timeZone: TZ, day: "numeric", month: "short", hour: "2-digit", minute: "2-digit",
  }).format(new Date(iso));

export const formatDate = (d: Date) =>
  new Intl.DateTimeFormat("en-GB", {
    timeZone: TZ, weekday: "short", day: "numeric", month: "short", year: "numeric",
  }).format(d);

export const hourNow = () =>
  Number(new Intl.DateTimeFormat("en-GB", { timeZone: TZ, hour: "2-digit", hourCycle: "h23" }).format(new Date()));

export const kwacha = (tambala: number) =>
  `${tambala < 0 ? "-" : ""}MK ${(Math.abs(tambala) / 100).toLocaleString("en-US", { maximumFractionDigits: 2 })}`;
