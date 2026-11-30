// The ONE formatter of opening hours: every German label ("Montag bis Freitag", "Mo–Fr", "24.–26.12. geschlossen (Weihnachten)")
// of the website, the shop and the e-mails is made here, so no app can word it differently. Pure functions, no dependency.
// Written with erasable types only: the build copies it as it is into the TypeScript apps and strips the types for the website
// (business.mjs). Tests: test/hours.test.mjs.

export type Day = 'Mo' | 'Di' | 'Mi' | 'Do' | 'Fr' | 'Sa' | 'So';
/** A group of days with the same times, as the owner writes it in stores.json. */
export interface HoursGroup { days: Day[]; opens: string; closes: string }
/** One occasion for one store with a date range (a single date has from = to), as build.mjs normalises special-hours.json. */
export interface SpecialHours { from: string; to: string; closed: boolean; opens?: string; closes?: string; note?: string }
/** A regular group with its labels, the day names in English as schema.org wants them. */
export interface HoursRow { label: string; short: string; days: string[]; opens: string; closes: string }

export const DAYS: readonly Day[] = ['Mo', 'Di', 'Mi', 'Do', 'Fr', 'Sa', 'So'];
export const DAY_NAMES: Record<Day, string> = { Mo: 'Montag', Di: 'Dienstag', Mi: 'Mittwoch', Do: 'Donnerstag', Fr: 'Freitag', Sa: 'Samstag', So: 'Sonntag' };
export const DAY_NAMES_EN: Record<Day, string> = { Mo: 'Monday', Di: 'Tuesday', Mi: 'Wednesday', Do: 'Thursday', Fr: 'Friday', Sa: 'Saturday', So: 'Sunday' };

const dayIndex = (day: Day): number => DAYS.indexOf(day);

/** The days in week order, split into runs of consecutive days: [Mo, Di, Mi, Fr] -> [[Mo, Di, Mi], [Fr]]. */
function runs(days: readonly Day[]): Day[][] {
  const sorted = Array.from(new Set(days)).sort((a, b) => dayIndex(a) - dayIndex(b));
  const out: Day[][] = [];
  for (const day of sorted) {
    const last = out[out.length - 1];
    if (last && dayIndex(last[last.length - 1] as Day) === dayIndex(day) - 1) last.push(day);
    else out.push([day]);
  }
  return out;
}

/** "Montag bis Freitag", "Samstag", "Montag und Sonntag"; short: "Mo–Fr", "Sa", "Mo, So". Three or more days in a row are a range. */
export function daysLabel(days: readonly Day[], short = false): string {
  const names = short ? (d: Day): string => d : (d: Day): string => DAY_NAMES[d];
  const parts = runs(days).flatMap((run) => {
    const first = run[0] as Day, last = run[run.length - 1] as Day;
    return run.length >= 3 ? [short ? `${names(first)}–${names(last)}` : `${names(first)} bis ${names(last)}`] : run.map(names);
  });
  if (short || parts.length < 2) return parts.join(', ');
  return `${parts.slice(0, -1).join(', ')} und ${parts[parts.length - 1]}`;
}

/** "10:00–18:00" (the en dash is the one the pages always used). */
export const timeRange = (opens: string, closes: string): string => `${opens}–${closes}`;

/** The regular groups with their labels, in week order. */
export function regularHours(groups: readonly HoursGroup[]): HoursRow[] {
  return [...groups].sort((a, b) => Math.min(...a.days.map(dayIndex)) - Math.min(...b.days.map(dayIndex))).map((g) => ({
    label: daysLabel(g.days), short: daysLabel(g.days, true), days: [...g.days].sort((a, b) => dayIndex(a) - dayIndex(b)).map((d) => DAY_NAMES_EN[d]), opens: g.opens, closes: g.closes,
  }));
}

/** The days no group lists: closed. Derived, never typed in. */
export const closedDays = (groups: readonly HoursGroup[]): Day[] => DAYS.filter((d) => !groups.some((g) => g.days.includes(d)));

/** "Sonntag", "Montag und Sonntag"; '' when the store is open every day. */
export const closedLabel = (groups: readonly HoursGroup[]): string => daysLabel(closedDays(groups));

/** The compact lines of a footer: "Mo–Fr 10:00–18:00". */
export const shortLines = (groups: readonly HoursGroup[]): string[] => regularHours(groups).map((h) => `${h.short} ${timeRange(h.opens, h.closes)}`);

const part = (iso: string): { y: number; m: number; d: number } => ({ y: Number(iso.slice(0, 4)), m: Number(iso.slice(5, 7)), d: Number(iso.slice(8, 10)) });

/** "31.12.", "24.–26.12.", "30.12.–2.1."; the years only when the range spans two years. */
export function dateRange(from: string, to: string): string {
  const a = part(from), b = part(to);
  if (a.y !== b.y) return `${a.d}.${a.m}.${a.y}–${b.d}.${b.m}.${b.y}`;
  if (from === to) return `${a.d}.${a.m}.`;
  if (a.m === b.m) return `${a.d}.–${b.d}.${a.m}.`;
  return `${a.d}.${a.m}.–${b.d}.${b.m}.`;
}

/** What happens on those days: "geschlossen (Weihnachten)", "10:00–13:00 Uhr (Silvester)". */
export function specialWhat(e: SpecialHours): string {
  const what = e.closed ? 'geschlossen' : `${timeRange(e.opens ?? '', e.closes ?? '')} Uhr`;
  return `${what}${e.note ? ` (${e.note})` : ''}`;
}

/** The whole line: "24.–26.12. geschlossen (Weihnachten)", "31.12. 10:00–13:00 Uhr (Silvester)". */
export const specialLine = (e: SpecialHours): string => `${dateRange(e.from, e.to)} ${specialWhat(e)}`;

/** An ISO date n days later (calendar days, no time zone involved). */
export function addDays(iso: string, n: number): string {
  const t = part(iso);
  return new Date(Date.UTC(t.y, t.m - 1, t.d + n)).toISOString().slice(0, 10);
}

/** The entries a visitor should see on `today` (ISO date): not over yet, starting within `ahead` days; sorted by start. */
export const upcomingSpecial = (entries: readonly SpecialHours[], today: string, ahead = 60): SpecialHours[] =>
  entries.filter((e) => e.to >= today && e.from <= addDays(today, ahead)).sort((a, b) => a.from.localeCompare(b.from));
