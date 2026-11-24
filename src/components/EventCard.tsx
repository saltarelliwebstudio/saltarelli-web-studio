import { useEffect, useState } from "react";
import { ArrowRight, CalendarDays, MapPin, Radio } from "lucide-react";
import { TrackedLink } from "@/components/TrackedLink";
import { getEventNow, isPrerendering } from "@/lib/liveSession";
import { eventPath, formatEventDay, formatEventTime, getNextEvent, type SwsEvent } from "@/lib/events";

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
  return (
    <div
      className={`relative rounded-2xl p-px ${past ? "opacity-70" : ""}`}
      style={{ backgroundImage: past ? undefined : BRAND_GRADIENT, backgroundColor: past ? "hsl(var(--border))" : undefined }}
    >
      <div className="rounded-2xl bg-card p-6 md:p-10 text-left flex flex-col md:flex-row md:items-center gap-6 md:gap-10">
        <div className="flex-1 min-w-0">
          <span className="text-primary font-bold text-xs md:text-sm tracking-widest uppercase mb-2 block">
            {past ? "Past session" : ev.free ? "Free live workshop" : "Live workshop"}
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
            <li className="flex items-start gap-2">
              <MapPin size={18} className="text-primary mt-0.5 shrink-0" />
              <span>
                {ev.venue}, {ev.address}
              </span>
            </li>
            {ev.livestream && (
              <li className="flex items-start gap-2">
                <Radio size={18} className="text-primary mt-0.5 shrink-0" />
                <span>In person or watch the livestream</span>
              </li>
            )}
          </ul>
        </div>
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
