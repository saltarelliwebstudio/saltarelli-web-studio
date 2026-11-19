import { YouTubeFacade } from "@/components/YouTubeFacade";
import { FadeIn } from "@/components/motion";
import { trackEvent } from "@/components/PageTracker";

/** Pulls the 11-char video id out of any common YouTube URL shape. */
function youTubeId(url: string): string | null {
  const m = url.match(
    /(?:youtube(?:-nocookie)?\.com\/(?:watch\?(?:.*&)?v=|embed\/|shorts\/|live\/)|youtu\.be\/)([A-Za-z0-9_-]{11})/
  );
  return m ? m[1] : null;
}

/**
 * Video slot for a page's short VSL. Renders NOTHING when `url` is empty, so a
 * page can ship with the slot wired in before the video exists.
 * URLs live in src/config/vsl.ts.
 */
export function VslSlot({
  url,
  title,
  poster,
  trackingLabel,
  className = "",
}: {
  url: string;
  title: string;
  poster?: string;
  trackingLabel: string;
  className?: string;
}) {
  if (!url.trim()) return null;

  const id = youTubeId(url);

  return (
    <FadeIn className={`max-w-3xl mx-auto w-full ${className}`}>
      {id ? (
        <div onClickCapture={() => trackEvent("vsl_play", { from: trackingLabel })}>
          <YouTubeFacade videoId={id} title={title} />
        </div>
      ) : (
        <div className="rounded-2xl overflow-hidden border border-white/10 bg-card/50">
          <video
            src={url}
            controls
            playsInline
            preload="metadata"
            poster={poster}
            onPlay={() => trackEvent("vsl_play", { from: trackingLabel })}
            className="w-full aspect-video"
          >
            Your browser does not support the video tag.
          </video>
        </div>
      )}
    </FadeIn>
  );
}
