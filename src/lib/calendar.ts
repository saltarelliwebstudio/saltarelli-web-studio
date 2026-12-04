/**
 * "Add to my calendar" for online events: a Google Calendar link and an .ics
 * file (Apple Calendar, Outlook, everything else). Pure, no DOM, so
 * scripts/build-ics.mjs can import it under Node to write the hosted copy
 * (public/events/<slug>.ics) the confirmation email links to.
 */
import { eventPath, type SwsEvent } from "./events";

const SITE = "https://saltarelliwebstudio.ca";

/** "2026-12-12T11:00:00-05:00" -> "20261212T160000Z" */
export function utcStamp(iso: string): string {
  return new Date(iso).toISOString().replace(/[-:]/g, "").replace(/\.\d{3}/, "");
}

/** Description shared by Google + .ics: the join link first, then the hook. */
export function calendarDetails(ev: SwsEvent): string {
  return [
    ev.joinUrl ? `Join on Google Meet (opens in your browser, nothing to download): ${ev.joinUrl}` : "",
    ev.hook ?? "",
    `Hosted by Adam Saltarelli, Saltarelli Web Studio.`,
    `Event page: ${SITE}${eventPath(ev)}`,
  ]
    .filter(Boolean)
    .join("\n\n");
}

export function googleCalendarUrl(ev: SwsEvent): string {
  const p = new URLSearchParams({
    action: "TEMPLATE",
    text: ev.title,
    dates: `${utcStamp(ev.start)}/${utcStamp(ev.end)}`,
    details: calendarDetails(ev),
    location: ev.joinUrl || "Google Meet",
  });
  return `https://calendar.google.com/calendar/render?${p.toString()}`;
}

/** RFC 5545 TEXT escaping. */
const icsText = (s: string) => s.replace(/\\/g, "\\\\").replace(/;/g, "\\;").replace(/,/g, "\\,").replace(/\r?\n/g, "\\n");

/** Fold lines longer than 75 octets (continuation lines start with a space). */
function fold(line: string): string {
  const bytes = new TextEncoder().encode(line);
  if (bytes.length <= 75) return line;
  const out: string[] = [];
  let cur = "";
  let curLen = 0;
  for (const ch of line) {
    const n = new TextEncoder().encode(ch).length;
    const limit = out.length === 0 ? 75 : 74; // continuation lines carry a leading space
    if (curLen + n > limit) {
      out.push(cur);
      cur = "";
      curLen = 0;
    }
    cur += ch;
    curLen += n;
  }
  out.push(cur);
  return out.join("\r\n ");
}

/**
 * The .ics text. `stamp` is DTSTAMP; fixed by default so the hosted file is
 * byte-identical between builds (only the event's own facts change it).
 */
export function buildIcs(ev: SwsEvent, stamp = utcStamp(ev.start.replace(/T.*/, "T00:00:00Z"))): string {
  const lines = [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//Saltarelli Web Studio//Events//EN",
    "CALSCALE:GREGORIAN",
    "METHOD:PUBLISH",
    "BEGIN:VEVENT",
    `UID:${ev.slug}@saltarelliwebstudio.ca`,
    `DTSTAMP:${stamp}`,
    `DTSTART:${utcStamp(ev.start)}`,
    `DTEND:${utcStamp(ev.end)}`,
    `SUMMARY:${icsText(ev.title)}`,
    `DESCRIPTION:${icsText(calendarDetails(ev))}`,
    `LOCATION:${icsText(ev.joinUrl || "Google Meet")}`,
    `URL:${SITE}${eventPath(ev)}`,
    "BEGIN:VALARM",
    "ACTION:DISPLAY",
    `DESCRIPTION:${icsText(`Starts in 15 minutes: ${ev.title}`)}`,
    "TRIGGER:-PT15M",
    "END:VALARM",
    "END:VEVENT",
    "END:VCALENDAR",
  ];
  return lines.map(fold).join("\r\n") + "\r\n";
}

/** Hosted copy the confirmation email links to (written by scripts/build-ics.mjs). */
export const icsPath = (ev: SwsEvent) => `/events/${ev.slug}.ics`;
