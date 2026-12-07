import React, { useState } from "react";
import { ArrowRight, Sparkles, ShieldCheck, CheckCircle, Calendar, Search, BellRing, Globe, Target } from "lucide-react";
import { motion } from "framer-motion";
import { Button } from "@/components/ui/button";
import { Starfield } from "@/components/Starfield";
import { Header } from "@/components/Header";
import { Footer } from "@/components/Footer";
import { TrustedBy } from "@/components/TrustedBy";
import { ReviewWall } from "@/components/ReviewWall";
import { ProofResults } from "@/components/ProofResults";
import { FadeIn, StaggerContainer, StaggerItem } from "@/components/motion";
import { SEO } from "@/components/SEO";
import { TrackedLink } from "@/components/TrackedLink";
import { TrackedExternalLink } from "@/components/TrackedExternalLink";
import { WatchPageLink } from "@/components/WatchPageCta";
import { watchPageUrl } from "@/lib/attribution";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";
import logo from "@/assets/sws-logo.png";
import { supabase } from "@/integrations/supabase/client";
import { trackFormLead } from "@/lib/analytics";
import { readUtm } from "@/lib/signup";
import { businessSchema, personSchema, SERVICE_TYPES, faqSchema, CITY_PAGES, GOOGLE_ADS_PAGE, TELEPHONE_HREF, TELEPHONE_DISPLAY } from "@/lib/schema";
import { VslSlot } from "@/components/VslSlot";
import { EventCard } from "@/components/EventCard";
import { VSL, VSL_POSTER } from "@/config/vsl";
import sspBox from "@/assets/smart-stack-pack-box.webp";

// Booking is the primary conversion. Every booking CTA goes to the watch page
// first (video, then the calendar under it), never straight to Calendly
// (Adam, 2026-11-25). The #apply section points there too.

// The offer's four steps. Same names, same order as the sales script and the
// pitch slides, so the page, the call and the deck all say the same thing.
const whatsInside = [
  { icon: Globe, title: "Website", line: "Live in 14 days, built to turn visitors into calls" },
  { icon: Search, title: "Google Profile + Reviews", line: "A review request after every job" },
  { icon: Target, title: "Google Ads", line: "Tracked down to cost per lead" },
  { icon: BellRing, title: "Text-Back + Dashboard", line: "Every lead answered, every lead in one place" },
];

const faqItems = [
  {
    q: "What exactly do I get?",
    a: "A managed website, your Google Business Profile, Google Ads run for the jobs you want, a Google review engine, and the local SEO that gets you found. I build it, I manage it, and I keep you climbing Google. It's one simple monthly plan with everything included. Your Google Ads budget is paid to Google directly.",
  },
  {
    q: "How does the 60-day guarantee work?",
    a: "If you're not satisfied in your first 60 days after launch, you get your monthly fees back. No awkward conversation, no fine print, and no conditions tied to review counts or ranking positions. The setup fee covers the build work and isn't refunded. That's the Clean Hands Guarantee.",
  },
  {
    q: "What kind of businesses is this for?",
    a: "Local businesses that live and die by Google and word of mouth. Trades, gyms, service businesses, restaurants, professional services. If your customers find you by searching, this is for you.",
  },
  {
    q: "Can you guarantee I'll be #1 on Google?",
    a: "No one honestly can. Your market decides that. What I can promise: your site, Google profile, review engine and local SEO done properly, and a monthly report with the real numbers. And if you're not satisfied in your first 60 days, you get your monthly fees back.",
  },
  {
    q: "What areas do you serve?",
    a: "All of the Niagara Region: Port Colborne, Welland, St. Catharines, Niagara Falls, Fort Erie, Crystal Beach, Ridgeway, Fonthill, Thorold, Grimsby and Niagara-on-the-Lake. I'm local, so you can meet me in person. I also work with businesses across Ontario and Canada over video.",
  },
  {
    q: "How much of my time does it take?",
    a: "About 15 minutes. You approve the direction and I handle the rest. No touching code, hosting, or settings.",
  },
  {
    q: "What does it cost?",
    a: "One simple monthly plan. The exact number depends on your market and how competitive your area is, so we go over it on a quick call once I've had a look at your business.",
  },
];

