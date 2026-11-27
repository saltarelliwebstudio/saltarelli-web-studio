import { assert, assertEquals, assertStringIncludes } from "https://deno.land/std@0.224.0/assert/mod.ts";
import { isSmsOptIn, leadAlert } from "./lead_alert.ts";
import { parseReferralMessage } from "./referral.ts";

const base = {
  name: "Sam Smith",
  email: "sam@example.com",
  phone: "289-555-0101",
  business: "Sam's Plumbing",
  message: "Need a new site",
  foundUs: "📍 Found us: Instagram",
  referral: null,
  referralNote: "",
};

Deno.test("website lead: header, found-us line, message, text button", () => {
  const a = leadAlert({ ...base, kind: "website" });
  assertStringIncludes(a.text, "New website lead");
  assertStringIncludes(a.text, "📍 Found us: Instagram");
  assertStringIncludes(a.text, "💬 Need a new site");
  assert(!/utm/i.test(a.text));
  const btn = (a.reply_markup as { inline_keyboard: { text: string; url: string }[][] }).inline_keyboard[0][0];
  assertEquals(btn.text, "📲 Text Sam");
  assertStringIncludes(btn.url, "to=%2B12895550101");
  assertStringIncludes(new URL(btn.url).searchParams.get("body") ?? "", "Reply STOP to opt out.");
});

Deno.test("no phone: no button, email hint", () => {
  const a = leadAlert({ ...base, kind: "website", phone: null });
  assertEquals(a.reply_markup, undefined);
  assertStringIncludes(a.text, "No cell");
});

Deno.test("sms opt-in hides the machine message", () => {
  const msg = "SMS OPT-IN: agreed to receive text updates from Saltarelli Web Studio (consent form at /sms).";
  assert(isSmsOptIn(msg));
  const a = leadAlert({ ...base, kind: "sms", message: msg });
  assertStringIncludes(a.text, "New text sign-up");
  assert(!a.text.includes("SMS OPT-IN"));
});

Deno.test("referral shows the referred owner, escapes HTML", () => {
  const msg = "REFERRAL (form at /refer)\nReferred: Bob <b>Jones</b>, Bob's Roofing, 905-555-0199\nNotes: wants more calls\nReferred by: Sam Smith";
  const referral = parseReferralMessage(msg, "Bob's Roofing");
  const a = leadAlert({ ...base, kind: "referral", message: msg, referral, referralNote: "✅ In the Hub CRM" });
  assertStringIncludes(a.text, "New referral");
  assertStringIncludes(a.text, "👉 Referred: Bob &lt;b&gt;Jones&lt;/b&gt;, Bob's Roofing");
  assertStringIncludes(a.text, "☎️ 905-555-0199");
  assertStringIncludes(a.text, "(referred them)");
  assert(!a.text.includes("REFERRAL (form"));
  const btn = (a.reply_markup as { inline_keyboard: { url: string }[][] }).inline_keyboard[0][0];
  // The button texts the REFERRER (the submitter), never the referred person.
  assertStringIncludes(btn.url, "to=%2B12895550101");
});

Deno.test("sms sign-up with no email: no blank email line", () => {
  const a = leadAlert({ ...base, kind: "sms", email: "", message: "SMS OPT-IN: x" });
  assert(!a.text.includes("📧"));
});
