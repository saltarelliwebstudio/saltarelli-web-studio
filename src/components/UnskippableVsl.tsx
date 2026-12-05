import { useEffect, useRef, useState } from "react";
import { Play, Pause, Volume2 } from "lucide-react";
import { trackEvent } from "@/components/PageTracker";

/**
 * Fast-start bar (Adam 2026-12-04; power 3 standard 2026-12-05): the visible bar races ahead early and slows near the end,
 * so the video feels short. DISPLAY ONLY: tracking (trackEvent / GA4 milestones) keeps using the
 * real maxWatched / duration. Same curve as the Hub's hosted sws-vsl-player.js.
 */
export function fastStart(f: number, power = 3): number {
  if (!(f > 0)) return 0;
  if (f >= 1) return 1;
  return 1 - Math.pow(1 - f, power);
}

/** Inverse of fastStart: a point on the eased bar back to the real fraction watched. */
export function fromBar(s: number, power = 3): number {
  if (!(s > 0)) return 0;
  if (s >= 1) return 1;
  return 1 - Math.pow(1 - s, 1 / power);
}

const BACK = 10; // seconds the ↺10 button / ← key goes back
const SAVE_KEY = "sws_vsl_pos:";

/**
 * Unskippable VSL player v2 (Adam 2026-11-20, Hormozi-style upgrade 2026-12-05):
 * pause, ↺10s rewind (button, ← / j), and a tap on the bar jumps BACK to anywhere already
 * watched. Any jump past the furthest point watched is refused. Speed locked at 1x, no
 * fullscreen (no button, double-click blocked, iOS native player kicked out), no PiP/download.
 * Resume: a returning viewer picks up where they left off (localStorage, per video file).
 * Muted autoplay when mostly on screen, with a big "Tap to unmute" pill.
 * Logs vsl_play / vsl_unmute / vsl_progress (25/50/75/100) / vsl_seek_blocked / vsl_rewind /
 * vsl_resume via trackEvent (Hub) + GA4. Milestones use REAL seconds, never the eased bar.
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
  const barRef = useRef<HTMLDivElement>(null);
  const maxWatched = useRef(0);
  const sessionFrom = useRef(0);
  const snapping = useRef(false);
  const started = useRef(false);
  const marks = useRef<Record<number, boolean>>({});
  const [playing, setPlaying] = useState(false);
  const [paused, setPaused] = useState(false);
  const [muted, setMuted] = useState(true);
  const [cur, setCur] = useState(0); // currentTime / duration (0..1)
  const [seen, setSeen] = useState(0); // maxWatched / duration (0..1)
  const [toastMsg, setToastMsg] = useState("");
  const [welcomeBack, setWelcomeBack] = useState(false);
  const toastT = useRef<ReturnType<typeof setTimeout>>();

  const saveKey = (() => {
    try {
      const u = new URL(src, window.location.href);
      return SAVE_KEY + u.host + u.pathname;
    } catch {
      return SAVE_KEY + src;
    }
  })();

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

  const toast = (msg: string) => {
    setToastMsg(msg);
    if (toastT.current) clearTimeout(toastT.current);
    toastT.current = setTimeout(() => setToastMsg(""), 1800);
  };

  const paint = () => {
    const v = vid.current;
    if (!v || !(v.duration > 0)) return;
    setCur(Math.min(1, v.currentTime / v.duration));
    setSeen(Math.min(1, maxWatched.current / v.duration));
  };

  /** The ONLY way the viewer moves the playhead: never past the furthest point watched. */
  const seekTo = (to: number) => {
    const v = vid.current;
    if (!v || !(v.duration > 0)) return false;
    to = Math.max(0, to);
    if (to > maxWatched.current + 0.25) {
      toast("You can go back, but not skip ahead");
      t("vsl_seek_blocked");
      return false;
    }
    v.currentTime = to;
    paint();
    return true;
  };

  const back = () => {
    const v = vid.current;
    if (!v) return;
    if (seekTo(Math.max(0, v.currentTime - BACK))) t("vsl_rewind", { at: Math.round(v.currentTime) });
    setWelcomeBack(false);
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
    // They missed the hook without sound: replay from where this visit began.
    if (maxWatched.current - sessionFrom.current > 8) {
      snapping.current = true;
      v.currentTime = sessionFrom.current;
      setTimeout(() => (snapping.current = false), 50);
    }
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

  const startOver = (e: React.MouseEvent) => {
    e.stopPropagation();
    setWelcomeBack(false);
    sessionFrom.current = 0;
    seekTo(0);
    start(true);
  };

  const onBarDown = (e: React.PointerEvent<HTMLDivElement>) => {
    e.stopPropagation();
    e.preventDefault();
    const v = vid.current;
    const r = barRef.current?.getBoundingClientRect();
    if (!v || !r || !(r.width > 0) || !(v.duration > 0)) return;
    const s = Math.min(1, Math.max(0, (e.clientX - r.left) / r.width));
    const from = v.currentTime;
    const to = fromBar(s) * v.duration;
    if (seekTo(to) && to < from - 1) t("vsl_rewind", { at: Math.round(to), via: "bar" });
  };

  useEffect(() => {
    const v = vid.current;
    const el = box.current;
    if (!v || !el) return;

    let lastSave = 0;
    const save = (force: boolean) => {
      if (!(v.duration > 0) || maxWatched.current < 1) return;
      const now = Date.now();
      if (!force && now - lastSave < 2000) return;
      lastSave = now;
      try {
        localStorage.setItem(saveKey, JSON.stringify({ t: Math.round(v.currentTime * 10) / 10, max: Math.round(maxWatched.current * 10) / 10, d: Math.round(v.duration) }));
      } catch {
        /* private mode */
      }
    };
    let restored = false;
    const restore = () => {
      if (restored || !(v.duration > 0)) return;
      restored = true;
      let o: { t?: number; max?: number; d?: number } | null = null;
      try {
        o = JSON.parse(localStorage.getItem(saveKey) || "null");
      } catch {
        o = null;
      }
      if (!o || !(Number(o.max) >= 5) || Math.abs((o.d || v.duration) - v.duration) > 2) return; // new / swapped video
      maxWatched.current = Math.min(Number(o.max), v.duration);
      let at = Math.min(Number(o.t) > 0 ? Number(o.t) : maxWatched.current, maxWatched.current);
      if (at > v.duration - 3) at = 0; // they finished it: start over
      sessionFrom.current = at;
      // Milestones reached on an earlier visit are not re-sent.
      const p = (maxWatched.current / v.duration) * 100;
      [25, 50, 75].forEach((m) => {
        if (p >= m) marks.current[m] = true;
      });
      snapping.current = true;
      v.currentTime = at;
      setTimeout(() => (snapping.current = false), 50);
      if (at > 0) {
        setWelcomeBack(true);
        setTimeout(() => setWelcomeBack(false), 9000);
        t("vsl_resume", { at: Math.round(at) });
      }
      paint();
    };

    const onTime = () => {
      if (!snapping.current && v.currentTime > maxWatched.current && v.currentTime - maxWatched.current < 1.5)
        maxWatched.current = v.currentTime;
      if (v.duration) {
        const p = (maxWatched.current / v.duration) * 100;
        [25, 50, 75].forEach((m) => {
          if (!marks.current[m] && p >= m) {
            marks.current[m] = true;
            t("vsl_progress", { percent: m });
          }
        });
      }
      paint();
      save(false);
    };
    const onEnded = () => {
      maxWatched.current = v.duration || maxWatched.current;
      paint();
      if (!marks.current[100]) {
        marks.current[100] = true;
        t("vsl_progress", { percent: 100 });
      }
      try {
        localStorage.removeItem(saveKey);
      } catch {
        /* ignore */
      }
    };
    const onSeeking = () => {
      if (!snapping.current && v.currentTime > maxWatched.current + 0.25) {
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
    const onPause = () => {
      setPaused(true);
      save(true);
    };
    const onMeta = () => {
      restore();
      paint();
    };
    // No fullscreen, ever.
    const noFs = () => {
      const d = document as Document & { webkitFullscreenElement?: Element; webkitExitFullscreen?: () => void };
      const fe = d.fullscreenElement || d.webkitFullscreenElement;
      if (fe && (fe === el || fe === v || el.contains(fe))) {
        if (d.exitFullscreen) d.exitFullscreen().catch(() => {});
        else d.webkitExitFullscreen?.();
      }
    };
    const onIosFs = () => {
      try {
        (v as HTMLVideoElement & { webkitExitFullscreen?: () => void }).webkitExitFullscreen?.();
      } catch {
        /* ignore */
      }
    };
    const onDbl = (e: Event) => {
      e.preventDefault();
      e.stopPropagation();
    };
    const onKey = (e: KeyboardEvent) => {
      if (["ArrowRight", "ArrowLeft", "j", "l", ".", ",", "End", "Home", "f", "F"].includes(e.key)) e.preventDefault();
      if (e.key === "ArrowLeft" || e.key === "j") back();
      if (e.key === "ArrowRight" || e.key === "l" || e.key === "End") toast("You can go back, but not skip ahead");
      if (e.key === " " || e.key === "k") {
        e.preventDefault();
        toggle();
      }
    };
    const onHide = () => save(true);
    const onVis = () => {
      if (document.visibilityState === "hidden") save(true);
    };
    document.addEventListener("fullscreenchange", noFs);
    document.addEventListener("webkitfullscreenchange", noFs);
    v.addEventListener("webkitbeginfullscreen", onIosFs);
    v.addEventListener("dblclick", onDbl);
    el.addEventListener("dblclick", onDbl);
    v.addEventListener("timeupdate", onTime);
    v.addEventListener("ended", onEnded);
    v.addEventListener("seeking", onSeeking);
    v.addEventListener("ratechange", onRate);
    v.addEventListener("play", onPlay);
    v.addEventListener("pause", onPause);
    v.addEventListener("loadedmetadata", onMeta);
    el.addEventListener("keydown", onKey);
    window.addEventListener("pagehide", onHide);
    document.addEventListener("visibilitychange", onVis);
    (v as HTMLVideoElement & { disableRemotePlayback?: boolean }).disableRemotePlayback = true;
    if (v.readyState >= 1) restore();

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
      document.removeEventListener("fullscreenchange", noFs);
      document.removeEventListener("webkitfullscreenchange", noFs);
      v.removeEventListener("webkitbeginfullscreen", onIosFs);
      v.removeEventListener("dblclick", onDbl);
      el.removeEventListener("dblclick", onDbl);
      v.removeEventListener("timeupdate", onTime);
      v.removeEventListener("ended", onEnded);
      v.removeEventListener("seeking", onSeeking);
      v.removeEventListener("ratechange", onRate);
      v.removeEventListener("play", onPlay);
      v.removeEventListener("pause", onPause);
      v.removeEventListener("loadedmetadata", onMeta);
      el.removeEventListener("keydown", onKey);
      window.removeEventListener("pagehide", onHide);
      document.removeEventListener("visibilitychange", onVis);
      io?.disconnect();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <div
      ref={box}
      tabIndex={0}
      data-sws-vsl="v2"
      style={{ touchAction: "manipulation", WebkitTapHighlightColor: "transparent" }}
      className={`group relative w-full max-w-[640px] mx-auto aspect-video rounded-2xl overflow-hidden select-none bg-[hsl(var(--deep-space))] border border-white/10 shadow-[0_24px_60px_-15px_hsl(var(--cosmic-purple)/0.6)] ${className}`}
    >
      <video
        ref={vid}
        src={src}
        poster={poster}
        muted
        playsInline
        preload="metadata"
        disablePictureInPicture
        controlsList="nodownload nofullscreen noplaybackrate noremoteplayback"
        x-webkit-airplay="deny"
        onClick={toggle}
        onContextMenu={(e) => e.preventDefault()}
        aria-label={title}
        className="w-full h-full block object-cover"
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

      {welcomeBack && (
        <div className={`absolute ${playing && muted ? "top-16" : "top-3"} left-3 right-3 mx-auto w-fit z-30 inline-flex items-center gap-2.5 rounded-full bg-black/75 px-3.5 py-2 text-xs md:text-sm font-bold text-white`}>
          <span>Welcome back, picking up where you left off</span>
          <button type="button" onClick={startOver} className="whitespace-nowrap rounded-full bg-primary px-3 py-1.5 text-xs font-extrabold text-primary-foreground">
            Start over
          </button>
        </div>
      )}

      {toastMsg && (
        <div role="status" className="absolute bottom-16 left-1/2 -translate-x-1/2 z-30 whitespace-nowrap rounded-full bg-black/75 px-3.5 py-2 text-xs md:text-sm font-bold text-white">
          {toastMsg}
        </div>
      )}

      {playing && (
        <div
          className={`absolute inset-x-0 bottom-0 z-20 flex items-center gap-2 px-3 pb-4 pt-6 bg-gradient-to-t from-black/70 to-transparent transition-opacity ${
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
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              back();
            }}
            aria-label="Back 10 seconds"
            className="h-10 w-10 rounded-full bg-white/15 hover:bg-white/25 flex items-center justify-center text-white"
          >
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#fff" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
              <path d="M3.5 12a8.5 8.5 0 1 0 2.6-6.1" />
              <path d="M3 3.5v4.5h4.5" />
              <text x="12" y="15.6" fill="#fff" stroke="none" fontSize="8.5" fontWeight="800" fontFamily="system-ui,sans-serif" textAnchor="middle">
                10
              </text>
            </svg>
          </button>
          <span className="flex-1" />
        </div>
      )}

      <div
        ref={barRef}
        role="slider"
        aria-label="Video progress. You can go back, not ahead."
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={Math.round(fastStart(cur) * 100)}
        onPointerDown={onBarDown}
        style={{ touchAction: "none" }}
        className="absolute inset-x-0 bottom-0 h-1.5 bg-black/40 z-30 cursor-pointer before:content-[''] before:absolute before:inset-x-0 before:bottom-0 before:h-[18px]"
      >
        <div className="absolute left-0 top-0 h-full bg-white/35" style={{ width: `${fastStart(seen) * 100}%` }} />
        <div data-sws-bar className="absolute left-0 top-0 h-full bg-primary transition-[width] duration-300 ease-linear" style={{ width: `${fastStart(cur) * 100}%` }} />
      </div>
    </div>
  );
}
