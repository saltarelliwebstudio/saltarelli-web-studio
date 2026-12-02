import { ArrowRight, CalendarDays, MapPin, Radio } from "lucide-react";
import { TrackedExternalLink } from "@/components/TrackedExternalLink";
import { hubWhen, rsvpUrl, type HubEvent } from "@/lib/hubEvents";

const BRAND_GRADIENT = "linear-gradient(90deg, #FF8519, #AE3AEC)";
const KIND: Record<string, string> = {
  workshop: "Free live workshop",
  nng: "Networking Niagara",
  speaking: "Adam is speaking",
  starfish: "Community night",
  other: "Event",
};

/** One card per Hub-admin event, RSVP button -> Hub /rsvp/:slug. */
export const HubEventCards = ({ events }: { events: HubEvent[] }) => (
  <div className="space-y-6">
    {events.map((ev) => {
      const place = [ev.venue, ev.address].filter(Boolean).join(", ");
      return (
        <div key={ev.slug} className="relative rounded-2xl p-px" style={{ backgroundImage: BRAND_GRADIENT }}>
          <div className="rounded-2xl bg-card p-6 md:p-10 text-left flex flex-col md:flex-row md:items-center gap-6 md:gap-10">
            <div className="flex-1 min-w-0">
              <span className="text-primary font-bold text-xs md:text-sm tracking-widest uppercase mb-2 block">
                {KIND[ev.kind] ?? "Event"}
              </span>
              {ev.series && <p className="text-sm text-muted-foreground mb-1">{ev.series}</p>}
              <h2 className="text-2xl md:text-3xl font-heading font-bold mb-4 text-balance">{ev.title}</h2>
              <ul className="space-y-2 text-muted-foreground text-sm md:text-base">
                <li className="flex items-start gap-2">
                  <CalendarDays size={18} className="text-primary mt-0.5 shrink-0" />
                  <span>{hubWhen(ev)}</span>
                </li>
                {place && (
                  <li className="flex items-start gap-2">
                    <MapPin size={18} className="text-primary mt-0.5 shrink-0" />
                    <span>{place}</span>
                  </li>
                )}
                {ev.livestream && (
                  <li className="flex items-start gap-2">
                    <Radio size={18} className="text-primary mt-0.5 shrink-0" />
                    <span>{place ? "In person or join online" : "Online"}</span>
                  </li>
                )}
              </ul>
            </div>
            <TrackedExternalLink
              href={rsvpUrl(ev.slug)}
              trackingLabel={`events_rsvp_${ev.slug}`}
              className="inline-flex items-center justify-center gap-2 rounded-full px-8 py-4 font-bold text-white shrink-0"
              style={{ backgroundImage: BRAND_GRADIENT }}
            >
              {ev.rsvp_open ? "RSVP" : "Details"}
              <ArrowRight size={18} />
            </TrackedExternalLink>
          </div>
        </div>
      );
    })}
  </div>
);
