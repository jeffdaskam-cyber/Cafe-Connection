/**
 * MyRequests.jsx — a requester's own catering requests.
 *
 * Backed by a live subscription scoped to createdBy == uid, which is also
 * exactly what the security rules permit them to read.
 */
import { useEffect, useState } from "react";

import { COLORS, FONT, RADIUS } from "../theme.js";
import { BUILDING_CAMPUS, LIFECYCLE_STATUS, REQUEST_STATUS } from "./schema.js";
import {
  fetchBookedRooms, fetchScheduleDays, subscribeMyRequests,
} from "./data.js";
import { formatEventDate } from "./dates.js";
import { eventToForm } from "./formState.js";
import { Banner, Button, EmptyState } from "./ui.jsx";
import { Icon } from "./artwork.jsx";
import {
  formatShortDateRange, formatTime12Upper, formatWeekdayShort, isHistoryRequest, todayISO,
} from "./requestViews.js";

const JUST_DONE_BANNER = {
  submitted: {
    tone: "success", title: "Request submitted",
    body: "Event Services have received your request. You can keep editing it any time — even after they confirm it.",
  },
  draft: {
    tone: "info", title: "Draft saved",
    body: "Your progress is saved. Open it from the list to keep working and submit when you're ready.",
  },
  saved: {
    tone: "success", title: "Changes saved",
    body: "Your updates have been saved to the event.",
  },
};

const MEAL_PERIOD_LABELS = {
  breakfast: "Breakfast", coffee_break: "Coffee Break", lunch: "Lunch",
  lunch_on_own: "Lunch on Own", count_and_call: "Count & Call",
  dinner: "Dinner", reception: "Reception", other: "Other",
};

/** "10:00" → "10:00 am", "14:00" → "2:00 pm". Leaves unparseable input as-is. */
function fmtTime12(t) {
  if (!t) return "";
  const [h, m] = String(t).split(":").map(Number);
  if (Number.isNaN(h)) return String(t);
  const period = h < 12 ? "am" : "pm";
  const hour12 = h % 12 === 0 ? 12 : h % 12;
  return `${hour12}:${String(Number.isNaN(m) ? 0 : m).padStart(2, "0")} ${period}`;
}

const SECTION_COPY = {
  current: {
    title: "My Requests",
    subtitle: "Track and manage your catering and event requests.",
    empty: "When you submit a catering request it will appear here, along with its status.",
  },
  history: {
    title: "Event History",
    subtitle: "Past, closed, and cancelled catering and event requests.",
    empty: "Requests move here once their event has passed or been closed out.",
  },
};

