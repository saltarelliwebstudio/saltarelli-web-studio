import { assertEquals } from "https://deno.land/std@0.224.0/assert/mod.ts";
import { foundUsLine, foundUsWords, sourceSlug } from "./found_us.ts";

Deno.test("plain words, no utm jargon", () => {
  assertEquals(foundUsLine({ utm_source: "instagram", utm_medium: "first_touch", utm_content: "/" }, "website"), "📍 Found us: Instagram");
  assertEquals(foundUsLine({ utm_source: "google" }, "website"), "📍 Found us: Google");
  assertEquals(foundUsLine({ utm_source: "direct", utm_medium: "first_touch" }, "website"), "📍 Found us: direct (typed the address or a bookmark)");
  assertEquals(foundUsLine({ utm_source: "fb", utm_medium: "cpc" }, "website"), "📍 Found us: Facebook ad");
  assertEquals(foundUsLine({ src: "nfih-qr" }, "website"), "📍 Found us: nfih-qr");
});

Deno.test("nothing tracked", () => {
  assertEquals(foundUsLine({}, "website"), "📍 Found us: not tracked");
  assertEquals(foundUsLine({}, "phone"), "📍 Found us: not tracked (phone call)");
  assertEquals(foundUsWords({}), null);
});

Deno.test("sourceSlug for the qualify_leads.source column", () => {
  assertEquals(sourceSlug({ utm_source: " Instagram " }), "instagram");
  assertEquals(sourceSlug({ src: "nfih" }), "nfih");
  assertEquals(sourceSlug({}), null);
});
