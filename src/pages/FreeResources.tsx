import React, { useCallback, useEffect, useRef, useState } from "react";
import { useLocation, useSearchParams } from "react-router-dom";
import { ArrowRight, BookOpen, CalendarCheck, ChevronDown, Gift, PlayCircle, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Starfield } from "@/components/Starfield";
import { Header } from "@/components/Header";
import { Footer } from "@/components/Footer";
import { SEO } from "@/components/SEO";
import { TrackedLink } from "@/components/TrackedLink";
import { TrackedExternalLink } from "@/components/TrackedExternalLink";
import { ReviewQrWallpaper, QR_GIFT_NAME } from "@/components/ReviewQrWallpaper";
import { watchPageUrl } from "@/lib/attribution";
import { trackButtonClick } from "@/lib/analytics";
import { businessSchema } from "@/lib/schema";
import scoreGlass from "@/assets/get-found-score-glass.webp";
import lockScreenPhone from "@/assets/five-star-lock-screen-phone.webp";
import kitBox from "@/assets/ai-operator-kit-box.webp";
import playbookCard from "@/assets/ai-blueprint-playbook.webp";
import { EMAIL_RE, GIFT_LABEL, PHONE_CONSENT_LINE, giftConsentLine, submitGiftLead } from "@/lib/giftLead";
import { trackEvent } from "@/components/PageTracker";
import sspBox from "@/assets/smart-stack-pack-box.webp";

// Free Resources hub (Adam, 11/25): three gift "packages", each a way into a
// Smart Stack Pack call. Score and Kit open their own pages; the Lock Screen
// gift expands the in-page wallpaper builder (deep link: #review-qr).
//
// Every gift trades for a first name + email (Adam, 11/26) and lands as a lead
// via src/lib/giftLead.ts. The workshop-list opt-in stays separate and unticked.

const QR_PANEL_ID = "review-qr";

type Gift = {
  key: "score" | "qr" | "kit";
  step: string;
  title: string;
  blurb: string;
  cta: string;
  image: { src: string; alt: string; width: number; height: number; className: string };
  /** Route for gifts that live on their own page. Omitted = expands in place. */
  to?: string;
};

const GIFTS: Gift[] = [
  {
    key: "score",
    step: "Gift 1 of 3",
    title: "Get Found Score",
    blurb: "Ten quick questions. A score out of 100 and the three gaps costing you the most calls.",
    cta: "Take the 2-minute check",
    to: "/score",
    image: {
      src: scoreGlass,
      alt: "The Get Found Score magnifying glass",
      width: 700,
      height: 700,
      className: "h-full w-auto max-w-full object-contain",
    },
  },
  {
    key: "qr",
    step: "Gift 2 of 3",
    title: QR_GIFT_NAME,
    blurb: "Your Google review QR as your lock screen. Flip the phone at the end of a job and get the review on the spot.",
    cta: "Make mine free",
    image: {
      src: lockScreenPhone,
      alt: "A phone lock screen showing a Google review QR code",
      width: 351,
      height: 720,
      className: "h-full w-auto object-contain drop-shadow-[0_20px_40px_rgba(0,0,0,0.55)]",
    },
  },
  {
    key: "kit",
    step: "Gift 3 of 3",
    title: "AI Operator Kit",
    blurb: "The 8 AI tools I run my business on, what each one replaces, and the hours it saves every week. Free PDF.",
    cta: "Get the kit",
    to: "/ai-operator-kit",
    image: {
      src: kitBox,
      alt: "The AI Operator Kit box",
      width: 700,
      height: 731,
      className: "h-full w-auto max-w-full object-contain",
    },
  },
];

// Dec 4 workshop playbooks (Adam, 12/4): two Google Docs, anyone-with-link view.
// Now a FREE GIFT like the others: name + email in, doc out, lead + Telegram ping
// via the Hub qualify-submit (gift keys ai-blueprint-scaling / ai-blueprint-starter),
// which also emails them the link. Business one leads (SWS audience = local owners);
// Starting Out is the smaller "new to AI" option.
type PlaybookGift = "ai-blueprint-scaling" | "ai-blueprint-starter";
const PLAYBOOK_URL: Record<PlaybookGift, string> = {
  "ai-blueprint-scaling": "https://docs.google.com/document/d/1ayBNZpjxlBTjdew4j9nXpEt2ragaPcB_Hml5Xu9sPc8/edit",
  "ai-blueprint-starter": "https://docs.google.com/document/d/1FbSiu5Rdp-cikgzMXOmcC74e9jOWrfPySoDG4xLqrFY/edit",
};
const WORKSHOP_VIDEO_URL = "https://youtu.be/4Fg8sEJAT-Q";
const PLAYBOOK_PANEL_ID = "ai-blueprint";
const unlockKey = (gift: PlaybookGift) => `sws_${gift.replace(/-/g, "_")}_unlocked`;
const inputClass =
  "w-full rounded-xl bg-white/5 border border-white/15 px-4 py-3 text-foreground placeholder:text-muted-foreground focus:border-primary/60 focus:outline-none transition-colors";

