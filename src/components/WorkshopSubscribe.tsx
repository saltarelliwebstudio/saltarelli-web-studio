import React, { useState } from "react";
import { BellRing, CheckCircle2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { TrackedLink } from "@/components/TrackedLink";
import { supabase } from "@/integrations/supabase/client";
import { trackFormLead } from "@/lib/analytics";
import { readUtm } from "@/lib/signup";

/**
 * Checkbox wording for the workshop list. Must match the Hub's copy once the
 * subscribe path exists there (the server stores its own consent text, so a
 * forged request can't change what a person agreed to).
 */
export const SUBSCRIBE_CONSENT_TEXT =
  "Yes, email me when a new Saltarelli Web Studio workshop is announced, plus tips. Unsubscribe anytime.";

const inputClass =
  "w-full rounded-xl bg-white/5 border border-white/15 px-4 py-3 text-foreground placeholder:text-muted-foreground focus:border-primary/60 focus:outline-none transition-colors";

/** Server error codes that mean "the Hub has no subscribe path yet". */
const NOT_SUPPORTED_YET = new Set(["unknown_event", "invalid_mode"]);

async function readError(error: unknown, data: unknown): Promise<{ code?: string; message?: string }> {
  const d = data as { error?: string; message?: string } | null;
  if (d?.error || d?.message) return { code: d.error, message: d.message };
  const ctx = (error as { context?: Response } | null)?.context;
  if (ctx && typeof ctx.json === "function") {
    try {
      const body = (await ctx.json()) as { error?: string; message?: string };
      return { code: body?.error, message: body?.message };
    } catch {
      // not JSON
    }
  }
  return {};
}

/** "Stay in the loop" list signup on /events: first name + email + consent. */
export const WorkshopSubscribe = () => {
  const [form, setForm] = useState({ firstName: "", email: "", hp: "" });
  const [consent, setConsent] = useState(false);
  const [status, setStatus] = useState<"idle" | "submitting" | "success" | "error">("idle");
  const [errorMsg, setErrorMsg] = useState("");

  const update = (field: keyof typeof form) => (e: React.ChangeEvent<HTMLInputElement>) =>
    setForm((f) => ({ ...f, [field]: e.target.value }));

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.firstName.trim() || !form.email.trim()) {
      setErrorMsg("Please add your first name and email.");
      setStatus("error");
      return;
    }
    if (!consent) {
      setErrorMsg("Please tick the box so we're allowed to email you.");
      setStatus("error");
      return;
    }
    setStatus("submitting");
    setErrorMsg("");
    try {
      // TODO(hub): event-signup has no "subscribe" path yet. Today it requires a
      // real event_slug and mode in_person|livestream, so this request is
      // refused with unknown_event and NOTHING is saved. The Hub function needs
      // a small branch: mode === "subscribe" -> skip the event lookup, upsert
      // email_subscribers (source "events:subscribe", consent_text =
      // SUBSCRIBE_CONSENT_TEXT), keep the honeypot + rate limits, no
      // event_signups row. Until then the UI shows the fallback below.
      const { data, error } = await supabase.functions.invoke("event-signup", {
        body: {
          mode: "subscribe",
          first_name: form.firstName.trim(),
          email: form.email.trim(),
          consent: true,
          company_website: form.hp,
          source: "saltarelliwebstudio.ca/events",
          utm: readUtm(),
        },
      });
      const payload = data as { ok?: boolean } | null;
      if (error || !payload?.ok) {
        const { code, message } = await readError(error, data);
        if (code && NOT_SUPPORTED_YET.has(code)) {
          throw new Error("Workshop alerts aren't switched on yet. Check back here soon, or grab a spot at the next session above.");
        }
        throw new Error(message || "Something went wrong. Please try again.");
      }
      trackFormLead("events_subscribe");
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
        <h2 className="font-heading text-2xl font-bold mb-2">You're on the list.</h2>
        <p className="text-muted-foreground">You'll get an email every time a new workshop is announced.</p>
      </div>
    );
  }

  return (
    <form
      onSubmit={handleSubmit}
      noValidate
      className="glass-strong rounded-2xl border border-primary/30 shadow-glow p-6 md:p-8 space-y-5"
      aria-labelledby="subscribe-heading"
    >
      <div className="flex items-start gap-3">
        <span className="w-11 h-11 shrink-0 rounded-xl bg-primary/15 border border-primary/30 flex items-center justify-center">
          <BellRing className="w-5 h-5 text-primary" />
        </span>
        <div>
          <h2 id="subscribe-heading" className="font-heading text-2xl font-bold leading-tight">
            Stay in the loop
          </h2>
          <p className="text-sm text-muted-foreground mt-1">Get notified about every workshop. Free.</p>
        </div>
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

      {/* Honeypot, same pattern as the event form: hidden from people, named so
          browser autofill never touches it. Sent to the API as company_website. */}
      <div aria-hidden="true" className="absolute -left-[9999px] top-auto w-px h-px overflow-hidden">
        <label htmlFor="hp_field_sub">Leave this empty zq</label>
        <input
          id="hp_field_sub"
          name="hp_field_sub"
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
          required
        />
        <span className="text-sm text-foreground/85 leading-relaxed">{SUBSCRIBE_CONSENT_TEXT}</span>
      </label>

      {status === "error" && (
        <p className="text-sm text-red-400" role="alert">
          {errorMsg}
        </p>
      )}

      <Button type="submit" size="lg" className="w-full min-h-[48px]" disabled={status === "submitting"}>
        {status === "submitting" ? "Adding you…" : "Notify me about workshops"}
      </Button>
      <p className="text-xs text-muted-foreground text-center">
        Saltarelli Web Studio, Niagara Region, Ontario. See our{" "}
        <TrackedLink to="/privacy" trackingLabel="events_subscribe_privacy" className="underline underline-offset-2">
          privacy policy
        </TrackedLink>
        .
      </p>
    </form>
  );
};
