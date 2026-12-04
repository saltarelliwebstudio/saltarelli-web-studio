import { ArrowRight, CalendarDays, Gift, PlayCircle } from "lucide-react";
import { Header } from "@/components/Header";
import { Footer } from "@/components/Footer";
import { SEO } from "@/components/SEO";
import { Starfield } from "@/components/Starfield";
import { EventCardBody } from "@/components/EventCard";
import { TrackedLink } from "@/components/TrackedLink";
import { TrackedExternalLink } from "@/components/TrackedExternalLink";
import { WorkshopSubscribe } from "@/components/WorkshopSubscribe";
import { SITE_URL, businessSchema } from "@/lib/schema";
import { eventSchema, getPastEvents, getUpcomingEvents, replayUrl } from "@/lib/events";
import { getEventNow } from "@/lib/liveSession";
import { useEffect, useState } from "react";
import { HubEventCards } from "@/components/HubEventCards";
import { fetchHubEvents, type HubEvent } from "@/lib/hubEvents";

// Upcoming/past is decided at render time. The prerendered snapshot is refreshed
// on every deploy, and React re-renders on load, so a stale snapshot corrects
// itself in the browser the moment an event ends (main.tsx uses createRoot, not
// hydrate, so there is no hydration mismatch). getEventNow() honours ?now= in
// dev only, to preview the "nothing upcoming" state.
const Events = () => {
  const now = getEventNow();
  const upcoming = getUpcomingEvents(now);
  const past = getPastEvents(now);
  const latestPast = past[0];
  const latestHasRecording = Boolean(latestPast?.recordingUrl);
  // Events Adam adds in the Hub admin (NNG, speaking, community nights), live from the Hub.
  const [hubEvents, setHubEvents] = useState<HubEvent[]>([]);
  useEffect(() => {
    let alive = true;
    fetchHubEvents().then((list) => alive && setHubEvents(list));
    return () => {
      alive = false;
    };
  }, []);
  const anyUpcoming = upcoming.length > 0 || hubEvents.length > 0;

  return (
    <>
      <SEO
        canonical="/events"
        title="Free AI Workshops in Niagara"
        description="Free, practical AI workshops for Niagara business owners with Adam Saltarelli. Come in person or watch the livestream."
        schema={[businessSchema, ...upcoming.map((ev) => eventSchema(ev, SITE_URL))]}
      />
      <div className="min-h-screen bg-background text-foreground relative flex flex-col overflow-x-hidden">
        <Starfield />
        <div className="fixed inset-0 bg-mesh pointer-events-none z-0" />
        <Header />

        <main className="relative z-10 flex-1 px-4 md:px-6 pt-32 md:pt-40 pb-20">
          <div className="container mx-auto max-w-4xl">
            <div className="flex items-center gap-3 mb-4">
              <span className="w-11 h-11 rounded-xl bg-primary/15 border border-primary/30 flex items-center justify-center">
                <CalendarDays className="w-5 h-5 text-primary" />
              </span>
              <span className="text-sm font-semibold uppercase tracking-wide text-primary">Events</span>
            </div>
            <h1 className="font-heading text-4xl md:text-5xl font-bold leading-tight mb-4 text-balance">
              Free AI workshops for <span className="text-primary glow-text">Niagara business owners.</span>
            </h1>
            <p className="text-lg text-foreground/75 leading-relaxed mb-10 max-w-2xl">
              Practical, no-jargon sessions with Adam. Come in person or watch the livestream from anywhere.
            </p>

            <figure className="mb-10 glass-strong rounded-2xl border border-white/10 overflow-hidden">
              <img
                src="/events/dec4-workshop.jpg"
                alt="Adam Saltarelli with business owners at the free AI workshop at the Niagara Falls Innovation Hub"
                width={1600}
                height={1200}
                loading="eager"
                className="w-full h-auto block"
              />
              <figcaption className="px-5 py-3 text-sm text-muted-foreground">
                Our last workshop: "The AI Tools I Actually Use Every Day", Niagara Falls Innovation Hub, Dec 4, 2026.
              </figcaption>
            </figure>

            {anyUpcoming ? (
              <div className="space-y-6">
                {upcoming.map((ev) => (
                  <EventCardBody key={ev.slug} ev={ev} trackingLabel={`events_list_${ev.slug}`} />
                ))}
                {hubEvents.length > 0 && <HubEventCards events={hubEvents} />}
              </div>
            ) : (
              <div className="glass-strong rounded-2xl border border-white/10 p-8 text-center">
                <h2 className="font-heading text-2xl md:text-3xl font-bold mb-2">Next free workshop announced soon.</h2>
                <p className="text-muted-foreground max-w-xl mx-auto">
                  Join the list below and you'll hear about the next one first, before it's posted anywhere else.
                </p>
              </div>
            )}

            <section className="mt-12" aria-label="Workshop alerts">
              <WorkshopSubscribe />
            </section>

            {!anyUpcoming && (
              <div className="mt-6 grid gap-4 md:grid-cols-2">
                <TrackedExternalLink
                  href={replayUrl(latestPast)}
                  target="_blank"
                  rel="noopener noreferrer"
                  trackingLabel={latestHasRecording ? `events_replay_${latestPast!.slug}` : "events_replay_channel"}
                  className="group glass-strong rounded-2xl border border-white/10 hover:border-primary/40 p-6 flex items-start gap-4 transition-colors"
                >
                  <span className="w-11 h-11 shrink-0 rounded-xl bg-primary/15 border border-primary/30 flex items-center justify-center">
                    <PlayCircle className="w-5 h-5 text-primary" />
                  </span>
                  <span className="min-w-0">
                    <span className="block font-heading text-lg font-bold mb-1">Watch the last one</span>
                    <span className="block text-sm text-muted-foreground mb-2">
                      {latestHasRecording
                        ? latestPast!.title
                        : "Past sessions and tutorials on the Saltarelli Web Studio YouTube channel."}
                    </span>
                    <span className="inline-flex items-center gap-1 text-sm font-semibold text-primary">
                      {latestHasRecording ? "Watch the recording" : "Go to YouTube"}
                      <ArrowRight size={16} className="transition-transform group-hover:translate-x-0.5" />
                    </span>
                  </span>
                </TrackedExternalLink>

                <TrackedLink
                  to="/free-resources"
                  trackingLabel="events_empty_free_resources"
                  className="group glass-strong rounded-2xl border border-white/10 hover:border-primary/40 p-6 flex items-start gap-4 transition-colors"
                >
                  <span className="w-11 h-11 shrink-0 rounded-xl bg-primary/15 border border-primary/30 flex items-center justify-center">
                    <Gift className="w-5 h-5 text-primary" />
                  </span>
                  <span className="min-w-0">
                    <span className="block font-heading text-lg font-bold mb-1">Free resources</span>
                    <span className="block text-sm text-muted-foreground mb-2">
                      Free tools and guides for Niagara business owners, ready now.
                    </span>
                    <span className="inline-flex items-center gap-1 text-sm font-semibold text-primary">
                      Browse free resources
                      <ArrowRight size={16} className="transition-transform group-hover:translate-x-0.5" />
                    </span>
                  </span>
                </TrackedLink>
              </div>
            )}

            {past.length > 0 && (
              <section className="mt-16">
                <h2 className="font-heading text-xl font-bold mb-4 text-foreground/80">Past sessions</h2>
                <div className="space-y-4">
                  {past.map((ev) => (
                    <EventCardBody key={ev.slug} ev={ev} trackingLabel={`events_past_${ev.slug}`} past headingLevel="h3" />
                  ))}
                </div>
              </section>
            )}
          </div>
        </main>

        <Footer />
      </div>
    </>
  );
};

export default Events;
