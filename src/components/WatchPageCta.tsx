import React from "react";
import { PlayCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { TrackedExternalLink } from "@/components/TrackedExternalLink";
import { watchPageUrl } from "@/lib/attribution";
import { TELEPHONE_HREF, TELEPHONE_DISPLAY } from "@/lib/schema";

/**
 * Every booking CTA on the site sends people to watch.saltarelliwebstudio.ca,
 * never straight to Calendly (Adam, 2026-11-25). The video warms them up and
 * the calendar sits right under it on that page.
 *
 * Fires the same "calendly_click" event the old Calendly buttons did (see
 * trackButtonClick + isBookingUrl), so the Hub booking-click stats keep working.
 */
export const WatchPageLink = ({
  trackingLabel,
  className,
  children,
  onClick,
}: {
  trackingLabel: string;
  className?: string;
  children: React.ReactNode;
  onClick?: React.MouseEventHandler<HTMLAnchorElement>;
}) => (
  <TrackedExternalLink
    href={watchPageUrl(trackingLabel)}
    trackingLabel={trackingLabel}
    target="_blank"
    rel="noopener noreferrer"
    className={className}
    onClick={onClick}
  >
    {children}
  </TrackedExternalLink>
);

/**
 * Closing booking section. Replaces the old inline-Calendly CalendlySection.
 * Keeps id="apply" so in-page "#apply" anchors still land on it.
 */
export const BookingSection = ({
  trackingLabel,
  eyebrow = "Free Website Demo",
  heading,
  subheading,
  buttonText = "Watch the video, then pick a time",
}: {
  trackingLabel: string;
  eyebrow?: string;
  heading: string;
  subheading?: string;
  buttonText?: string;
}) => (
  <section id="apply" className="py-20 md:py-28 px-4 md:px-6 relative z-10">
    <div className="container mx-auto max-w-3xl text-center">
      <span className="text-primary font-bold text-sm tracking-widest uppercase mb-3 block">
        {eyebrow}
      </span>
      <h2 className="text-3xl md:text-4xl lg:text-5xl font-heading font-bold mb-4">
        {heading}
      </h2>
      {subheading && (
        <p className="text-lg text-muted-foreground max-w-2xl mx-auto">{subheading}</p>
      )}
      <div className="mt-8 flex justify-center">
        <Button variant="hero" size="lg" asChild>
          <WatchPageLink
            trackingLabel={trackingLabel}
            className="gap-2 inline-flex items-center justify-center whitespace-normal text-center"
          >
            <PlayCircle size={20} className="flex-shrink-0" />
            {buttonText}
          </WatchPageLink>
        </Button>
      </div>
      {/* Every CTA section carries a tappable phone number (tracked as a
          phone tap by PageTracker). Not everyone books online. */}
      <p className="text-base text-muted-foreground mt-5">
        Prefer the phone? Call{" "}
        <a href={TELEPHONE_HREF} className="text-primary font-semibold hover:underline whitespace-nowrap">
          {TELEPHONE_DISPLAY}
        </a>
      </p>
    </div>
  </section>
);
