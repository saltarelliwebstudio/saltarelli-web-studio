import React from "react";
import { ArrowRight, MapPin, MessageSquare, Rocket, Eye } from "lucide-react";
import { Starfield } from "@/components/Starfield";
import { Header } from "@/components/Header";
import { Footer } from "@/components/Footer";
import { FadeIn } from "@/components/motion";
import { SEO } from "@/components/SEO";
import { businessSchema, personSchema, profilePageSchema } from "@/lib/schema";
import { TrackedLink } from "@/components/TrackedLink";
import { trackButtonClick } from "@/lib/analytics";
import adamHeadshot from "@/assets/adam-headshot.jpg";
import adamHeadshotWebp from "@/assets/adam-headshot.webp";
import { BookingSection } from "@/components/WatchPageCta";
import { watchPageUrl } from "@/lib/attribution";

/** Short, scannable reasons. Same facts as before, fewer words. */
const REASONS = [
  {
    icon: Rocket,
    title: "Live in 7 to 14 days",
    body: "Most builds launch inside two weeks. After that I run it, so you never have to think about it.",
  },
  {
    icon: Eye,
    title: "See it before you pay",
    body: "A free concept site, AI demo or automation walkthrough first, so you know exactly what you're getting.",
  },
  {
    icon: MessageSquare,
    title: "Plain language, fair pricing",
    body: "No jargon, no hidden fees. You deal with me directly: no agency, no call centre.",
  },
];

