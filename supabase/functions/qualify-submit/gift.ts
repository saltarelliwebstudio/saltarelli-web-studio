// Free-gift leads (Get Found Score, AI Operator Kit, Five-Star Lock Screen).
// Pure helpers so they can be unit-tested without a server: deno test gift_test.ts

export const GIFTS = {
  "get-found-score": { label: "Get Found Score", short: "your Get Found Score" },
  "ai-operator-kit": { label: "AI Operator Kit", short: "the AI Operator Kit" },
  "lock-screen": { label: "Five-Star Lock Screen", short: "the Five-Star Lock Screen" },
} as const;

export type GiftKey = keyof typeof GIFTS;

export const KIT_PDF_URL = "https://saltarelliwebstudio.ca/ai-operator-kit.pdf";
export const WATCH_URL = "https://watch.saltarelliwebstudio.ca";
/** One-tap texting bounce page on the site (Telegram buttons can't open sms: links). */
export const TEXT_BOUNCE_URL = "https://saltarelliwebstudio.ca/text";

export function giftFrom(raw: unknown): GiftKey | null {
  return typeof raw === "string" && Object.prototype.hasOwnProperty.call(GIFTS, raw) ? (raw as GiftKey) : null;
}

/** Only utm_* / src, short values. Anything else is dropped. */
export function cleanUtm(raw: unknown): Record<string, string> {
  const out: Record<string, string> = {};
  if (!raw || typeof raw !== "object") return out;
  for (const k of ["utm_source", "utm_medium", "utm_campaign", "utm_content", "utm_term", "src"]) {
    const v = (raw as Record<string, unknown>)[k];
    if (typeof v === "string" && v.trim()) out[k] = v.trim().slice(0, 200);
  }
  return out;
}

/** "+1XXXXXXXXXX" for North American numbers, else null. */
export function toE164(phone: string | null | undefined): string | null {
  if (!phone) return null;
  const trimmed = phone.trim();
  const digits = trimmed.replace(/\D/g, "");
  if (trimmed.startsWith("+")) return /^[1-9]\d{9,14}$/.test(digits) ? `+${digits}` : null;
  if (digits.length === 10) return `+1${digits}`;
  if (digits.length === 11 && digits.startsWith("1")) return `+${digits}`;
  return null;
}

const firstNameOf = (name: string) => name.trim().split(/\s+/)[0] || name.trim();

/** The text Adam sends (by hand now, by Quo once GIFT_AUTO_TEXT=on). */
export function followUpText(gift: GiftKey, name: string): string {
  const first = firstNameOf(name);
  switch (gift) {
    case "ai-operator-kit":
      return `Hey ${first}, it's Adam from Saltarelli Web Studio. Saw you downloaded the AI Operator Kit. What were you hoping to use it for?`;
    case "lock-screen":
      return `Hey ${first}, it's Adam from Saltarelli Web Studio. Saw you made the Five-Star Lock Screen. Did the QR scan OK on your phone?`;
    case "get-found-score":
      return `Hey ${first}, it's Adam from Saltarelli Web Studio. Saw you took the Get Found Score. Want me to walk you through what it found?`;
  }
}

/** Automated sends carry STOP wording; Adam's hand-sent texts don't need it. */
export const withStop = (text: string) => `${text} Reply STOP to opt out.`;

/** https link that opens Messages with the text prefilled. */
export function textBounceLink(e164: string, body: string): string {
  const u = new URL(TEXT_BOUNCE_URL);
  u.searchParams.set("to", e164);
  u.searchParams.set("body", body);
  return u.toString();
}

const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

export type GiftAlertInput = {
  gift: GiftKey;
  name: string;
  email: string;
  phone: string | null;
  business: string | null;
  utm: Record<string, string>;
  /** Plain "📍 Found us: Instagram" line (found_us.ts). */
  foundUs?: string;
  autoTexted: boolean;
};

/** Telegram sendMessage body (HTML) for Adam. chat_id is added by the caller. */
export function giftAlert(i: GiftAlertInput): { text: string; parse_mode: "HTML"; reply_markup?: unknown; disable_web_page_preview: true } {
  const e164 = toE164(i.phone);
  const text = followUpText(i.gift, i.name);
  const lines = [
    `🎁 <b>New lead: ${esc(GIFTS[i.gift].label)}</b>`,
    "",
    `👤 ${esc(i.name)}`,
    `📧 ${esc(i.email)}`,
    i.phone ? `📱 ${esc(i.phone)}` : null,
    i.business ? `🏢 ${esc(i.business)}` : null,
    i.foundUs ? esc(i.foundUs) : null,
    "",
    e164
      ? i.autoTexted
        ? "✅ Follow-up text sent automatically."
        : "👇 Tap to text them (message is already written)"
      : "✍️ No cell. Tap their email above to send a quick note.",
  ].filter((l) => l !== null);
  const out: ReturnType<typeof giftAlert> = { text: lines.join("\n"), parse_mode: "HTML", disable_web_page_preview: true };
  if (e164 && !i.autoTexted) {
    // CASL: hand-sent commercial texts still carry an opt-out. Adam honours STOP replies by hand.
    out.reply_markup = { inline_keyboard: [[{ text: `📲 Text ${firstNameOf(i.name)}`, url: textBounceLink(e164, withStop(text)) }]] };
  }
  return out;
}

/** The auto-reply email to the person who asked for the gift. */
export function giftReplyEmail(
  gift: GiftKey,
  name: string,
  opts: { onWorkshopList?: boolean } = {},
): { subject: string; text: string } {
  const first = firstNameOf(name);
  const sign = `\n\nAdam Saltarelli\nSaltarelli Web Studio\n\nYou're getting this one email because you asked for ${GIFTS[gift].short} at saltarelliwebstudio.ca. Not for you? Reply "unsubscribe" and you won't hear from me again.`;
  switch (gift) {
    case "ai-operator-kit":
      return {
        subject: "Your AI Operator Kit",
        text: `Hey ${first},\n\nHere's the AI Operator Kit, the 8 tools I run my business on and how I use each one:\n${KIT_PDF_URL}\n\nWant this set up for your business? Watch the short video and book a free Google check:\n${WATCH_URL}${sign}`,
      };
    case "lock-screen":
      return {
        subject: "Your Five-Star Lock Screen",
        // Ticked the workshop-list box too: this is their ONE email, the list
        // sends no second confirmation (Hub event-signup skips source qr-wallpaper).
        text: `Hey ${first},\n\nYour review QR wallpaper downloaded on the page. Lost it or got a new phone? Make it again any time:\nhttps://saltarelliwebstudio.ca/free-resources#review-qr\n\n${opts.onWorkshopList ? "You're also on the list, so I'll email you when the next free workshop is announced.\n\n" : ""}Want more reviews coming in without asking? Watch the short video and book a free Google check:\n${WATCH_URL}${sign}`,
      };
    case "get-found-score":
      return {
        subject: "Your Get Found Score",
        text: `Hey ${first},\n\nThanks for taking the Get Found Score. Want me to walk you through what it found and the quickest fix? Watch the short video and book a free Google check:\n${WATCH_URL}${sign}`,
      };
  }
}
