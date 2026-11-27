import { assert, assertEquals, assertStringIncludes } from "https://deno.land/std@0.224.0/assert/mod.ts";
import { cleanUtm, followUpText, giftAlert, giftFrom, giftReplyEmail, textBounceLink, toE164, withStop } from "./gift.ts";

Deno.test("giftFrom only accepts known gifts", () => {
  assertEquals(giftFrom("ai-operator-kit"), "ai-operator-kit");
  assertEquals(giftFrom("lock-screen"), "lock-screen");
  assertEquals(giftFrom("chat"), null);
  assertEquals(giftFrom("__proto__"), null);
  assertEquals(giftFrom(undefined), null);
});

Deno.test("cleanUtm keeps utm_* and src only, trimmed", () => {
  assertEquals(cleanUtm({ utm_source: " instagram ", evil: "x", src: "nfih", utm_medium: "" }), { utm_source: "instagram", src: "nfih" });
  assertEquals(cleanUtm("nope"), {});
});

Deno.test("toE164", () => {
  assertEquals(toE164("289-302-9451"), "+12893029451");
  assertEquals(toE164("1 (289) 302 9451"), "+12893029451");
  assertEquals(toE164("+44 20 7946 0958"), "+442079460958");
  assertEquals(toE164("12345"), null);
  assertEquals(toE164(null), null);
  assertEquals(toE164("+0123456789012"), null);
});

Deno.test("follow-up text uses first name + gift", () => {
  const t = followUpText("ai-operator-kit", "Sam Tester");
  assertStringIncludes(t, "Hey Sam,");
  assertStringIncludes(t, "AI Operator Kit");
  assertStringIncludes(withStop(t), "Reply STOP");
});

Deno.test("alert with cell: has one-tap text button, HTML-escaped", () => {
  const a = giftAlert({ gift: "ai-operator-kit", name: "Sam <b>", email: "sam@example.com", phone: "2895550100", business: null, utm: { utm_source: "instagram" }, autoTexted: false });
  assertStringIncludes(a.text, "AI Operator Kit");
  assertStringIncludes(a.text, "Sam &lt;b&gt;");
  assertEquals(a.text.includes("utm_"), false); // Adam 11/26: no UTM in the alert
  const url = (a.reply_markup as { inline_keyboard: { url: string }[][] }).inline_keyboard[0][0].url;
  const u = new URL(url);
  assertEquals(u.origin + u.pathname, "https://saltarelliwebstudio.ca/text");
  assertEquals(u.searchParams.get("to"), "+12895550100");
  assertStringIncludes(u.searchParams.get("body")!, "AI Operator Kit");
  assertStringIncludes(u.searchParams.get("body")!, "Reply STOP");
});

Deno.test("alert without cell or after auto-text: no button", () => {
  assertEquals(giftAlert({ gift: "lock-screen", name: "A", email: "a@example.com", phone: null, business: null, utm: {}, autoTexted: false }).reply_markup, undefined);
  assertEquals(giftAlert({ gift: "lock-screen", name: "A", email: "a@example.com", phone: "2895550100", business: null, utm: {}, autoTexted: true }).reply_markup, undefined);
});

Deno.test("kit reply email links the PDF and the watch page", () => {
  const e = giftReplyEmail("ai-operator-kit", "Sam");
  assertStringIncludes(e.text, "/ai-operator-kit.pdf");
  assertStringIncludes(e.text, "watch.saltarelliwebstudio.ca");
  assertStringIncludes(e.text, "unsubscribe");
  assert(!e.text.includes("calendly"));
});

Deno.test("bounce link round-trips text", () => {
  const u = new URL(textBounceLink("+12895550100", "Hey & hi?"));
  assertEquals(u.searchParams.get("body"), "Hey & hi?");
});

Deno.test("gift alert shows the plain found-us line", () => {
  const out = giftAlert({
    gift: "ai-operator-kit", name: "Sam Lee", email: "s@x.co", phone: null, business: null,
    utm: { utm_source: "instagram" }, foundUs: "📍 Found us: Instagram", autoTexted: false,
  });
  assertStringIncludes(out.text, "📍 Found us: Instagram");
  assertEquals(out.text.includes("utm_"), false);
});

Deno.test("lock-screen gift email: one line confirms the workshop list only when they ticked it", () => {
  const ticked = giftReplyEmail("lock-screen", "Sam", { onWorkshopList: true });
  assert(ticked.text.includes("You're also on the list"));
  const not = giftReplyEmail("lock-screen", "Sam");
  assert(!not.text.includes("on the list"));
});
