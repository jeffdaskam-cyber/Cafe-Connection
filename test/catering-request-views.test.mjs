/**
 * Unit tests for the requester list helpers: the Current Events / Event
 * History split and the compact date labels on the request cards.
 */
import test from "node:test";
import assert from "node:assert/strict";

import {
  formatShortDate, formatShortDateRange, formatTime12Upper, formatWeekdayShort,
  isHistoryRequest, todayISO,
} from "../src/catering/requestViews.js";

const TODAY = "2026-12-17";

test("todayISO pads month and day", () => {
  assert.equal(todayISO(new Date(2027, 0, 5)), "2027-01-05");
});

test("upcoming open requests are current", () => {
  assert.equal(isHistoryRequest({ requestStatus: "confirmed", lifecycleStatus: "open", startDate: "2027-01-14" }, TODAY), false);
  assert.equal(isHistoryRequest({ requestStatus: "submitted", startDate: TODAY, endDate: TODAY }, TODAY), false);
});

test("closed, cancelled, and past requests are history", () => {
  assert.equal(isHistoryRequest({ requestStatus: "confirmed", lifecycleStatus: "closed", startDate: "2027-01-14" }, TODAY), true);
  assert.equal(isHistoryRequest({ requestStatus: "cancelled", startDate: "2027-01-14" }, TODAY), true);
  assert.equal(isHistoryRequest({ requestStatus: "confirmed", startDate: "2026-12-10", endDate: "2026-12-11" }, TODAY), true);
});

test("a multi-day event stays current until its last day passes", () => {
  assert.equal(isHistoryRequest({ requestStatus: "confirmed", startDate: "2026-12-15", endDate: "2026-12-18" }, TODAY), false);
});

test("drafts and undated requests stay current", () => {
  assert.equal(isHistoryRequest({ requestStatus: "draft", startDate: "2020-01-01" }, TODAY), false);
  assert.equal(isHistoryRequest({ requestStatus: "submitted" }, TODAY), false);
});

test("short date labels", () => {
  assert.equal(formatShortDate("2026-12-12"), "Dec 12, 2026");
  assert.equal(formatShortDate(""), "");
  assert.equal(formatShortDate("soon"), "soon");
  assert.equal(formatWeekdayShort("2026-12-12"), "Sat");
  assert.equal(formatShortDateRange("2026-12-12", "2026-12-12"), "Dec 12, 2026");
  assert.equal(formatShortDateRange("2026-12-12", "2026-12-14"), "Dec 12 – Dec 14, 2026");
  assert.equal(formatShortDateRange("2026-12-31", "2027-01-02"), "Dec 31, 2026 – Jan 2, 2027");
  assert.equal(formatShortDateRange(null, "2027-01-02"), "Jan 2, 2027");
});

test("12-hour times", () => {
  assert.equal(formatTime12Upper("11:00"), "11:00 AM");
  assert.equal(formatTime12Upper("14:30"), "2:30 PM");
  assert.equal(formatTime12Upper("00:05"), "12:05 AM");
  assert.equal(formatTime12Upper(""), "");
});
