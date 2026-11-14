// Client-safe helpers for radar dates and calendar export.
import type { RadarItem } from "./types";

const DAY = 864e5;

function localMidnight(d = new Date()) {
  return new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime();
}

/** Whole days from today until `date` (YYYY-MM-DD). Negative = in the past. */
export function daysUntil(date: string): number {
  const [y, m, d] = date.split("-").map(Number);
  return Math.round((new Date(y, m - 1, d).getTime() - localMidnight()) / DAY);
}

export function hoursSince(iso: string) {
  return (Date.now() - new Date(iso).getTime()) / 36e5;
}

export function countdown(item: RadarItem): string {
  if (!item.date) return item.dateText || "Date TBA";
  const n = daysUntil(item.date);
  if (n === 0) return "Today";
  if (n === 1) return "Tomorrow";
  if (n === -1) return "Yesterday";
  if (n < 0) return `${-n} days ago`;
  if (n < 7) return `In ${n} days`;
  return formatDate(item.date);
}

export function formatDate(date: string) {
  const [y, m, d] = date.split("-").map(Number);
  return new Date(y, m - 1, d).toLocaleDateString(undefined, { weekday: "short", month: "short", day: "numeric" });
}

export type RadarGroup = "soon" | "later" | "tba" | "recent";

export function groupOf(item: RadarItem): RadarGroup {
  if (!item.date) return "tba";
  const n = daysUntil(item.date);
  if (n < 0) return "recent";
  return n <= 7 ? "soon" : "later";
}

export const GROUP_LABELS: Record<RadarGroup, string> = {
  soon: "This week",
  later: "Coming up",
  tba: "Date to be announced",
  recent: "Just happened",
};

export function sortRadar(items: RadarItem[]) {
  return [...items].sort((a, b) => {
    if (a.date && b.date) return a.date.localeCompare(b.date);
    if (a.date) return -1;
    if (b.date) return 1;
    return b.foundAt.localeCompare(a.foundAt);
  });
}

/** Download an all-day calendar event for a dated radar item. */
export function downloadIcs(item: RadarItem) {
  if (!item.date) return;
  const d = item.date.replaceAll("-", "");
  const [y, m, day] = item.date.split("-").map(Number);
  const next = new Date(y, m - 1, day + 1);
  const end = `${next.getFullYear()}${String(next.getMonth() + 1).padStart(2, "0")}${String(next.getDate()).padStart(2, "0")}`;
  const esc = (s: string) => s.replace(/[\\;,]/g, (c) => "\\" + c).replace(/\n/g, "\\n");
  const stamp = new Date().toISOString().replace(/[-:]/g, "").replace(/\.\d+/, "");
  const ics = [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//Stylist//Radar//EN",
    "BEGIN:VEVENT",
    `UID:radar-${item.id}@stylist`,
    `DTSTAMP:${stamp}`,
    `DTSTART;VALUE=DATE:${d}`,
    `DTEND;VALUE=DATE:${end}`,
    `SUMMARY:${esc(`${item.brand}: ${item.title}`)}`,
    `DESCRIPTION:${esc(`${item.time ? item.time + " — " : ""}${item.summary}\n${item.url}`)}`,
    `URL:${item.url}`,
    "BEGIN:VALARM",
    "TRIGGER:-PT12H",
    "ACTION:DISPLAY",
    `DESCRIPTION:${esc(item.title)}`,
    "END:VALARM",
    "END:VEVENT",
    "END:VCALENDAR",
  ].join("\r\n");
  const a = document.createElement("a");
  a.href = URL.createObjectURL(new Blob([ics], { type: "text/calendar" }));
  a.download = `${item.brand}-${item.title}`.replace(/[^\w-]+/g, "-").slice(0, 60) + ".ics";
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}
