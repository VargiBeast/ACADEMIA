// /simulation/dates.js
// Pure deterministic ISO date utilities (YYYY-MM-DD). Zero wall-clock dependence.

export function parseIsoDate(iso) {
  const [y, m, d] = String(iso).split("-").map(Number);
  return { year: y || 2026, month: m || 7, day: d || 1 };
}

export function toIsoDate(year, month, day) {
  const dt = new Date(Date.UTC(year, month - 1, day));
  const y = dt.getUTCFullYear();
  const m = String(dt.getUTCMonth() + 1).padStart(2, "0");
  const d = String(dt.getUTCDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

export function addDays(iso, days) {
  const { year, month, day } = parseIsoDate(iso);
  const dt = new Date(Date.UTC(year, month - 1, day + Math.trunc(days)));
  return toIsoDate(dt.getUTCFullYear(), dt.getUTCMonth() + 1, dt.getUTCDate());
}

export function addWeeks(iso, weeks) {
  return addDays(iso, Math.trunc(weeks) * 7);
}

export function addMonths(iso, months) {
  const { year, month, day } = parseIsoDate(iso);
  const dt = new Date(Date.UTC(year, month - 1 + Math.trunc(months), day));
  return toIsoDate(dt.getUTCFullYear(), dt.getUTCMonth() + 1, dt.getUTCDate());
}

export function diffDays(isoA, isoB) {
  const a = parseIsoDate(isoA);
  const b = parseIsoDate(isoB);
  const msA = Date.UTC(a.year, a.month - 1, a.day);
  const msB = Date.UTC(b.year, b.month - 1, b.day);
  return Math.round((msB - msA) / 86400000);
}

export function getMonth(iso) {
  return parseIsoDate(iso).month;
}

export function getYear(iso) {
  return parseIsoDate(iso).year;
}
