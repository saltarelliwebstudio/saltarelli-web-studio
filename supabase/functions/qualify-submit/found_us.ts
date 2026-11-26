// "How did they find us?" in plain words for Adam's lead alert (Adam 11/26:
// no UTM jargon). Same word list as the Hub's _shared/found_us.ts.
// Pure helpers, unit-tested in found_us_test.ts.

const WORDS: Record<string, string> = {
  google: "Google", google_search: "Google search", google_maps: "Google Maps", gbp: "Google Business Profile",
  bing: "Bing", instagram: "Instagram", ig: "Instagram", facebook: "Facebook", fb: "Facebook",
  linkedin: "LinkedIn", li: "LinkedIn", youtube: "YouTube", yt: "YouTube", tiktok: "TikTok",
  chatgpt: "ChatGPT", email: "email", newsletter: "the newsletter", website: "the website", site: "the website",
  referral: "a referral", qr: "a QR code",
  direct: "direct (typed the address or a bookmark)",
};
const PAID = new Set(["cpc", "ppc", "paid", "paid_social", "paidsocial", "ads", "ad"]);

/** The raw first-touch slug (lowercase utm_source or src), or null. Stored on qualify_leads.source. */
export function sourceSlug(utm: Record<string, string>): string | null {
  const v = (utm.utm_source || utm.src || "").trim().toLowerCase();
  return v ? v.slice(0, 100) : null;
}

/** "Instagram", "Google ad", "direct (typed the address...)", "nfih-qr" (unknown tags stay as typed). */
export function foundUsWords(utm: Record<string, string>): string | null {
  const raw = (utm.utm_source || utm.src || "").trim();
  if (!raw) return null;
  const word = WORDS[raw.toLowerCase()] ?? raw;
  return PAID.has((utm.utm_medium || "").trim().toLowerCase()) ? `${word} ad` : word;
}

/** One alert line. kind = how the lead reached us (website form, chat, phone). */
export function foundUsLine(utm: Record<string, string>, kind: "website" | "chat" | "phone"): string {
  const w = foundUsWords(utm);
  if (w) return `📍 Found us: ${w}`;
  if (kind === "phone") return "📍 Found us: not tracked (phone call)";
  return "📍 Found us: not tracked";
}