export default function MyRequests({ user, section = "current", onNewRequest, onEdit, justDone }) {
  const [requests, setRequests] = useState(null);
  const [error, setError] = useState("");
  const [expandedId, setExpandedId] = useState(justDone?.id ?? undefined);
  const copy = SECTION_COPY[section] ?? SECTION_COPY.current;

  useEffect(() => {
    const unsub = subscribeMyRequests(
      user.uid,
      (rows) => { setRequests(rows); setError(""); },
      (err) => setError(
        err?.code === "permission-denied"
          ? "We couldn't load your requests. Try signing out and back in."
          : "We couldn't load your requests. Please try again shortly."
      )
    );
    return unsub;
  }, [user.uid]);

  // Open the first request by default so the summary is visible at a glance,
  // unless the user has just saved one, which opens instead.
  const today = todayISO();
  const visible = (requests || []).filter((r) =>
    section === "history" ? isHistoryRequest(r, today) : !isHistoryRequest(r, today));
  const openId = expandedId === undefined ? visible[0]?.id ?? null : expandedId;

  let body;
  if (error) {
    body = <Banner tone="error" title="Couldn't load requests">{error}</Banner>;
  } else if (requests === null) {
    body = <div style={{ color: COLORS.TEXT_MUTED, fontSize: 13, padding: "8px 2px" }}>Loading your requests…</div>;
  } else if (visible.length === 0) {
    body = (
      <EmptyState title={section === "history" ? "No past events yet" : "No requests yet"}>
        {copy.empty}
        {section === "current" && (
          <div style={{ marginTop: 20 }}>
            <Button onClick={onNewRequest}>Start a request</Button>
          </div>
        )}
      </EmptyState>
    );
  } else {
    body = (
      <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
        {visible.map((req) => (
          <RequestRow key={req.id} request={req} onEdit={onEdit}
            expanded={openId === req.id}
            onToggle={() => setExpandedId(openId === req.id ? null : req.id)} />
        ))}
      </div>
    );
  }

  return (
    <section style={{
      background: "rgba(255,255,255,0.72)",
      border: `1px solid ${CARD_BORDER}`, borderRadius: 8,
      boxShadow: "0 1px 3px rgba(1,24,55,0.06)",
      padding: "clamp(14px, 2vw, 20px) clamp(12px, 2vw, 18px)",
    }}>
      <div style={{
        display: "flex", justifyContent: "space-between", alignItems: "flex-start",
        gap: 16, flexWrap: "wrap", marginBottom: 18,
      }}>
        <div style={{ display: "flex", gap: 14, alignItems: "flex-start" }}>
          <span style={{ color: NAVY, marginTop: 2 }}>
            <Icon name={section === "history" ? "history" : "calendar"} size={34} strokeWidth={1.7} />
          </span>
          <div>
            <h2 style={{ fontSize: 20, fontWeight: 700, color: NAVY, lineHeight: 1.3, margin: 0 }}>
              {copy.title}
            </h2>
            <div style={{ fontSize: 12.5, color: COLORS.TEXT_SECONDARY, marginTop: 2 }}>
              {copy.subtitle}
            </div>
          </div>
        </div>
        {section === "current" && (
          <Button onClick={onNewRequest} style={{
            display: "inline-flex", alignItems: "center", gap: 8,
            padding: "10px 24px", fontSize: 13, borderRadius: 4,
            boxShadow: "0 1px 2px rgba(0,129,143,0.3)",
          }}>
            <Icon name="plus" size={18} strokeWidth={2} />
            New Request
          </Button>
        )}
      </div>

      {justDone && JUST_DONE_BANNER[justDone.kind] && (
        <Banner tone={JUST_DONE_BANNER[justDone.kind].tone} title={JUST_DONE_BANNER[justDone.kind].title}>
          {JUST_DONE_BANNER[justDone.kind].body}
        </Banner>
      )}

      {body}
    </section>
  );
}

const NAVY = "#0D3270";
const CARD_BORDER = "#D6E3EE";

// The status pill on each request card. A closed-out event reads "Closed"
// whatever its approval state was.
const PILL_STYLES = {
  [REQUEST_STATUS.DRAFT]:     { label: "Draft",     icon: "pencil", bg: "#ECEFF3", fg: "#4A5B6E", dot: "#7C8B9C" },
  [REQUEST_STATUS.SUBMITTED]: { label: "Submitted", icon: "clock",  bg: "#FDF1DC", fg: "#8A5A00", dot: COLORS.WARNING },
  [REQUEST_STATUS.CONFIRMED]: { label: "Confirmed", icon: "check",  bg: "#DDF3E8", fg: "#17603F", dot: COLORS.SUCCESS },
  [REQUEST_STATUS.CANCELLED]: { label: "Cancelled", icon: "x",      bg: "#F8E1DE", fg: "#8E2A20", dot: COLORS.ERROR },
  closed:                     { label: "Closed",    icon: "x",      bg: "#E3E8EE", fg: "#3A4B5E", dot: "#3A4B5E" },
};

function StatusPill({ requestStatus, lifecycleStatus }) {
  const s = lifecycleStatus === LIFECYCLE_STATUS.CLOSED
    ? PILL_STYLES.closed
    : PILL_STYLES[requestStatus] ?? PILL_STYLES[REQUEST_STATUS.SUBMITTED];
  return (
    <span style={{
      display: "inline-flex", alignItems: "center", gap: 7,
      background: s.bg, color: s.fg, borderRadius: 4,
      padding: "4px 12px 4px 8px", fontSize: 11, fontWeight: 600, whiteSpace: "nowrap",
    }}>
      <span style={{
        width: 16, height: 16, borderRadius: "50%", background: s.dot, color: "#FFFFFF",
        display: "inline-flex", alignItems: "center", justifyContent: "center",
      }}>
        <Icon name={s.icon} size={14} strokeWidth={2.6} />
      </span>
      {s.label}
    </span>
  );
}

/** "Center Green" → "UCAR Center Green Campus". */
function campusLabel(request) {
  const campus = request.campus || BUILDING_CAMPUS[request.buildingId];
  return campus ? `UCAR ${campus} Campus` : "";
}

