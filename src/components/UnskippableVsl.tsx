import { useEffect, useRef, useState } from "react";
import { Play, Pause, Volume2, Maximize } from "lucide-react";
import { trackEvent } from "@/components/PageTracker";

/**
 * Fast-start bar (Adam 2026-12-04): the visible bar races ahead early and slows near the end,
 * so the video feels short. DISPLAY ONLY: tracking (trackEvent / GA4 milestones) keeps using the
 * real maxWatched / duration. Same curve as the Hub's hosted sws-vsl-player.js.
 */
export function fastStart(f: number, power = 2): number {
  if (!(f > 0)) return 0;
  if (f >= 1) return 1;
  return 1 - Math.pow(1 - f, power);
}

/**
 * Unskippable VSL player (Adam, 2026-11-20): no seek bar, no skip, no speed menu.
 * Controls = play/pause + unmute + fullscreen. Any forward seek snaps back to the
 * furthest point already watched. Rewatching earlier parts is fine.
 * Starts muted-autoplay when mostly on screen, with a big "Tap to unmute" pill.
 * Logs vsl_play / vsl_unmute / vsl_progress (25/50/75/100) / vsl_seek_blocked via trackEvent.
 */
export function UnskippableVsl({
  src,
  poster,
  title,
  trackingLabel,
  className = "",
}: {
  src: string;
  poster?: string;
  title: string;
  trackingLabel: string;
  className?: string;
}) {
  const box = useRef<HTMLDivElement>(null);
  const vid = useRef<HTMLVideoElement>(null);
  const maxWatched = useRef(0);
  const snapping = useRef(false);
  const started = useRef(false);
  const marks = useRef<Record<number, boolean>>({});
  const [playing, setPlaying] = useState(false);
  const [paused, setPaused] = useState(false);
  const [muted, setMuted] = useState(true);
  const [pct, setPct] = useState(0);

  const [fs, setFs] = useState(false);

  // Every VSL event goes to the Hub (trackEvent) AND to GA4, so the views → page → booking funnel
  // can be read in GA next to generate_lead.
  const t = (event: string, meta: Record<string, unknown> = {}) => {
    const params = { from: trackingLabel, video: src.split("/").pop(), seconds: Math.round(maxWatched.current), ...meta };
    trackEvent(event, params);
    const g = (window as unknown as { gtag?: (...a: unknown[]) => void }).gtag;
    // GA4: one event name per milestone (vsl_progress_25 ...) so funnel reports need no custom dimension.
    const gaName = event === "vsl_progress" ? `vsl_progress_${(meta as { percent?: number }).percent}` : event;
    if (g) g("event", gaName, { video_label: trackingLabel, video_file: params.video, percent: (meta as { percent?: number }).percent, page_location: window.location.pathname });
  };

  const start = (userClick: boolean) => {
    const v = vid.current;
    if (!v) return;
    setPlaying(true);
    if (userClick && v.muted) {
      v.muted = false;
      setMuted(false);
    }
    v.play().catch(() => {});
    if (!started.current) {
      started.current = true;
      t("vsl_play", { autoplay: !userClick });
    }
    if (userClick) t("vsl_unmute");
  };

  const unmute = (e: React.MouseEvent) => {
    e.stopPropagation();
    const v = vid.current;
    if (!v) return;
    v.muted = false;
    setMuted(false);
    if (maxWatched.current > 8) v.currentTime = 0; // missed the start without sound: replay from the top
    v.play().catch(() => {});
    t("vsl_unmute");
  };

  const toggle = () => {
    const v = vid.current;
    if (!v) return;
    if (!started.current) return start(true);
    if (v.paused) v.play().catch(() => {});
    else v.pause();
  };

  const fullscreen = (e: React.MouseEvent) => {
    e.stopPropagation();
    const el = box.current as (HTMLDivElement & { webkitRequestFullscreen?: () => void }) | null;
    const v = vid.current as (HTMLVideoElement & { webkitEnterFullscreen?: () => void }) | null;
    if (el?.requestFullscreen) el.requestFullscreen().catch(() => {});
    else if (el?.webkitRequestFullscreen) el.webkitRequestFullscreen();
    else v?.webkitEnterFullscreen?.();
  };

  useEffect(() => {
    const v = vid.current;
    const el = box.current;
    if (!v || !el) return;
    const onTime = () => {
      if (!snapping.current && v.currentTime > maxWatched.current && v.currentTime - maxWatched.current < 1.5)
        maxWatched.current = v.currentTime;
      if (v.duration) {
        const p = (maxWatched.current / v.duration) * 100;
        setPct(p);
        [25, 50, 75].forEach((m) => {
          if (!marks.current[m] && p >= m) {
            marks.current[m] = true;
            t("vsl_progress", { percent: m });
          }
        });
      }
    };
    const onEnded = () => {
      maxWatched.current = v.duration || maxWatched.current;
      setPct(100);
      if (!marks.current[100]) {
        marks.current[100] = true;
        t("vsl_progress", { percent: 100 });
      }
    };
    const onSeeking = () => {
      if (v.currentTime > maxWatched.current + 0.25) {
        snapping.current = true;
        v.currentTime = maxWatched.current;
        t("vsl_seek_blocked");
        setTimeout(() => (snapping.current = false), 50);
      }
    };
    const onRate = () => {
      if (v.playbackRate !== 1) v.playbackRate = 1;
    };
    const onPlay = () => setPaused(false);
    const onPause = () => setPaused(true);
    const onFs = () => {
      const d = document as Document & { webkitFullscreenElement?: Element };
      setFs((d.fullscreenElement || d.webkitFullscreenElement) === el);
    };
    document.addEventListener("fullscreenchange", onFs);
    document.addEventListener("webkitfullscreenchange", onFs);
    const onKey = (e: KeyboardEvent) => {
      if (["ArrowRight", "ArrowLeft", "j", "l", ".", ",", "End"].includes(e.key)) e.preventDefault();
    };
    v.addEventListener("timeupdate", onTime);
    v.addEventListener("ended", onEnded);
    v.addEventListener("seeking", onSeeking);
    v.addEventListener("ratechange", onRate);
    v.addEventListener("play", onPlay);
    v.addEventListener("pause", onPause);
    el.addEventListener("keydown", onKey);

    let io: IntersectionObserver | undefined;
    const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (!still && "IntersectionObserver" in window) {
      io = new IntersectionObserver(
        (es) => {
          if (es[0].isIntersecting && !started.current) {
            start(false);
            io?.disconnect();
          }
        },
        { threshold: 0.6 }
      );
      io.observe(el);
    }
    return () => {
      v.removeEventListener("timeupdate", onTime);
      v.removeEventListener("ended", onEnded);
      v.removeEventListener("seeking", onSeeking);
      v.removeEventListener("ratechange", onRate);
      v.removeEventListener("play", onPlay);
      v.removeEventListener("pause", onPause);
      el.removeEventListener("keydown", onKey);
      document.removeEventListener("fullscreenchange", onFs);
      document.removeEventListener("webkitfullscreenchange", onFs);
      io?.disconnect();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <div
      ref={box}
      className={`group relative w-full max-w-[640px] mx-auto aspect-video rounded-2xl overflow-hidden bg-[hsl(var(--deep-space))] border border-white/10 shadow-[0_24px_60px_-15px_hsl(var(--cosmic-purple)/0.6)] ${className}`}
    >
      <video
        ref={vid}
        src={src}
        poster={poster}
        muted
        playsInline
        preload="metadata"
        disablePictureInPicture
        controlsList="nodownload noplaybackrate noremoteplayback"
        onClick={toggle}
        onContextMenu={(e) => e.preventDefault()}
        aria-label={title}
        className={`w-full h-full block ${fs ? "object-contain bg-black" : "object-cover"}`}
      />

      {!playing && (
        <>
          <button
            type="button"
            onClick={() => start(true)}
            aria-label="Play the video"
            className="absolute inset-0 m-auto h-20 w-20 md:h-24 md:w-24 rounded-full bg-primary text-primary-foreground flex items-center justify-center shadow-glow animate-pulse z-10"
          >
            <Play size={38} className="ml-1" fill="currentColor" />
          </button>
          <span className="absolute left-1/2 -translate-x-1/2 bottom-4 z-10 whitespace-nowrap rounded-full bg-black/60 border border-white/15 px-4 py-1.5 text-sm font-semibold text-white">
            Watch: why your phone isn't ringing (1 min)
          </span>
        </>
      )}

      {playing && muted && (
        <button
          type="button"
          onClick={unmute}
          className="absolute top-3 left-1/2 -translate-x-1/2 z-20 inline-flex items-center gap-2 rounded-full bg-primary px-5 py-2.5 font-semibold text-primary-foreground shadow-glow animate-pulse"
        >
          <Volume2 size={18} /> Tap to unmute
        </button>
      )}

      {playing && (
        <div
          className={`absolute inset-x-0 bottom-0 z-20 flex items-center gap-2 px-3 pb-3 pt-6 bg-gradient-to-t from-black/70 to-transparent transition-opacity ${
            paused ? "opacity-100" : "opacity-0 group-hover:opacity-100 focus-within:opacity-100"
          }`}
        >
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              toggle();
            }}
            aria-label={paused ? "Play" : "Pause"}
            className="h-10 w-10 rounded-full bg-white/15 hover:bg-white/25 flex items-center justify-center text-white"
          >
            {paused ? <Play size={18} fill="currentColor" /> : <Pause size={18} fill="currentColor" />}
          </button>
          <span className="flex-1" />
          <button
            type="button"
            onClick={fullscreen}
            aria-label="Fullscreen"
            className="h-10 w-10 rounded-full bg-white/15 hover:bg-white/25 flex items-center justify-center text-white"
          >
            <Maximize size={18} />
          </button>
        </div>
      )}

      <div className="absolute inset-x-0 bottom-0 h-1.5 bg-black/40 z-30 pointer-events-none" aria-hidden="true">
        <div className="h-full bg-primary transition-[width] duration-300 ease-linear" style={{ width: `${fastStart(pct / 100) * 100}%` }} />
      </div>
    </div>
  );
}
