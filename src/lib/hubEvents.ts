/**
 * Events Adam creates in the Hub admin (/admin/events), read live from the Hub
 * `events` table (anon can read public events, RSVP-page columns only). Each
 * one RSVPs on the Hub page /rsvp/:slug. Code events in events.ts (the Dec 4
 * workshop) keep their own /events/:slug page; their slugs are skipped here.
 */
import { EVENTS } from "@/lib/events";

export interface HubEvent {
  slug: string;
  kind: string;
  series: string;
  title: string;
  starts_at: string;
  ends_at: string;
  venue: string;
  address: string;
  eventbrite_url: string;
  livestream: boolean;
  is_public: boolean;
  rsvp_open: boolean;
  capacity: number | null;
}

const COLS = "slug,kind,series,title,starts_at,ends_at,venue,address,eventbrite_url,livestream,is_public,rsvp_open,capacity";
export const HUB_RSVP_BASE = "https://saltarelli-hub.vercel.app/rsvp/";

export const rsvpUrl = (slug: string, src = "sws-events") => `${HUB_RSVP_BASE}${encodeURIComponent(slug)}?src=${encodeURIComponent(src)}`;

/** Upcoming, public, not already a code event; soonest first. Pure (tested). */
export function upcomingHubEvents(rows: HubEvent[], now: Date = new Date()): HubEvent[] {
  const code = new Set(EVENTS.map((e) => e.slug));
  return rows
    .filter((r) => r.is_public && !code.has(r.slug) && new Date(r.ends_at).getTime() > now.getTime())
    .sort((a, b) => a.starts_at.localeCompare(b.starts_at));
}

export async function fetchHubEvents(): Promise<HubEvent[]> {
  const url = import.meta.env.VITE_SUPABASE_URL;
  const key = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY;
  if (!url || !key) return [];
  try {
    const nowIso = new Date().toISOString();
    const r = await fetch(`${url}/rest/v1/events?select=${COLS}&ends_at=gte.${encodeURIComponent(nowIso)}&order=starts_at.asc`, {
      headers: { apikey: key },
    });
    return r.ok ? upcomingHubEvents(await r.json()) : [];
  } catch {
    return [];
  }
}

const TZ = "America/Toronto";
export const hubWhen = (ev: HubEvent) => {
  const day = new Intl.DateTimeFormat("en-US", { timeZone: TZ, weekday: "long", month: "long", day: "numeric" }).format(new Date(ev.starts_at));
  const t = (iso: string) => new Intl.DateTimeFormat("en-US", { timeZone: TZ, hour: "numeric", minute: "2-digit" }).format(new Date(iso));
  return `${day} · ${t(ev.starts_at)} to ${t(ev.ends_at)} ET`;
};
