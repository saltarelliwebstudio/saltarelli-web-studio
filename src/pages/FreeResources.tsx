import React from "react";
import { useSearchParams } from "react-router-dom";
import { ArrowRight, CalendarCheck, Gauge, Gift, QrCode } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Starfield } from "@/components/Starfield";
import { Header } from "@/components/Header";
import { Footer } from "@/components/Footer";
import { SEO } from "@/components/SEO";
import { TrackedLink } from "@/components/TrackedLink";
import { TrackedExternalLink } from "@/components/TrackedExternalLink";
import { CALENDLY_URL } from "@/components/CalendlyEmbed";
import { ReviewQrWallpaper, QR_GIFT_NAME } from "@/components/ReviewQrWallpaper";
import { withAttribution } from "@/lib/attribution";
import { trackButtonClick } from "@/lib/analytics";
import { businessSchema } from "@/lib/schema";
import kitBox from "@/assets/ai-operator-kit-box.webp";
import sspInside from "@/assets/smart-stack-pack-inside.webp";

// Free Resources hub (Adam's lead-magnet funnel doc, 11/25): three gifts, each a
// way into a Smart Stack Pack call. The Review QR wallpaper tool lives on this
// page at #review-qr so it is prerendered with everything else.

type Gift = {
  key: string;
  title: string;
  blurb: string;
  cta: string;
  to: string;
  image?: { src: string; alt: string };
  icon: React.ComponentType<{ className?: string }>;
};

const GIFTS: Gift[] = [
  {
    key: "score",
    title: "Get Found Score",
    blurb: "Ten quick questions. A score out of 100 and the three gaps costing you the most calls.",
    cta: "Take the 2-minute check",
    to: "/score",
    icon: Gauge,
  },
  {
    key: "qr",
    title: QR_GIFT_NAME,
    blurb: "Your Google review QR as your phone's lock screen. Flip the phone at the end of a job and get the review on the spot.",
    cta: "Make mine free",
    to: "#review-qr",
    icon: QrCode,
    // TODO(adam): drop the QR gift image into src/assets and set it here, e.g.
    // image: { src: qrGift, alt: "A phone lock screen showing a Google review QR code" },
  },
  {
    key: "kit",
    title: "AI Operator Kit",
    blurb: "The 9 AI tools I run my business on, what each one replaces, and the hours it saves every week.",
    cta: "Get the kit",
    to: "/ai-operator-kit",
    image: { src: kitBox, alt: "The AI Operator Kit" },
    icon: Gift,
  },
];

const GiftCard = ({ gift }: { gift: Gift }) => {
  const Icon = gift.icon;
  const label = `free_resources_${gift.key}`;
  const inner = (
    <>
      <div className="aspect-[4/3] rounded-xl overflow-hidden mb-5 bg-white/5 border border-white/10 flex items-center justify-center">
        {gift.image ? (
          <img src={gift.image.src} alt={gift.image.alt} className="w-full h-full object-contain" loading="lazy" />
        ) : gift.key === "qr" ? (
          // Placeholder slot for the QR gift image (see TODO in GIFTS).
          <div
            data-placeholder="qr-gift-image"
            className="w-full h-full flex flex-col items-center justify-center gap-2 border-2 border-dashed border-primary/40 rounded-xl text-primary/80"
          >
            <QrCode className="w-14 h-14" />
            <span className="text-xs uppercase tracking-wide">Image coming soon</span>
          </div>
        ) : (
          <span className="w-20 h-20 rounded-2xl bg-primary/15 border border-primary/30 flex items-center justify-center">
            <Icon className="w-10 h-10 text-primary" />
          </span>
        )}
      </div>
      <span className="text-[11px] font-bold uppercase tracking-wide text-primary bg-primary/15 border border-primary/30 rounded-full px-2 py-0.5 self-start mb-3">
        Free
      </span>
      <h2 className="font-heading text-xl font-bold mb-2">{gift.title}</h2>
      <p className="text-sm text-muted-foreground leading-relaxed mb-5 flex-1">{gift.blurb}</p>
      <span className="inline-flex items-center gap-2 text-primary font-semibold text-sm">
        {gift.cta} <ArrowRight className="w-4 h-4" />
      </span>
    </>
  );
  const cls =
    "glass-strong rounded-2xl border border-white/10 hover:border-primary/50 transition-colors p-5 flex flex-col h-full";
  return gift.to.startsWith("#") ? (
    <a href={gift.to} className={cls} onClick={() => trackButtonClick(label, gift.cta, gift.to)}>
      {inner}
    </a>
  ) : (
    <TrackedLink to={gift.to} trackingLabel={label} className={cls}>
      {inner}
    </TrackedLink>
  );
};

