// First-touch attribution, carried into every Calendly link as utm_* params.
//
// Calendly stores utm params on the booking (invitee "tracking"), so each booked
// call shows where the visitor originally came from: google, instagram, direct...
// Without this every booking looked the same and Google traffic couldn't be told
// apart from a referral. GA can't see bookings made in a new Calendly tab at all,
// so the booking record is the only place this can live.

const KEY = "sws_first_touch";

type FirstTouch = { source: string; landing: string };

const sourceFromReferrer = (ref: string): string => {
  if (!ref) return "direct";
  try {
    const host = new URL(ref).hostname.replace(/^www\./, "");
    if (host === window.location.hostname.replace(/^www\./, "")) return "direct";
    if (/(^|\.)google\./.test(host)) return "google";
    if (/(^|\.)bing\.com$/.test(host)) return "bing";
    if (/instagram\.com$/.test(host)) return "instagram";
    if (/(facebook\.com|fb\.com)$/.test(host)) return "facebook";
    if (/linkedin\.com$|lnkd\.in$/.test(host)) return "linkedin";
    if (/chatgpt\.com$|openai\.com$/.test(host)) return "chatgpt";
    return host;
  } catch {
    return "direct";
  }
};

let cached: FirstTouch | null = null;
let entry: string | null = null;

// Where THIS visit came from (not the first-ever visit): utm_source, an event
// QR's ?src=, or the referrer. Read on boot, before client-side navigation
// drops the landing page's query string. Sent with every page view so the Hub
// dashboard can show where traffic comes from.
const SESSION_KEY = "sws_visit_src";

const readEntrySource = (): string => {
  const params = new URLSearchParams(window.location.search);
  const tagged = (params.get("utm_source") || params.get("src") || "").trim().slice(0, 100);
  // A tagged link (bio ?src=ig, QR ?src=...) wins for the whole tab session, so a
  // form two pages later (/events -> /events/<slug>) still says where they came from.
  if (tagged) {
    try {
      sessionStorage.setItem(SESSION_KEY, tagged);
    } catch {
      // storage blocked
    }
    return tagged;
  }
  try {
    const saved = sessionStorage.getItem(SESSION_KEY);
    if (saved) return saved;
  } catch {
    // storage blocked
  }
  return sourceFromReferrer(document.referrer);
};

/** This tab session's tagged source (?src= / utm_source on any page it landed on), or null. */
export const getSessionTag = (): string | null => {
  if (typeof window === "undefined") return null;
  try {
    return sessionStorage.getItem(SESSION_KEY);
  } catch {
    return null;
  }
};

/** Source of the current visit's landing page (google, instagram, direct, an event QR tag...). */
export const getEntrySource = (): string | null => {
  if (typeof window === "undefined") return null;
  if (!entry) entry = readEntrySource();
  return entry;
};

/** Call once on boot. Keeps the FIRST source a visitor arrived from. */
export const captureFirstTouch = (): void => {
  if (typeof window === "undefined") return;
  if (!entry) entry = readEntrySource();
  try {
    const saved = localStorage.getItem(KEY);
    if (saved) {
      cached = JSON.parse(saved) as FirstTouch;
      return;
    }
  } catch {
    // storage blocked: fall through and keep it for this page view only
  }
  cached = {
    source: entry || "direct",
    landing: window.location.pathname,
  };
  try {
    localStorage.setItem(KEY, JSON.stringify(cached));
  } catch {
    // ignore
  }
};

/** The saved first-touch source + landing page (for signup forms). */
export const getFirstTouch = (): FirstTouch | null => {
  if (typeof window === "undefined") return null;
  if (!cached) captureFirstTouch();
  return cached;
};

/** Calendly URL tagged with where this visitor came from and which page they booked from. */
export const withAttribution = (url: string): string => {
  if (typeof window === "undefined") return url;
  if (!cached) captureFirstTouch();
  const u = new URL(url);
  u.searchParams.set("utm_source", cached?.source || "direct");
  u.searchParams.set("utm_medium", "website");
  u.searchParams.set("utm_campaign", cached?.landing || "/");
  u.searchParams.set("utm_content", window.location.pathname);
  return u.toString();
};

/**
 * The pre-call video page (separate Vercel project `sws-watch-page`, source
 * ~/sws-specs). `src=site` switches it to the "not booked yet" variant: same
 * video and proof, booking button straight under the video. The utm_* params
 * are forwarded by that page to its /book Calendly embed, so a booking made
 * there still shows where the visitor first came from.
 */
export const WATCH_PAGE_URL = "https://watch.saltarelliwebstudio.ca/";

/**
 * Every "Book a call" / "Talk to an Expert" CTA on the site goes HERE, never
 * straight to Calendly (Adam, 2026-11-25): the video warms them up and the
 * booking lives on that page.
 *
 *  utm_source   = first-touch source (google, instagram, direct...)
 *  utm_medium   = website
 *  utm_campaign = the button (its tracking label) or, without one, the page
 *  utm_content  = the page the click came from
 */
export const watchPageUrl = (campaign?: string): string => {
  const u = new URL(WATCH_PAGE_URL);
  u.searchParams.set("src", "site");
  if (typeof window === "undefined") return u.toString();
  if (!cached) captureFirstTouch();
  u.searchParams.set("utm_source", cached?.source || "direct");
  u.searchParams.set("utm_medium", "website");
  u.searchParams.set("utm_campaign", campaign || window.location.pathname);
  u.searchParams.set("utm_content", window.location.pathname);
  return u.toString();
};

/** True for a link that leads to booking a call (the watch page, or Calendly itself). */
export const isBookingUrl = (url: string): boolean =>
  url.includes("calendly") || url.includes("watch.saltarelliwebstudio.ca");
