// SWS events: single source of truth for /events, /events/:slug, the homepage
// EventCard and the AnnouncementBanner.
//
// Adding next month's event = add ONE object to EVENTS below, plus the same
// object in the Hub (saltarelli-hub supabase/functions/_shared/events.ts), which
// is the server-side allowlist the signup form posts to. The route list for
// prerender + sitemap reads this file's slugs via scripts/routes.mjs.

export type SignupMode = "in_person" | "livestream";

export interface SwsEvent {
  slug: string;
  /** "Niagara AI Advancement Programme, Session 1" */
  series: string;
  title: string;
  /** ISO with offset (America/Toronto wall time). */
  start: string;
  end: string;
  venue: string;
  address: string;
  /** One-paragraph pitch for the card and meta description. */
  summary: string;
  /** Exactly three "you'll leave with" bullets. */
  bullets: [string, string, string];
  /** In-person registration (the venue owns it). */
  eventbriteUrl: string;
  /** Seat cap on the venue's Eventbrite, shown as social proof. */
  seats?: number;
  /** Livestream signup offered on our own form. */
  livestream: boolean;
  /** Optional image under /public (host headshot). */
  image?: string;
  /** "Who it's for" lines for the event page dropdown. */
  audience?: string[];
  /** Parking / arrival note for the "Where + parking" dropdown. */
  parking?: string;
  /** Recording of the session once it's done (YouTube etc). Powers the
   *  "Watch the last one" card on /events when nothing is upcoming. */
  recordingUrl?: string;
  /** Livestream watch link (YouTube Live). With liveUntil, powers the
   *  "LIVE TODAY" banner and the "Watch live" button on the event card. */
  liveUrl?: string;
  /** ISO with offset. Banner + button show from 00:00 ET on the event day
   *  until this moment, then hide themselves (client-side check). */
  liveUntil?: string;
  free: boolean;
}

/** Fallback for "Watch the last one" when the latest event has no recordingUrl. */
export const YOUTUBE_CHANNEL_URL = "https://www.youtube.com/@SaltarelliWebStudio";

export const EVENTS: SwsEvent[] = [
  {
    slug: "get-found-get-called-oct-2026",
    series: "Free community workshop, Niagara Falls Rankin Innovation Hub",
    title: "Get Found, Get Called: Google, Reviews and AI for Local Business Owners",
    start: "2026-10-16T11:00:00-04:00",
    end: "2026-10-16T12:30:00-04:00",
    venue: "Niagara Falls Rankin Innovation Hub",
    address: "4551 Zimmerman Ave, Niagara Falls, ON",
    summary:
      "25 Niagara business owners in the room. How Google decides who gets the call, why reviews matter more than your website, and the AI tools that save owners hours.",
    bullets: [
      "How Google picks the 3 businesses on the map.",
      "A simple system for getting more 5-star reviews.",
      "The AI tools that take admin off an owner's plate.",
    ],
    eventbriteUrl: "",
    livestream: false,
    image: "/adam-headshot.jpg",
    free: true,
  },
  {
    slug: "ai-tools-dec-2026",
    series: "Niagara AI Advancement Programme, Session 1",
    title: "The AI Tools I Actually Use Every Day",
    start: "2026-12-04T11:30:00-05:00",
    end: "2026-12-04T13:00:00-05:00",
    venue: "Niagara Falls Rankin Innovation Hub",
    address: "4551 Zimmerman Ave, Niagara Falls, ON",
    summary:
      "A free, practical session for Niagara business owners. No hype, no jargon: the AI tools Adam runs his business on, shown live.",
    bullets: [
      "The exact AI tools I open every day, and the job each one does.",
      "How to pick your first tool and actually stick with it.",
      "Real examples of the hours these tools give back each week.",
    ],
    eventbriteUrl:
      "https://www.eventbrite.ca/e/niagara-ai-advancement-programme-the-ai-tools-i-actually-use-every-day-tickets-2004127548447?aff=sws-site",
    seats: 40,
    livestream: true,
    image: "/adam-headshot.jpg",
    audience: [
      "Niagara business owners and trades who keep hearing about AI but haven't found where it fits.",
      "Anyone who wants practical tools, not hype. No tech background needed.",
    ],
    // TODO(Adam): swap in the real parking + entrance details from the Hub.
    parking: "Parking and entrance details are in your Eventbrite confirmation email.",
    liveUrl: "https://youtube.com/live/T9FafVvy-6k",
    liveUntil: "2026-12-04T23:59:59-05:00",
    // Same YouTube Live URL becomes the replay once the stream ends.
    recordingUrl: "https://youtube.com/live/T9FafVvy-6k",
    free: true,
  },
];

/**
 * Checkbox wording. Must match CONSENT_TEXT in the Hub's
 * supabase/functions/_shared/event_signup.ts (the server stores its own copy,
 * so a forged request can't change what a person agreed to).
 */
export const CONSENT_TEXT: Record<SignupMode, string> = {
  livestream:
    "Yes, email me the livestream link plus tips from Saltarelli Web Studio. Unsubscribe anytime.",
  in_person:
    "Yes, email me the AI Operator Kit, event reminders plus tips from Saltarelli Web Studio. Unsubscribe anytime.",
};

const TZ = "America/Toronto";

