import { assert, assertEquals } from "https://deno.land/std@0.224.0/assert/mod.ts";
import { isReferralMessage, ledgerLine, logReferralPayload, parseReferralMessage, sameNumber } from "./referral.ts";

// Exactly what src/pages/Refer.tsx builds.
const msg = (o: { owner: string; biz?: string; phone: string; notes?: string; by: string; byPhone?: string }) =>
  `REFERRAL (form at /refer)\n` +
  `Referred: ${o.owner}` + (o.biz ? `, ${o.biz}` : "") + `, ${o.phone}\n` +
  (o.notes ? `Notes: ${o.notes}\n` : "") +
  `Referred by: ${o.by}${o.byPhone ? `, ${o.byPhone}` : ""}`;

Deno.test("only the /refer message counts", () => {
  assert(isReferralMessage(msg({ owner: "Ryan", phone: "9055551234", by: "Jim" })));
  assert(!isReferralMessage("I want a website"));
  assert(!isReferralMessage(null));
  assertEquals(parseReferralMessage("Referred: Ryan, 9055551234"), null);
});

Deno.test("parses name, business, phone, notes", () => {
  const p = parseReferralMessage(msg({ owner: "Ryan Webster", biz: "Webster Siding", phone: "(905) 555-1234", notes: "call after 4", by: "Jim Powell", byPhone: "289 555 0000" }));
  assertEquals(p, { referredName: "Ryan Webster", referredBusiness: "Webster Siding", referredPhone: "(905) 555-1234", notes: "call after 4" });
});

Deno.test("business is optional; commas inside the business survive; form field wins", () => {
  assertEquals(parseReferralMessage(msg({ owner: "Dan", phone: "9055551234", by: "Alex" }))?.referredBusiness, null);
  assertEquals(parseReferralMessage(msg({ owner: "Dan", biz: "Bones, Junk Removal", phone: "9055551234", by: "Alex" }))?.referredBusiness, "Bones, Junk Removal");
  assertEquals(parseReferralMessage(msg({ owner: "Dan", biz: "x", phone: "9055551234", by: "Alex" }), "Bones Junk Removal")?.referredBusiness, "Bones Junk Removal");
});

Deno.test("no usable phone = not logged", () => {
  assertEquals(parseReferralMessage(msg({ owner: "Dan", phone: "555-12", by: "Alex" })), null);
  assertEquals(parseReferralMessage(msg({ owner: "Dan", biz: "Bones", phone: "call me", by: "Alex" })), null);
});

Deno.test("payload: referrer from the form, never the referrer email on the referred person", () => {
  const p = parseReferralMessage(msg({ owner: "Ryan", phone: "9055551234", by: "Jim" }))!;
  const body = logReferralPayload(p, { name: " Jim Powell ", email: "jim@x.ca", phone: "2895550000" }, "abc");
  assertEquals(body.referrer_name, "Jim Powell");
  assertEquals(body.referrer_email, "jim@x.ca");
  assertEquals(body.referred_email, null);
  assertEquals(body.referred_phone, "9055551234");
  assertEquals(body.source, "website_form");
  assertEquals(body.source_ref, "qualify_leads:abc");
});

Deno.test("ledger line tells Adam what happened", () => {
  assert(ledgerLine({ duplicate: false }, null).startsWith("✅"));
  assert(ledgerLine({ duplicate: true, first_referrer: "Luke" }, null).includes("Luke"));
  assert(ledgerLine(null, "boom").includes("NOT"));
});

Deno.test("sameNumber: referrer typing the owner's number is caught", () => {
  assert(sameNumber("905-555-1234", "+1 (905) 555 1234"));
  assert(!sameNumber("2895550000", "9055551234"));
  assert(!sameNumber(null, "9055551234"));
  assert(!sameNumber("", ""));
});

Deno.test("extension in the phone = not parsed (Adam gets a warning instead)", () => {
  assertEquals(parseReferralMessage(msg({ owner: "Dan", phone: "905 555 1234 x23", by: "Alex" })), null);
});