function locationLabel(request) {
  return request.primaryRoomId || (request.roomIds || [])[0] || request.buildingId || "";
}

function RequestRow({ request, expanded, onToggle, onEdit }) {
  const dateLabel = formatShortDateRange(request.startDate, request.endDate) || "No dates set";
  const location = locationLabel(request);

  return (
    <article style={{
      background: "rgba(255,255,255,0.85)",
      border: `1px solid ${CARD_BORDER}`, borderRadius: 6,
      boxShadow: "0 1px 2px rgba(1,24,55,0.05)",
      overflow: "hidden",
    }}>
      <button onClick={onToggle} aria-expanded={expanded} style={{
        width: "100%", textAlign: "left", background: "none", border: "none",
        padding: "16px 18px 14px", cursor: "pointer", fontFamily: FONT.FAMILY,
        display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: 16,
      }}>
        <div style={{ minWidth: 0 }}>
          <div style={{ display: "flex", alignItems: "center", gap: 12, flexWrap: "wrap" }}>
            <span style={{ fontSize: 15, fontWeight: 700, color: NAVY }}>
              {request.eventName || "Untitled event"}
            </span>
            <StatusPill requestStatus={request.requestStatus} lifecycleStatus={request.lifecycleStatus} />
          </div>

          {!expanded && (
            <div style={{
              display: "flex", alignItems: "center", gap: "8px 28px", flexWrap: "wrap",
              marginTop: 12, fontSize: 12, color: COLORS.TEXT_SECONDARY,
            }}>
              <InlineFact icon="calendarPlus">{dateLabel}</InlineFact>
              {request.expectedAttendance ? (
                <InlineFact icon="guests">{request.expectedAttendance} guests</InlineFact>
              ) : null}
              {location && <InlineFact icon="location">{location}</InlineFact>}
            </div>
          )}
        </div>
        <span style={{ color: NAVY, paddingTop: 2 }}>
          <Icon name={expanded ? "chevronUp" : "chevronDown"} size={22} strokeWidth={2} />
        </span>
      </button>

      {expanded && <RequestSummary request={request} onEdit={onEdit} />}
    </article>
  );
}

function InlineFact({ icon, children }) {
  return (
    <span style={{ display: "inline-flex", alignItems: "center", gap: 10, color: NAVY }}>
      <Icon name={icon} size={20} />
      <span style={{ color: COLORS.TEXT_SECONDARY }}>{children}</span>
    </span>
  );
}

/**
 * The open card: four facts across the top, the event description, and a
 * "View Details" toggle that reveals the full record and the edit button.
 */
function RequestSummary({ request, onEdit }) {
  const [showDetails, setShowDetails] = useState(false);
  const [firstDay, setFirstDay] = useState(null);

  // The card's time range comes from the first schedule day.
  useEffect(() => {
    let live = true;
    fetchScheduleDays(request.id)
      .then((days) => { if (live) setFirstDay(days[0] || null); })
      .catch(() => {});
    return () => { live = false; };
  }, [request.id]);

  const start = firstDay?.startTime || request.startTime;
  const end = firstDay?.endTime;
  const times = [formatTime12Upper(start), formatTime12Upper(end)].filter(Boolean).join(" – ");
  const weekday = formatWeekdayShort(request.startDate);
  const dateSub = [weekday, times].filter(Boolean).join(", ");
  const description = [request.specialRequests, request.setupNotes].filter(Boolean).join("\n\n");

  return (
    <div style={{ padding: "0 18px 18px" }}>
      <div style={{
        display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(170px, 1fr))",
        borderTop: `1px solid ${CARD_BORDER}`, padding: "16px 0 18px",
        rowGap: 14,
      }}>
        <Fact icon="calendarPlus" label="Date"
          value={formatShortDateRange(request.startDate, request.endDate) || "No dates set"}
          sub={dateSub} />
        <Fact icon="guests" label="Guest Count"
          value={request.expectedAttendance || "—"} sub={request.expectedAttendance ? "Expected" : ""} />
        <Fact icon="location" label="Location"
          value={locationLabel(request) || "—"} sub={campusLabel(request)} />
        <Fact icon="document" label="Request Type"
          value={request.needsCatering === false ? "Event" : "Catering"}
          sub={request.organization || ""} last />
      </div>

      <div style={{
        background: "#E9F2F8", borderRadius: 4, padding: "14px 16px",
        display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: 16,
        flexWrap: "wrap",
      }}>
        <div style={{ minWidth: 0, flex: "1 1 320px" }}>
          <div style={{ fontSize: 13, fontWeight: 700, color: COLORS.TEXT_PRIMARY, marginBottom: 6 }}>
            Event Details
          </div>
          <div style={{ fontSize: 12.5, color: "#3C6E98", lineHeight: 1.6, whiteSpace: "pre-wrap" }}>
            {description || "No additional details yet."}
          </div>
        </div>
        <button onClick={() => setShowDetails((v) => !v)} aria-expanded={showDetails} style={{
          background: "#FFFFFF", border: `1px solid ${COLORS.AQUA_BORDER}`, borderRadius: 4,
          padding: "6px 14px", cursor: "pointer", fontFamily: FONT.FAMILY,
          fontSize: 12, fontWeight: 500, color: NAVY, whiteSpace: "nowrap",
        }}>
          {showDetails ? "Hide Details" : "View Details"}
        </button>
      </div>

      {showDetails && <RequestDetail request={request} onEdit={onEdit} />}
    </div>
  );
}

