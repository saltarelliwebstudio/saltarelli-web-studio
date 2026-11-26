import React, { useState } from "react";
import { Gift, CheckCircle2, UserPlus, PhoneCall, BadgeDollarSign } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Starfield } from "@/components/Starfield";
import { Header } from "@/components/Header";
import { Footer } from "@/components/Footer";
import { SEO } from "@/components/SEO";
import { businessSchema } from "@/lib/schema";
import { trackFormLead } from "@/lib/analytics";
import { supabase } from "@/integrations/supabase/client";
import { readUtm } from "@/lib/signup";

// Referral page (Adam 2026-11-03; reward changed 2026-11-25 to $250 cash for
// everyone, 1 free month per signed referral for monthly clients). Submissions go through the same qualify-submit
// pipeline as the homepage form: stored + Telegram/email to Adam ONLY. Nothing is
// ever sent to the person being referred, so no consent issue for the third party.
// The submitter is the REFERRER (name/email/phone); the referred business rides in
// `message`.
const inputClass =
  "w-full rounded-xl bg-white/5 border border-white/15 px-4 py-3 text-foreground placeholder:text-muted-foreground focus:border-primary/60 focus:outline-none transition-colors";

const steps = [
  { icon: UserPlus, title: "Introduce us", body: "Fill in the form below, or text Adam their name and number." },
  { icon: PhoneCall, title: "We take it from there", body: "Adam reaches out, books the call and does the work." },
  { icon: BadgeDollarSign, title: "They sign, you get $250", body: "We pay you once they've been with us for 60 days." },
];

