import React, { useMemo, useState } from "react";
import { useParams } from "react-router-dom";
import { ArrowRight, CalendarDays, CheckCircle2, ExternalLink, MapPin, Radio, Ticket } from "lucide-react";
import * as AccordionPrimitive from "@radix-ui/react-accordion";
import { Accordion, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";
import { cn } from "@/lib/utils";
import { Header } from "@/components/Header";
import { Footer } from "@/components/Footer";
import { SEO } from "@/components/SEO";
import { Starfield } from "@/components/Starfield";
import { Button } from "@/components/ui/button";
import { TrackedExternalLink } from "@/components/TrackedExternalLink";
import { TrackedLink } from "@/components/TrackedLink";
import { trackButtonClick, trackFormLead } from "@/lib/analytics";
import { supabase } from "@/integrations/supabase/client";
import { SITE_URL, businessSchema } from "@/lib/schema";
import {
  consentLabel,
  eventPath,
  eventSchema,
  formatEventDay,
  formatEventTime,
  getEvent,
  isPast,
  posterSize,
  seatsOnOurForm,
  type SignupMode,
  type SwsEvent,
} from "@/lib/events";
import { errorMessage, readUtm } from "@/lib/signup";
import NotFound from "./NotFound";
import OnlineEventPage from "./OnlineEventPage";

const BRAND_GRADIENT = "linear-gradient(90deg, #FF8519, #AE3AEC)";
/** Accordion row: big tap target, no underline-on-hover. */
const TRIGGER = "min-h-[56px] py-3 text-left font-heading text-base md:text-lg font-bold hover:no-underline";
const PRIMARY_CTA =
  "w-full sm:w-auto sm:min-w-[260px] inline-flex flex-col items-center justify-center min-h-[64px] px-8 py-3 rounded-2xl font-heading font-bold text-white text-lg shadow-[0_0_24px_rgba(255,133,25,0.35)] hover:brightness-110 transition";
const inputClass =
  "w-full rounded-xl bg-white/5 border border-white/15 px-4 py-3 text-foreground placeholder:text-muted-foreground focus:border-primary/60 focus:outline-none transition-colors";

/** Loose client check; the Hub normalises to E.164 and has the final say. */
const phoneLooksOk = (v: string) => {
  const d = v.replace(/\D/g, "");
  return d.length === 10 || (d.length === 11 && d.startsWith("1"));
};

const SignupForm = ({ ev, mode, setMode }: { ev: SwsEvent; mode: SignupMode; setMode: (m: SignupMode) => void }) => {
  const [form, setForm] = useState({ firstName: "", email: "", phone: "", business: "", hp: "" });
  const [consent, setConsent] = useState(false);
  const [status, setStatus] = useState<"idle" | "submitting" | "success" | "error">("idle");
  const [errorMsg, setErrorMsg] = useState("");
  // No Eventbrite: this form IS the seat booking (Jan 2027 on).
  const ownSeats = seatsOnOurForm(ev);
  // Standing rule (Adam 12/3): in person = cell number required. Livestream on
  // our own form = optional. Eventbrite events kept it required in both modes.
  const phoneRequired = mode === "in_person" || !ownSeats;

  const update = (field: keyof typeof form) => (e: React.ChangeEvent<HTMLInputElement>) =>
    setForm((f) => ({ ...f, [field]: e.target.value }));

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.firstName.trim() || !form.email.trim() || (phoneRequired && !form.phone.trim())) {
      setErrorMsg(phoneRequired ? "Please add your first name, email and cell number." : "Please add your first name and email.");
      setStatus("error");
      return;
    }
    if (form.phone.trim() && !phoneLooksOk(form.phone)) {
      setErrorMsg(phoneRequired ? "Please check your cell number (10 digits)." : "Please check your cell number (10 digits), or leave it blank.");
      setStatus("error");
      return;
    }
    setStatus("submitting");
    setErrorMsg("");
    try {
      const { data, error } = await supabase.functions.invoke("event-signup", {
        body: {
          event_slug: ev.slug,
          first_name: form.firstName.trim(),
          email: form.email.trim(),
          phone: form.phone.trim(),
          business: form.business.trim(),
          mode,
          // Optional (Adam 12/10): unticked still gets the confirmation, no marketing.
          consent,
          company_website: form.hp,
          source: "saltarelliwebstudio.ca",
          utm: readUtm(),
        },
      });
      const payload = data as { ok?: boolean } | null;
      if (error || !payload?.ok) throw new Error(await errorMessage(error, data));
      trackFormLead(mode === "livestream" ? "event_signup_livestream" : "event_signup_in_person");
      setStatus("success");
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Something went wrong. Please try again.");
      setStatus("error");
    }
  };

  if (status === "success") {
    return (
      <div className="glass-strong rounded-2xl border border-primary/30 shadow-glow p-8 text-center" role="status">
        <CheckCircle2 className="w-10 h-10 text-primary mx-auto mb-4" />
        <h3 className="font-heading text-2xl font-bold mb-2">You're in. Check your inbox.</h3>
        <p className="text-muted-foreground">
          {mode === "livestream"
            ? "Check your email, your livestream link is on its way. (Check Promotions if you don't see it.)"
            : ownSeats
            ? "Your seat is saved and your confirmation is on its way. (Check Promotions if you don't see it.)"
            : "Your confirmation and the AI Operator Kit are on their way."}
        </p>
        {mode === "in_person" && !ownSeats && ev.eventbriteUrl && (
          <p className="text-sm text-muted-foreground mt-4">
            Seats are booked on Eventbrite.{" "}
            <TrackedExternalLink
              href={ev.eventbriteUrl}
              target="_blank"
              rel="noopener noreferrer"
              trackingLabel={`event_${ev.slug}_success_eventbrite`}
              className="text-primary font-semibold underline underline-offset-4"
            >
              Grab your seat if you haven't
            </TrackedExternalLink>
            .
          </p>
        )}
      </div>
    );
  }

  const modes: { value: SignupMode; label: string }[] = [
    { value: "livestream", label: "Livestream" },
    { value: "in_person", label: "I'm coming in person" },
  ];

  return (
    <form
      onSubmit={handleSubmit}
      noValidate
      className="glass-strong rounded-2xl border border-primary/30 shadow-glow p-6 md:p-8 space-y-5"
      aria-labelledby="signup-heading"
    >
      <div>
        <h3 id="signup-heading" className="font-heading text-2xl font-bold">
          {mode === "livestream" ? "Get the livestream link" : ownSeats ? "Save your seat" : "Get the AI Operator Kit + reminders"}
        </h3>
        <p className="text-sm text-muted-foreground mt-1">
          {mode === "livestream"
            ? "Free. We'll email you the link right away."
            : ownSeats
            ? "Free. This form is your registration. We'll email your confirmation right away."
            : "Free. Your seat itself is booked on Eventbrite."}
        </p>
      </div>

      <div role="radiogroup" aria-label="How are you attending?" className="grid grid-cols-2 gap-2 p-1 rounded-full bg-white/5 border border-white/10">
        {modes.map((m) => (
          <button
            key={m.value}
            type="button"
            role="radio"
            aria-checked={mode === m.value}
            onClick={() => setMode(m.value)}
            className={`min-h-[44px] rounded-full px-3 text-sm font-heading font-semibold transition ${
              mode === m.value ? "bg-primary text-primary-foreground shadow" : "text-muted-foreground hover:text-foreground"
            }`}
          >
            {m.label}
          </button>
        ))}
      </div>

      <div className="grid sm:grid-cols-2 gap-4">
        <label className="block">
          <span className="sr-only">First name</span>
          <input
            type="text"
            placeholder="First name *"
            value={form.firstName}
            onChange={update("firstName")}
            className={inputClass}
            autoComplete="given-name"
            required
            maxLength={40}
          />
        </label>
        <label className="block">
          <span className="sr-only">Email</span>
          <input
            type="email"
            placeholder="Email *"
            value={form.email}
            onChange={update("email")}
            className={inputClass}
            autoComplete="email"
            inputMode="email"
            required
            maxLength={254}
          />
        </label>
      </div>
      <label className="block">
        <span className="sr-only">{phoneRequired ? "Cell number" : "Cell number (optional)"}</span>
        <input
          type="tel"
          placeholder={phoneRequired ? "Cell number *" : "Cell number (optional)"}
          value={form.phone}
          onChange={update("phone")}
          className={inputClass}
          autoComplete="tel"
          inputMode="tel"
          required={phoneRequired}
          aria-required={phoneRequired}
          maxLength={20}
        />
      </label>
      <label className="block">
        <span className="sr-only">Business name (optional)</span>
        <input
          type="text"
          placeholder="Business name (optional)"
          value={form.business}
          onChange={update("business")}
          className={inputClass}
          autoComplete="organization"
          maxLength={120}
        />
      </label>

      {/*
        Honeypot: hidden from people, irresistible to bots. Its name, id and
        label deliberately match nothing Chrome/Safari autofill knows (the old
        "Company website" label could get autofilled, silently dropping a real
        signup as a bot). Still sent to the API as company_website.
      */}
      <div aria-hidden="true" className="absolute -left-[9999px] top-auto w-px h-px overflow-hidden">
        <label htmlFor="hp_field_x">Leave this empty zq</label>
        <input
          id="hp_field_x"
          name="hp_field_x"
          type="text"
          tabIndex={-1}
          autoComplete="off"
          data-lpignore="true"
          data-1p-ignore="true"
          data-form-type="other"
          value={form.hp}
          onChange={update("hp")}
        />
      </div>

      <label className="flex items-start gap-3 cursor-pointer select-none">
        <input
          type="checkbox"
          checked={consent}
          onChange={(e) => setConsent(e.target.checked)}
          className="mt-1 h-5 w-5 shrink-0 rounded accent-[#FF8519] cursor-pointer"
        />
        <span className="text-sm text-foreground/85 leading-relaxed">{consentLabel(ev, mode)}</span>
      </label>

      {status === "error" && (
        <p className="text-sm text-red-400" role="alert">
          {errorMsg}
        </p>
      )}

      <Button type="submit" size="lg" className="w-full min-h-[48px]" disabled={status === "submitting"}>
        {status === "submitting"
          ? "Saving your spot…"
          : mode === "livestream"
          ? "Send me the link"
          : ownSeats
          ? "Save my seat"
          : "Send me the kit"}
      </Button>
      {mode === "in_person" && ev.inPersonNote && (
        <p className="text-xs text-muted-foreground text-center" data-testid="in-person-note">
          {ev.inPersonNote}
        </p>
      )}
      <p className="text-xs text-muted-foreground text-center">
        Saltarelli Web Studio, Niagara Region, Ontario. See our{" "}
        <TrackedLink to="/privacy" trackingLabel="event_form_privacy" className="underline underline-offset-2">
          privacy policy
        </TrackedLink>
        .
      </p>
    </form>
  );
};

