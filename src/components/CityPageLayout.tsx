import React from "react";
import { Link } from "react-router-dom";
import { ArrowRight, MapPin } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Starfield } from "@/components/Starfield";
import { Header } from "@/components/Header";
import { Footer } from "@/components/Footer";
import { SEO } from "@/components/SEO";
import { FadeIn } from "@/components/motion";
import { TrackedExternalLink } from "@/components/TrackedExternalLink";
import { CalendlySection, CALENDLY_URL } from "@/components/CalendlyEmbed";
import { withAttribution } from "@/lib/attribution";
import { cityServiceSchema, breadcrumbSchema, personSchema, faqSchema, CITY_PAGES, GOOGLE_ADS_PAGE } from "@/lib/schema";

interface CityPageLayoutProps {
  city: string;
  slug: string;
  /** Under 60 chars once " | Saltarelli Web Studio" is appended. */
  title: string;
  /** Under 155 chars. */
  description: string;
  /** One-line promise shown under the h1. */
  intro: string;
  /** Municipalities for the Service schema when one page covers several towns. */
  places?: string[];
  /** Local questions, rendered visibly and emitted as FAQPage schema. */
  faq?: { q: string; a: string }[];
  children: React.ReactNode;
}

/**
 * Shared chrome for the city landing pages: SEO + Service/Breadcrumb schema,
 * hero, cross-links to the other cities, and the closing CTA.
 *
 * Layout is shared; the copy is not. Each page writes its own body sections,
 * because three pages saying the same thing with the city name swapped is a
 * near-duplicate content problem, not a local SEO strategy.
 */
export const CityPageLayout = ({
  city,
  slug,
  title,
  description,
  intro,
  places,
  faq,
  children,
}: CityPageLayoutProps) => {
  const others = CITY_PAGES.filter((c) => c.slug !== slug);

  return (
    <>
      <SEO
        canonical={`/${slug}`}
        title={title}
        description={description}
        schema={[
          cityServiceSchema(city, slug, description, places),
          breadcrumbSchema(`Web Design in ${city}`, slug),
          // Who actually provides the service. These are the pages competing
          // on local intent, so the founder entity earns its bytes here.
          personSchema,
          // Only when the questions are rendered below, as Google requires.
          ...(faq?.length ? [faqSchema(faq)] : []),
        ]}
      />

      <div className="min-h-screen bg-background text-foreground relative flex flex-col overflow-x-hidden">
        <Starfield />
        <div className="fixed inset-0 bg-mesh pointer-events-none z-0" />
        <Header />

        {/* ── HERO ── */}
        <section className="pt-32 pb-12 md:pt-40 md:pb-16 px-4 md:px-6 relative z-10">
          <div className="container mx-auto max-w-4xl text-center">
            <FadeIn>
              <span className="inline-flex items-center gap-2 text-primary font-bold text-sm tracking-widest uppercase mb-4">
                <MapPin size={16} />
                Niagara Region, Ontario
              </span>
            </FadeIn>
            <FadeIn delay={0.05}>
              <h1 className="text-4xl md:text-6xl font-heading font-bold mb-6">
                Web Design in {city}, Ontario
              </h1>
            </FadeIn>
            <FadeIn delay={0.1}>
              <p className="text-xl text-muted-foreground max-w-2xl mx-auto">
                {intro}
              </p>
            </FadeIn>
            <FadeIn delay={0.15}>
              <div className="mt-8 flex justify-center">
                <Button variant="hero" size="lg" asChild>
                  <TrackedExternalLink
                    href={withAttribution(CALENDLY_URL)}
                    target="_blank"
                    rel="noopener noreferrer"
                    trackingLabel={`${slug}_hero_book_call`}
                  >
                    Talk to an Expert <ArrowRight className="ml-2" size={20} />
                  </TrackedExternalLink>
                </Button>
              </div>
            </FadeIn>
          </div>
        </section>

        {/* ── PAGE-SPECIFIC BODY ── */}
        {children}

        {/* ── LOCAL FAQ (optional) ── */}
        {faq?.length ? (
          <section className="py-12 md:py-16 px-4 md:px-6 relative z-10">
            <div className="container mx-auto max-w-3xl">
              <FadeIn>
                <h2 className="text-2xl md:text-3xl lg:text-4xl font-heading font-bold mb-6">
                  Questions from {city} owners
                </h2>
                <div className="space-y-6">
                  {faq.map((item) => (
                    <div key={item.q}>
                      <h3 className="font-heading font-semibold text-lg md:text-xl mb-2">{item.q}</h3>
                      <p className="text-lg text-muted-foreground leading-relaxed">{item.a}</p>
                    </div>
                  ))}
                </div>
              </FadeIn>
            </div>
          </section>
        ) : null}

        {/* ── NEARBY CITIES ── */}
        <section className="py-16 md:py-20 px-4 md:px-6 relative z-10">
          <div className="container mx-auto max-w-4xl text-center">
            <FadeIn>
              <h2 className="text-2xl md:text-3xl font-heading font-bold mb-6">
                I also work across Niagara
              </h2>
              <div className="flex flex-wrap justify-center gap-4">
                {others.map((c) => (
                  <Link
                    key={c.slug}
                    to={`/${c.slug}`}
                    className="glass rounded-full px-6 py-3 text-muted-foreground hover:text-primary transition-colors"
                  >
                    Web design in {c.city}
                  </Link>
                ))}
                <Link
                  to={`/${GOOGLE_ADS_PAGE.slug}`}
                  className="glass rounded-full px-6 py-3 text-primary border border-primary/40 hover:border-primary transition-colors"
                >
                  {GOOGLE_ADS_PAGE.label}
                </Link>
                <Link
                  to="/"
                  className="glass rounded-full px-6 py-3 text-muted-foreground hover:text-primary transition-colors"
                >
                  Saltarelli Web Studio home
                </Link>
              </div>
            </FadeIn>
          </div>
        </section>

        {/* ── CLOSING CTA — inline booking ──
            Shared CalendlySection so this carries id="apply", which is what
            lets the header/footer CTAs scroll to THIS page's calendar instead
            of navigating the visitor back to the homepage. */}
        <CalendlySection
          trackingLabel={`${slug}_inline`}
          heading={`Let's talk about your ${city} business`}
          subheading="Grab a time below. 30 minutes, no pressure. I'll look at your site, your Google profile and your reviews before we speak, and I'll build you a free demo page so you can see it, not just hear about it."
        />

        <Footer />
      </div>
    </>
  );
};

/** Standard prose section used by the city pages. */
export const CitySection = ({
  heading,
  children,
}: {
  heading: string;
  children: React.ReactNode;
}) => (
  <section className="py-12 md:py-16 px-4 md:px-6 relative z-10">
    <div className="container mx-auto max-w-3xl">
      <FadeIn>
        <h2 className="text-2xl md:text-3xl lg:text-4xl font-heading font-bold mb-5">
          {heading}
        </h2>
        <div className="space-y-4 text-lg text-muted-foreground leading-relaxed">
          {children}
        </div>
      </FadeIn>
    </div>
  </section>
);
