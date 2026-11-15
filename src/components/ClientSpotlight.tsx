import { useCallback, useEffect, useRef, useState } from "react";
import { ChevronLeft, ChevronRight, Star } from "lucide-react";
import { FadeIn, ScaleIn } from "@/components/motion";
import { googleReviews } from "@/data/googleReviews";

// Rotating client spotlight: the long-form reviews, one at a time.
// Every paragraph is the reviewer's own words. Google reviews are pulled from
// src/data/googleReviews.ts so the spotlight and the review wall can never drift
// apart. Luke's lives here because it was posted on Facebook, not Google.
// Each headline is a sentence lifted from that same review.

type Spotlight = {
  key: string;
  headline: [string, string]; // [plain lead-in, highlighted end]
  paragraphs: string[];
  name: string;
  role: string;
  source: string;
};

function fromGoogle(name: string, headline: [string, string], role?: string): Spotlight | null {
  const r = googleReviews.find((g) => g.name === name);
  if (!r) return null;
  return {
    key: name,
    headline,
    paragraphs: r.paragraphs ?? [r.text],
    name: r.name,
    role: role ?? r.business ?? "",
    source: "Google review",
  };
}

const luke: Spotlight = {
  key: "Luke Ellis",
  headline: ["\"The value created for my business is ", "beyond measurable.\""],
  paragraphs: [
    "\"Been on the phone all morning with our new website developer Adam. He's 17 years old. This guy knows AI like nobody I've met.",
    "I met him in a Tim Hortons at 10pm a couple months ago. I was in the bathroom when my phone rang, declined it 3 times, then finally picked up. It was Adam, saying he was outside staring at my company van, telling me he'd already built me a whole new website while I was in the bathroom, using AI.",
    "Today we hopped on a call and within 2 hours he helped us streamline every aspect of the business. Automated booking, leads, AI phone calls. You name it, we touched on it. This kid is 17, and in 2 hours made more than most do in a day.",
    "The value created for my business is beyond measurable. He should have charged us double or triple what he did. We signed up for a monthly subscription to integrate every new AI feature we can into the business.",
    "The world is changing. Change with it or get left behind.\"",
  ],
  name: "Luke Ellis",
  role: "Owner, Luxury Details",
  source: "Shared publicly on Facebook",
};

const spotlights: Spotlight[] = [
  luke,
  fromGoogle("Dr. Teresa McFarland", ["\"Having Adam on my team means ", "I'm not doing it alone.\""]),
  fromGoogle("Zachary Melnyk", ["\"Clearly cares about doing things ", "the right way.\""]),
  fromGoogle("Marc DiBacco", ["\"Making the switch to him was ", "the best decision.\""]),
].filter((s): s is Spotlight => s !== null);

const ROTATE_MS = 10_000;

