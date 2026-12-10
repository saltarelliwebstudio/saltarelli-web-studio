/**
 * Event detail pages (/events/<slug>) are single-action landing pages: the
 * RSVP form is the only thing to do there (Adam 12/10). Sales CTAs (demo
 * popup, sticky + header "Talk to an Expert") stay hidden on them.
 * The /events list itself keeps the normal site chrome.
 */
export const isEventDetailPath = (pathname: string): boolean => /^\/events\/[^/]+\/?$/.test(pathname);