const FreeResources = () => {
  const [params] = useSearchParams();
  const source = params.get("src");

  return (
    <>
      <SEO
        canonical="/free-resources"
        title="Free Resources for Local Business Owners"
        description="Free tools for trades and local service businesses: your Get Found Score, a Google review QR lock screen, and the AI Operator Kit."
        schema={[businessSchema]}
      />
      <div className="min-h-screen bg-background text-foreground relative flex flex-col overflow-x-hidden">
        <Starfield />
        <div className="fixed inset-0 bg-mesh pointer-events-none z-0" />
        <Header />

        <main className="relative z-10 flex-1 px-4 md:px-6 pt-32 md:pt-40 pb-20">
          <div className="container mx-auto max-w-5xl">
            <div className="flex items-center gap-3 mb-4">
              <span className="w-11 h-11 rounded-xl bg-primary/15 border border-primary/30 flex items-center justify-center">
                <Gift className="w-5 h-5 text-primary" />
              </span>
              <span className="text-sm font-semibold uppercase tracking-wide text-primary">Free Resources</span>
            </div>
            <h1 className="font-heading text-4xl md:text-5xl font-bold leading-tight mb-4 text-balance">
              Three free gifts to get you <span className="text-primary glow-text">found, reviewed and hired.</span>
            </h1>
            <p className="text-lg text-foreground/75 leading-relaxed mb-10 max-w-2xl">
              No catch. Pick one, use it today.
            </p>

            <div className="grid md:grid-cols-3 gap-6 mb-20">
              {GIFTS.map((g) => (
                <GiftCard key={g.key} gift={g} />
              ))}
            </div>

            {/* ── Review QR wallpaper tool ── */}
            <section id="review-qr" className="scroll-mt-32 mb-20" aria-labelledby="review-qr-heading">
              <div className="glass-strong rounded-2xl border border-primary/30 shadow-glow p-6 md:p-10">
                <span className="text-sm font-semibold uppercase tracking-wide text-primary">Free tool</span>
                <h2 id="review-qr-heading" className="font-heading text-3xl md:text-4xl font-bold mt-2 mb-3">
                  {QR_GIFT_NAME}
                </h2>
                <p className="text-muted-foreground leading-relaxed mb-8 max-w-2xl">
                  Your customers are happiest standing in front of the finished job. Make this your lock screen, flip
                  your phone around, and they leave a 5-star review in ten seconds. Fill it in and watch it build.
                </p>
                <ReviewQrWallpaper source={source} />
              </div>
            </section>

            {/* ── Looking for more? ── */}
            <section
              className="glass-strong rounded-2xl border border-white/10 p-6 md:p-10 grid md:grid-cols-2 gap-8 items-center"
              aria-labelledby="more-heading"
            >
              <div>
                <span className="text-sm font-semibold uppercase tracking-wide text-primary">Looking for more?</span>
                <h2 id="more-heading" className="font-heading text-3xl font-bold mt-2 mb-3">
                  The Smart Stack Pack
                </h2>
                <p className="text-muted-foreground leading-relaxed mb-6">
                  The gifts fix one leak each. The Smart Stack Pack is the whole system done for you: website, Google
                  profile, Google Ads, missed-call text-back and a live dashboard, built around your business.
                </p>
                <Button variant="hero" size="lg" asChild>
                  <TrackedExternalLink
                    href={withAttribution(CALENDLY_URL)}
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
              <img
                src={sspInside}
                alt="The Smart Stack Pack: website, Google profile, Google Ads, missed-call text-back and a live dashboard in one package"
                className="w-full rounded-xl border border-white/10"
                loading="lazy"
              />
            </section>
          </div>
        </main>

        <Footer />
      </div>
    </>
  );
};

export default FreeResources;
