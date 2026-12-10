import React, { useEffect, useState } from "react";
import { CalendarDays, CalendarPlus, CheckCircle2, Download, Gift, MapPin, MessageSquareText, PhoneMissed, Star, Video } from "lucide-react";
import { Header } from "@/components/Header";
import { Footer } from "@/components/Footer";
import { SEO } from "@/components/SEO";
import { Button } from "@/components/ui/button";
import { TrackedExternalLink } from "@/components/TrackedExternalLink";
import { TrackedLink } from "@/components/TrackedLink";
import { trackButtonClick, trackFormLead } from "@/lib/analytics";
import { trackEvent } from "@/components/PageTracker";
import { supabase } from "@/integrations/supabase/client";
import { SITE_URL, businessSchema } from "@/lib/schema";
import { buildIcs, googleCalendarUrl } from "@/lib/calendar";
import {
  CONSENT_TEXT_ONLINE,
  eventPath,
  eventSchema,
  formatEventDay,
  formatEventTime,
  isPast,
  type SwsEvent,
} from "@/lib/events";
import { errorMessage, readUtm } from "@/lib/signup";

/**
 * Online-only event page (Google Meet webinar). Adam 12/4: "as simple as possible".
 * What / when / one form (first name, email, optional phone) -> thank-you
 * with "Add to my calendar" (Google link + .ics for Apple/Outlook).
 *
 * Posts to the Hub's event-signup function as mode "livestream"; the Hub
 * resolves the slug from its `events` table and sends the confirmation with
 * the Meet link. Adam 12/10: only name + email are required. Phone is
 * optional (given = they asked for the text reminder). The tips checkbox is
 * optional: unticked still gets the confirmation + Meet link (transactional),
 * just no marketing.
 */

const BRAND_GRADIENT = "linear-gradient(90deg, #FF8519, #AE3AEC)";
const inputClass =
  "w-full rounded-xl bg-white/5 border border-white/15 px-4 py-3.5 text-base text-foreground placeholder:text-muted-foreground focus:border-primary/60 focus:outline-none transition-colors";

/** Loose client check; the Hub normalises to E.164 and has the final say. */
const phoneLooksOk = (v: string) => {
  const d = v.replace(/\D/g, "");
  return d.length === 10 || (d.length === 11 && d.startsWith("1"));
};

const downloadIcs = (ev: SwsEvent) => {
  const blob = new Blob([buildIcs(ev)], { type: "text/calendar;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `${ev.slug}.ics`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
};


/**
 * Page background. Not the shared fixed <Starfield/>: that layer is one
 * viewport tall, so on phones its blue/purple bottom edge sat as a hard line
 * halfway behind the signup form (Adam 12/4). This one scrolls with the page,
 * covers the whole hero + form and fades smoothly into the dark background.
 */
const HeroBackdrop = () => {
  const [stars, setStars] = useState<{ x: number; y: number; s: number; d: number; delay: number }[]>([]);
  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    setStars(
      Array.from({ length: 70 }, () => ({
        x: Math.random() * 100,
        y: Math.random() * 100,
        s: Math.random() * 2 + 0.5,
        d: Math.random() * 3 + 2,
        delay: Math.random() * 3,
      })),
    );
  }, []);
  return (
    <div aria-hidden="true" className="absolute inset-x-0 top-0 h-[1900px] lg:h-[1300px] overflow-hidden pointer-events-none z-0">
      <div
        className="absolute inset-0"
        style={{
          background:
            "radial-gradient(ellipse 80% 45% at 50% 0%, hsl(var(--electric-violet) / 0.35), transparent 70%)," +
            "linear-gradient(180deg, hsl(var(--deep-space)) 0%, hsl(var(--cosmic-purple)) 30%, hsl(var(--cosmic-purple) / 0.7) 55%, hsl(var(--background)) 100%)",
        }}
      />
      <div className="absolute inset-0 bg-mesh" />
      {stars.map((st, i) => (
        <div
          key={i}
          className="star"
          style={{
            left: `${st.x}%`,
            top: `${st.y * 0.7}%`,
            width: `${st.s}px`,
            height: `${st.s}px`,
            "--duration": `${st.d}s`,
            "--delay": `${st.delay}s`,
          } as React.CSSProperties}
        />
      ))}
    </div>
  );
};

