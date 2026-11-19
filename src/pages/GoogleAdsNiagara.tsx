import { Link } from "react-router-dom";
import { ArrowRight, Calendar, MapPin, Phone, Search, Scissors, PhoneCall, BarChart3 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Starfield } from "@/components/Starfield";
import { Header } from "@/components/Header";
import { Footer } from "@/components/Footer";
import { SEO } from "@/components/SEO";
import { FadeIn, StaggerContainer, StaggerItem } from "@/components/motion";
import { TrackedExternalLink } from "@/components/TrackedExternalLink";
import { CalendlySection, CALENDLY_URL } from "@/components/CalendlyEmbed";
import { VslSlot } from "@/components/VslSlot";
import { VSL, VSL_POSTER } from "@/config/vsl";
import { withAttribution } from "@/lib/attribution";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";
import {
  SITE_URL,
  BUSINESS_NAME,
  TELEPHONE,
  TELEPHONE_HREF,
  TELEPHONE_DISPLAY,
  AREA_SERVED,
  CITY_PAGES,
  GOOGLE_ADS_PAGE,
  breadcrumbSchema,
  faqSchema,
  personSchema,
} from "@/lib/schema";

const SLUG = GOOGLE_ADS_PAGE.slug;
const DESCRIPTION =
  "Google Ads for Niagara local businesses. Ads aimed at buyers in your area, bad searches cut early, every call tracked. Month to month, 60-day money back.";

// Copy rules for this page: no prices, no promised lead counts or rankings.
// The ad budget is the client's, paid to Google directly.
const whatWeDo = [
  {
    icon: Search,
    title: "Aimed at buyers in your area",
    desc: "Your ads show for the searches that turn into jobs, in the towns you actually serve. Not the whole province.",
  },
  {
    icon: Scissors,
    title: "Bad searches cut in the first days",
    desc: "We check what people really typed and cut the searches that will never book, so your budget is not wasted learning.",
  },
  {
    icon: PhoneCall,
    title: "Every call tracked",
    desc: "Calls and form leads from your ads are tracked, so you know which searches are bringing in work.",
  },
  {
    icon: BarChart3,
    title: "One dashboard, one monthly report",
    desc: "See every lead in one place, then go over the numbers with me on a monthly check-in call.",
  },
];

const faqItems = [
  {
    q: "Is the ad budget included in your monthly plan?",
    a: "No. Your ad budget is paid to Google directly, on your own card, in your own Google Ads account. Our monthly plan covers building and running the campaigns, plus everything else in the Smart Stack Pack. We go over what a sensible budget looks like for your market on the call.",
  },
  {
    q: "How fast will my phone start ringing?",
    a: "Ads can start showing as soon as Google approves them. The first weeks are about learning which searches turn into calls and cutting the ones that don't. I won't promise a number of leads, because your market and the price of a click decide that. You will see every call and lead as it comes in.",
  },
  {
    q: "Do I own my Google Ads account?",
    a: "Yes. It is billed to your card and it stays yours. If you ever leave, you keep the account.",
  },
  {
    q: "Why run ads and SEO together?",
    a: "Ads bring calls in now. Local SEO, your website and your Google profile build the calls you don't pay for, but that takes months. Running both means you are not waiting around, and over time you rely less on paid clicks.",
  },
  {
    q: "Do I need a new website first?",
    a: "Ads need a page that matches what people searched for. If your site isn't ready for that, we build the pages as part of the plan.",
  },
  {
    q: "Is there a contract?",
    a: "No. It's month to month. If you're not satisfied inside the first 60 days, you get your money back. The guarantee covers your monthly fees.",
  },
  {
    q: "What areas do you run ads in?",
    a: "All of the Niagara Region: St. Catharines, Niagara Falls, Welland, Fort Erie, Port Colborne, Thorold, Grimsby, Lincoln, Pelham and Niagara-on-the-Lake. I also run ads for local businesses across Ontario.",
  },
];

const serviceSchema = {
  "@context": "https://schema.org",
  "@type": "Service",
  name: "Google Ads Management in Niagara",
  serviceType: "Google Ads Management",
  description: DESCRIPTION,
  provider: {
    "@type": "ProfessionalService",
    "@id": `${SITE_URL}/#business`,
    name: BUSINESS_NAME,
    telephone: TELEPHONE,
    url: SITE_URL,
  },
  areaServed: AREA_SERVED,
  url: `${SITE_URL}/${SLUG}`,
};

