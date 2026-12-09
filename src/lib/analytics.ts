import { trackEvent } from "@/components/PageTracker";
import { isBookingUrl } from "@/lib/attribution";

// Google Analytics button click tracking utility

declare global {
  interface Window {
    gtag?: (...args: unknown[]) => void;
    fbq?: (...args: unknown[]) => void;
  }
}

/** Meta Pixel event (base code + PageView live in index.html). No-op if the pixel is blocked. */
export const metaTrack = (event: string, params?: Record<string, unknown>): void => {
  try {
    if (typeof window !== "undefined" && window.fbq) window.fbq("track", event, params ?? {});
  } catch {
    /* never let ad tracking break a form */
  }
};

/**
 * Tracks a button click event in Google Analytics + Supabase
 * @param label - Unique identifier for the button (e.g., "hero_book_discovery_call")
 * @param buttonText - The visible text on the button
 * @param destination - Where the click leads (URL or path)
 */
export const trackButtonClick = (
  label: string,
  buttonText: string,
  destination: string
): void => {
  // Google Analytics
  if (typeof window !== "undefined" && window.gtag) {
    window.gtag("event", "cta_click", {
      button_label: label,
      button_text: buttonText,
      destination: destination,
      page_location: window.location.pathname,
    });
  }

  // Supabase (our custom analytics)
  // Booking CTAs now go to the watch page first, but keep the event name the
  // Hub stats count: calendly_click = "clicked a book-a-call button".
  trackEvent(isBookingUrl(destination) ? "calendly_click" : "cta_click", {
    label,
    buttonText,
    destination,
    from: label,
  });
};

/**
 * A form lead landed (homepage form, Get Found Score, referral form). Call it
 * only AFTER qualify-submit returned success, never on click.
 *
 * Sends two GA4 events:
 *  - `form_submit` with form_name, so GA reports show which form converted.
 *    GA's automatic form_submit never fires here: these forms preventDefault
 *    and post with fetch, so GA only ever saw `form_start`.
 *  - `generate_lead`, the same event a Calendly booking sends, so every lead
 *    lands in one number. Mark generate_lead as a key event in GA Admin.
 */
export const trackFormLead = (method: string): void => {
  if (typeof window !== "undefined" && window.gtag) {
    const params = { method, form_name: method, page_location: window.location.pathname };
    window.gtag("event", "form_submit", params);
    window.gtag("event", "generate_lead", params);
  }
  // Meta: every form lead = Lead; event RSVPs also = CompleteRegistration (what webinar ads optimise for).
  metaTrack("Lead", { content_name: method });
  if (method.startsWith("event_signup")) metaTrack("CompleteRegistration", { content_name: method });
  trackEvent("form_lead", { method });
};

/**
 * A visitor tapped a tel: link. Not everyone fills a form: a phone tap is a lead
 * too, so it gets its own GA event (mark `phone_click` as a key event in GA) and
 * lands in our own tracker next to form leads. Fired by the sitewide click
 * listener in PageTracker.tsx, so a new tel: link anywhere is covered for free.
 */
export const trackPhoneClick = (href: string): void => {
  if (typeof window !== "undefined" && window.gtag) {
    window.gtag("event", "phone_click", {
      phone_number: href.replace(/^tel:/, ""),
      page_location: window.location.pathname,
    });
  }
  metaTrack("Contact", { content_name: "phone_click" });
  trackEvent("phone_click", { href });
};