const Index = () => {
  return (
    <>
      <SEO
        canonical="/"
        title="Web Design Niagara & St. Catharines | Saltarelli Web Studio"
        description="Web design, Google Ads and local SEO for St. Catharines and Niagara businesses. More booked jobs from Google, with a 60-day money-back guarantee."
        schema={[{
          // Name, address, phone, socials and the 12-city service area all come
          // from src/lib/schema.ts so they can't drift from the footer or the
          // Google Business Profile. Only homepage-specific proof is added here.
          ...businessSchema,
          hasOfferCatalog: {
            "@type": "OfferCatalog",
            name: "Smart Stack Pack",
            itemListElement: SERVICE_TYPES.map((service) => ({
              "@type": "Offer",
              itemOffered: { "@type": "Service", name: service },
            })),
          },
          // No aggregateRating / review markup here, deliberately.
          // Google's structured-data policy does not allow self-serving
          // reviews: an organization rating itself, on its own site, is not
          // eligible for review rich results, and marking it up anyway risks a
          // manual action that suppresses rich results for the WHOLE domain -
          // including the LocalBusiness markup above, which is valid.
          // The real Google reviews (count in src/data/googleReviews.ts) live on the Google Business Profile and
          // show in the map pack from there. The testimonials stay on the page
          // below for humans; only the machine-readable claim is gone.
        },
        // This page passes an explicit array, so it does not inherit SEO.tsx's
        // default — the Person node has to be listed here by hand.
        personSchema,
        // The six Q&As below are rendered visibly in the FAQ accordion, which
        // is what Google requires for FAQPage markup to be eligible.
        faqSchema(faqItems)]}
      />
      <div className="min-h-screen bg-background text-foreground relative flex flex-col overflow-x-hidden">
        <Starfield />
        <div className="fixed inset-0 bg-mesh pointer-events-none z-0" />
        <Header />

        {/* ──────────── HERO ──────────── */}
        <section className="relative md:min-h-[100svh] flex items-center justify-center px-4 md:px-6 pt-28 md:pt-20 pb-16 md:pb-10">
          <div className="container mx-auto max-w-6xl relative z-10">
            <div className="text-center">
              {/* Floating Logo */}
              <motion.div
                initial={{ opacity: 0, scale: 0.5, y: 20 }}
                animate={{ opacity: 1, scale: 1, y: 0 }}
                transition={{ duration: 0.8, ease: [0.22, 1, 0.36, 1] }}
                className="mb-5 md:mb-6 flex justify-center"
              >
                <motion.div
                  animate={{ y: [-10, 10, -10] }}
                  transition={{
                    duration: 6,
                    repeat: Infinity,
                    ease: "easeInOut",
                  }}
                  className="relative"
                >
                  <div className="absolute inset-0 blur-3xl bg-primary/30 rounded-full scale-150" />
                  <img
                    src={logo}
                    alt="Saltarelli Web Studio"
                    className="h-16 w-16 md:h-20 md:w-20 relative z-10 drop-shadow-2xl"
                    width={160}
                    height={160}
                    fetchPriority="high"
                  />
                </motion.div>
              </motion.div>

              {/* Main Heading */}
              <motion.h1
                initial={{ opacity: 0, y: 30 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{
                  duration: 0.8,
                  delay: 0.2,
                  ease: [0.22, 1, 0.36, 1],
                }}
                className="text-3xl sm:text-4xl md:text-5xl xl:text-6xl font-heading font-bold mb-5 leading-[1.1] max-w-5xl mx-auto text-balance"
              >
                We Get High-Ticket Local Businesses{" "}
                <span className="text-primary glow-text">
                  More Booked Jobs From Google
                </span>
              </motion.h1>

              {/* Subtitle */}
              <motion.p
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.6, delay: 0.4 }}
                className="text-[15px] sm:text-base md:text-lg text-foreground/75 mb-6 max-w-2xl mx-auto leading-relaxed px-2 sm:px-4"
              >
                Google Ads that put you at the top of Google now, local SEO that gets you found for the long run, and every lead sent straight to your phone so you never miss one.
              </motion.p>

              {/* Short VSL, above the CTA (headline + video + CTA above the fold). Set VSL.home in src/config/vsl.ts; empty = hidden. */}
              <VslSlot
                url={VSL.home}
                poster={VSL_POSTER.home}
                title="How we get local businesses more booked jobs from Google"
                trackingLabel="home_hero_vsl"
                className="mb-8"
              />

              {/* CTA Buttons */}
              <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.6, delay: 0.6 }}
                className="flex flex-col sm:flex-row gap-4 justify-center px-4"
              >
                <Button variant="hero" size="lg" asChild className="text-base">
                  {/* Cold visitors watch the 8-minute video first, then book
                      right under it (watch page, "not booked yet" variant). */}
                  <TrackedExternalLink
                    href={watchPageUrl("hero_book_call")}
                    trackingLabel="hero_book_call"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="gap-2 inline-flex items-center justify-center"
                  >
                    <Calendar size={18} />
                    Book a Free Diagnostic Call
                  </TrackedExternalLink>
                </Button>
                <Button variant="cosmic" size="lg" asChild className="text-base">
                  <TrackedLink
                    to="/score?src=home-hero"
                    trackingLabel="hero_get_found_score"
                    className="gap-2 inline-flex items-center justify-center"
                  >
                    Get Your Free Get Found Score
                    <ArrowRight size={18} />
                  </TrackedLink>
                </Button>
              </motion.div>

              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                transition={{ duration: 0.6, delay: 0.7 }}
                className="mt-5 px-4 flex flex-col items-center gap-3"
              >
                {/* Guarantee line, copy approved by Adam 2026-12-07. */}
                <div
                  id="guarantee-line"
                  className="inline-flex items-start gap-3 rounded-xl border border-primary/30 bg-card/50 backdrop-blur-sm px-4 py-3 text-left max-w-xl"
                >
                  <ShieldCheck className="text-primary shrink-0 mt-0.5" size={20} aria-hidden="true" />
                  <p className="text-sm text-foreground/80 leading-relaxed">
                    <span className="font-semibold text-foreground">60-day money-back guarantee.</span>{" "}
                    If you're not happy in the first 60 days, you get your monthly fees back. Setup isn't refundable.
                    Not one client has ever asked for a refund.
                  </p>
                </div>
                <p className="text-sm text-foreground/70">
                  Month to month.
                  <span className="block sm:inline sm:ml-1">
                    Or call{" "}
                    <a href={TELEPHONE_HREF} className="text-primary font-semibold hover:underline whitespace-nowrap">
                      {TELEPHONE_DISPLAY}
                    </a>
                  </span>
                </p>
              </motion.div>

            </div>
          </div>
        </section>

        {/* ──────────── NEXT EVENT (client-only, hides itself at start time) ──────────── */}
        <EventCard />

        {/* ──────────── PROOF FIRST (Adam 11/25: reviews + social proof before the offer) ──────────── */}
        {/* Google review wall (data: src/data/googleReviews.ts) */}
        <ReviewWall />
        {/* ──────────── PROOF (all existing, sourced claims; nothing new invented) ──────────── */}
        {/* Real results: Bluewater, All Yukon + quick wins */}
        <ProofResults />

        {/* Anthony's video testimonial, kept as a compact block */}
        <section className="pb-12 md:pb-16 px-4 md:px-6 relative z-10">
          <div className="container mx-auto max-w-3xl">
            <FadeIn className="text-center mb-5">
              <h2 className="text-2xl md:text-3xl font-heading font-bold text-balance">
                Why PFL fighter <span className="text-primary">Anthony Romero</span> uses the stack
              </h2>
              <p className="text-sm text-muted-foreground mt-2">
                Owner, Genius Fitness & MMA, Port Colborne, Ontario
              </p>
            </FadeIn>
            <FadeIn>
              <div className="rounded-2xl overflow-hidden border border-white/10 bg-card/50">
                <video
                  src="/genius-fitness-case-study.mp4"
                  controls
                  playsInline
                  preload="metadata"
                  poster="/genius-fitness-poster.jpg"
                  className="w-full aspect-video"
                >
                  Your browser does not support the video tag.
                </video>
              </div>
            </FadeIn>
          </div>
        </section>


        {/* Client logos */}
        <TrustedBy />
        {/* ──────────── WHAT'S INSIDE (product image left, the 4 pieces right) ──────────── */}
        <section id="how-it-works" className="py-16 md:py-24 px-4 md:px-6 relative z-10">
          <div className="container mx-auto max-w-6xl grid md:grid-cols-2 gap-10 md:gap-14 items-center">
            <FadeIn>
              <img
                src={sspBox}
                alt="The Smart Stack Pack"
                width={700}
                height={707}
                loading="lazy"
                decoding="async"
                className="w-full max-w-[460px] mx-auto h-auto drop-shadow-[0_20px_60px_rgba(249,115,22,0.35)]"
              />
            </FadeIn>
            <div>
              <FadeIn className="mb-6 md:mb-8 text-center md:text-left">
                <span className="text-primary font-bold text-sm tracking-widest uppercase mb-3 block">
                  What's Inside
                </span>
                <h2 className="text-3xl md:text-4xl lg:text-5xl font-heading font-bold text-balance">
                  The <span className="text-primary">Smart Stack Pack</span>
                </h2>
              </FadeIn>
              <StaggerContainer className="grid sm:grid-cols-2 gap-4">
                {whatsInside.map((item) => (
                  <StaggerItem key={item.title}>
                    <div className="glass rounded-2xl border border-white/10 p-5 h-full hover:border-primary/50 transition-colors">
                      <span className="w-10 h-10 rounded-xl bg-gradient-to-br from-primary to-accent flex items-center justify-center text-primary-foreground shadow-glow mb-3">
                        <item.icon size={18} />
                      </span>
                      <h3 className="font-heading font-bold text-lg mb-1">{item.title}</h3>
                      <p className="text-sm text-foreground/75 leading-snug">{item.line}</p>
                    </div>
                  </StaggerItem>
                ))}
              </StaggerContainer>
            </div>
          </div>
        </section>


        {/* ──────────── FAQ (handles objections, so it sits right after proof) ──────────── */}
        <section id="faq" className="py-16 md:py-24 px-4 md:px-6 relative z-10">
          <div className="container mx-auto max-w-[760px]">
            <FadeIn className="text-center mb-10">
              <span className="text-primary font-bold text-sm tracking-widest uppercase mb-3 block">
                Questions
              </span>
              <h2 className="text-3xl md:text-4xl lg:text-5xl font-heading font-bold">
                Common Questions
              </h2>
            </FadeIn>

            <FadeIn>
              <Accordion type="single" collapsible className="space-y-3">
                {faqItems.map((item, i) => (
                  <AccordionItem
                    key={i}
                    value={`faq-${i}`}
                    className="glass rounded-xl border border-white/10 px-5 md:px-6 overflow-hidden"
                  >
                    <AccordionTrigger className="text-left font-heading font-semibold text-base md:text-lg hover:no-underline py-5">
                      {item.q}
                    </AccordionTrigger>
                    <AccordionContent className="text-muted-foreground text-base leading-relaxed">
                      {item.a}
                    </AccordionContent>
                  </AccordionItem>
                ))}
              </Accordion>
            </FadeIn>
          </div>
        </section>

        {/* ──────────── CLEAN HANDS GUARANTEE ──────────── */}
        <section className="py-12 md:py-20 px-4 md:px-6 relative z-10">
          <div className="container mx-auto max-w-3xl">
            <FadeIn>
              <div className="relative rounded-2xl border border-primary/30 bg-card/50 backdrop-blur-sm p-8 md:p-12 text-center shadow-glow overflow-hidden">
                <div className="absolute top-0 left-0 right-0 h-1 bg-primary" />
                <div className="absolute inset-0 rounded-2xl bg-gradient-to-br from-primary/5 to-accent/5 pointer-events-none" />
                <div className="relative z-10">
                  {/* One clean shield in an orange→purple orb with a soft glow. */}
                  <div className="flex justify-center mb-7">
                    <div className="relative">
                      <div
                        aria-hidden="true"
                        className="absolute -inset-4 rounded-full bg-gradient-to-br from-primary to-accent opacity-40 blur-2xl"
                      />
                      <div className="relative w-20 h-20 md:w-24 md:h-24 rounded-full bg-gradient-to-br from-primary to-accent flex items-center justify-center ring-1 ring-white/20 shadow-[0_10px_40px_-8px_hsl(var(--accent)/0.6)]">
                        <ShieldCheck className="text-white w-10 h-10 md:w-12 md:h-12" strokeWidth={1.75} aria-hidden="true" />
                      </div>
                    </div>
                  </div>
                  <h2 className="text-3xl md:text-4xl font-heading font-bold mb-4">
                    Clean Hands Guarantee
                  </h2>
                  <p className="text-muted-foreground text-base md:text-lg leading-relaxed max-w-2xl mx-auto mb-4">
                    If you're not satisfied in your first 60 days after launch,
                    I'll refund your monthly fees. No awkward conversation. No fine print.
                    No conditions tied to review counts or ranking positions.
                  </p>
                  <p className="text-sm text-muted-foreground italic">
                    I don't promise #1. That's up to your market. I promise to do
                    the work right, or you get your monthly fees back.
                  </p>
                </div>
              </div>
            </FadeIn>
          </div>
        </section>

        {/* ──────────── FINAL CTA: watch page (primary), details form (fallback) ──────────── */}
        <section id="apply" className="py-16 md:py-24 px-4 md:px-6 relative z-10">
          <div className="container mx-auto max-w-5xl">
            <FadeIn className="text-center mb-10">
              <span className="text-primary font-bold text-sm tracking-widest uppercase mb-3 block">
                Free Diagnostic Call
              </span>
              <h2 className="text-3xl md:text-4xl lg:text-5xl font-heading font-bold mb-4 text-balance">
                Ready to Get <span className="text-primary">Found on Google</span>?
              </h2>
              <p className="text-muted-foreground max-w-xl mx-auto">
                30 minutes on Google Meet, no pressure. I'll have looked at your
                site, your Google profile and your reviews before we talk, and
                I'll show you where the calls are leaking. Prefer the phone? Call{" "}
                <a href={TELEPHONE_HREF} className="text-primary font-semibold hover:underline whitespace-nowrap">
                  {TELEPHONE_DISPLAY}
                </a>
                .
              </p>
            </FadeIn>

            <FadeIn className="flex justify-center">
              <Button variant="hero" size="lg" asChild>
                <WatchPageLink
                  trackingLabel="apply_inline"
                  className="gap-2 inline-flex items-center justify-center whitespace-normal text-center"
                >
                  <Calendar size={18} className="flex-shrink-0" />
                  Watch the video, then pick a time
                </WatchPageLink>
              </Button>
            </FadeIn>

            <div className="max-w-2xl mx-auto">
              <FadeIn className="text-center mt-14 mb-8">
                <div className="flex items-center gap-4 mb-8">
                  <span className="h-px flex-1 bg-white/10" />
                  <span className="text-xs uppercase tracking-widest text-muted-foreground">
                    Or
                  </span>
                  <span className="h-px flex-1 bg-white/10" />
                </div>
                <h3 className="text-2xl md:text-3xl font-heading font-bold mb-3">
                  Send me your details instead
                </h3>
                <p className="text-muted-foreground max-w-xl mx-auto">
                  Not ready to pick a time? Drop your info and I'll personally
                  review your business and get back to you. Or{" "}
                  <TrackedLink
                    to="/score?src=home-final"
                    trackingLabel="final_get_found_score"
                    className="text-primary font-medium hover:underline"
                  >
                    see your Get Found Score first
                  </TrackedLink>
                  .
                </p>
              </FadeIn>
              <FadeIn>
                <ApplyForm />
              </FadeIn>

              {/* Service area, folded to one line. These in-body links to the
                  city pages stay on purpose: with only footer links pointing at
                  them, Google listed the city pages "Discovered, not indexed". */}
              <p className="mt-12 text-center text-sm text-muted-foreground leading-relaxed">
                Local to Niagara:{" "}
                {CITY_PAGES.map((c, i) => (
                  <React.Fragment key={c.slug}>
                    {i > 0 && " · "}
                    <TrackedLink
                      to={`/${c.slug}`}
                      trackingLabel={`home_city_${c.slug}`}
                      className="hover:text-primary underline-offset-4 hover:underline"
                    >
                      {c.city}
                    </TrackedLink>
                  </React.Fragment>
                ))}
                {" · "}
                <TrackedLink
                  to={`/${GOOGLE_ADS_PAGE.slug}`}
                  trackingLabel="home_city_google_ads"
                  className="text-primary hover:underline underline-offset-4"
                >
                  {GOOGLE_ADS_PAGE.label}
                </TrackedLink>
              </p>
            </div>
          </div>
        </section>

        <Footer />
      </div>
    </>
  );
};