/** Same trade as the AI Operator Kit gate: first name + email (business, cell optional). */
function PlaybookGate({ gift, compact = false }: { gift: PlaybookGift; compact?: boolean }) {
  const [unlocked, setUnlocked] = useState(false);
  const [form, setForm] = useState({ firstName: "", email: "", business: "", phone: "" });
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  // Read after mount: prerendered HTML is always the gated version.
  useEffect(() => {
    try {
      if (localStorage.getItem(unlockKey(gift)) === "1") setUnlocked(true);
    } catch {
      // storage blocked: gate shows, that's fine
    }
  }, [gift]);
  const update = (k: keyof typeof form) => (e: React.ChangeEvent<HTMLInputElement>) =>
    setForm((f) => ({ ...f, [k]: e.target.value }));
  const label = GIFT_LABEL[gift];
  const slug = gift.replace(/-/g, "_");

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.firstName.trim() || !EMAIL_RE.test(form.email.trim())) {
      setError("Add your first name and an email address.");
      return;
    }
    setError("");
    setSubmitting(true);
    // The playbook is theirs either way: a failed lead write never blocks it.
    await submitGiftLead({ gift, ...form });
    trackEvent(`${slug}_unlock`, { has_phone: Boolean(form.phone.trim()) });
    setSubmitting(false);
    setUnlocked(true);
    try {
      localStorage.setItem(unlockKey(gift), "1");
    } catch {
      // ignore
    }
  };

  if (unlocked) {
    return (
      <div className="mt-5" data-testid={`${gift}-unlocked`}>
        <div className="flex flex-col sm:flex-row gap-3 sm:items-center">
          <Button variant="hero" size={compact ? "default" : "lg"} asChild>
            <TrackedExternalLink
              href={PLAYBOOK_URL[gift]}
              trackingLabel={`free_resources_${slug}_open`}
              target="_blank"
              rel="noopener noreferrer"
              className="gap-2 inline-flex items-center justify-center whitespace-normal text-center"
            >
              <BookOpen size={16} className="flex-shrink-0" />
              Open the playbook
            </TrackedExternalLink>
          </Button>
          {!compact && (
            <TrackedExternalLink
              href={WORKSHOP_VIDEO_URL}
              trackingLabel="free_resources_playbook_video"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center justify-center gap-2 min-h-[44px] px-4 text-primary font-semibold hover:underline"
            >
              <PlayCircle size={18} className="flex-shrink-0" />
              Watch the workshop
            </TrackedExternalLink>
          )}
        </div>
        <p className="mt-3 text-xs text-muted-foreground">A copy of the link is on its way to your inbox too.</p>
      </div>
    );
  }

  return (
    <form
      onSubmit={submit}
      noValidate
      aria-label={`Get ${label}`}
      className="mt-5 rounded-2xl border border-primary/30 bg-card/70 backdrop-blur-sm p-5 text-left space-y-3"
      data-testid={`${gift}-gate`}
    >
      <p className="font-heading font-bold text-lg">{compact ? "Get the starter playbook free" : "Get the free playbook"}</p>
      <div className="grid sm:grid-cols-2 gap-3">
        <label className="block">
          <span className="sr-only">First name</span>
          <input type="text" placeholder="First name *" value={form.firstName} onChange={update("firstName")} className={inputClass} autoComplete="given-name" maxLength={60} name={`${slug}_first_name`} />
        </label>
        <label className="block">
          <span className="sr-only">Email</span>
          <input type="email" inputMode="email" placeholder="Email *" value={form.email} onChange={update("email")} className={inputClass} autoComplete="email" maxLength={254} name={`${slug}_email`} />
        </label>
        <label className="block">
          <span className="sr-only">Business name</span>
          <input type="text" placeholder="Business (optional)" value={form.business} onChange={update("business")} className={inputClass} autoComplete="organization" maxLength={120} name={`${slug}_business`} />
        </label>
        <label className="block">
          <span className="sr-only">Cell phone</span>
          <input type="tel" placeholder="Cell (optional)" value={form.phone} onChange={update("phone")} className={inputClass} autoComplete="tel" maxLength={30} name={`${slug}_phone`} />
        </label>
      </div>
      <p className="text-xs text-muted-foreground">{PHONE_CONSENT_LINE}</p>
      {error && (
        <p className="text-sm text-red-400" role="alert">
          {error}
        </p>
      )}
      <Button type="submit" variant="hero" size="lg" className="w-full" disabled={submitting}>
        {submitting ? "Unlocking…" : "Send me the playbook"}
      </Button>
      <p className="text-xs text-muted-foreground leading-relaxed">
        {giftConsentLine("We'll email you the playbook, and it opens right here.")} See our{" "}
        <TrackedLink to="/privacy" trackingLabel={`${slug}_privacy`} className="underline underline-offset-2">
          privacy policy
        </TrackedLink>
        .
      </p>
    </form>
  );
}

