import { getFirstTouch, getSessionTag } from "@/lib/attribution";
// Shared by the event signup form (EventDetail) and the "stay in the loop"
// subscribe block on /events. Both post to the Hub's event-signup function.

/** utm_* / src on the landing URL, passed through for attribution. */
export function readUtm(): Record<string, string> {
  if (typeof window === "undefined") return {};
  const p = new URLSearchParams(window.location.search);
  const out: Record<string, string> = {};
  for (const k of ["utm_source", "utm_medium", "utm_campaign", "utm_content", "utm_term", "src"]) {
    const v = p.get(k);
    if (v) out[k] = v.slice(0, 200);
  }
  // Visitor landed elsewhere first (e.g. / then clicked to /events): fall back to
  // the saved first-touch source so the signup still says where they came from.
  if (!out.utm_source && !out.src) {
    // This visit came in on a tagged link (e.g. IG bio ?src=ig), then navigated:
    // that tag beats an older first touch saved from a previous visit.
    const tag = getSessionTag();
    if (tag) {
      out.src = tag.slice(0, 200);
      return out;
    }
    const ft = getFirstTouch();
    // Server keeps only utm_* / src keys, so encode it in those.
    if (ft?.source) out.utm_source = ft.source.slice(0, 200);
    out.utm_medium = "first_touch";
    if (ft?.landing) out.utm_content = ft.landing.slice(0, 200);
  }
  return out;
}

/** Pull the server's friendly message out of a non-2xx functions.invoke error. */
export async function errorMessage(error: unknown, data: unknown): Promise<string> {
  const fromData = (data as { message?: string } | null)?.message;
  if (fromData) return fromData;
  const ctx = (error as { context?: Response } | null)?.context;
  if (ctx && typeof ctx.json === "function") {
    try {
      const body = (await ctx.json()) as { message?: string };
      if (body?.message) return body.message;
    } catch {
      // not JSON
    }
  }
  return "Something went wrong. Please try again.";
}
