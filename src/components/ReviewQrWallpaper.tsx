import React, { useEffect, useMemo, useRef, useState } from "react";
import { CheckCircle2, Download, HelpCircle, ImagePlus, Share2, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { TrackedLink } from "@/components/TrackedLink";
import { trackEvent } from "@/components/PageTracker";
import { SUBSCRIBE_CONSENT_TEXT } from "@/components/WorkshopSubscribe";
import { supabase } from "@/integrations/supabase/client";
import { trackFormLead } from "@/lib/analytics";
import { readUtm } from "@/lib/signup";
import { EMAIL_RE, PHONE_CONSENT_LINE, giftConsentLine, submitGiftLead } from "@/lib/giftLead";
import {
  DEFAULT_BRAND_COLOR,
  canvasToPng,
  drawWallpaper,
  slugify,
  validateReviewUrl,
} from "@/lib/reviewQr";

/** Working name, TBD (Adam's funnel doc). Change it here and nowhere else. */
export const QR_GIFT_NAME = "The Five-Star Lock Screen";

/** email_subscribers source for the OPTIONAL list opt-in on this gift.
 *  Contact capture (Adam, 11/26): first name + email are required for the
 *  download and go to qualify-submit as source "lock-screen" (src/lib/giftLead.ts).
 *  CASL: that is a one-to-one follow-up about the gift, said plainly on the form.
 *  The workshop list is separate: only the unticked-by-default checkbox (the
 *  workshop SUBSCRIBE_CONSENT_TEXT, word for word) calls the Hub subscribe path.
 *  TODO(hub): confirm event-signup stores source="qr-wallpaper" on the row. */
export const QR_SUBSCRIBE_SOURCE = "qr-wallpaper";

const inputClass =
  "w-full rounded-xl bg-white/5 border border-white/15 px-4 py-3 text-foreground placeholder:text-muted-foreground focus:border-primary/60 focus:outline-none transition-colors";

const MAX_LOGO_BYTES = 5 * 1024 * 1024;
/** Never hold the download hostage to the Hub. */
const SUBSCRIBE_TIMEOUT_MS = 6000;

/** Desktop / Android save. iOS Safari puts this in Files and in-app browsers
 *  (Instagram, Facebook) often ignore it, so the done state also shows the image
 *  inline for press-and-hold "Add to Photos", plus a Share button. */
function triggerDownload(url: string, filename: string) {
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
}

/**
 * Free gift: a lock-screen wallpaper with the owner's Google review QR. Live
 * canvas preview; free download for a first name + email (phone optional), saved
 * as a "lock-screen" lead. Separately, the Hub event-signup "subscribe" path
 * (same as WorkshopSubscribe) only runs when the owner ticks the list opt-in box.
 *
 * TODO(hub): the emailed copy of the wallpaper is not built. The Hub's subscribe
 * mode sends its normal list confirmation; a "here's your wallpaper" email needs
 * a Hub change.
 */
export const ReviewQrWallpaper = ({ source }: { source: string | null }) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const startedRef = useRef(false);
  const [business, setBusiness] = useState("");
  const [link, setLink] = useState("");
  const [linkTouched, setLinkTouched] = useState(false);
  const [color, setColor] = useState(DEFAULT_BRAND_COLOR);
  const [logo, setLogo] = useState<HTMLImageElement | null>(null);
  const [logoName, setLogoName] = useState("");
  const [logoError, setLogoError] = useState("");
  const [showHelp, setShowHelp] = useState(false);

  const [form, setForm] = useState({ firstName: "", email: "", phone: "", hp: "" });
  const [consent, setConsent] = useState(false);
  const [status, setStatus] = useState<"idle" | "submitting" | "done">("idle");
  const [formError, setFormError] = useState("");
  const [result, setResult] = useState<{ url: string; file: File } | null>(null);
  const logoReq = useRef(0);

  // Free the previous PNG whenever a new one replaces it, and on unmount.
  useEffect(() => () => {
    if (result) URL.revokeObjectURL(result.url);
  }, [result]);

  const check = useMemo(() => validateReviewUrl(link), [link]);
  const reviewUrl = check.ok ? check.url : "";
  const ready = check.ok && business.trim().length > 0;

  const markStarted = () => {
    if (startedRef.current) return;
    startedRef.current = true;
    trackEvent("qr_start", { source });
  };

  // Live preview. Until a valid link is in, the preview encodes a sample link so
  // the owner can see the layout; download stays locked.
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    try {
      drawWallpaper(canvas, {
        businessName: business,
        reviewUrl: reviewUrl || "https://g.page/r/your-review-link/review",
        brandColor: color,
        logo,
      });
    } catch (err) {
      console.error("QR preview failed:", err);
    }
  }, [business, reviewUrl, color, logo]);

  const onLogo = (e: React.ChangeEvent<HTMLInputElement>) => {
    markStarted();
    setLogoError("");
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    if (!/^image\/(png|jpe?g|webp|svg\+xml|gif)$/.test(file.type)) {
      setLogoError("Use a PNG, JPG, WEBP or SVG logo.");
      return;
    }
    if (file.size > MAX_LOGO_BYTES) {
      setLogoError("That file is over 5 MB. Try a smaller version of your logo.");
      return;
    }
    // Only the latest pick wins (two quick uploads, or Remove mid-load).
    const req = ++logoReq.current;
    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        if (req !== logoReq.current) return;
        setLogo(img);
        setLogoName(file.name);
      };
      img.onerror = () => req === logoReq.current && setLogoError("Couldn't read that image. Try a PNG or JPG.");
      img.src = String(reader.result);
    };
    reader.readAsDataURL(file);
  };

  const handleDownload = async (e: React.FormEvent) => {
    e.preventDefault();
    markStarted();
    if (!ready) {
      setLinkTouched(true);
      setFormError(!business.trim() ? "Add your business name first." : "Add a valid Google review link first.");
      return;
    }
    if (!form.firstName.trim() || !EMAIL_RE.test(form.email.trim())) {
      setFormError("Add your first name and email to get your wallpaper.");
      return;
    }
    const canvas = canvasRef.current;
    if (!canvas) return;
    setFormError("");
    setStatus("submitting");

    // Render the final file before the network call so it's ready the moment
    // the Hub answers (or times out).
    let png: File;
    try {
      drawWallpaper(canvas, { businessName: business, reviewUrl, brandColor: color, logo });
      png = new File([await canvasToPng(canvas)], `${slugify(business)}-review-wallpaper.png`, { type: "image/png" });
    } catch (err) {
      console.error("QR wallpaper render failed:", err);
      setFormError("Couldn't build the image. Try removing the logo, or try another browser.");
      setStatus("idle");
      return;
    }

    // Lead (always) and list opt-in (only when ticked) run side by side; each
    // waits a few seconds at most. A honeypot hit still downloads, saves nothing.
    if (!form.hp) {
      await Promise.all([
        submitGiftLead({
          gift: "lock-screen",
          firstName: form.firstName,
          email: form.email,
          phone: form.phone,
          business,
          details: `Review link: ${reviewUrl}`,
          listOptIn: consent,
        }),
        consent ? subscribe() : Promise.resolve(),
      ]);
    }

    const url = URL.createObjectURL(png);
    setResult({ url, file: png });
    triggerDownload(url, png.name);
    trackEvent("qr_download", { source, has_logo: Boolean(logo), opted_in: consent });
    setStatus("done");
  };

  // Hub subscribe, only ever called after the opt-in box was ticked.
  const subscribe = async () => {
    const invoke = supabase.functions.invoke("event-signup", {
      body: {
        mode: "subscribe",
        first_name: form.firstName.trim(),
        email: form.email.trim(),
        consent: true,
        company_website: form.hp,
        source: QR_SUBSCRIBE_SOURCE,
        utm: readUtm(),
      },
    });
    // Count the lead whenever the Hub confirms, even after the download went.
    invoke
      .then(({ data, error }) => {
        if (!error && (data as { ok?: boolean } | null)?.ok) trackFormLead("qr_wallpaper");
        else console.error("QR wallpaper subscribe failed:", error || data);
      })
      .catch((err) => console.error("QR wallpaper subscribe failed:", err));
    // The wallpaper is theirs either way: wait for the Hub at most a few seconds.
    let timer: ReturnType<typeof setTimeout> | undefined;
    await Promise.race([
      invoke.catch(() => undefined),
      new Promise((r) => {
        timer = setTimeout(r, SUBSCRIBE_TIMEOUT_MS);
      }),
    ]);
    clearTimeout(timer);
  };

  // After the first download: edits never re-subscribe.
  const downloadAgain = async () => {
    const canvas = canvasRef.current;
    if (!canvas || !ready) return;
    try {
      drawWallpaper(canvas, { businessName: business, reviewUrl, brandColor: color, logo });
      const png = new File([await canvasToPng(canvas)], `${slugify(business)}-review-wallpaper.png`, { type: "image/png" });
      const url = URL.createObjectURL(png);
      setResult({ url, file: png });
      triggerDownload(url, png.name);
      trackEvent("qr_download", { source, has_logo: Boolean(logo), repeat: true });
    } catch (err) {
      console.error("QR wallpaper render failed:", err);
    }
  };

  const canShare =
    typeof navigator !== "undefined" &&
    Boolean(result) &&
    typeof navigator.canShare === "function" &&
    navigator.canShare({ files: [result!.file] });

  const share = async () => {
    if (!result) return;
    try {
      await navigator.share({ files: [result.file], title: QR_GIFT_NAME });
      trackEvent("qr_share", { source });
    } catch {
      // cancelled
    }
  };

  const linkError = linkTouched && link.trim() && !check.ok ? (check as { error: string }).error : "";

  return (
    <div className="grid lg:grid-cols-[1fr_minmax(0,340px)] gap-8 items-start">
      {/* ── Inputs ── */}
      <form onSubmit={handleDownload} noValidate className="space-y-5" aria-label={`${QR_GIFT_NAME} builder`}>
        <label className="block">
          <span className="block text-sm font-semibold mb-2">Business name *</span>
          <input
            type="text"
            value={business}
            onChange={(e) => {
              markStarted();
              setBusiness(e.target.value);
            }}
            placeholder="e.g. Powell Electrical"
            className={inputClass}
            maxLength={60}
            autoComplete="organization"
            name="qr_business"
          />
        </label>

        <div>
          <label className="block">
            <span className="block text-sm font-semibold mb-2">Your Google review link *</span>
            <input
              type="url"
              inputMode="url"
              value={link}
              onChange={(e) => {
                markStarted();
                setLink(e.target.value);
              }}
              onBlur={() => setLinkTouched(true)}
              placeholder="https://g.page/r/.../review"
              className={`${inputClass} ${linkError ? "border-red-400/70" : ""} ${check.ok ? "border-emerald-400/60" : ""}`}
              aria-invalid={Boolean(linkError)}
              aria-describedby="qr-link-msg"
              name="qr_review_link"
              autoComplete="off"
            />
          </label>
          <div id="qr-link-msg" className="mt-2 text-sm min-h-[1.25rem]">
            {linkError && (
              <p className="text-red-400" role="alert">
                {linkError}
              </p>
            )}
            {check.ok && (
              <p className="text-emerald-400 inline-flex items-center gap-1.5">
                <CheckCircle2 className="w-4 h-4" /> Google review link looks good.
              </p>
            )}
          </div>
          <button
            type="button"
            onClick={() => setShowHelp((s) => !s)}
            className="mt-1 inline-flex items-center gap-1.5 text-sm text-primary hover:underline underline-offset-2"
            aria-expanded={showHelp}
            aria-controls="qr-link-help"
          >
            <HelpCircle className="w-4 h-4" /> Where do I find this?
          </button>
          {showHelp && (
            <ol id="qr-link-help" className="mt-3 space-y-3 rounded-xl bg-white/5 border border-white/10 p-4 text-sm text-foreground/85">
              <li className="flex gap-3">
                <span className="shrink-0 w-6 h-6 rounded-full bg-primary/20 text-primary font-bold flex items-center justify-center text-xs">1</span>
                <span>
                  On the phone or computer you manage your business with, search Google for your business name. Your
                  Business Profile panel shows up (you need to be signed in as the owner).
                </span>
              </li>
              <li className="flex gap-3">
                <span className="shrink-0 w-6 h-6 rounded-full bg-primary/20 text-primary font-bold flex items-center justify-center text-xs">2</span>
                <span>
                  Tap <strong>Read reviews</strong> (or <strong>Reviews</strong>), then <strong>Get more reviews</strong> /{" "}
                  <strong>Ask for reviews</strong>.
                </span>
              </li>
              <li className="flex gap-3">
                <span className="shrink-0 w-6 h-6 rounded-full bg-primary/20 text-primary font-bold flex items-center justify-center text-xs">3</span>
                <span>
                  Tap <strong>Copy link</strong> and paste it above. It starts with <code className="text-primary">g.page/r/</code>.
                </span>
              </li>
            </ol>
          )}
        </div>

        <div className="grid sm:grid-cols-[1fr_auto] gap-4 items-end">
          <div>
            <span className="block text-sm font-semibold mb-2">Logo (optional)</span>
            <div className="flex items-center gap-3">
              <label className="inline-flex items-center gap-2 cursor-pointer rounded-xl bg-white/5 border border-white/15 hover:border-primary/60 px-4 py-3 text-sm transition-colors">
                <ImagePlus className="w-4 h-4 text-primary" />
                {logoName ? "Change logo" : "Upload logo"}
                <input type="file" accept="image/png,image/jpeg,image/webp,image/svg+xml,image/gif" onChange={onLogo} className="sr-only" name="qr_logo" />
              </label>
              {logoName && (
                <button
                  type="button"
                  onClick={() => {
                    logoReq.current++;
                    setLogo(null);
                    setLogoName("");
                  }}
                  className="inline-flex items-center gap-1 text-xs text-muted-foreground hover:text-foreground truncate max-w-[12rem]"
                  aria-label="Remove logo"
                >
                  <X className="w-3.5 h-3.5 shrink-0" /> {logoName}
                </button>
              )}
            </div>
            {logoError && (
              <p className="mt-2 text-sm text-red-400" role="alert">
                {logoError}
              </p>
            )}
          </div>
          <label className="block">
            <span className="block text-sm font-semibold mb-2">Brand colour</span>
            <span className="flex items-center gap-3 rounded-xl bg-white/5 border border-white/15 px-3 py-2">
              <input
                type="color"
                value={color}
                onChange={(e) => {
                  markStarted();
                  setColor(e.target.value);
                }}
                className="h-8 w-10 cursor-pointer rounded bg-transparent border-0 p-0"
                name="qr_color"
                aria-label="Brand colour"
              />
              <span className="text-sm font-mono text-muted-foreground uppercase">{color}</span>
            </span>
          </label>
        </div>

        {/* ── Download + optional opt-in ── */}
        <div className="rounded-2xl border border-primary/30 bg-primary/5 p-5 space-y-4">
          {status === "done" ? (
            <div role="status" className="text-center py-2">
              <CheckCircle2 className="w-9 h-9 text-primary mx-auto mb-3" />
              <p className="font-heading text-xl font-bold mb-1">Your wallpaper is ready.</p>
              <p className="text-sm text-muted-foreground mb-4">
                On iPhone: <strong>press and hold the image below</strong>, tap <strong>Save to Photos</strong>, then in
                Photos tap Share → <strong>Use as Wallpaper</strong> and pick Lock Screen.
              </p>
              {result && (
                <img
                  src={result.url}
                  alt={`${business} review QR lock-screen wallpaper`}
                  className="mx-auto mb-4 w-40 rounded-2xl border border-white/15"
                  data-testid="qr-wallpaper-result"
                />
              )}
              <div className="flex flex-wrap justify-center gap-2">
                {canShare && (
                  <Button type="button" size="sm" onClick={share}>
                    <Share2 className="w-4 h-4 mr-2" /> Save / share
                  </Button>
                )}
                <Button type="button" variant="outline" size="sm" disabled={!ready} onClick={downloadAgain}>
                  <Download className="w-4 h-4 mr-2" /> Download again
                </Button>
              </div>
            </div>
          ) : (
            <>
              <p className="font-semibold">Last step: who's it for?</p>
              <div className="grid sm:grid-cols-2 gap-4">
                <label className="block">
                  <span className="sr-only">First name</span>
                  <input
                    type="text"
                    placeholder="First name *"
                    value={form.firstName}
                    onChange={(e) => {
                      setFormError("");
                      setForm((f) => ({ ...f, firstName: e.target.value }));
                    }}
                    className={inputClass}
                    autoComplete="given-name"
                    maxLength={40}
                    name="qr_first_name"
                  />
                </label>
                <label className="block">
                  <span className="sr-only">Email</span>
                  <input
                    type="email"
                    placeholder="Email *"
                    value={form.email}
                    onChange={(e) => {
                      setFormError("");
                      setForm((f) => ({ ...f, email: e.target.value }));
                    }}
                    className={inputClass}
                    autoComplete="email"
                    inputMode="email"
                    maxLength={254}
                    name="qr_email"
                  />
                </label>
              </div>
              <label className="block">
                <span className="sr-only">Cell phone</span>
                <input
                  type="tel"
                  placeholder="Cell (optional)"
                  value={form.phone}
                  onChange={(e) => setForm((f) => ({ ...f, phone: e.target.value }))}
                  className={inputClass}
                  autoComplete="tel"
                  maxLength={30}
                  name="qr_phone"
                />
                <span className="block mt-1.5 text-xs text-muted-foreground">{PHONE_CONSENT_LINE}</span>
              </label>

              {/* Honeypot, same pattern as WorkshopSubscribe. Sent as company_website. */}
              <div aria-hidden="true" className="absolute -left-[9999px] top-auto w-px h-px overflow-hidden">
                <label htmlFor="hp_field_qr">Leave this empty zq</label>
                <input
                  id="hp_field_qr"
                  name="hp_field_qr"
                  type="text"
                  tabIndex={-1}
                  autoComplete="off"
                  data-lpignore="true"
                  data-1p-ignore="true"
                  data-form-type="other"
                  value={form.hp}
                  onChange={(e) => setForm((f) => ({ ...f, hp: e.target.value }))}
                />
              </div>

              <label className="flex items-start gap-3 cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={consent}
                  onChange={(e) => setConsent(e.target.checked)}
                  className="mt-1 h-5 w-5 shrink-0 rounded accent-[#FF8519] cursor-pointer"
                  name="qr_consent"
                />
                <span className="text-sm text-foreground/85 leading-relaxed">{SUBSCRIBE_CONSENT_TEXT}</span>
              </label>

              {formError && (
                <p className="text-sm text-red-400" role="alert">
                  {formError}
                </p>
              )}

              <Button type="submit" size="lg" className="w-full min-h-[48px]" disabled={status === "submitting"}>
                <Download className="w-4 h-4 mr-2" />
                {status === "submitting" ? "Getting it ready…" : "Download my wallpaper"}
              </Button>
              <p className="text-xs text-muted-foreground text-center">
                {giftConsentLine("Your wallpaper downloads right away.")} See our{" "}
                <TrackedLink to="/privacy" trackingLabel="qr_wallpaper_privacy" className="underline underline-offset-2">
                  privacy policy
                </TrackedLink>
                .
              </p>
            </>
          )}
        </div>
      </form>

      {/* ── Live preview ── */}
      <div className="order-first lg:order-none lg:sticky lg:top-28">
        <div className="mx-auto w-[240px] sm:w-[280px] rounded-[2.4rem] border-[6px] border-white/15 bg-black shadow-glow overflow-hidden relative">
          <canvas
            ref={canvasRef}
            data-testid="qr-wallpaper-canvas"
            className="block w-full h-auto"
            aria-label={`Live preview of your ${QR_GIFT_NAME} wallpaper`}
            role="img"
          />
          {/* Mock lock-screen clock, preview only (not drawn into the PNG): shows
              the owner the code stays clear of it. */}
          <div className="pointer-events-none absolute inset-x-0 top-[7%] text-center text-white/85 select-none" aria-hidden="true">
            <div className="text-[11px] font-medium">Wednesday, November 25</div>
            <div className="text-5xl sm:text-6xl font-semibold leading-none tracking-tight">9:41</div>
          </div>
        </div>
        <p className="text-xs text-muted-foreground text-center mt-3">
          {reviewUrl ? "Live preview. 1290 × 2796, fits every iPhone." : "Sample preview. Add your link to make it yours."}
        </p>
      </div>
    </div>
  );
};