/* ── Apply / Qualify Form ── */
function ApplyForm() {
  const [form, setForm] = useState({
    name: "",
    email: "",
    phone: "",
    website: "",
    message: "",
  });
  const [status, setStatus] = useState<
    "idle" | "submitting" | "success" | "error"
  >("idle");
  const [errorMsg, setErrorMsg] = useState("");

  const update =
    (field: string) =>
    (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) =>
      setForm((f) => ({ ...f, [field]: e.target.value }));

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.name.trim() || !form.email.trim()) {
      setErrorMsg("Please add your name and email.");
      setStatus("error");
      return;
    }
    if (form.phone.replace(/\D/g, "").length < 10) {
      setErrorMsg("Please add a phone number so I can reach you.");
      setStatus("error");
      return;
    }
    setStatus("submitting");
    setErrorMsg("");
    try {
      const { data, error } = await supabase.functions.invoke("qualify-submit", {
        // utm = where they first came from, for Adam's "Found us" line (11/26).
        body: { ...form, utm: readUtm() },
      });
      const payload = data as { error?: string } | null;
      if (error || payload?.error) {
        throw new Error(payload?.error || error?.message || "Something went wrong.");
      }
      trackFormLead("homepage_form");
      setStatus("success");
    } catch (err) {
      setErrorMsg(
        err instanceof Error
          ? err.message
          : "Something went wrong. Please try again or book a call below."
      );
      setStatus("error");
    }
  };

  const inputClass =
    "w-full rounded-xl bg-white/5 border border-white/15 px-4 py-3 text-foreground placeholder:text-muted-foreground focus:border-primary/60 focus:outline-none transition-colors";

  if (status === "success") {
    return (
      <div className="glass-strong rounded-2xl border border-primary/30 shadow-glow p-8 md:p-10 text-center">
        <div className="flex justify-center mb-5">
          <div className="w-16 h-16 rounded-full bg-primary/20 flex items-center justify-center">
            <CheckCircle className="text-primary" size={32} />
          </div>
        </div>
        <h3 className="text-2xl font-heading font-bold mb-3">
          Got it. I'll be in touch.
        </h3>
        <p className="text-muted-foreground mb-6 max-w-md mx-auto">
          I'll personally review your business
          {form.website ? " and your website" : ""} and get back to you shortly.
          Want to skip the wait?
        </p>
        <Button variant="hero" size="lg" asChild>
          <TrackedExternalLink
            href={watchPageUrl("apply_success_book_now")}
            trackingLabel="apply_success_book_now"
            target="_blank"
            rel="noopener noreferrer"
            className="gap-2 inline-flex items-center justify-center"
          >
            Talk to an Expert
            <ArrowRight size={18} />
          </TrackedExternalLink>
        </Button>
      </div>
    );
  }

  return (
    <div className="glass-strong rounded-2xl border border-primary/30 shadow-glow p-6 md:p-8">
      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="grid sm:grid-cols-2 gap-4">
          <input
            type="text"
            placeholder="Your name *"
            value={form.name}
            onChange={update("name")}
            className={inputClass}
          />
          <input
            type="email"
            placeholder="Email *"
            value={form.email}
            onChange={update("email")}
            className={inputClass}
          />
        </div>
        <div className="grid sm:grid-cols-2 gap-4">
          <input
            type="tel"
            placeholder="Phone *"
            value={form.phone}
            onChange={update("phone")}
            className={inputClass}
          />
          <input
            type="text"
            placeholder="Your website (if you have one)"
            value={form.website}
            onChange={update("website")}
            className={inputClass}
          />
        </div>
        <textarea
          placeholder="Anything I should know? (optional)"
          value={form.message}
          onChange={update("message")}
          rows={3}
          className={`${inputClass} resize-none`}
        />

        {status === "error" && (
          <p className="text-sm text-red-400">{errorMsg}</p>
        )}

        <Button
          type="submit"
          variant="hero"
          size="lg"
          disabled={status === "submitting"}
          className="w-full gap-2"
        >
          <Sparkles size={18} />
          {status === "submitting" ? "Sending..." : "See If I Can Help"}
        </Button>
        <p className="text-sm text-muted-foreground text-center pt-1">
          Or{" "}
          <TrackedExternalLink
            href={watchPageUrl("apply_book_now")}
            trackingLabel="apply_book_now"
            target="_blank"
            rel="noopener noreferrer"
            className="text-primary font-medium hover:underline"
          >
            just book a time with me now
          </TrackedExternalLink>
          .
        </p>
        <p className="text-xs text-muted-foreground text-center">
          Only 5 spots a month. I'll personally review what you send.
        </p>
      </form>
    </div>
  );
}

export default Index;
