// Website /refer form -> Hub referral ledger (Adam 2026-11-03: "track people
// that do that for us so we can lock it in and not ever mess it up").
//
// src/pages/Refer.tsx posts to qualify-submit with the REFERRER in
// name/email/phone and the referred business owner inside `message`:
//
//   REFERRAL (form at /refer)
//   Referred: <name>[, <business>], <phone>
//   [Notes: <text>]
//   Referred by: <referrer name>[, <referrer phone>]
//
// This file is pure: parse that message and build the log_referral payload.
// The referred person's details are ONLY ever written to the CRM/ledger
// (cadence paused). Nothing in qualify-submit may email or text them: the
// auto-replies use the submitter's (referrer's) email/phone only.

export const REFERRAL_PREFIX = "REFERRAL (form at /refer)";

export interface ParsedReferral {
  referredName: string;
  referredBusiness: string | null;
  referredPhone: string;
  notes: string | null;
}

const clean = (v: unknown): string =>
  typeof v === "string" ? v.replace(/[\r\t]+/g, " ").replace(/ {2,}/g, " ").trim() : "";

/** True only for the website /refer form's message. */
export function isReferralMessage(message: unknown): boolean {
  return typeof message === "string" && message.trimStart().startsWith(REFERRAL_PREFIX);
}

/**
 * Parse the "Referred:" line. The last comma part is the phone, the first is the
 * name, anything between is the business (business names can contain commas).
 * `businessHint` is the form's own business field (sent as `website`), which
 * wins over the parsed middle when present. Null = not a usable referral.
 */
export function parseReferralMessage(message: unknown, businessHint?: unknown): ParsedReferral | null {
  if (!isReferralMessage(message)) return null;
  const lines = (message as string).split("\n").map((l) => l.trim());
  const referredLine = lines.find((l) => /^Referred:/i.test(l));
  if (!referredLine) return null;
  const parts = referredLine.replace(/^Referred:\s*/i, "").split(",").map((p) => p.trim()).filter(Boolean);
  if (parts.length < 2) return null;
  const phone = parts[parts.length - 1];
  // Same rule as the Hub's referral_e164: digits only (no "ext"), 10-15 of them.
  const digits = phone.replace(/\D/g, "");
  if (digits.length < 10 || digits.length > 15 || !/^[+()\d\s.\-]+$/.test(phone)) return null;
  const name = clean(parts[0]);
  if (!name || name.length > 100) return null;
  const middle = clean(parts.slice(1, -1).join(", "));
  const business = clean(businessHint) || middle || null;
  const notesLine = lines.find((l) => /^Notes:/i.test(l));
  const notes = notesLine ? clean(notesLine.replace(/^Notes:\s*/i, "")) || null : null;
  return { referredName: name, referredBusiness: business ? business.slice(0, 160) : null, referredPhone: phone, notes };
}

/** The jsonb argument for public.log_referral (Hub migration 20261103120000). */
export function logReferralPayload(
  parsed: ParsedReferral,
  referrer: { name: string; email: string | null; phone: string | null },
  leadId: string | null,
): Record<string, unknown> {
  return {
    referrer_name: clean(referrer.name).slice(0, 120),
    referrer_email: referrer.email,
    referrer_phone: referrer.phone,
    referred_name: parsed.referredName,
    referred_business: parsed.referredBusiness,
    referred_phone: parsed.referredPhone,
    // Never the referrer's email: the form does not ask for the referred person's.
    referred_email: null,
    source: "website_form",
    source_ref: leadId ? `qualify_leads:${leadId}` : "qualify_leads",
    notes: parsed.notes,
    create_contact: true,
  };
}

/** One line for Adam's Telegram/email, so he knows the ledger caught it. */
export function ledgerLine(result: { duplicate?: boolean; first_referrer?: string } | null, error: string | null): string {
  if (error) return `⚠️ Referral NOT in the Hub ledger (${error}). Log it by hand: Hub > Referrals.`;
  if (!result) return "⚠️ Referral NOT in the Hub ledger. Log it by hand: Hub > Referrals.";
  if (result.duplicate) return `↩️ Already referred by ${result.first_referrer ?? "someone"}: first referrer keeps it, noted on the ledger.`;
  return "✅ In the Hub CRM (paused, nothing auto-sends) + Referrals ledger. Call them.";
}

/** Same phone (last 10 digits), for the "never text the referred person" guard. */
export function sameNumber(a: string | null | undefined, b: string | null | undefined): boolean {
  const k = (v: string | null | undefined) => (v ?? "").replace(/\D/g, "").slice(-10);
  return k(a).length === 10 && k(a) === k(b);
}