const About = () => {
  return (
    <>
      <SEO
        canonical="/about"
        title="About Adam Saltarelli | Saltarelli Web Studio"
        description="Meet Adam Saltarelli, founder of Saltarelli Web Studio. I build websites, Google review engines, and local SEO for Niagara businesses."
        type="profile"
        schema={[
          businessSchema,
          personSchema,
          // This is the canonical page for the person entity, so it says so.
          // Every press mention in personSchema's `subjectOf` resolves here.
          profilePageSchema,
        ]}
      />
      <div className="min-h-screen bg-background text-foreground relative flex flex-col overflow-x-hidden">
        <Starfield />
        <div className="fixed inset-0 bg-mesh pointer-events-none z-0" />
        <Header />

        <main className="relative z-10 flex-1">
          {/* ── Hero: real face, name, one line, one CTA ── */}
          <section className="px-4 md:px-6 pt-24 md:pt-36 pb-10 md:pb-16">
            <div className="container mx-auto max-w-5xl">
              <div className="grid md:grid-cols-[minmax(0,5fr)_minmax(0,6fr)] gap-6 md:gap-12 items-center">
                <FadeIn>
                  <div className="relative mx-auto w-full max-w-[200px] sm:max-w-[260px] md:max-w-none">
                    <div className="absolute -inset-3 rounded-full md:rounded-[2rem] bg-gradient-to-br from-primary/40 to-accent/40 blur-2xl opacity-60" />
                    <picture>
                      <source srcSet={adamHeadshotWebp} type="image/webp" />
                      <img
                        src={adamHeadshot}
                        alt="Adam Saltarelli, founder of Saltarelli Web Studio"
                        width={720}
                        height={720}
                        fetchPriority="high"
                        className="relative w-full aspect-square object-cover rounded-full md:rounded-[1.75rem] border border-white/15 shadow-2xl"
                      />
                    </picture>
                  </div>
                </FadeIn>

                <div className="min-w-0 text-center md:text-left">
                  <FadeIn delay={0.1}>
                    <span className="inline-block rounded-full border border-primary/40 bg-primary/10 px-3 py-1 mb-4 text-xs font-medium uppercase tracking-wider text-primary">
                      The person you'll actually talk to
                    </span>
                    <h1 className="text-4xl md:text-6xl font-heading font-bold leading-[1.05] tracking-tight mb-4">
                      Hi, I'm Adam
                    </h1>
                    <p className="text-lg md:text-xl text-muted-foreground mb-1">
                      Founder, Saltarelli Web Studio
                    </p>
                    <p className="inline-flex items-center gap-1.5 text-sm text-muted-foreground mb-5">
                      <MapPin size={16} className="text-primary shrink-0" />
                      Niagara Region, Ontario
                    </p>
                    <p className="text-base md:text-lg text-foreground/85 leading-relaxed mb-7 max-w-xl mx-auto md:mx-0">
                      I build websites, Google profiles and AI systems for local businesses across Niagara, so the
                      phone rings and nothing slips through the cracks.
                    </p>
                    <a
                      href={watchPageUrl("about_book_call")}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center justify-center gap-2 min-h-[48px] px-7 rounded-full font-heading font-bold text-white shadow-[0_0_24px_rgba(255,133,25,0.35)] hover:brightness-110 transition"
                      style={{ backgroundImage: "linear-gradient(90deg, #FF8519, #AE3AEC)" }}
                      // Same label as before so the About booking funnel stays comparable.
                      onClick={(e) => trackButtonClick("about_book_call", "Book a 30-min call", e.currentTarget.href)}
                    >
                      Book a 30-min call
                      <ArrowRight size={18} />
                    </a>
                  </FadeIn>
                </div>
              </div>
            </div>
          </section>

          {/* ── Story ── */}
          <section className="px-4 md:px-6 py-12 md:py-16">
            <div className="container mx-auto max-w-2xl">
              <FadeIn>
                <h2 className="text-2xl md:text-3xl font-heading font-bold mb-5">Local systems, built by someone local</h2>
                <div className="space-y-4 text-base md:text-lg text-muted-foreground leading-relaxed">
                  <p>
                    I started Saltarelli Web Studio to help the trades and local businesses I grew up around compete
                    online. Today I work with electricians, contractors, clinics, realtors and more, turning Google
                    searches into booked jobs and taking the busywork off the owner's plate.
                  </p>
                  <p>
                    Outside of work I run ultra distances for a cause, including 550 miles around Lake Ontario for
                    Canadian Tire Jumpstart, and I coach at Genius Fitness &amp; MMA. Same rule everywhere: if you won't
                    do your best, don't bother.
                  </p>
                </div>
              </FadeIn>
            </div>
          </section>

          {/* ── Why work with me ── */}
          <section className="px-4 md:px-6 py-12 md:py-16">
            <div className="container mx-auto max-w-5xl">
              <FadeIn>
                <h2 className="text-2xl md:text-3xl font-heading font-bold mb-8 text-center">Why work with me</h2>
              </FadeIn>
              <div className="grid gap-4 md:grid-cols-3">
                {REASONS.map(({ icon: Icon, title, body }, i) => (
                  <FadeIn key={title} delay={0.05 * i}>
                    <div className="h-full rounded-2xl border border-white/10 bg-card/50 backdrop-blur-sm p-6">
                      <span className="mb-4 inline-flex w-10 h-10 items-center justify-center rounded-xl bg-primary/15 border border-primary/30">
                        <Icon className="w-5 h-5 text-primary" />
                      </span>
                      <h3 className="font-heading font-semibold text-lg mb-2">{title}</h3>
                      <p className="text-sm text-muted-foreground leading-relaxed">{body}</p>
                    </div>
                  </FadeIn>
                ))}
              </div>
              <p className="text-center text-sm text-muted-foreground mt-8">
                Want to see the work first?{" "}
                <TrackedLink
                  to="/portfolio"
                  trackingLabel="about_view_portfolio"
                  className="text-primary font-semibold underline underline-offset-4"
                >
                  View my portfolio
                </TrackedLink>
              </p>
            </div>
          </section>

          {/* ── The one CTA ── */}
          <BookingSection
            trackingLabel="about_inline"
            heading="Grab a time with me"
            subheading="Fifteen minutes, no pitch. I'll look at your site and your Google profile before we speak."
          />
        </main>

        <Footer />
      </div>
    </>
  );
};
export default About;