const GoogleAdsNiagara = () => (
  <>
    <SEO
      canonical={`/${SLUG}`}
      title="Google Ads Management in Niagara"
      description={DESCRIPTION}
      schema={[
        serviceSchema,
        breadcrumbSchema("Google Ads in Niagara", SLUG),
        personSchema,
        faqSchema(faqItems),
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
            <h1 className="text-4xl md:text-6xl font-heading font-bold mb-6 text-balance">
              Google Ads for Niagara{" "}
              <span className="text-primary">Local Businesses</span>
            </h1>
          </FadeIn>
          <FadeIn delay={0.1}>
            <p className="text-lg md:text-xl text-muted-foreground max-w-2xl mx-auto">
              Show up at the top of Google today, for the people in your area who are ready to book.
              We set it up, run it, and track every call.
            </p>
          </FadeIn>
          <FadeIn delay={0.15}>
            <div className="mt-8 flex flex-col sm:flex-row gap-4 justify-center">
              <Button variant="hero" size="lg" asChild>
                <TrackedExternalLink
                  href={withAttribution(CALENDLY_URL)}
                  target="_blank"
                  rel="noopener noreferrer"
                  trackingLabel={`${SLUG}_hero_book_call`}
                  className="gap-2 inline-flex items-center justify-center"
                >
                  <Calendar size={18} />
                  Book a Free Diagnostic Call
                </TrackedExternalLink>
              </Button>
              <Button variant="cosmic" size="lg" asChild>
                <a href={TELEPHONE_HREF} className="gap-2 inline-flex items-center justify-center">
                  <Phone size={18} />
                  Call {TELEPHONE_DISPLAY}
                </a>
              </Button>
            </div>
            <p className="mt-5 text-sm text-foreground/70">
              Month to month. If you're not satisfied inside the first 60 days, you get your money back.
            </p>
          </FadeIn>

          {/* Short VSL. Set VSL.googleAds in src/config/vsl.ts; empty = hidden. */}
          <VslSlot
            url={VSL.googleAds}
            poster={VSL_POSTER.googleAds}
            title="How we run Google Ads for Niagara local businesses"
            trackingLabel={`${SLUG}_vsl`}
            className="mt-10"
          />
        </div>
      </section>

      {/* ── WHAT WE DO ── */}
      <section className="py-12 md:py-20 px-4 md:px-6 relative z-10">
        <div className="container mx-auto max-w-5xl">
          <FadeIn className="text-center mb-10">
            <span className="text-primary font-bold text-sm tracking-widest uppercase mb-3 block">
              What You Get
            </span>
            <h2 className="text-3xl md:text-4xl font-heading font-bold">
              Ads that are built to get you calls
            </h2>
          </FadeIn>
          <StaggerContainer className="grid sm:grid-cols-2 gap-5">
            {whatWeDo.map((item) => (
              <StaggerItem key={item.title}>
                <div className="glass rounded-xl p-6 border border-white/10 h-full flex items-start gap-4">
                  <div className="w-11 h-11 shrink-0 rounded-xl bg-primary/15 flex items-center justify-center">
                    <item.icon size={20} className="text-primary" />
                  </div>
                  <div>
                    <h3 className="font-heading font-semibold text-lg mb-1">{item.title}</h3>
                    <p className="text-muted-foreground leading-relaxed">{item.desc}</p>
                  </div>
                </div>
              </StaggerItem>
            ))}
          </StaggerContainer>
        </div>
      </section>

      {/* ── WHY MOST ADS DON'T WORK ── */}
      <section className="py-12 md:py-16 px-4 md:px-6 relative z-10">
        <div className="container mx-auto max-w-3xl">
          <FadeIn>
            <h2 className="text-2xl md:text-3xl lg:text-4xl font-heading font-bold mb-5">
              Why most local ads waste money
            </h2>
            <div className="space-y-4 text-lg text-muted-foreground leading-relaxed">
              <p>
                A lot of local ad accounts get set up once and left alone. They show for searches
                that will never book, like jobs, DIY how-tos or towns you don't serve. Nobody checks, so
                the budget leaks every day.
              </p>
              <p>
                The other problem is what happens after the click. The ad sends people to a homepage that
                doesn't mention what they searched for. Or the call comes in while you're on a job and
                nobody calls back.
              </p>
              <p>
                We fix both ends. Tight ads aimed at real buyers near you, a page that matches the search,
                and every lead sent straight to your phone so it gets answered.
              </p>
            </div>
          </FadeIn>
        </div>
      </section>

      {/* ── PART OF THE SMART STACK ── */}
      <section className="py-12 md:py-16 px-4 md:px-6 relative z-10">
        <div className="container mx-auto max-w-3xl">
          <FadeIn>
            <div className="rounded-2xl border border-primary/30 bg-card/50 p-6 md:p-10">
              <span className="text-primary font-bold text-sm tracking-widest uppercase mb-3 block">
                Part of the Smart Stack Pack
              </span>
              <h2 className="text-2xl md:text-3xl font-heading font-bold mb-4">
                Ads are step one, not the whole plan
              </h2>
              <ol className="space-y-3 text-muted-foreground leading-relaxed list-decimal pl-5">
                <li><span className="text-foreground font-semibold">Show up at the top of Google today</span> with Google Ads.</li>
                <li><span className="text-foreground font-semibold">Get found for the long run</span> with your website and Google profile worked on every month.</li>
                <li><span className="text-foreground font-semibold">Never miss a lead.</span> Every lead hits your phone and every job gets a review request.</li>
                <li><span className="text-foreground font-semibold">See every lead in one place</span> with a dashboard, a monthly report and a check-in call.</li>
              </ol>
              <p className="mt-6 text-muted-foreground">
                Built for established local service businesses: trades, clinics, gyms and more, across
                Niagara and Ontario.{" "}
                <Link to="/#how-it-works" className="text-primary font-medium hover:underline">
                  See how it all works
                </Link>
                .
              </p>
            </div>
          </FadeIn>
        </div>
      </section>

      {/* ── FAQ ── */}
      <section className="py-16 md:py-24 px-4 md:px-6 relative z-10">
        <div className="container mx-auto max-w-[760px]">
          <FadeIn className="text-center mb-10">
            <span className="text-primary font-bold text-sm tracking-widest uppercase mb-3 block">
              Questions
            </span>
            <h2 className="text-3xl md:text-4xl font-heading font-bold">Google Ads questions</h2>
          </FadeIn>
          <FadeIn>
            <Accordion type="single" collapsible className="space-y-3">
              {faqItems.map((item, i) => (
                <AccordionItem
                  key={item.q}
                  value={`faq-${i}`}
                  className="glass rounded-xl border border-white/10 px-6 overflow-hidden"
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

      {/* ── CITY LINKS ── */}
      <section className="py-12 md:py-16 px-4 md:px-6 relative z-10">
        <div className="container mx-auto max-w-4xl text-center">
          <FadeIn>
            <h2 className="text-2xl md:text-3xl font-heading font-bold mb-6">Local to Niagara</h2>
            <div className="flex flex-wrap justify-center gap-3">
              {CITY_PAGES.map((c) => (
                <Link
                  key={c.slug}
                  to={`/${c.slug}`}
                  className="glass rounded-full px-5 py-2.5 text-sm text-muted-foreground hover:text-primary transition-colors"
                >
                  Web design in {c.city}
                </Link>
              ))}
              <Link
                to="/"
                className="glass rounded-full px-5 py-2.5 text-sm text-muted-foreground hover:text-primary transition-colors"
              >
                Saltarelli Web Studio home <ArrowRight className="inline ml-1" size={14} />
              </Link>
            </div>
          </FadeIn>
        </div>
      </section>

      {/* ── BOOKING (id="apply", so header/footer CTAs scroll here) ── */}
      <CalendlySection
        trackingLabel={`${SLUG}_inline`}
        eyebrow="Free Diagnostic Call"
        heading="See what Google Ads could do for you"
        subheading="30 minutes on Google Meet, no pressure. I'll have looked at your site, your Google profile and your reviews before we talk, and I'll show you where the calls are leaking."
      />

      <Footer />
    </div>
  </>
);

export default GoogleAdsNiagara;
