import { trackEvent } from "@/components/PageTracker";

// Google Analytics button click tracking utility

declare global {
  interface Window {
    gtag?: (...args: unknown[]) => void;
  }
}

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
  const isCalendly = destination.includes("calendly");
  trackEvent(isCalendly ? "calendly_click" : "cta_click", {
    label,
    buttonText,
    destination,
    from: label,
  });
};

/**
 * A form lead landed (homepage form, Get Found Score). Same GA event as a
 * Calendly booking, so both count as leads; `method` tells them apart.
 */
export const trackFormLead = (method: string): void => {
  if (typeof window !== "undefined" && window.gtag) {
    window.gtag("event", "generate_lead", {
      method,
      page_location: window.location.pathname,
    });
  }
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
  trackEvent("phone_click", { href });
};
