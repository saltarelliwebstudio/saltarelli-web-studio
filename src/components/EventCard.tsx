import { useEffect, useState } from "react";
import { ArrowRight, CalendarDays, MapPin, PlayCircle, Radio, Video } from "lucide-react";
import { TrackedLink } from "@/components/TrackedLink";
import { TrackedExternalLink } from "@/components/TrackedExternalLink";
import { getEventNow, isPrerendering } from "@/lib/liveSession";
import { eventPath, formatEventDay, formatEventTime, getNextEvent, isLiveWindow, isPortraitPoster, posterSize, type SwsEvent } from "@/lib/events";

const BRAND_GRADIENT = "linear-gradient(90deg, #FF8519, #AE3AEC)";

/**
 * The gradient-bordered event card. Used by the homepage (next event only) and
 * the /events list. Never links straight to Eventbrite: our pages offer in
 * person AND livestream, and get people on our list.
 */
export const EventCardBody = ({
  ev,
  trackingLabel,
  past = false,
  headingLevel = "h2",
  to,
}: {
  ev: SwsEvent;
  trackingLabel: string;
  /** Where the CTA goes. Defaults to the event's own page. */
  to?: string;
  past?: boolean;
  headingLevel?: "h2" | "h3";
}) => {
  const Heading = headingLevel;
  // Event day only (liveUrl + liveUntil in src/lib/events.ts): a "Watch live"
  // button to the YouTube stream. Gone after liveUntil.
  const now = getEventNow();
  const showLive = isLiveWindow(ev, now);
  const liveEnded = now.getTime() >= new Date(ev.end).getTime();
  return (
    <div
      className={`relative rounded-2xl p-px ${past ? "opacity-70" : ""}`}
      style={{ backgroundImage: past ? undefined : BRAND_GRADIENT, backgroundColor: past ? "hsl(var(--border))" : undefined }}
    >
      <div className="rounded-2xl bg-card p-6 md:p-10 text-left">
        {ev.poster && !past && (
          <picture className={`block mb-6 md:mb-8 ${isPortraitPoster(ev) ? "max-w-[300px] sm:max-w-xs mx-auto" : ""}`}>
            <source srcSet={ev.poster.replace(/\.jpe?g$/i, ".webp")} type="image/webp" />
            <img
              src={ev.poster}
              alt={ev.title}
              width={posterSize(ev)[0]}
              height={posterSize(ev)[1]}
              loading="lazy"
              className={`block w-full h-auto rounded-xl ${isPortraitPoster(ev) ? "" : "aspect-video object-cover"}`}
            />
          </picture>
        )}
        <div className="flex flex-col md:flex-row md:items-center gap-6 md:gap-10">
        <div className="flex-1 min-w-0">
          <span className="text-primary font-bold text-xs md:text-sm tracking-widest uppercase mb-2 block">
            {past ? "Past session" : ev.online ? "Free online webinar" : ev.free ? "Free live workshop" : "Live workshop"}
          </span>
          <p className="text-sm text-muted-foreground mb-1">{ev.series}</p>
          <Heading className="text-2xl md:text-3xl font-heading font-bold mb-4 text-balance">{ev.title}</Heading>
          <ul className="space-y-2 text-muted-foreground text-sm md:text-base">
            <li className="flex items-start gap-2">
              <CalendarDays size={18} className="text-primary mt-0.5 shrink-0" />
              <span>
                {formatEventDay(ev)} · {formatEventTime(ev)}
              </span>
            </li>
            {ev.online ? (
              <li className="flex items-start gap-2">
                <Video size={18} className="text-primary mt-0.5 shrink-0" />
                <span>Online on Google Meet, opens in your browser</span>
              </li>
            ) : (
              <li className="flex items-start gap-2">
                <MapPin size={18} className="text-primary mt-0.5 shrink-0" />
                <span>
                  {ev.venue}, {ev.address}
                </span>
              </li>
            )}
            {ev.livestream && !ev.online && (
              <li className="flex items-start gap-2">
                <Radio size={18} className="text-primary mt-0.5 shrink-0" />
                <span>In person or watch the livestream</span>
              </li>
            )}
          </ul>
        </div>
        {(showLive || !past) && (
          <div className="shrink-0 self-stretch md:self-center flex flex-col gap-3">
        {showLive && (
          <TrackedExternalLink
            href={ev.liveUrl}
            target="_blank"
            rel="noopener noreferrer"
            trackingLabel={`${trackingLabel}_watch_live`}
            className="inline-flex items-center justify-center gap-2 min-h-[48px] px-6 rounded-full font-heading font-bold text-white bg-red-600 hover:bg-red-500 shadow-[0_0_24px_rgba(239,68,68,0.35)] transition"
          >
            <PlayCircle size={18} />
            {liveEnded ? "Watch the replay" : "Watch live"}
          </TrackedExternalLink>
        )}
        {!past && (
          <TrackedLink
            to={to ?? eventPath(ev)}
            trackingLabel={trackingLabel}
            className="shrink-0 self-stretch md:self-center inline-flex items-center justify-center gap-2 min-h-[48px] px-6 rounded-full font-heading font-bold text-white shadow-[0_0_24px_rgba(255,133,25,0.35)] hover:brightness-110 transition"
            style={{ backgroundImage: BRAND_GRADIENT }}
          >
            Save my spot
            <ArrowRight size={18} />
          </TrackedLink>
        )}
          </div>
        )}
        </div>
      </div>
    </div>
  );
};

/**
 * Homepage card for the next event. Client-only, like the banner: absent from
 * the prerendered HTML and gone once the event starts.
 */
export const EventCard = () => {
  const [ev, setEv] = useState<SwsEvent | undefined>(undefined);

  useEffect(() => {
    if (isPrerendering()) return;
    const check = () => setEv(getNextEvent(getEventNow()));
    check();
    const id = setInterval(check, 5_000);
    return () => clearInterval(id);
  }, []);

  if (!ev) return null;

  return (
    <section className="py-12 md:py-16 px-4 md:px-6 relative z-10">
      <div className="container mx-auto max-w-4xl">
        {/* Homepage + banner send people to the /events list (Adam 2026-11-24). */}
        <EventCardBody ev={ev} trackingLabel={`home_event_card_${ev.slug}`} to="/events" />
      </div>
    </section>
  );
};
