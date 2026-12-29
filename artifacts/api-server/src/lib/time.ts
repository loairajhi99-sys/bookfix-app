// Saudi Arabia is UTC+3 all year (no daylight saving).
const OFFSET = 3 * 60 * 60 * 1000;

/** Start of today, this week (Sunday) and this month in Riyadh time. */
export function riyadhPeriods(now = new Date()) {
  const local = new Date(now.getTime() + OFFSET);
  const y = local.getUTCFullYear();
  const m = local.getUTCMonth();
  const d = local.getUTCDate();
  const at = (day: number) => new Date(Date.UTC(y, m, day) - OFFSET);
  return { day: at(d), week: at(d - local.getUTCDay()), month: at(1) };
}
