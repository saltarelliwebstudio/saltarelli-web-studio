/**
 * Short VSL (video sales letter) for each selling page.
 *
 * Standing rule: every new page ships with a VSL slot. Paste a URL here and the
 * video appears near the top of that page. Leave it "" and the slot renders
 * nothing at all (no empty box, no layout gap).
 *
 * Accepts a YouTube link (watch, youtu.be or shorts) or a direct .mp4 path,
 * e.g. "/vsl/home.mp4" for a file dropped in public/vsl/.
 */
export const VSL = {
  home: "/vsl/sws-home-v4.mp4",
  googleAds: "",
} as const;

/** Optional poster image for .mp4 VSLs (YouTube uses its own thumbnail). */
export const VSL_POSTER: Partial<Record<keyof typeof VSL, string>> = {
  home: "/vsl/sws-home-poster.jpg",
};