export const eventPath = (ev: SwsEvent) => `/events/${ev.slug}`;
export const getEvent = (slug: string | undefined) => EVENTS.find((e) => e.slug === slug);

const startMs = (ev: SwsEvent) => new Date(ev.start).getTime();
const endMs = (ev: SwsEvent) => new Date(ev.end).getTime();

/** Not yet ended, soonest first. */
export function getUpcomingEvents(now: Date = new Date()): SwsEvent[] {
  return EVENTS.filter((e) => endMs(e) > now.getTime()).sort((a, b) => startMs(a) - startMs(b));
}

/** Ended, most recent first. */
export function getPastEvents(now: Date = new Date()): SwsEvent[] {
  return EVENTS.filter((e) => endMs(e) <= now.getTime()).sort((a, b) => startMs(b) - startMs(a));
}

/** The next event that hasn't STARTED yet (banner + homepage card). */
export function getNextEvent(now: Date = new Date()): SwsEvent | undefined {
  return EVENTS.filter((e) => startMs(e) > now.getTime()).sort((a, b) => startMs(a) - startMs(b))[0];
}

/** Start of the event's day in Toronto (midnight ET), in ms. */
function eventDayStartMs(ev: SwsEvent): number {
  // ev.start carries its own offset ("2026-12-04T11:30:00-05:00"), so the date
  // part and offset are the Toronto wall-clock day.
  const m = ev.start.match(/^(\d{4}-\d{2}-\d{2})T.*([+-]\d{2}:\d{2})$/);
  return m ? new Date(`${m[1]}T00:00:00${m[2]}`).getTime() : startMs(ev);
}

/** True from 00:00 ET on the event day until liveUntil (needs liveUrl). */
export function isLiveWindow(ev: SwsEvent, now: Date = new Date()): boolean {
  if (!ev.liveUrl || !ev.liveUntil) return false;
  const t = now.getTime();
  return t >= eventDayStartMs(ev) && t <= new Date(ev.liveUntil).getTime();
}

/** The event whose live window is open right now, if any (banner). */
export function getLiveWindowEvent(now: Date = new Date()): SwsEvent | undefined {
  return EVENTS.find((e) => isLiveWindow(e, now));
}

/** "11:30 AM" in Toronto time. */
export function formatEventStartTime(ev: SwsEvent): string {
  return new Intl.DateTimeFormat("en-US", { timeZone: TZ, hour: "numeric", minute: "2-digit", hour12: true }).format(
    new Date(ev.start),
  );
}

/** Most recently ended event, if any. */
export const getLatestPastEvent = (now: Date = new Date()): SwsEvent | undefined => getPastEvents(now)[0];

/** Where "Watch the last one" points: the recording if we have one, else the channel. */
export const replayUrl = (ev: SwsEvent | undefined): string => ev?.recordingUrl || YOUTUBE_CHANNEL_URL;

export const isPast = (ev: SwsEvent, now: Date = new Date()) => endMs(ev) <= now.getTime();

/** "Friday, December 4" */
export function formatEventDay(ev: SwsEvent, style: "long" | "short" = "long"): string {
  return new Intl.DateTimeFormat("en-US", {
    timeZone: TZ,
    weekday: style,
    month: style,
    day: "numeric",
  }).format(new Date(ev.start));
}

/** "11:30 AM to 1:00 PM ET" */
export function formatEventTime(ev: SwsEvent): string {
  const t = (iso: string) =>
    new Intl.DateTimeFormat("en-US", { timeZone: TZ, hour: "numeric", minute: "2-digit", hour12: true }).format(
      new Date(iso),
    );
  return `${t(ev.start)} to ${t(ev.end)} ET`;
}

/** Month + day for the date tile: { month: "DEC", day: "4" } */
export function dateTile(ev: SwsEvent): { month: string; day: string } {
  const d = new Date(ev.start);
  return {
    month: new Intl.DateTimeFormat("en-US", { timeZone: TZ, month: "short" }).format(d).toUpperCase(),
    day: new Intl.DateTimeFormat("en-US", { timeZone: TZ, day: "numeric" }).format(d),
  };
}

/** schema.org Event (mixed attendance: in person + online). */
export function eventSchema(ev: SwsEvent, siteUrl: string) {
  return {
    "@context": "https://schema.org",
    "@type": "Event",
    name: `${ev.series}: ${ev.title}`,
    description: ev.summary,
    startDate: ev.start,
    endDate: ev.end,
    eventStatus: "https://schema.org/EventScheduled",
    eventAttendanceMode: ev.livestream
      ? "https://schema.org/MixedEventAttendanceMode"
      : "https://schema.org/OfflineEventAttendanceMode",
    location: [
      {
        "@type": "Place",
        name: ev.venue,
        address: ev.address,
      },
      ...(ev.livestream ? [{ "@type": "VirtualLocation", url: `${siteUrl}${eventPath(ev)}` }] : []),
    ],
    organizer: { "@id": `${siteUrl}/#business` },
    performer: { "@id": `${siteUrl}/about#adam` },
    isAccessibleForFree: ev.free,
    offers: {
      "@type": "Offer",
      price: "0",
      priceCurrency: "CAD",
      availability: "https://schema.org/InStock",
      url: ev.eventbriteUrl,
    },
    url: `${siteUrl}${eventPath(ev)}`,
  };
}