function Fact({ icon, label, value, sub, last }) {
  return (
    <div style={{
      display: "flex", gap: 14, alignItems: "flex-start",
      padding: "0 18px 0 8px",
      borderRight: last ? "none" : `1px solid ${CARD_BORDER}`,
    }}>
      <span style={{ color: NAVY, marginTop: 2 }}><Icon name={icon} size={24} /></span>
      <div style={{ minWidth: 0 }}>
        <div style={{ fontSize: 10.5, color: COLORS.TEXT_SECONDARY }}>{label}</div>
        <div style={{ fontSize: 14, fontWeight: 700, color: COLORS.TEXT_PRIMARY, lineHeight: 1.5 }}>{value}</div>
        {sub && <div style={{ fontSize: 10.5, color: COLORS.TEXT_MUTED }}>{sub}</div>}
      </div>
    </div>
  );
}

function RequestDetail({ request, onEdit }) {
  const [days, setDays] = useState(null);
  const [bookedRooms, setBookedRooms] = useState([]);

  useEffect(() => {
    let live = true;
    Promise.all([fetchScheduleDays(request.id), fetchBookedRooms(request.id)])
      .then(([d, r]) => { if (live) { setDays(d); setBookedRooms(r); } })
      .catch((err) => { console.error("[catering] detail load failed:", err); if (live) setDays([]); });
    return () => { live = false; };
  }, [request.id]);

  const isDraft = request.requestStatus === REQUEST_STATUS.DRAFT;
  // The detail load already has everything the form needs, so editing reuses it
  // rather than re-fetching. Disabled until the schedule days have loaded.
  const openEditor = () => onEdit?.({
    id: request.id,
    requestStatus: request.requestStatus,
    form: eventToForm(request, days || [], bookedRooms),
  });

  return (
    <div style={{ paddingTop: 4 }}>
      <div style={{
        display: "flex", justifyContent: "flex-end", alignItems: "center",
        gap: 12, padding: "14px 0 0",
      }}>
        <Button onClick={openEditor} disabled={days === null}>
          {isDraft ? "Continue editing" : "Edit event"}
        </Button>
      </div>

      <DetailSection title="Contacts" rows={[
        ["Planner", [request.plannerName, request.plannerEmail].filter(Boolean).join(" · ")],
        ["On-site", [request.onsiteContactName, request.onsiteContactEmail].filter(Boolean).join(" · ")],
        ["Secondary", [request.secondaryContactName, request.secondaryContactEmail].filter(Boolean).join(" · ")],
      ]} />

      <DetailSection title="Booked rooms" rows={
        bookedRooms.length
          ? bookedRooms.map((r) => [
              r.roomId || r.rawRoom || "—",
              [
                [r.startTime, r.endTime].filter(Boolean).join("–"),
                r.setupType,
                r.expectedHeadcount ? `${r.expectedHeadcount} in room` : "",
                r.isPrimary && bookedRooms.length > 1 ? "(primary)" : "",
                r.notes,
              ].filter(Boolean).join(" · "),
            ])
          : [["Rooms", "None recorded"]]
      } />

      <DetailSection title="Setup" rows={[
        ["Overall notes", request.setupNotes],
      ]} />

      <ScheduleSection days={days} rooms={bookedRooms} />

      <DetailSection title="Services" rows={[
        ["Catering", request.needsCatering ? "Yes" : "No"],
        ["Alcohol", request.needsAlcohol ? "Yes" : "No"],
        ["Security", request.securityNotes],
        ["Custodial", request.custodialNotes],
        ["Access / doors", request.accessDoorsNotes],
        ["Special requests", request.specialRequests],
      ]} />

      <DetailSection title="Payment" rows={[
        ["Method", request.paymentMethod === "project_id" ? "Project ID"
          : request.paymentMethod === "ach_external" ? "ACH (External)" : ""],
        ["Project ID(s)", (request.projectIds || []).join(", ")],
        ["Notes", request.paymentNotes],
      ]} />
    </div>
  );
}