const cardBase =
  "group relative flex flex-col h-full text-left rounded-3xl glass-strong p-5 md:p-6 overflow-hidden " +
  "transition-all duration-300 ease-out hover:-translate-y-2 hover:border-primary/60 hover:shadow-glow " +
  "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 focus-visible:ring-offset-background";

const GiftCardBody = ({ gift, open }: { gift: Gift; open?: boolean }) => {
  const expands = !gift.to;
  return (
    <>
      {/* Image stage: soft orange glow behind the package, which lifts on hover. */}
      <div className="relative h-56 md:h-64 mb-5 flex items-center justify-center">
        <div
          aria-hidden
          className="absolute inset-x-6 inset-y-4 rounded-full bg-primary/20 blur-3xl opacity-60 transition-opacity duration-300 group-hover:opacity-100"
        />
        <img
          src={gift.image.src}
          alt={gift.image.alt}
          width={gift.image.width}
          height={gift.image.height}
          loading="lazy"
          decoding="async"
          className={`relative transition-transform duration-500 ease-out group-hover:scale-105 group-hover:-rotate-2 ${gift.image.className}`}
        />
      </div>

      <div className="flex items-center gap-2 mb-3">
        <span className="text-[11px] font-bold uppercase tracking-wide text-primary bg-primary/15 border border-primary/30 rounded-full px-2 py-0.5">
          Free
        </span>
        <span className="text-[11px] font-semibold uppercase tracking-[0.18em] text-muted-foreground">{gift.step}</span>
      </div>
      <h2 className="font-heading text-2xl font-bold mb-2">{gift.title}</h2>
      <p className="text-sm text-muted-foreground leading-relaxed mb-5 flex-1">{gift.blurb}</p>
      <span className="inline-flex items-center gap-2 text-primary font-semibold">
        {expands && open ? "Close" : gift.cta}
        {expands ? (
          open ? (
            <X className="w-4 h-4" />
          ) : (
            <ChevronDown className="w-4 h-4 transition-transform group-hover:translate-y-0.5" />
          )
        ) : (
          <ArrowRight className="w-4 h-4 transition-transform group-hover:translate-x-1" />
        )}
      </span>
    </>
  );
};

