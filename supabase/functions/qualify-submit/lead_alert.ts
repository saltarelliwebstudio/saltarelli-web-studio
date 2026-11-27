// Non-gift lead alert (homepage contact, /refer, /sms, chat, phone agent) in
// the same simple format as giftAlert: plain lines, a "📍 Found us" line, and a
// one-tap 📲 Text button when there's a cell (Adam 11/26: one bot, no clutter).
// Pure, unit-tested in lead_alert_test.ts.
import { textBounceLink, toE164, withStop } from "./gift.ts";
import type { ParsedReferral } from "./referral.ts";

export type LeadKind = "website" | "referral" | "sms" | "chat" | "phone";

/** The /sms consent form's fixed message (src/pages/SmsOptIn.tsx). */
export const isSmsOptIn = (message: string | null | undefined) =>
  typeof message === "string" && message.trimStart().startsWith("SMS OPT-IN");

const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
const firstNameOf = (name: string) => name.trim().split(/\s+/)[0] || name.trim();

const HEADERS: Record<LeadKind, string> = {
  website: "🌐 <b>New website lead</b>",
  referral: "🤝 <b>New referral</b>",
  sms: "📱 <b>New text sign-up</b>",
  chat: "💬 <b>New chat lead</b>",
  phone: "📞 <b>New phone lead</b>",
};

/** The text Adam sends by hand from the button. */
export function leadFollowUpText(kind: LeadKind, name: string, referredName?: string): string {
  const first = firstNameOf(name);
  switch (kind) {
    case "referral":
      return `Hey ${first}, it's Adam from Saltarelli Web Studio. Thanks for referring ${referredName ? firstNameOf(referredName) : "them"}! I'll reach out this week.`;
    case "sms":
      return `Hey ${first}, it's Adam from Saltarelli Web Studio. Thanks for signing up for texts. Anything I can help with?`;
    default:
      return `Hey ${first}, it's Adam from Saltarelli Web Studio. Got your message. When's a good time for a quick call?`;
  }
}

export type LeadAlertInput = {
  kind: LeadKind;
  name: string;
  email: string;
  phone: string | null;
  business: string | null;
  message: string | null;
  foundUs: string;
  referral: ParsedReferral | null;
  /** ledgerLine() output for /refer. */
  referralNote: string;
};

/** Telegram sendMessage body (HTML) for Adam. chat_id is added by the caller. */
export function leadAlert(i: LeadAlertInput): { text: string; parse_mode: "HTML"; reply_markup?: unknown; disable_web_page_preview: true } {
  const e164 = toE164(i.phone);
  const r = i.referral;
  // The /refer and /sms messages are machine-built; show their meaning, not the raw text.
  const showMessage = i.message && i.kind !== "sms" && !r ? i.message : null;
  const lines = [
    HEADERS[i.kind],
    "",
    r ? `👉 Referred: ${esc(r.referredName)}${r.referredBusiness ? `, ${esc(r.referredBusiness)}` : ""}` : null,
    r ? `☎️ ${esc(r.referredPhone)}` : null,
    r?.notes ? `📝 ${esc(r.notes)}` : null,
    r ? "" : null,
    `👤 ${esc(i.name)}${r ? " (referred them)" : ""}`,
    i.email ? `📧 ${esc(i.email)}` : null,
    i.phone ? `📱 ${esc(i.phone)}` : null,
    i.business && !r ? `🏢 ${esc(i.business)}` : null,
    showMessage ? `💬 ${esc(showMessage.slice(0, 600))}` : null,
    esc(i.foundUs),
    i.referralNote ? esc(i.referralNote) : null,
    "",
    e164 ? "👇 Tap to text them (message is already written)" : "✍️ No cell. Tap their email above to send a quick note.",
  ].filter((l) => l !== null);
  const out: ReturnType<typeof leadAlert> = { text: lines.join("\n"), parse_mode: "HTML", disable_web_page_preview: true };
  if (e164) {
    const body = withStop(leadFollowUpText(i.kind, i.name, r?.referredName));
    out.reply_markup = { inline_keyboard: [[{ text: `📲 Text ${firstNameOf(i.name)}`, url: textBounceLink(e164, body) }]] };
  }
  return out;
}