/**
 * The schedule, grouped by day. Each day shows a "Weekday M-D-YY" header, then
 * one line per booked room: "<room> <start> - <end> | <meals>". When no rooms
 * are recorded the line falls back to the day's own start/end times.
 */
function ScheduleSection({ days, rooms }) {
  const boxStyle = {
    background: COLORS.BG_SURFACE_ALT, border: `1px solid ${COLORS.BORDER}`,
    borderRadius: RADIUS.MD, padding: 14, fontSize: 12,
  };
  const titleStyle = {
    fontSize: 10, fontWeight: FONT.WEIGHT_BOLD, color: COLORS.TEXT_MUTED,
    textTransform: "uppercase", letterSpacing: "0.06em", marginBottom: 8,
  };

  if (days === null) {
    return (
      <div style={{ marginTop: 18 }}>
        <div style={titleStyle}>Schedule</div>
        <div style={{ ...boxStyle, color: COLORS.TEXT_MUTED }}>Loading…</div>
      </div>
    );
  }
  if (days.length === 0) return null;

  const timeRange = (start, end) => [fmtTime12(start), fmtTime12(end)].filter(Boolean).join(" - ");

  return (
    <div style={{ marginTop: 18 }}>
      <div style={titleStyle}>Schedule</div>
      <div style={{ ...boxStyle, display: "flex", flexDirection: "column", gap: 16 }}>
        {days.map((d, di) => {
          const mealsText = (d.meals || []).map((m) =>
            `${MEAL_PERIOD_LABELS[m.mealPeriod] || m.mealPeriod}${m.time ? ` ${fmtTime12(m.time)}` : ""}`
          ).join(", ");
          const roomLines = rooms.length
            ? rooms.map((r) => [
                r.roomId || r.rawRoom || "—",
                timeRange(r.startTime || d.startTime, r.endTime || d.endTime),
              ].filter(Boolean).join(" "))
            : [timeRange(d.startTime, d.endTime)];
          return (
            <div key={di}>
              <div style={{ fontWeight: FONT.WEIGHT_BOLD, color: COLORS.TEXT_PRIMARY, marginBottom: 4 }}>
                {formatEventDate(d.date)}
              </div>
              {roomLines.map((line, li) => (
                <div key={li} style={{ color: COLORS.TEXT_PRIMARY, lineHeight: 1.7 }}>
                  {[line, mealsText].filter(Boolean).join(" | ")}
                </div>
              ))}
            </div>
          );
        })}
      </div>
    </div>
  );
}

function DetailSection({ title, rows }) {
  const filled = rows.filter(([, value]) => value !== "" && value !== null && value !== undefined);
  if (filled.length === 0) return null;

  return (
    <div style={{ marginTop: 18 }}>
      <div style={{
        fontSize: 10, fontWeight: FONT.WEIGHT_BOLD, color: COLORS.TEXT_MUTED,
        textTransform: "uppercase", letterSpacing: "0.06em", marginBottom: 8,
      }}>
        {title}
      </div>
      <dl style={{
        display: "grid", gridTemplateColumns: "minmax(110px, auto) 1fr",
        gap: "6px 16px", fontSize: 12,
        background: COLORS.BG_SURFACE_ALT, border: `1px solid ${COLORS.BORDER}`,
        borderRadius: RADIUS.MD, padding: 14,
      }}>
        {filled.map(([label, value], i) => (
          <div key={i} style={{ display: "contents" }}>
            <dt style={{ color: COLORS.TEXT_MUTED }}>{label}</dt>
            <dd style={{ color: COLORS.TEXT_PRIMARY, whiteSpace: "pre-wrap" }}>{value}</dd>
          </div>
        ))}
      </dl>
    </div>
  );
}
