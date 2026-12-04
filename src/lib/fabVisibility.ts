import { useEffect, useState } from "react";
import { isPrerendering } from "@/lib/liveSession";

/**
 * Should the floating buttons (StickyBookButton + the chat bubble) step aside?
 *
 * On phones (< 768px, Tailwind `md`) the two floating buttons sat on top of form
 * headings and fields. They are now small, but a fixed corner button will still
 * cross a full-width input at some scroll position, so on phones they also hide:
 *   - while any form field is focused (the keyboard is up), and
 *   - while any <form> is on screen (the form is the call to action then).
 * Desktop never hides. Forms marked `data-fab-ignore` (the chat panel's own
 * input) don't count.
 *
 * Both buttons call this hook; each keeps its own listeners, which is two cheap
 * observers rather than a shared store for one boolean.
 */
const MOBILE_QUERY = "(max-width: 767px)";
const FIELD_SELECTOR = "input, textarea, select, [contenteditable='true']";

export function useHideFloatingButtons(): boolean {
  const [hide, setHide] = useState(false);

  useEffect(() => {
    // Never bake a hidden state into the static snapshot.
    if (isPrerendering() || typeof window === "undefined") return;

    const mq = window.matchMedia(MOBILE_QUERY);
    let fieldFocused = false;
    const visibleForms = new Set<Element>();

    const update = () => setHide(mq.matches && (fieldFocused || visibleForms.size > 0));

    const isCountedField = (el: EventTarget | null) =>
      el instanceof Element && el.matches(FIELD_SELECTOR) && !el.closest("[data-fab-ignore]");

    const onFocusIn = (e: FocusEvent) => {
      fieldFocused = isCountedField(e.target);
      update();
    };
    const onFocusOut = (e: FocusEvent) => {
      // Moving straight to another field fires focusin next; only clear when focus leaves fields.
      fieldFocused = isCountedField(e.relatedTarget);
      update();
    };

    const io = new IntersectionObserver((entries) => {
      for (const entry of entries) {
        if (entry.isIntersecting) visibleForms.add(entry.target);
        else visibleForms.delete(entry.target);
      }
      update();
    });

    // Forms come and go with route changes and lazy pages, so keep the observed set in sync.
    let observed = new Set<Element>();
    let raf = 0;
    const syncForms = () => {
      raf = 0;
      const current = new Set<Element>(
        [...document.querySelectorAll("form")].filter((f) => !f.closest("[data-fab-ignore]")),
      );
      for (const f of observed) {
        if (!current.has(f)) {
          io.unobserve(f);
          visibleForms.delete(f);
        }
      }
      for (const f of current) if (!observed.has(f)) io.observe(f);
      observed = current;
      update();
    };
    const mo = new MutationObserver(() => {
      if (!raf) raf = requestAnimationFrame(syncForms);
    });
    mo.observe(document.body, { childList: true, subtree: true });
    syncForms();

    document.addEventListener("focusin", onFocusIn);
    document.addEventListener("focusout", onFocusOut);
    mq.addEventListener("change", update);

    return () => {
      if (raf) cancelAnimationFrame(raf);
      mo.disconnect();
      io.disconnect();
      document.removeEventListener("focusin", onFocusIn);
      document.removeEventListener("focusout", onFocusOut);
      mq.removeEventListener("change", update);
    };
  }, []);

  return hide;
}