export function ClientSpotlight() {
  const [active, setActive] = useState(0);
  const [paused, setPaused] = useState(false);
  const [reducedMotion, setReducedMotion] = useState(false);
  const regionRef = useRef<HTMLDivElement>(null);
  const count = spotlights.length;

  useEffect(() => {
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    const update = () => setReducedMotion(mq.matches);
    update();
    mq.addEventListener("change", update);
    return () => mq.removeEventListener("change", update);
  }, []);

  const go = useCallback((i: number) => setActive(((i % count) + count) % count), [count]);

  // Auto-advance unless the visitor is reading (hover/focus), asked for less
  // motion, or the tab is hidden.
  useEffect(() => {
    if (paused || reducedMotion || count < 2) return;
    const id = window.setInterval(() => {
      if (document.visibilityState === "visible") setActive((a) => (a + 1) % count);
    }, ROTATE_MS);
    return () => window.clearInterval(id);
  }, [paused, reducedMotion, count, active]);

  return (
    <section className="py-16 md:py-24 px-4 md:px-6 relative z-10" aria-roledescription="carousel" aria-label="Client spotlight">
      <div className="container mx-auto max-w-4xl">
        <FadeIn className="text-center mb-10">
          <span className="text-primary font-bold text-sm tracking-widest uppercase mb-3 block">Client Spotlight</span>
          {/* Every headline shares one grid cell, so the heading is as tall as the
              longest one at any width and the page never jumps between slides. */}
          <h2 className="text-3xl md:text-4xl lg:text-5xl font-heading font-bold grid">
            {spotlights.map((s, i) => (
              <span
                key={s.key}
                aria-hidden={i !== active}
                className={`[grid-area:1/1] self-center transition-opacity duration-500 ${i === active ? "opacity-100" : "opacity-0"}`}
              >
                {s.headline[0]}
                <span className="text-primary">{s.headline[1]}</span>
              </span>
            ))}
          </h2>
        </FadeIn>

        <ScaleIn>
          <div
            ref={regionRef}
            className="glass-strong rounded-2xl border border-primary/30 shadow-glow p-6 md:p-10"
            onMouseEnter={() => setPaused(true)}
            onMouseLeave={() => setPaused(false)}
            onFocusCapture={() => setPaused(true)}
            onBlurCapture={(e) => {
              if (!regionRef.current?.contains(e.relatedTarget as Node | null)) setPaused(false);
            }}
          >
            {/* All slides share one grid cell, so the card is as tall as the longest
                review and never resizes. Every review stays in the HTML for SEO. */}
            <div className="grid">
              {spotlights.map((s, i) => {
                const on = i === active;
                return (
                  <figure
                    key={s.key}
                    role="group"
                    aria-roledescription="slide"
                    aria-label={`${i + 1} of ${count}: ${s.name}`}
                    aria-hidden={!on}
                    className={`[grid-area:1/1] transition-opacity duration-500 ${on ? "opacity-100" : "opacity-0 pointer-events-none"}`}
                  >
                    <div className="flex items-center gap-2 mb-5">
                      <div className="flex gap-0.5" aria-label="5 out of 5 stars">
                        {[...Array(5)].map((_, k) => (
                          <Star key={k} size={18} className="fill-primary text-primary" />
                        ))}
                      </div>
                      <span className="text-xs text-muted-foreground">{s.source}</span>
                    </div>
                    <blockquote className="space-y-4 text-foreground/90 text-base md:text-lg leading-relaxed">
                      {s.paragraphs.map((p, k) => (
                        <p key={k} className={k === s.paragraphs.length - 1 && s.key === "Luke Ellis" ? "text-foreground font-semibold" : undefined}>
                          {p}
                        </p>
                      ))}
                    </blockquote>
                    <figcaption className="mt-6 pt-6 border-t border-white/10">
                      <p className="font-heading font-semibold text-foreground">{s.name}</p>
                      {s.role && <p className="text-sm text-muted-foreground">{s.role}</p>}
                    </figcaption>
                  </figure>
                );
              })}
            </div>

            {count > 1 && (
              <div className="mt-6 flex items-center justify-between gap-4">
                <button
                  type="button"
                  onClick={() => go(active - 1)}
                  className="w-10 h-10 rounded-full border border-white/15 flex items-center justify-center text-foreground/80 hover:text-primary hover:border-primary/50 transition-colors"
                  aria-label="Previous review"
                >
                  <ChevronLeft size={20} />
                </button>
                <div className="flex gap-2">
                  {spotlights.map((s, i) => (
                    <button
                      key={s.key}
                      type="button"
                      onClick={() => go(i)}
                      aria-label={`Show ${s.name}'s review`}
                      aria-current={i === active}
                      className={`h-2.5 rounded-full transition-all ${i === active ? "w-7 bg-primary" : "w-2.5 bg-white/25 hover:bg-white/40"}`}
                    />
                  ))}
                </div>
                <button
                  type="button"
                  onClick={() => go(active + 1)}
                  className="w-10 h-10 rounded-full border border-white/15 flex items-center justify-center text-foreground/80 hover:text-primary hover:border-primary/50 transition-colors"
                  aria-label="Next review"
                >
                  <ChevronRight size={20} />
                </button>
              </div>
            )}
          </div>
        </ScaleIn>
      </div>
    </section>
  );
}