/**
 * Dropdown body that stays in the DOM when closed (hidden via data-state), so
 * the prerendered HTML still carries the text for search engines.
 */
const Panel = ({ className, children }: { className?: string; children: React.ReactNode }) => (
  <AccordionPrimitive.Content
    forceMount
    className="overflow-hidden data-[state=closed]:hidden data-[state=open]:animate-accordion-down"
  >
    <div className={cn("pb-5 pt-0", className)}>{children}</div>
  </AccordionPrimitive.Content>
);

const EventDetail = () => {
  const { slug } = useParams();
  const ev = getEvent(slug);
  // Our own form books the seat: open it on "in person" (the room is the event).
  const [mode, setMode] = useState<SignupMode>(ev && seatsOnOurForm(ev) ? "in_person" : "livestream");
  const past = useMemo(() => (ev ? isPast(ev) : false), [ev]);

  if (!ev) return <NotFound />;
  // Online-only events (Google Meet): the simple 3-field page, no venue / Eventbrite.
  if (ev.online) return <OnlineEventPage ev={ev} />;

  const ownSeats = seatsOnOurForm(ev);
  const [posterW, posterH] = posterSize(ev);
  // Poster events get the two-column hero: poster left, all details right.
  const posterHero = Boolean(ev.poster);

  const goToForm = (m: SignupMode) => {
    setMode(m);
    trackButtonClick(`event_${ev.slug}_choose_${m}`, m === "livestream" ? "Watch the livestream" : "In person kit", "#signup");
    document.getElementById("signup")?.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  return (
    <>
      <SEO
        canonical={eventPath(ev)}
        title={`${ev.title}: Free AI Workshop`}
        description={`${ev.series}. ${formatEventDay(ev, "short")}, ${formatEventTime(ev)} at ${ev.venue}, or watch the free livestream. ${ev.summary}`}
        type="article"
        image={ev.poster ? `${SITE_URL}${ev.poster}` : undefined}
        schema={[businessSchema, eventSchema(ev, SITE_URL)]}
      />
      <div className="min-h-screen bg-background text-foreground relative flex flex-col overflow-x-hidden">
        <Starfield />
        <div className="fixed inset-0 bg-mesh pointer-events-none z-0" />
        <Header />

        <main className="relative z-10 flex-1 px-4 md:px-6 pt-28 md:pt-36 pb-20">
          {posterHero ? (
            /* ── Poster events: poster on the left, every detail together on the right ── */
            <div className="container mx-auto max-w-6xl">
              <div className="grid gap-7 md:grid-cols-[minmax(0,2fr)_minmax(0,3fr)] md:gap-10 lg:gap-14 md:items-start mb-12">
                <div className="md:sticky md:top-28 w-full max-w-[420px] mx-auto md:max-w-none">
                  <div
                    className="rounded-2xl p-[2px] shadow-[0_0_40px_rgba(174,58,236,0.35)]"
                    style={{ backgroundImage: BRAND_GRADIENT }}
                  >
                    <picture>
                      <source srcSet={ev.poster!.replace(/\.jpe?g$/i, ".webp")} type="image/webp" />
                      <img
                        src={ev.poster}
                        alt={`${ev.title}. ${formatEventDay(ev, "short")}, ${formatEventTime(ev)}.`}
                        width={posterW}
                        height={posterH}
                        className="block w-full h-auto rounded-[14px]"
                        loading="eager"
                      />
                    </picture>
                  </div>
                </div>

                <div className="min-w-0" data-testid="event-details">
                      <span className="inline-flex items-center gap-2 bg-primary/10 border border-primary/30 rounded-full px-3.5 py-1 text-[11px] font-bold tracking-widest uppercase text-primary mb-4">
                        <span className="w-1.5 h-1.5 rounded-full bg-primary animate-pulse" />
                        {past ? "Past session" : ev.free ? "Free workshop" : "Workshop"}
                      </span>
                      <p className="text-sm text-muted-foreground mb-2">{ev.series}</p>
                      <h1 className="font-heading text-[2.15rem] leading-[1.08] md:text-4xl lg:text-5xl font-bold tracking-tight mb-5 text-balance">
                        {ev.title}
                      </h1>

                  <ul className="space-y-3 text-foreground/90 text-base mb-6">
                    <li className="flex items-start gap-3">
                      <CalendarDays size={19} className="text-primary mt-0.5 shrink-0" />
                      <span className="min-w-0">
                        {formatEventDay(ev)}
                        <span className="block text-muted-foreground text-sm">{formatEventTime(ev)}</span>
                      </span>
                    </li>
                    <li className="flex items-start gap-3">
                      <MapPin size={19} className="text-primary mt-0.5 shrink-0" />
                      <span className="min-w-0">
                        {ev.venue}
                        <span className="block text-muted-foreground text-sm">{ev.address}</span>
                        {(ev.room || ev.livestream) && (
                          <span className="block text-muted-foreground text-sm">
                            {[ev.room, ev.livestream ? "livestream" : ""].filter(Boolean).join(" + ")}
                          </span>
                        )}
                      </span>
                    </li>
                    {ev.free && (
                      <li className="flex items-start gap-3">
                        <Ticket size={19} className="text-primary mt-0.5 shrink-0" />
                        <span className="min-w-0">
                          Free
                          <span className="block text-muted-foreground text-sm">
                            In person{ev.livestream ? " or on the livestream" : ""}
                          </span>
                        </span>
                      </li>
                    )}
                  </ul>

                  <ul className="space-y-2.5 mb-7">
                    {ev.bullets.map((b) => (
                      <li key={b} className="flex items-start gap-3 text-foreground/85 leading-relaxed">
                        <CheckCircle2 size={18} className="text-primary mt-1 shrink-0" />
                        <span className="min-w-0">{b}</span>
                      </li>
                    ))}
                  </ul>

                  {past ? (
                    <div className="glass-strong rounded-2xl border border-white/10 p-8 text-center">
                      <h2 className="font-heading text-2xl font-bold mb-2">This session has wrapped.</h2>
                      <p className="text-muted-foreground mb-4">See what's coming up next.</p>
                      <TrackedLink to="/events" trackingLabel={`event_${ev.slug}_past_to_events`} className="text-primary font-semibold underline underline-offset-4">
                        Upcoming events
                      </TrackedLink>
                    </div>
                  ) : (
                    <div>
                      {ownSeats ? (
                        <button
                          type="button"
                          onClick={() => goToForm("in_person")}
                          className={PRIMARY_CTA}
                          style={{ backgroundImage: BRAND_GRADIENT }}
                        >
                          <span className="inline-flex items-center gap-2">
                            <Ticket size={20} />
                            Save my seat
                          </span>
                          <span className="text-xs font-medium text-white/85">
                            Free, in person{ev.seats ? ` · ${ev.seats} seats` : ""}
                          </span>
                        </button>
                      ) : (
                        <TrackedExternalLink
                          href={ev.eventbriteUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          trackingLabel={`event_${ev.slug}_eventbrite`}
                          className={PRIMARY_CTA}
                          style={{ backgroundImage: BRAND_GRADIENT }}
                        >
                          <span className="inline-flex items-center gap-2">
                            <Ticket size={20} />
                            Save my seat
                          </span>
                          <span className="text-xs font-medium text-white/85">
                            Free, in person{ev.seats ? ` · ${ev.seats} seats` : ""}
                          </span>
                        </TrackedExternalLink>
                      )}
                      {ev.livestream && (
                        <button
                          type="button"
                          onClick={() => goToForm("livestream")}
                          className="mt-2 flex items-center gap-1.5 text-sm text-primary font-semibold underline underline-offset-4 min-h-[44px]"
                        >
                          <Radio size={16} />
                          Can't make it in person? Watch the livestream, free
                        </button>
                      )}
                    </div>
                  )}
                </div>
              </div>

              <div className="max-w-2xl mx-auto">
                {/* ── Everything else, folded into dropdowns ── */}
                <Accordion type="multiple" className="rounded-2xl border border-white/10 bg-card/50 backdrop-blur-sm px-5 mb-12">
                  {!posterHero && (
                    <AccordionItem value="leave-with" className="border-white/10">
                      <AccordionTrigger className={TRIGGER}>What you'll leave with</AccordionTrigger>
                      <Panel className="text-base">
                        <ul className="space-y-2.5">
                          {ev.bullets.map((b) => (
                            <li key={b} className="flex items-start gap-3 text-foreground/85 leading-relaxed">
                              <CheckCircle2 size={18} className="text-primary mt-1 shrink-0" />
                              <span className="min-w-0">{b}</span>
                            </li>
                          ))}
                        </ul>
                      </Panel>
                    </AccordionItem>
                  )}

                  {ev.audience && ev.audience.length > 0 && (
                    <AccordionItem value="who-for" className="border-white/10">
                      <AccordionTrigger className={TRIGGER}>Who it's for</AccordionTrigger>
                      <Panel className="text-base">
                        <ul className="space-y-2 text-foreground/85 leading-relaxed">
                          {ev.audience.map((a) => (
                            <li key={a}>{a}</li>
                          ))}
                        </ul>
                      </Panel>
                    </AccordionItem>
                  )}

                  <AccordionItem value="where" className="border-white/10">
                    <AccordionTrigger className={TRIGGER}>Where + parking</AccordionTrigger>
                    <Panel className="text-base text-foreground/85 leading-relaxed space-y-2">
                      <p>
                        <strong className="text-foreground">{ev.venue}</strong>
                        <br />
                        {ev.address}
                      </p>
                      {ev.parking && <p className="text-muted-foreground">{ev.parking}</p>}
                      <TrackedExternalLink
                        href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${ev.venue}, ${ev.address}`)}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        trackingLabel={`event_${ev.slug}_maps`}
                        className="inline-flex items-center gap-1.5 text-primary font-semibold underline underline-offset-4 min-h-[44px]"
                      >
                        Open in Google Maps
                        <ExternalLink size={14} />
                      </TrackedExternalLink>
                    </Panel>
                  </AccordionItem>

                  {ev.livestream && (
                    <AccordionItem value="livestream" className="border-white/10">
                      <AccordionTrigger className={TRIGGER}>Can't make it in person?</AccordionTrigger>
                      <Panel className="text-base text-foreground/85 leading-relaxed">
                        <p className="mb-2">
                          Watch it live from anywhere, free. Put your name and email in the form below and we'll email you
                          the link right away.
                        </p>
                        {!past && (
                          <button
                            type="button"
                            onClick={() => goToForm("livestream")}
                            className="inline-flex items-center gap-1.5 text-primary font-semibold underline underline-offset-4 min-h-[44px]"
                          >
                            Get the livestream link
                            <ArrowRight size={16} />
                          </button>
                        )}
                      </Panel>
                    </AccordionItem>
                  )}

                  <AccordionItem value="host" className="border-b-0">
                    <AccordionTrigger className={TRIGGER}>Who's running it</AccordionTrigger>
                    <Panel className="text-base">
                      <div className="flex items-start gap-4">
                        {ev.image && (
                          <img
                            src={ev.image}
                            alt="Adam Saltarelli"
                            width={64}
                            height={64}
                            className="w-16 h-16 rounded-full object-cover border border-primary/30 shrink-0"
                            loading="lazy"
                          />
                        )}
                        <p className="min-w-0 text-foreground/85 leading-relaxed">
                          <strong className="text-foreground">Adam Saltarelli</strong>, founder of Saltarelli Web Studio. He
                          builds websites and AI systems for Niagara businesses and runs his own business on the tools he'll
                          show you.{" "}
                          <TrackedLink to="/about" trackingLabel={`event_${ev.slug}_about`} className="text-primary underline underline-offset-4">
                            More about Adam
                          </TrackedLink>
                        </p>
                      </div>
                    </Panel>
                  </AccordionItem>
                </Accordion>

                {/* ── Signup form ── */}
                {!past && (
                  <section id="signup" className="scroll-mt-28">
                    <SignupForm ev={ev} mode={mode} setMode={setMode} />
                  </section>
                )}
              </div>
            </div>
          ) : (
          <div className="container mx-auto max-w-2xl">
            {/* ── Above the fold: what, when, where, and the two choices ── */}
            <span className="inline-flex items-center gap-2 bg-primary/10 border border-primary/30 rounded-full px-3.5 py-1 text-[11px] font-bold tracking-widest uppercase text-primary mb-4">
              <span className="w-1.5 h-1.5 rounded-full bg-primary animate-pulse" />
              {past ? "Past session" : ev.free ? "Free workshop" : "Workshop"}
            </span>
            <p className="text-sm text-muted-foreground mb-2">{ev.series}</p>
            <h1 className="font-heading text-[2.15rem] leading-[1.08] md:text-5xl font-bold tracking-tight mb-5 text-balance">
              {ev.title}
            </h1>
            <ul className="space-y-2 text-foreground/90 text-base mb-7">
              <li className="flex items-start gap-3">
                <CalendarDays size={19} className="text-primary mt-0.5 shrink-0" />
                <span className="min-w-0">
                  {formatEventDay(ev)}
                  <span className="block text-muted-foreground text-sm">{formatEventTime(ev)}</span>
                </span>
              </li>
              <li className="flex items-start gap-3">
                <MapPin size={19} className="text-primary mt-0.5 shrink-0" />
                <span className="min-w-0">
                  {ev.venue}
                  <span className="block text-muted-foreground text-sm">{ev.address}</span>
                </span>
              </li>
            </ul>

            {past ? (
              <div className="glass-strong rounded-2xl border border-white/10 p-8 text-center mb-10">
                <h2 className="font-heading text-2xl font-bold mb-2">This session has wrapped.</h2>
                <p className="text-muted-foreground mb-4">See what's coming up next.</p>
                <TrackedLink to="/events" trackingLabel={`event_${ev.slug}_past_to_events`} className="text-primary font-semibold underline underline-offset-4">
                  Upcoming events
                </TrackedLink>
              </div>
            ) : (
              <div className="mb-10">
                <div className={`grid gap-3 ${ev.livestream ? "sm:grid-cols-2" : ""}`}>
                  {ownSeats ? (
                    <button
                      type="button"
                      onClick={() => goToForm("in_person")}
                      className="flex flex-col items-center justify-center min-h-[64px] px-5 py-3 rounded-2xl font-heading font-bold text-white text-lg shadow-[0_0_24px_rgba(255,133,25,0.35)] hover:brightness-110 transition"
                      style={{ backgroundImage: BRAND_GRADIENT }}
                    >
                      <span className="inline-flex items-center gap-2">
                        <Ticket size={20} />
                        Reserve my seat
                      </span>
                      <span className="text-xs font-medium text-white/85">
                        Free, in person{ev.seats ? ` · ${ev.seats} seats` : ""}
                      </span>
                    </button>
                  ) : (
                  <TrackedExternalLink
                    href={ev.eventbriteUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    trackingLabel={`event_${ev.slug}_eventbrite`}
                    className="flex flex-col items-center justify-center min-h-[64px] px-5 py-3 rounded-2xl font-heading font-bold text-white text-lg shadow-[0_0_24px_rgba(255,133,25,0.35)] hover:brightness-110 transition"
                    style={{ backgroundImage: BRAND_GRADIENT }}
                  >
                    <span className="inline-flex items-center gap-2">
                      <Ticket size={20} />
                      Reserve my seat
                    </span>
                    <span className="text-xs font-medium text-white/85">
                      Free, in person{ev.seats ? ` · ${ev.seats} seats` : ""}
                    </span>
                  </TrackedExternalLink>
                  )}
                  {ev.livestream && (
                    <button
                      type="button"
                      onClick={() => goToForm("livestream")}
                      className="flex flex-col items-center justify-center min-h-[64px] px-5 py-3 rounded-2xl font-heading font-bold text-lg border-2 border-primary/60 bg-white/5 hover:border-primary hover:bg-primary/10 transition"
                    >
                      <span className="inline-flex items-center gap-2">
                        <Radio size={20} className="text-primary" />
                        Watch the livestream
                      </span>
                      <span className="text-xs font-medium text-muted-foreground">Free, from anywhere</span>
                    </button>
                  )}
                </div>
                {!ownSeats && (
                  <button
                    type="button"
                    onClick={() => goToForm("in_person")}
                    className="mt-2 w-full text-center text-sm text-primary font-semibold underline underline-offset-4 min-h-[44px]"
                  >
                    In person? Get the free kit + reminders
                  </button>
                )}
              </div>
            )}

            {/* ── Everything else, folded into dropdowns ── */}
            <Accordion type="multiple" className="rounded-2xl border border-white/10 bg-card/50 backdrop-blur-sm px-5 mb-12">
              {!posterHero && (
                <AccordionItem value="leave-with" className="border-white/10">
                  <AccordionTrigger className={TRIGGER}>What you'll leave with</AccordionTrigger>
                  <Panel className="text-base">
                    <ul className="space-y-2.5">
                      {ev.bullets.map((b) => (
                        <li key={b} className="flex items-start gap-3 text-foreground/85 leading-relaxed">
                          <CheckCircle2 size={18} className="text-primary mt-1 shrink-0" />
                          <span className="min-w-0">{b}</span>
                        </li>
                      ))}
                    </ul>
                  </Panel>
                </AccordionItem>
              )}

              {ev.audience && ev.audience.length > 0 && (
                <AccordionItem value="who-for" className="border-white/10">
                  <AccordionTrigger className={TRIGGER}>Who it's for</AccordionTrigger>
                  <Panel className="text-base">
                    <ul className="space-y-2 text-foreground/85 leading-relaxed">
                      {ev.audience.map((a) => (
                        <li key={a}>{a}</li>
                      ))}
                    </ul>
                  </Panel>
                </AccordionItem>
              )}

              <AccordionItem value="where" className="border-white/10">
                <AccordionTrigger className={TRIGGER}>Where + parking</AccordionTrigger>
                <Panel className="text-base text-foreground/85 leading-relaxed space-y-2">
                  <p>
                    <strong className="text-foreground">{ev.venue}</strong>
                    <br />
                    {ev.address}
                  </p>
                  {ev.parking && <p className="text-muted-foreground">{ev.parking}</p>}
                  <TrackedExternalLink
                    href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${ev.venue}, ${ev.address}`)}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    trackingLabel={`event_${ev.slug}_maps`}
                    className="inline-flex items-center gap-1.5 text-primary font-semibold underline underline-offset-4 min-h-[44px]"
                  >
                    Open in Google Maps
                    <ExternalLink size={14} />
                  </TrackedExternalLink>
                </Panel>
              </AccordionItem>

              {ev.livestream && (
                <AccordionItem value="livestream" className="border-white/10">
                  <AccordionTrigger className={TRIGGER}>Can't make it in person?</AccordionTrigger>
                  <Panel className="text-base text-foreground/85 leading-relaxed">
                    <p className="mb-2">
                      Watch it live from anywhere, free. Put your name and email in the form below and we'll email you
                      the link right away.
                    </p>
                    {!past && (
                      <button
                        type="button"
                        onClick={() => goToForm("livestream")}
                        className="inline-flex items-center gap-1.5 text-primary font-semibold underline underline-offset-4 min-h-[44px]"
                      >
                        Get the livestream link
                        <ArrowRight size={16} />
                      </button>
                    )}
                  </Panel>
                </AccordionItem>
              )}

              <AccordionItem value="host" className="border-b-0">
                <AccordionTrigger className={TRIGGER}>Who's running it</AccordionTrigger>
                <Panel className="text-base">
                  <div className="flex items-start gap-4">
                    {ev.image && (
                      <img
                        src={ev.image}
                        alt="Adam Saltarelli"
                        width={64}
                        height={64}
                        className="w-16 h-16 rounded-full object-cover border border-primary/30 shrink-0"
                        loading="lazy"
                      />
                    )}
                    <p className="min-w-0 text-foreground/85 leading-relaxed">
                      <strong className="text-foreground">Adam Saltarelli</strong>, founder of Saltarelli Web Studio. He
                      builds websites and AI systems for Niagara businesses and runs his own business on the tools he'll
                      show you.{" "}
                      <TrackedLink to="/about" trackingLabel={`event_${ev.slug}_about`} className="text-primary underline underline-offset-4">
                        More about Adam
                      </TrackedLink>
                    </p>
                  </div>
                </Panel>
              </AccordionItem>
            </Accordion>

            {/* ── Signup form ── */}
            {!past && (
              <section id="signup" className="scroll-mt-28">
                <SignupForm ev={ev} mode={mode} setMode={setMode} />
              </section>
            )}
          </div>
          )}
        </main>

        <Footer />
      </div>
    </>
  );
};

export default EventDetail;