const Refer = () => {
  const [form, setForm] = useState({
    name: "",
    email: "",
    phone: "",
    ownerName: "",
    ownerBusiness: "",
    ownerPhone: "",
    notes: "",
  });
  const [status, setStatus] = useState<"idle" | "submitting" | "success" | "error">("idle");
  const [errorMsg, setErrorMsg] = useState("");

  const update =
    (field: keyof typeof form) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) =>
      setForm((f) => ({ ...f, [field]: e.target.value }));

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.name.trim() || !form.email.trim()) {
      setErrorMsg("Please add your name and email so we know who to thank.");
      setStatus("error");
      return;
    }
    if (!form.ownerName.trim() || form.ownerPhone.replace(/\D/g, "").length < 10) {
      setErrorMsg("Please add the business owner's name and a phone number.");
      setStatus("error");
      return;
    }
    setStatus("submitting");
    setErrorMsg("");
    try {
      const message =
        `REFERRAL (form at /refer)\n` +
        `Referred: ${form.ownerName.trim()}` +
        (form.ownerBusiness.trim() ? `, ${form.ownerBusiness.trim()}` : "") +
        `, ${form.ownerPhone.trim()}\n` +
        (form.notes.trim() ? `Notes: ${form.notes.trim()}\n` : "") +
        `Referred by: ${form.name.trim()}${form.phone.trim() ? `, ${form.phone.trim()}` : ""}`;
      const { data, error } = await supabase.functions.invoke("qualify-submit", {
        body: {
          name: form.name,
          email: form.email,
          phone: form.phone,
          website: form.ownerBusiness,
          message,
          utm: readUtm(),
        },
      });
      const payload = data as { error?: string } | null;
      if (error || payload?.error) throw new Error(payload?.error || error?.message || "Something went wrong.");
      trackFormLead("refer_form");
      setStatus("success");
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Something went wrong. Please try again.");
      setStatus("error");
    }
  };

  return (
    <>
      <SEO
        canonical="/refer"
        title="Refer a Business | Saltarelli Web Studio"
        description="Know a business owner who needs more booked jobs from Google? Introduce them to Saltarelli Web Studio. If they sign up, you get $250 cash."
        schema={[businessSchema]}
      />
      <div className="min-h-screen bg-background text-foreground relative flex flex-col overflow-x-hidden">
        <Starfield />
        <div className="fixed inset-0 bg-mesh pointer-events-none z-0" />
        <Header />

        <main className="relative z-10 flex-1 px-4 md:px-6 pt-32 pb-20">
          <div className="container mx-auto max-w-3xl">
            <div className="flex items-center gap-3 mb-4">
              <span className="w-11 h-11 rounded-xl bg-primary/15 border border-primary/30 flex items-center justify-center">
                <Gift className="w-5 h-5 text-primary" />
              </span>
              <span className="text-sm font-semibold uppercase tracking-wide text-primary">Referral program</span>
            </div>
            <h1 className="font-heading text-4xl md:text-5xl font-bold leading-tight mb-4 text-balance">
              Know a business owner? <span className="text-primary glow-text">Get $250 for the intro.</span>
            </h1>
            <p className="text-lg text-foreground/75 leading-relaxed mb-10">
              Send them our way. If they sign up, you get $250 cash. Simple as that.
            </p>

            <div className="grid gap-4 md:grid-cols-3 mb-10">
              {steps.map((s, i) => (
                <div key={s.title} className="glass-strong rounded-2xl border border-white/10 p-5">
                  <div className="flex items-center gap-3 mb-3">
                    <span className="w-9 h-9 rounded-full bg-primary text-primary-foreground font-heading font-bold flex items-center justify-center">
                      {i + 1}
                    </span>
                    <s.icon className="w-5 h-5 text-primary" />
                  </div>
                  <h2 className="font-heading text-lg font-semibold mb-1">{s.title}</h2>
                  <p className="text-sm text-muted-foreground leading-relaxed">{s.body}</p>
                </div>
              ))}
            </div>

            <div className="rounded-2xl border-2 border-primary/60 bg-primary/5 p-6 mb-12">
              <h2 className="font-heading text-xl font-bold text-primary mb-3">What you get</h2>
              <ul className="space-y-2 text-foreground/90 leading-relaxed">
                <li>
                  <strong>Everyone:</strong> $250 cash when someone you refer signs up.
                </li>
                <li>
                  <strong>Our monthly clients:</strong> 1 month free for every client you refer.
                </li>
                <li className="text-muted-foreground text-sm pt-1">
                  No limit. We pay once they've been with us for 60 days.
                </li>
              </ul>
            </div>

            {status === "success" ? (
              <div className="glass-strong rounded-2xl border border-primary/30 shadow-glow p-8 text-center">
                <CheckCircle2 className="w-10 h-10 text-primary mx-auto mb-4" />
                <h2 className="font-heading text-2xl font-bold mb-2">Thanks, {form.name.trim().split(" ")[0]}!</h2>
                <p className="text-muted-foreground">
                  Adam has the details and will reach out to {form.ownerName.trim().split(" ")[0]}. We'll keep you
                  posted on how it goes.
                </p>
              </div>
            ) : (
              <form
                onSubmit={handleSubmit}
                className="glass-strong rounded-2xl border border-primary/30 shadow-glow p-6 md:p-8 space-y-5"
              >
                <h2 className="font-heading text-2xl font-bold">Make an introduction</h2>

                <fieldset className="space-y-3">
                  <legend className="text-sm font-semibold text-foreground/80 mb-1">The business owner</legend>
                  <div className="grid sm:grid-cols-2 gap-4">
                    <label className="block">
                      <span className="sr-only">Owner's name</span>
                      <input id="ref-owner-name" type="text" placeholder="Their name *" value={form.ownerName} onChange={update("ownerName")} className={inputClass} />
                    </label>
                    <label className="block">
                      <span className="sr-only">Owner's phone</span>
                      <input id="ref-owner-phone" type="tel" placeholder="Their phone *" value={form.ownerPhone} onChange={update("ownerPhone")} className={inputClass} />
                    </label>
                  </div>
                  <label className="block">
                    <span className="sr-only">Their business</span>
                    <input id="ref-owner-business" type="text" placeholder="Their business (and what they do)" value={form.ownerBusiness} onChange={update("ownerBusiness")} className={inputClass} />
                  </label>
                  <label className="block">
                    <span className="sr-only">Anything we should know</span>
                    <textarea id="ref-notes" rows={3} placeholder="Anything we should know? (optional)" value={form.notes} onChange={update("notes")} className={inputClass} />
                  </label>
                </fieldset>

                <fieldset className="space-y-3">
                  <legend className="text-sm font-semibold text-foreground/80 mb-1">You</legend>
                  <div className="grid sm:grid-cols-2 gap-4">
                    <label className="block">
                      <span className="sr-only">Your name</span>
                      <input id="ref-name" type="text" placeholder="Your name *" value={form.name} onChange={update("name")} className={inputClass} autoComplete="name" />
                    </label>
                    <label className="block">
                      <span className="sr-only">Your email</span>
                      <input id="ref-email" type="email" placeholder="Your email *" value={form.email} onChange={update("email")} className={inputClass} autoComplete="email" />
                    </label>
                  </div>
                  <label className="block">
                    <span className="sr-only">Your phone</span>
                    <input id="ref-phone" type="tel" placeholder="Your phone" value={form.phone} onChange={update("phone")} className={inputClass} autoComplete="tel" />
                  </label>
                </fieldset>

                <p className="text-xs text-muted-foreground">
                  We only contact the person you refer about this introduction. Please let them know we'll be in touch.
                </p>

                {status === "error" && <p className="text-sm text-red-400">{errorMsg}</p>}

                <Button type="submit" size="lg" className="w-full" disabled={status === "submitting"}>
                  {status === "submitting" ? "Sending…" : "Send the introduction"}
                </Button>
              </form>
            )}

            <p className="text-center text-sm text-muted-foreground mt-8">
              Rather text? Send their name and number to Adam at{" "}
              <a href="sms:+12893029451" className="text-primary underline underline-offset-4">289-302-9451</a>.
            </p>
          </div>
        </main>

        <Footer />
      </div>
    </>
  );
};

export default Refer;
