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
