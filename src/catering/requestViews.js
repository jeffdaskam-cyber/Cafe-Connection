/**
 * requestViews.js — pure helpers for the requester's request list.
 *
 * Splits requests into "Current Events" and "Event History" for the sidebar,
 * and formats the compact date and time labels the request cards show.
 * Pure module (no env, no browser globals) so it can run under `node --test`.
 */
import { LIFECYCLE_STATUS, REQUEST_STATUS } from "./schema.js";

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const WEEKDAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

/** Today as "YYYY-MM-DD" in local time, the same shape the event dates use. */
export function todayISO(now = new Date()) {
  const p = (n) => String(n).padStart(2, "0");
  return `${now.getFullYear()}-${p(now.getMonth() + 1)}-${p(now.getDate())}`;
}

/**
 * True when a request belongs in Event History rather than Current Events:
 * it was closed out or cancelled, or its last day is before today. Drafts and
 * requests with no dates yet always stay current, so unfinished work is never
 * hidden in history.
 */
export function isHistoryRequest(request, today = todayISO()) {
  if (!request) return false;
  if (request.requestStatus === REQUEST_STATUS.DRAFT) return false;
  if (request.lifecycleStatus === LIFECYCLE_STATUS.CLOSED) return true;
  if (request.requestStatus === REQUEST_STATUS.CANCELLED) return true;
  const last = request.endDate || request.startDate;
  return Boolean(last) && String(last) < today;
}

function parseISODate(dateStr) {
  const [y, mo, dy] = String(dateStr || "").split("-").map(Number);
  if (!y || !mo || !dy) return null;
  return { y, mo, dy, weekday: new Date(y, mo - 1, dy).getDay() };
}

/** "2026-12-12" → "Dec 12, 2026". Unparseable input passes through; empty → "". */
export function formatShortDate(dateStr) {
  if (!dateStr) return "";
  const d = parseISODate(dateStr);
  if (!d) return String(dateStr);
  return `${MONTHS[d.mo - 1]} ${d.dy}, ${d.y}`;
}

/**
 * Start/end pair as a short label: "Dec 12, 2026", or for a multi-day event
 * "Dec 12 – Dec 14, 2026" (years kept on both ends when they differ).
 */
export function formatShortDateRange(startDate, endDate) {
  if (!startDate && !endDate) return "";
  if (!startDate || !endDate || startDate === endDate) return formatShortDate(startDate || endDate);
  const a = parseISODate(startDate);
  const b = parseISODate(endDate);
  if (!a || !b) return `${formatShortDate(startDate)} – ${formatShortDate(endDate)}`;
  if (a.y === b.y) return `${MONTHS[a.mo - 1]} ${a.dy} – ${MONTHS[b.mo - 1]} ${b.dy}, ${b.y}`;
  return `${formatShortDate(startDate)} – ${formatShortDate(endDate)}`;
}

/** "2026-12-12" → "Sat". */
export function formatWeekdayShort(dateStr) {
  const d = parseISODate(dateStr);
  return d ? WEEKDAYS[d.weekday] : "";
}

/** "11:00" → "11:00 AM", "14:00" → "2:00 PM". Unparseable input passes through. */
export function formatTime12Upper(t) {
  if (!t) return "";
  const [h, m] = String(t).split(":").map(Number);
  if (Number.isNaN(h)) return String(t);
  const period = h < 12 ? "AM" : "PM";
  const hour12 = h % 12 === 0 ? 12 : h % 12;
  return `${hour12}:${String(Number.isNaN(m) ? 0 : m).padStart(2, "0")} ${period}`;
}