const FreeResources = () => {
  const [params] = useSearchParams();
  const location = useLocation();
  const source = params.get("src");
  const panelRef = useRef<HTMLElement>(null);
  const [qrOpen, setQrOpen] = useState(false);
  const [starterOpen, setStarterOpen] = useState(false);

  const scrollToPanel = useCallback(() => {
    // Wait a frame so the panel exists before scrolling to it.
    requestAnimationFrame(() => panelRef.current?.scrollIntoView({ behavior: "smooth", block: "start" }));
  }, []);

  // Deep links (#review-qr, ?gift=lock-screen) land with the tool already open.
  useEffect(() => {
    if (location.hash === `#${QR_PANEL_ID}` || params.get("gift") === "lock-screen") {
      setQrOpen(true);
      scrollToPanel();
    }
    // #ai-blueprint / ?gift=ai-blueprint(-starter) land on the playbook gift.
    const g = params.get("gift");
    if (location.hash === `#${PLAYBOOK_PANEL_ID}` || g === "ai-blueprint" || g === "ai-blueprint-starter") {
      if (g === "ai-blueprint-starter") setStarterOpen(true);
      requestAnimationFrame(() =>
        document.getElementById(PLAYBOOK_PANEL_ID)?.scrollIntoView({ behavior: "smooth", block: "start" }),
      );
    }
  }, [location.hash, params, scrollToPanel]);

  const toggleQr = () => {
    const next = !qrOpen;
    setQrOpen(next);
    trackButtonClick("free_resources_qr", next ? "open" : "close", `#${QR_PANEL_ID}`);
    if (next) scrollToPanel();
  };

  return (
    <>
      <SEO
        canonical="/free-resources"
        title="Free Resources for Local Business Owners"
        description="Free tools for trades and local service businesses: your Get Found Score, a Google review QR lock screen, the AI Operator Kit, and the free AI Blueprint playbook."
        schema={[businessSchema]}
      />
      <div className="min-h-screen bg-background text-foreground relative flex flex-col overflow-x-hidden">
        <Starfield />
        <div className="fixed inset-0 bg-mesh pointer-events-none z-0" />
        <Header />

        <main className="relative z-10 flex-1 px-4 md:px-6 pt-32 md:pt-40 pb-20">
          <div className="container mx-auto max-w-6xl">
            <div className="text-center max-w-3xl mx-auto mb-12">
              <span className="inline-flex items-center gap-2 text-sm font-semibold uppercase tracking-wide text-primary mb-4">
                <Gift className="w-4 h-4" /> Free Resources
              </span>
              <h1 className="font-heading text-4xl md:text-6xl font-bold leading-tight mb-4 text-balance">
                Three free gifts to get you <span className="text-primary glow-text">found, reviewed and hired.</span>
              </h1>
              <p className="text-lg text-foreground/75 leading-relaxed">No catch. Pick a gift, open it, use it today.</p>
            </div>

            <div className="grid md:grid-cols-3 gap-6 md:gap-8">
              {GIFTS.map((gift) =>
                gift.to ? (
                  <TrackedLink key={gift.key} to={gift.to} trackingLabel={`free_resources_${gift.key}`} className={cardBase}>
                    <GiftCardBody gift={gift} />
                  </TrackedLink>
                ) : (
                  <button
                    key={gift.key}
                    type="button"
                    onClick={toggleQr}
                    aria-expanded={qrOpen}
                    aria-controls={QR_PANEL_ID}
                    className={`${cardBase} ${qrOpen ? "border-primary/70 shadow-glow -translate-y-2" : ""}`}
                  >
                    <GiftCardBody gift={gift} open={qrOpen} />
                  </button>
                ),
              )}
            </div>

            {/* ── The Five-Star Lock Screen: expands when its gift is opened ── */}
            <section
              id={QR_PANEL_ID}
              ref={panelRef}
              hidden={!qrOpen}
              className="scroll-mt-28 mt-8"
              aria-labelledby="review-qr-heading"
            >
              {qrOpen && (
                <div className="glass-strong rounded-3xl border border-primary/40 shadow-glow p-5 md:p-10 animate-scale-in">
                  <div className="flex items-start justify-between gap-4">
                    <div>
                      <span className="text-sm font-semibold uppercase tracking-wide text-primary">Gift 2 of 3, opened</span>
                      <h2 id="review-qr-heading" className="font-heading text-3xl md:text-4xl font-bold mt-2 mb-3">
                        {QR_GIFT_NAME}
                      </h2>
                    </div>
                    <button
                      type="button"
                      onClick={toggleQr}
                      className="shrink-0 rounded-full border border-white/15 p-2 text-muted-foreground hover:text-foreground hover:border-primary/50 transition-colors"
                      aria-label={`Close ${QR_GIFT_NAME}`}
                    >
                      <X className="w-5 h-5" />
                    </button>
                  </div>
                  <p className="text-muted-foreground leading-relaxed mb-8 max-w-2xl">
                    Your customers are happiest standing in front of the finished job. Make this your lock screen, flip
                    your phone around, and they leave a 5-star review in ten seconds. Fill it in and watch it build.
                  </p>
                  <ReviewQrWallpaper source={source} />
                </div>
              )}
            </section>

            {/* ── Gift 4: Dec 4 workshop AI Blueprint playbooks (gated, Adam 12/4) ── */}
            <section
              id={PLAYBOOK_PANEL_ID}
              className="scroll-mt-28 mt-12 glass-strong rounded-3xl p-6 md:p-10 border border-primary/30 grid md:grid-cols-2 gap-8 md:gap-12 items-center"
              aria-labelledby="playbook-heading"
            >
              <div className="relative flex items-center justify-center">
                <div aria-hidden className="absolute inset-6 rounded-full bg-primary/25 blur-3xl" />
                <img
                  src={playbookCard}
                  alt="The free AI Blueprint playbook: every tool from the workshop, what it costs, where to start this week"
                  width={700}
                  height={473}
                  loading="lazy"
                  decoding="async"
                  className="relative w-full max-w-[520px] h-auto drop-shadow-[0_20px_40px_rgba(0,0,0,0.55)]"
                />
              </div>
              <div>
                <div className="flex items-center gap-2 mb-3">
                  <span className="text-[11px] font-bold uppercase tracking-wide text-primary bg-primary/15 border border-primary/30 rounded-full px-2 py-0.5">
                    Free
                  </span>
                  <span className="text-[11px] font-semibold uppercase tracking-[0.18em] text-muted-foreground">
                    From the Dec 4 workshop
                  </span>
                </div>
                <h2 id="playbook-heading" className="font-heading text-3xl md:text-4xl font-bold mb-3">
                  {GIFT_LABEL["ai-blueprint-scaling"]}
                </h2>
                <p className="text-muted-foreground leading-relaxed mb-2 max-w-xl">
                  The AI tools I actually use every day to run my business, what each one costs, and where to start this
                  week. The playbook the room got at "The AI Tools I Actually Use Every Day".
                </p>
                <PlaybookGate gift="ai-blueprint-scaling" />
                <div className="mt-6 pt-5 border-t border-white/10">
                  {starterOpen ? (
                    <>
                      <p className="text-sm font-semibold text-foreground">
                        New to AI? Start here: <span className="text-primary">{GIFT_LABEL["ai-blueprint-starter"]}</span>
                      </p>
                      <PlaybookGate gift="ai-blueprint-starter" compact />
                    </>
                  ) : (
                    <button
                      type="button"
                      onClick={() => {
                        setStarterOpen(true);
                        trackButtonClick("free_resources_playbook_starter", "open", `#${PLAYBOOK_PANEL_ID}`);
                      }}
                      className="group inline-flex flex-wrap items-center gap-x-2 gap-y-1 min-h-[44px] text-sm text-foreground/80 hover:text-foreground text-left"
                    >
                      <span className="font-semibold text-foreground">New to AI? Start here:</span>
                      <span className="text-primary font-semibold">{GIFT_LABEL["ai-blueprint-starter"]}</span>
                      <ArrowRight className="w-4 h-4 text-primary transition-transform group-hover:translate-x-1" />
                    </button>
                  )}
                </div>
              </div>
            </section>

            {/* ── Looking for more? ── */}
            <section
              className="mt-20 glass-strong rounded-3xl p-6 md:p-12 grid md:grid-cols-[1.2fr_1fr] gap-8 md:gap-12 items-center"
              aria-labelledby="more-heading"
            >
              <div className="order-2 md:order-1">
                <span className="text-sm font-semibold uppercase tracking-wide text-primary">Looking for more?</span>
                <h2 id="more-heading" className="font-heading text-3xl md:text-4xl font-bold mt-2 mb-3">
                  The Smart Stack Pack
                </h2>
                <p className="text-muted-foreground leading-relaxed mb-6">
                  The gifts fix one leak each. The Smart Stack Pack is the whole system done for you: website, Google
                  profile, Google Ads, missed-call text-back and a live dashboard, built around your business.
                </p>
                <Button variant="hero" size="lg" asChild>
                  <TrackedExternalLink
                    href={watchPageUrl("free_resources_book_call")}
                    trackingLabel="free_resources_book_call"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="gap-2 inline-flex items-center whitespace-normal text-center"
                  >
                    <CalendarCheck size={16} className="flex-shrink-0" />
                    Book a Call
                  </TrackedExternalLink>
                </Button>
              </div>
              <div className="order-1 md:order-2 relative flex items-center justify-center">
                <div aria-hidden className="absolute inset-8 rounded-full bg-primary/25 blur-3xl" />
                <img
                  src={sspBox}
                  alt="The Smart Stack Pack box"
                  width={700}
                  height={707}
                  loading="lazy"
                  decoding="async"
                  className="relative w-full max-w-[320px] md:max-w-[400px] h-auto animate-float"
                />
              </div>
            </section>
          </div>
        </main>

        <Footer />
      </div>
    </>
  );
};

export default FreeResources;
