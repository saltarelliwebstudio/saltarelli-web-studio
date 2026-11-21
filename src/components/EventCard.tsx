import { useEffect, useState } from "react";
import { ArrowRight, CalendarDays, MapPin } from "lucide-react";
import {
  WORKSHOP_ADDRESS,
  WORKSHOP_NAME,
  WORKSHOP_URL,
  WORKSHOP_VENUE,
  getEventNow,
  isPrerendering,
  isWorkshopUpcoming,
} from "@/lib/liveSession";
import { trackButtonClick } from "@/lib/analytics";

/**
 * Homepage card for the next in-person event. Client-only, like the banner:
 * absent from the prerendered HTML and gone once the event starts.
 */
export const EventCard = () => {
  const [show, setShow] = useState(false);

  useEffect(() => {
    if (isPrerendering()) return;
    const check = () => setShow(isWorkshopUpcoming(getEventNow()));
    check();
    const id = setInterval(check, 5_000);
    return () => clearInterval(id);
  }, []);

  if (!show) return null;

  return (
    <section className="py-12 md:py-16 px-4 md:px-6 relative z-10">
      <div className="container mx-auto max-w-4xl">
        <div className="relative rounded-2xl p-px" style={{ backgroundImage: "linear-gradient(90deg, #FF8519, #AE3AEC)" }}>
          <div className="rounded-2xl bg-card p-6 md:p-10 text-center md:text-left flex flex-col md:flex-row md:items-center gap-6 md:gap-10">
            <div className="flex-1">
              <span className="text-primary font-bold text-sm tracking-widest uppercase mb-2 block">
                Free live workshop
              </span>
              <h2 className="text-2xl md:text-3xl font-heading font-bold mb-4">{WORKSHOP_NAME}</h2>
              <ul className="space-y-2 text-muted-foreground text-sm md:text-base inline-block text-left">
                <li className="flex items-start gap-2">
                  <CalendarDays size={18} className="text-primary mt-0.5 shrink-0" />
                  <span>Friday, December 4 at 11:30 AM</span>
                </li>
                <li className="flex items-start gap-2">
                  <MapPin size={18} className="text-primary mt-0.5 shrink-0" />
                  <span>
                    {WORKSHOP_VENUE}, {WORKSHOP_ADDRESS}
                  </span>
                </li>
              </ul>
              <p className="text-sm text-foreground/80 mt-4">Free to attend. Limited seats.</p>
            </div>
            <a
              href={WORKSHOP_URL}
              target="_blank"
              rel="noopener noreferrer"
              onClick={() => trackButtonClick("home_event_card_dec4_save_seat", "Save my seat", WORKSHOP_URL)}
              className="shrink-0 self-center inline-flex items-center justify-center gap-2 min-h-[48px] px-6 rounded-full font-heading font-bold text-white shadow-[0_0_24px_rgba(255,133,25,0.35)] hover:brightness-110 transition"
              style={{ backgroundImage: "linear-gradient(90deg, #FF8519, #AE3AEC)" }}
            >
              Save my seat
              <ArrowRight size={18} />
            </a>
          </div>
        </div>
      </div>
    </section>
  );
};