/**
 * Hero graphic. If the event has a `poster` image it shows that; otherwise a
 * branded block (space navy + #FF8519 -> #AE3AEC) with the date and the 3 fixes.
 * To swap in Adam's poster: see `poster` on the event in src/lib/events.ts.
 */
const HeroGraphic = ({ ev }: { ev: SwsEvent }) => {
  if (ev.poster) {
    return (
      <div className="rounded-2xl p-[2px] shadow-[0_0_40px_rgba(174,58,236,0.35)]" style={{ backgroundImage: BRAND_GRADIENT }}>
        <picture>
          <source srcSet={ev.poster.replace(/\.jpe?g$/i, ".webp")} type="image/webp" />
          <img
            src={ev.poster}
            alt={`${ev.title}. ${formatEventDay(ev, "short")}, ${formatEventTime(ev)}.`}
            width={1600}
            height={900}
            className="block w-full h-auto rounded-[14px] aspect-video object-cover"
            loading="eager"
          />
        </picture>
      </div>
    );
  }
  const icons = [
    { Icon: MapPin, label: "Show up on the map" },
    { Icon: Star, label: "5-star reviews" },
    { Icon: PhoneMissed, label: "No missed jobs" },
  ];
  return (
    <div className="rounded-2xl p-[2px] shadow-[0_0_40px_rgba(174,58,236,0.35)]" style={{ backgroundImage: BRAND_GRADIENT }}>
      <div
        className="relative overflow-hidden rounded-[14px] aspect-[16/9] p-5 md:p-7 flex flex-col justify-between"
        style={{ background: "radial-gradient(ellipse at 85% 15%, rgba(174,58,236,0.45), transparent 55%), radial-gradient(ellipse at 10% 100%, rgba(255,133,25,0.35), transparent 55%), #0b0a1f" }}
      >
        <div className="flex items-start justify-between gap-3">
          <img src="/sws-logo.png" alt="" className="h-9 w-9 md:h-11 md:w-11 rounded-full" />
          <span className="rounded-full px-3 py-1 text-[10px] md:text-xs font-bold tracking-widest uppercase text-white" style={{ backgroundImage: BRAND_GRADIENT }}>
            Free webinar
          </span>
        </div>
        <div>
          <p className="font-heading font-extrabold leading-none text-3xl min-[400px]:text-4xl md:text-5xl bg-clip-text text-transparent" style={{ backgroundImage: BRAND_GRADIENT }}>
            {formatEventDay(ev, "short")}
          </p>
          <p className="mt-1 text-xs md:text-sm text-white/80 font-semibold">{formatEventTime(ev)} · Google Meet</p>
        </div>
        <div className="grid grid-cols-3 gap-2 md:gap-3">
          {icons.map(({ Icon, label }) => (
            <div key={label} className="rounded-xl bg-white/[0.06] border border-white/10 px-2 py-2 md:py-3 text-center">
              <Icon className="mx-auto mb-1 h-4 w-4 md:h-5 md:w-5 text-[#FF8519]" />
              <span className="block text-[10px] md:text-xs leading-tight text-white/85">{label}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

const AddToCalendar = ({ ev }: { ev: SwsEvent }) => (
  <div className="space-y-3">
    <TrackedExternalLink
      href={googleCalendarUrl(ev)}
      target="_blank"
      rel="noopener noreferrer"
      trackingLabel={`event_${ev.slug}_add_google_calendar`}
      className="flex items-center justify-center gap-2 w-full min-h-[56px] px-5 rounded-2xl font-heading font-bold text-white text-lg shadow-[0_0_24px_rgba(255,133,25,0.35)] hover:brightness-110 transition"
      style={{ backgroundImage: BRAND_GRADIENT }}
    >
      <CalendarPlus size={20} />
      Add to my calendar
    </TrackedExternalLink>
    <button
      type="button"
      onClick={() => {
        trackButtonClick(`event_${ev.slug}_add_ics`, "Apple / Outlook calendar", `${ev.slug}.ics`);
        downloadIcs(ev);
      }}
      className="flex items-center justify-center gap-2 w-full min-h-[48px] px-5 rounded-2xl font-heading font-semibold border-2 border-primary/50 bg-white/5 hover:border-primary hover:bg-primary/10 transition"
    >
      <Download size={18} className="text-primary" />
      Apple / Outlook (.ics)
    </button>
  </div>
);

const ThankYou = ({ ev, firstName, texted }: { ev: SwsEvent; firstName: string; texted: boolean }) => (
  <div className="glass-strong rounded-2xl border border-primary/30 shadow-glow p-6 md:p-8" role="status">
    <div className="text-center mb-6">
      <CheckCircle2 className="w-11 h-11 text-primary mx-auto mb-3" />
      <h2 className="font-heading text-2xl md:text-3xl font-bold mb-2">
        You're in{firstName ? `, ${firstName}` : ""}.
      </h2>
      <p className="text-foreground/85">
        {formatEventDay(ev)}
        <span className="block text-muted-foreground text-sm">{formatEventTime(ev)} · on Google Meet</span>
      </p>
    </div>
    <AddToCalendar ev={ev} />
    <ul className="mt-6 space-y-3 text-sm md:text-base text-foreground/85">
      <li className="flex items-start gap-3">
        <Video size={18} className="text-primary mt-0.5 shrink-0" />
        <span>Your confirmation email with the Google Meet link is on its way. (Check Promotions if you don't see it.)</span>
      </li>
      {texted && (
        <li className="flex items-start gap-3">
          <MessageSquareText size={18} className="text-primary mt-0.5 shrink-0" />
          <span>We'll text you a reminder the day before and 1 hour before.</span>
        </li>
      )}
      {ev.hook && (
        <li className="flex items-start gap-3">
          <Gift size={18} className="text-primary mt-0.5 shrink-0" />
          <span>{ev.hook}</span>
        </li>
      )}
    </ul>
  </div>
);

const SignupForm = ({ ev, onDone }: { ev: SwsEvent; onDone: (r: { firstName: string; texted: boolean }) => void }) => {
  const [form, setForm] = useState({ firstName: "", email: "", phone: "", hp: "" });
  const [consent, setConsent] = useState(false);
  const [busy, setBusy] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");

  const update = (field: keyof typeof form) => (e: React.ChangeEvent<HTMLInputElement>) =>
    setForm((f) => ({ ...f, [field]: e.target.value }));

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    // Every block is logged (site_events "event_form_error") so a form that
    // stops people is visible in the data instead of looking like no interest.
    const block = (reason: string, msg: string) => {
      setErrorMsg(msg);
      trackEvent("event_form_error", { slug: ev.slug, reason });
    };
    if (!form.firstName.trim() || !form.email.trim()) {
      block("missing_name_or_email", "Please add your first name and email.");
      return;
    }
    const phone = form.phone.trim();
    if (phone && !phoneLooksOk(phone)) {
      block("bad_phone", "Please check your phone number (10 digits), or leave it blank.");
      return;
    }
    setBusy(true);
    setErrorMsg("");
    try {
      const { data, error } = await supabase.functions.invoke("event-signup", {
        body: {
          event_slug: ev.slug,
          first_name: form.firstName.trim(),
          email: form.email.trim(),
          phone,
          mode: "livestream",
          consent,
          company_website: form.hp,
          source: "saltarelliwebstudio.ca",
          utm: readUtm(),
        },
      });
      const payload = data as { ok?: boolean } | null;
      if (error || !payload?.ok) throw new Error(await errorMessage(error, data));
      trackFormLead("event_signup_online");
      onDone({ firstName: form.firstName.trim(), texted: Boolean(phone) });
      // Bring the thank-you card (with the calendar button) into view on phones.
      requestAnimationFrame(() => document.getElementById("signup")?.scrollIntoView({ behavior: "smooth", block: "start" }));
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Something went wrong. Please try again.";
      block("server", msg);
    } finally {
      setBusy(false);
    }
  };

  return (
    <form
      onSubmit={handleSubmit}
      noValidate
      className="glass-strong rounded-2xl border border-primary/30 shadow-glow p-6 md:p-8 space-y-4"
      aria-labelledby="signup-heading"
    >
      <div>
        <h2 id="signup-heading" className="font-heading text-2xl font-bold">
          Save my free spot
        </h2>
        <p className="text-sm text-muted-foreground mt-1">We'll email you the Google Meet link right away.</p>
      </div>

      <label className="block">
        <span className="sr-only">First name</span>
        <input
          type="text"
          placeholder="First name"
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
          placeholder="Email"
          value={form.email}
          onChange={update("email")}
          className={inputClass}
          autoComplete="email"
          inputMode="email"
          required
          maxLength={254}
        />
      </label>
      <label className="block">
        {/* Visible caption: the full wording doesn't fit in a 390px placeholder. */}
        <span className="block text-xs text-muted-foreground mb-1.5 ml-1">Phone (optional, for a text reminder)</span>
        <input
          type="tel"
          placeholder="Phone"
          value={form.phone}
          onChange={update("phone")}
          className={inputClass}
          autoComplete="tel"
          inputMode="tel"
          maxLength={20}
        />
      </label>

      {/* Honeypot (same as EventDetail): hidden from people, sent as company_website. */}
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
          className="mt-0.5 h-5 w-5 shrink-0 rounded accent-[#FF8519] cursor-pointer"
        />
        <span className="text-xs md:text-sm text-foreground/80 leading-snug">{CONSENT_TEXT_ONLINE}</span>
      </label>

      {errorMsg && (
        <p className="text-sm text-red-400" role="alert">
          {errorMsg}
        </p>
      )}

      <Button type="submit" size="lg" className="w-full min-h-[52px] text-base" disabled={busy}>
        {busy ? "Saving your spot…" : "Save my free spot"}
      </Button>
      <p className="text-xs text-muted-foreground text-center">
        Free. Saltarelli Web Studio, Niagara Region, Ontario.{" "}
        <TrackedLink to="/privacy" trackingLabel="event_form_privacy" className="underline underline-offset-2">
          Privacy
        </TrackedLink>
      </p>
    </form>
  );
};

const OnlineEventPage = ({ ev }: { ev: SwsEvent }) => {
  const past = isPast(ev);
  const [done, setDone] = useState<{ firstName: string; texted: boolean } | null>(null);
  const doneName = done?.firstName ?? null;

  return (
    <>
      <SEO
        canonical={eventPath(ev)}
        title={`${ev.title}: Free Webinar`}
        description={`${ev.series}. ${formatEventDay(ev, "short")}, ${formatEventTime(ev)} on Google Meet. ${ev.summary}`}
        type="article"
        image={ev.poster ? `${SITE_URL}${ev.poster}` : undefined}
        schema={[businessSchema, eventSchema(ev, SITE_URL)]}
      />
      <div className="min-h-screen bg-background text-foreground relative flex flex-col overflow-x-hidden">
        <HeroBackdrop />
        <Header />

        <main className="relative z-10 flex-1 px-4 md:px-6 pt-28 md:pt-36 pb-20">
          <div className="container mx-auto max-w-xl lg:max-w-6xl lg:grid lg:grid-cols-[1.1fr_1fr] lg:gap-12 lg:items-start">
            <div>
              <span className="inline-flex items-center gap-2 bg-primary/10 border border-primary/30 rounded-full px-3.5 py-1 text-[11px] font-bold tracking-widest uppercase text-primary mb-4">
                <span className="w-1.5 h-1.5 rounded-full bg-primary animate-pulse" />
                {past ? "Past session" : "Free online webinar"}
              </span>
              <h1 className="font-heading text-[2rem] leading-[1.1] md:text-[2.75rem] font-bold tracking-tight mb-5 text-balance">
                {ev.title}
              </h1>

              {/* Phones (96% of ad traffic) land with the form below the fold: one big CTA up top. */}
              {!past && doneName === null && (
                <a
                  href="#signup"
                  onClick={() => trackButtonClick(`event_${ev.slug}_mobile_top_cta`, "Save my free spot", "#signup")}
                  className="lg:hidden flex items-center justify-center w-full rounded-xl bg-primary text-primary-foreground font-bold text-lg py-4 mb-6 shadow-lg shadow-primary/30"
                >
                  Save my free spot ↓
                </a>
              )}

              <div className="mb-6">
                <HeroGraphic ev={ev} />
              </div>

              <ul className="space-y-2 text-foreground/90 text-base mb-6">
                <li className="flex items-start gap-3">
                  <CalendarDays size={19} className="text-primary mt-0.5 shrink-0" />
                  <span className="min-w-0">
                    {formatEventDay(ev)}
                    <span className="block text-muted-foreground text-sm">{formatEventTime(ev)}</span>
                  </span>
                </li>
                <li className="flex items-start gap-3">
                  <Video size={19} className="text-primary mt-0.5 shrink-0" />
                  <span className="min-w-0">
                    Free, on Google Meet
                    <span className="block text-muted-foreground text-sm">Opens in your browser, nothing to download</span>
                  </span>
                </li>
              </ul>
            </div>

            <div className="lg:sticky lg:top-32">
              {!past && (
                <section id="signup" className="scroll-mt-40 mb-8">
                  {done !== null ? <ThankYou ev={ev} firstName={done.firstName} texted={done.texted} /> : <SignupForm ev={ev} onDone={setDone} />}
                </section>
              )}

              {past && (
                <div className="glass-strong rounded-2xl border border-white/10 p-8 text-center mb-8">
                  <h2 className="font-heading text-2xl font-bold mb-2">This session has wrapped.</h2>
                  <TrackedLink to="/events" trackingLabel={`event_${ev.slug}_past_to_events`} className="text-primary font-semibold underline underline-offset-4">
                    See upcoming events
                  </TrackedLink>
                </div>
              )}
            </div>

            <div className="lg:col-span-2 lg:max-w-3xl lg:mx-auto lg:w-full rounded-2xl border border-white/10 bg-card/60 backdrop-blur-sm p-5 md:p-6">
              <h2 className="font-heading text-lg font-bold mb-3">The 3 fixes</h2>
              <ul className="space-y-2.5 mb-5">
                {ev.bullets.map((b) => (
                  <li key={b} className="flex items-start gap-3 text-foreground/85 leading-relaxed">
                    <CheckCircle2 size={18} className="text-primary mt-1 shrink-0" />
                    <span className="min-w-0">{b}</span>
                  </li>
                ))}
              </ul>
              {ev.hook && (
                <p className="flex items-start gap-3 rounded-xl bg-primary/10 border border-primary/30 p-4 text-sm md:text-base text-foreground/90">
                  <Gift size={18} className="text-primary mt-0.5 shrink-0" />
                  <span>{ev.hook}</span>
                </p>
              )}
              {ev.audience && (
                <p className="mt-5 text-sm text-muted-foreground leading-relaxed">{ev.audience.join(" ")}</p>
              )}
            </div>
          </div>
        </main>

        <Footer />
      </div>
    </>
  );
};

export default OnlineEventPage;
