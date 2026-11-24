import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { X } from "lucide-react";
import { getCountdownParts, getEventNow, isPrerendering } from "@/lib/liveSession";
import { formatEventDay, getNextEvent } from "@/lib/events";
import { TrackedLink } from "@/components/TrackedLink";

// Dismissing hides the bar for 24h, then it comes back (the event is still on).
const DISMISS_KEY = "sws_event_banner_dismissed_at";
const DISMISS_MS = 24 * 60 * 60 * 1000;

const BRAND_GRADIENT = "linear-gradient(90deg, #FF8519, #AE3AEC)";

function dismissedRecently(): boolean {
  try {
    const at = Number(localStorage.getItem(DISMISS_KEY));
    return Number.isFinite(at) && at > 0 && Date.now() - at < DISMISS_MS;
  } catch {
    return false;
  }
}

const Unit = ({ value, unit, className = "" }: { value: number; unit: string; className?: string }) => (
  <span
    className={`inline-flex items-baseline rounded-md bg-white/10 border border-white/15 px-1.5 py-0.5 font-mono font-bold tabular-nums text-white text-xs leading-none ${className}`}
  >
    {String(value).padStart(2, "0")}
    <span className="ml-0.5 text-[0.7em] font-sans font-semibold text-white/70">{unit}</span>
  </span>
);

/**
 * Site-wide event bar with a live countdown. Renders nothing during the static
 * prerender and nothing on the first client paint, so no frozen countdown or
 * stale event ever gets baked into the HTML. It mounts, then appears.
 */
export const AnnouncementBanner = () => {
  const [mounted, setMounted] = useState(false);
  const [dismissed, setDismissed] = useState(false);
  const [now, setNow] = useState<Date | null>(null);
  const barRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (isPrerendering()) return;
    setDismissed(dismissedRecently());
    setNow(getEventNow());
    setMounted(true);
    const id = setInterval(() => setNow(getEventNow()), 1000);
    return () => clearInterval(id);
  }, []);

  // The next event that hasn't started (src/lib/events.ts). Gone at start time.
  const ev = now ? getNextEvent(now) : undefined;
  const visible = mounted && !dismissed && now !== null && ev !== undefined;

  // The header and page offset by --banner-height. The bar is one line on
  // desktop and two on mobile, so measure it rather than hard-coding a height.
  useLayoutEffect(() => {
    const root = document.documentElement;
    const el = barRef.current;
    if (!visible || !el) {
      root.style.setProperty("--banner-height", "0px");
      return;
    }
    const apply = () => root.style.setProperty("--banner-height", `${el.offsetHeight}px`);
    apply();
    const ro = new ResizeObserver(apply);
    ro.observe(el);
    return () => {
      ro.disconnect();
      root.style.setProperty("--banner-height", "0px");
    };
  }, [visible]);

  if (!visible || !now || !ev) return null;

  const cp = getCountdownParts(new Date(ev.start).getTime() - now.getTime());
  // "Fri, Dec 4" -> "Fri Dec 4"; city = the part of the address before ", ON".
  const when = formatEventDay(ev, "short").replace(",", "");
  const city = ev.address.split(",").slice(-2, -1)[0]?.trim() ?? "";

  const dismiss = () => {
    try {
      localStorage.setItem(DISMISS_KEY, String(Date.now()));
    } catch {
      // Private mode etc.: still hide it for this page view.
    }
    setDismissed(true);
  };

  return (
    <div
      ref={barRef}
      role="region"
      aria-label="Upcoming event"
      className="fixed top-0 left-0 right-0 z-[60] text-white border-b border-white/10"
      style={{
        backgroundColor: "hsl(var(--background))",
        backgroundImage:
          "linear-gradient(90deg, rgba(255,133,25,0.22), rgba(174,58,236,0.22))",
      }}
    >
      {/* Thin brand-gradient rule along the bottom edge */}
      <div className="absolute inset-x-0 bottom-0 h-px" style={{ backgroundImage: BRAND_GRADIENT }} aria-hidden="true" />

      <div className="container mx-auto pl-4 pr-1 md:px-6 flex items-center gap-1 md:gap-3">
        <div className="flex-1 min-w-0 py-1.5 md:py-1 flex flex-col md:flex-row md:items-center md:justify-center gap-1 md:gap-4">
          <p className="text-xs min-[375px]:text-[13px] sm:text-sm font-heading font-semibold leading-tight truncate">
            <span className="hidden sm:inline mr-1.5" aria-hidden="true">📍</span>
            {ev.free ? "Free live workshop" : "Live workshop"} · {when}
            {city ? ` · ${city}` : ""}
          </p>

          <div className="flex items-center gap-2 sm:gap-3">
            <span
              className="flex items-center gap-1 flex-shrink-0"
              aria-label={`Starts in ${cp.days} days, ${cp.hours} hours, ${cp.minutes} minutes`}
            >
              <span className="text-xs text-white/70 mr-0.5 whitespace-nowrap">Starts in</span>
              <Unit value={cp.days} unit="d" />
              <Unit value={cp.hours} unit="h" />
              <Unit value={cp.minutes} unit="m" />
              <Unit value={cp.seconds} unit="s" className="hidden sm:inline-flex" />
            </span>

            {/* 32px tall visually; the ::before extends the hit area to 44px. */}
            <TrackedLink
              to="/events"
              trackingLabel={`event_banner_${ev.slug}`}
              className="relative ml-auto md:ml-0 inline-flex items-center justify-center h-8 px-3.5 rounded-full text-xs sm:text-sm font-heading font-bold text-white whitespace-nowrap shadow-[0_0_16px_rgba(255,133,25,0.35)] hover:brightness-110 transition before:absolute before:content-[''] before:-inset-y-1.5 before:-inset-x-1"
              style={{ backgroundImage: BRAND_GRADIENT }}
            >
              Save my spot
            </TrackedLink>
          </div>
        </div>

        <button
          type="button"
          onClick={dismiss}
          aria-label="Dismiss event announcement"
          className="flex-shrink-0 inline-flex items-center justify-center h-11 w-11 rounded-full text-white/70 hover:text-white hover:bg-white/10 transition"
        >
          <X size={18} />
        </button>
      </div>
    </div>
  );
};
