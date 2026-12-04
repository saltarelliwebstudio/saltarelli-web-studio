import React, { useState } from "react";
import { CalendarDays, CalendarPlus, CheckCircle2, Download, Gift, MessageSquareText, Video } from "lucide-react";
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
 * What / when / one form (first name, email, phone) -> thank-you with
 * "Add to my calendar" (Google link + .ics for Apple/Outlook).
 *
 * Posts to the Hub's event-signup function as mode "livestream"; the Hub
 * resolves the slug from its `events` table, sends the branded confirmation
 * and requires the phone (online-only events) for the reminder texts.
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

const ThankYou = ({ ev, firstName }: { ev: SwsEvent; firstName: string }) => (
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
      <li className="flex items-start gap-3">
        <MessageSquareText size={18} className="text-primary mt-0.5 shrink-0" />
        <span>We'll text you a reminder the day before and 1 hour before.</span>
      </li>
      {ev.hook && (
        <li className="flex items-start gap-3">
          <Gift size={18} className="text-primary mt-0.5 shrink-0" />
          <span>{ev.hook}</span>
        </li>
      )}
    </ul>
  </div>
);

const SignupForm = ({ ev, onDone }: { ev: SwsEvent; onDone: (firstName: string) => void }) => {
  const [form, setForm] = useState({ firstName: "", email: "", phone: "", hp: "" });
  const [consent, setConsent] = useState(false);
  const [busy, setBusy] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");

  const update = (field: keyof typeof form) => (e: React.ChangeEvent<HTMLInputElement>) =>
    setForm((f) => ({ ...f, [field]: e.target.value }));

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.firstName.trim() || !form.email.trim() || !form.phone.trim()) {
      setErrorMsg("Please add your first name, email and phone.");
      return;
    }
    if (!phoneLooksOk(form.phone)) {
      setErrorMsg("Please check your phone number (10 digits).");
      return;
    }
    if (!consent) {
      setErrorMsg("Please tick the box so we can send you the link and reminders.");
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
          phone: form.phone.trim(),
          mode: "livestream",
          consent: true,
          company_website: form.hp,
          source: "saltarelliwebstudio.ca",
          utm: readUtm(),
        },
      });
      const payload = data as { ok?: boolean } | null;
      if (error || !payload?.ok) throw new Error(await errorMessage(error, data));
      trackFormLead("event_signup_online");
      onDone(form.firstName.trim());
      // Bring the thank-you card (with the calendar button) into view on phones.
      requestAnimationFrame(() => document.getElementById("signup")?.scrollIntoView({ behavior: "smooth", block: "start" }));
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Something went wrong. Please try again.");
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
        <span className="sr-only">Phone (for the reminder texts)</span>
        <input
          type="tel"
          placeholder="Phone (for the reminder texts)"
          value={form.phone}
          onChange={update("phone")}
          className={inputClass}
          autoComplete="tel"
          inputMode="tel"
          required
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
          required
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
  const [doneName, setDoneName] = useState<string | null>(null);

  return (
    <>
      <SEO
        canonical={eventPath(ev)}
        title={`${ev.title}: Free Webinar`}
        description={`${ev.series}. ${formatEventDay(ev, "short")}, ${formatEventTime(ev)} on Google Meet. ${ev.summary}`}
        type="article"
        schema={[businessSchema, eventSchema(ev, SITE_URL)]}
      />
      <div className="min-h-screen bg-background text-foreground relative flex flex-col overflow-x-hidden">
        <Starfield />
        <div className="fixed inset-0 bg-mesh pointer-events-none z-0" />
        <Header />

        <main className="relative z-10 flex-1 px-4 md:px-6 pt-28 md:pt-36 pb-20">
          <div className="container mx-auto max-w-xl">
            <span className="inline-flex items-center gap-2 bg-primary/10 border border-primary/30 rounded-full px-3.5 py-1 text-[11px] font-bold tracking-widest uppercase text-primary mb-4">
              <span className="w-1.5 h-1.5 rounded-full bg-primary animate-pulse" />
              {past ? "Past session" : "Free online webinar"}
            </span>
            <h1 className="font-heading text-[2rem] leading-[1.1] md:text-[2.75rem] font-bold tracking-tight mb-5 text-balance">
              {ev.title}
            </h1>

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

            {!past && (
              <section id="signup" className="scroll-mt-40 mb-8">
                {doneName !== null ? <ThankYou ev={ev} firstName={doneName} /> : <SignupForm ev={ev} onDone={setDoneName} />}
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

            <div className="rounded-2xl border border-white/10 bg-card/50 backdrop-blur-sm p-5 md:p-6">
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
