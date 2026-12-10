import React from "react";
import { useLocation } from "react-router-dom";
import { Calendar } from "lucide-react";
import { Button } from "@/components/ui/button";
import { TrackedExternalLink } from "@/components/TrackedExternalLink";
import { watchPageUrl } from "@/lib/attribution";
import { useChatOpen } from "@/lib/chatOpenStore";
import { useHideFloatingButtons } from "@/lib/fabVisibility";
import { cn } from "@/lib/utils";
import { isEventDetailPath } from "@/lib/eventPage";

export const StickyBookButton = () => {
  // Lives outside <Routes>, so subscribe to the route or the booking link keeps
  // the first page's utm_content after in-site navigation.
  const { pathname } = useLocation();
  // Phones only: hide while a form is on screen or a field has focus (lib/fabVisibility.ts).
  const hideForForm = useHideFloatingButtons();
  // The open chat panel covers this corner, so step out of its way.
  const chatOpen = useChatOpen();
  if (chatOpen) return null;
  // Event pages: the RSVP form is the only action (Adam 12/10).
  if (isEventDetailPath(pathname)) return null;

  return (
    // Desktop (md+): pill to the LEFT of the chat bubble, which owns bottom-6 right-6.
    // Phones: a 48px circle stacked ABOVE the chat bubble (bottom-3 right-3, 48px),
    // so both hug the right edge instead of spreading across form fields.
    // Keep these in sync with Chatbot.tsx if either moves.
    <div
      className={cn(
        "fixed right-3 bottom-[calc(4.25rem+env(safe-area-inset-bottom,0px))] md:bottom-6 md:right-24 z-50 animate-fade-in transition-opacity duration-200",
        hideForForm && "opacity-0 invisible pointer-events-none",
      )}
      aria-hidden={hideForForm || undefined}
    >
      <Button
        variant="hero"
        size="lg"
        className="h-12 w-12 p-0 rounded-full md:h-11 md:w-auto md:px-8 md:rounded-md shadow-2xl hover:scale-105 transition-transform duration-300"
        asChild
      >
        <TrackedExternalLink
          href={watchPageUrl("sticky_book_call")}
          trackingLabel="sticky_book_call"
          target="_blank"
          rel="noopener noreferrer"
          aria-label="Talk to an Expert"
          tabIndex={hideForForm ? -1 : undefined}
          className="flex items-center justify-center gap-2"
        >
          <Calendar size={20} aria-hidden="true" />
          <span className="hidden md:inline">Talk to an Expert</span>
        </TrackedExternalLink>
      </Button>
    </div>
  );
};
