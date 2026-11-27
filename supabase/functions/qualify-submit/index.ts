import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
import { isReferralMessage, ledgerLine, logReferralPayload, parseReferralMessage, sameNumber } from "./referral.ts";
import { cleanUtm, followUpText, giftAlert, giftFrom, giftReplyEmail, GIFTS, toE164, withStop } from "./gift.ts";
import { foundUsLine, sourceSlug } from "./found_us.ts";
import { isSmsOptIn, leadAlert, type LeadKind } from "./lead_alert.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version",
};

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const body = await req.json();

    // Two callers hit this function:
    //  1. The website form  -> flat body { name, email, phone, website, message }
    //  2. The Retell phone agent (submit_lead tool) -> wrapped body
    //     { call: { from_number, ... }, name: "submit_lead", args: {...} }
    // Detect the Retell shape by the presence of an `args` object and unwrap it.
    const isPhone = body && typeof body.args === "object" && body.args !== null;
    const src = isPhone ? body.args : body;

    const name = src.name;
    const email = src.email;
    // Over the phone the caller's number is captured automatically; fall back to it.
    // Gift forms send the cell as `cell` (see src/lib/giftLead.ts) so the
    // pre-gift deploy of this function never auto-texted them.
    const phone = src.phone ?? (isPhone ? body?.call?.from_number : undefined) ?? (giftFrom(src.source) ? src.cell : undefined);
    const website = src.website;
    const message = src.message;
    // The website-chat function passes source:"chat" explicitly; the website form
    // sends nothing and stays "website". Retell is detected by its wrapped shape.
    const source = isPhone ? "phone" : src.source === "chat" ? "chat" : "website";
    // Free gifts (src/lib/giftLead.ts on the site) send source = the gift key.
    // Still a "website" lead for everything else; only the alert, the reply
    // email and the follow-up text change.
    const gift = isPhone ? null : giftFrom(src.source);
    // Every site form may send utm (first-touch source); the phone agent never does.
    const utm = isPhone ? {} : cleanUtm(src.utm);
    const foundUs = foundUsLine(utm, source);
    const smsConsent = gift ? src.sms_consent === true : false;

    // --- Validation (name + email required; rest optional) ---
    if (!name || typeof name !== "string" || name.trim().length < 1 || name.length > 100) {
      return new Response(JSON.stringify({ error: "Please enter your name." }), {
        status: 400,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    // The /sms form marks email optional (consent is by phone): a blank email there
    // is fine when the cell is real. Stored as "" (column is NOT NULL); no reply email.
    const smsNoEmail = !isPhone && isSmsOptIn(src.message) && (email === undefined || email === null || email === "") &&
      typeof phone === "string" && phone.replace(/\D/g, "").length >= 10;
    if (!smsNoEmail && (!email || typeof email !== "string" || !emailRegex.test(email) || email.length > 255)) {
      return new Response(JSON.stringify({ error: "Please enter a valid email." }), {
        status: 400,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }
    if (phone && (typeof phone !== "string" || phone.length > 30)) {
      return new Response(JSON.stringify({ error: "Invalid phone." }), {
        status: 400,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }
    if (website && (typeof website !== "string" || website.length > 300)) {
      return new Response(JSON.stringify({ error: "Invalid website." }), {
        status: 400,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }
    if (message && (typeof message !== "string" || message.length > 2000)) {
      return new Response(JSON.stringify({ error: "Message is too long." }), {
        status: 400,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const clean = {
      name: name.trim(),
      email: smsNoEmail ? "" : email.trim().toLowerCase(),
      phone: phone ? phone.trim() : null,
      website: website ? website.trim() : null,
      message: message ? message.trim() : null,
    };

    // --- Save the lead (service role, bypasses RLS) ---
    const supabase = createClient(
      Deno.env.get("SUPABASE_URL")!,
      Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!
    );

    // source = first-touch slug (instagram, google, direct...), utm = the cleaned block (Adam 11/26).
    const { data: saved, error: dbError } = await supabase.from("qualify_leads")
      .insert({ ...clean, source: sourceSlug(utm), utm: Object.keys(utm).length ? utm : null })
      .select("id").single();
    if (dbError) {
      console.error("DB insert error:", dbError);
      return new Response(JSON.stringify({ error: "Failed to save. Please try again." }), {
        status: 500,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    // --- Website /refer form: referred person -> Hub CRM + Referrals ledger ---
    // (best-effort; never blocks the saved lead). log_referral dedupes by phone,
    // creates the CRM row with cadence PAUSED and never sends anything. The
    // referred person is NOT the submitter, so none of the auto-replies below
    // can reach them: those go to clean.email / clean.phone (the referrer).
    let referralNote = "";
    const referral = source === "website" ? parseReferralMessage(clean.message, clean.website) : null;
    if (source === "website" && !referral && isReferralMessage(clean.message)) {
      referralNote = ledgerLine(null, "could not read the referred name/phone");
    }
    if (referral) {
      try {
        const { data: logged, error: logErr } = await supabase.rpc(
          "log_referral",
          { p: logReferralPayload(referral, { name: clean.name, email: clean.email, phone: clean.phone }, saved?.id ?? null) },
        );
        if (logErr) console.error("log_referral failed:", logErr.message);
        referralNote = ledgerLine(logged ?? null, logErr ? logErr.message : null);
      } catch (e) {
        console.error("log_referral threw:", e);
        referralNote = ledgerLine(null, e instanceof Error ? e.message : "error");
      }
    }

    // --- Notify Adam (best-effort; never blocks the saved lead) ---
    const header =
      gift ? `🎁 New GIFT lead: ${GIFTS[gift].label}`
      : source === "phone" ? "📞 New PHONE lead"
      : source === "chat" ? "💬 New CHAT lead"
      : "🌐 New WEBSITE lead";
    const summary =
      `${header}\n` +
      `Name: ${clean.name}\n` +
      `${foundUs}\n` +
      `Email: ${clean.email}\n` +
      (clean.phone ? `Phone: ${clean.phone}\n` : "") +
      (clean.website ? `Website: ${clean.website}\n` : "") +
      (clean.message ? `Message: ${clean.message}\n` : "") +
      (referralNote ? `${referralNote}\n` : "");

    // --- Gift follow-up text (OFF unless GIFT_AUTO_TEXT=on) ---
    // Quo's registered 10DLC campaign covers support / reminders / service
    // notifications, not marketing follow-ups, so this stays off until Adam
    // adds a campaign that covers it. Meanwhile the Telegram alert below carries
    // a one-tap "Text <name>" button so he sends it from his own phone.
    const quoKeyGift = Deno.env.get("QUO_BUSINESS_API_KEY");
    const quoFromGift = Deno.env.get("QUO_BUSINESS_FROM");
    let autoTexted = false;
    const giftE164 = gift ? toE164(clean.phone) : null;
    if (gift && giftE164 && smsConsent && Deno.env.get("GIFT_AUTO_TEXT") === "on" && quoKeyGift && quoFromGift) {
      try {
        const res = await fetch("https://api.openphone.com/v1/messages", {
          method: "POST",
          headers: { Authorization: quoKeyGift, "Content-Type": "application/json" },
          body: JSON.stringify({ content: withStop(followUpText(gift, clean.name)), from: quoFromGift, to: [giftE164] }),
        });
        autoTexted = res.ok;
        if (!res.ok) console.warn("Gift auto-text failed:", res.status, await res.text());
      } catch (e) {
        console.warn("Gift auto-text failed (non-fatal):", e);
      }
    }

    // Telegram (fires only if both secrets are set)
    // NOTE: SWS_-prefixed to avoid clobbering the Hub's existing TELEGRAM_* secrets.
    // Every alert (gifts, homepage, /refer, /sms, chat, phone) goes to @swsnotifybot
    // (SWS_NOTIFY_*), one bot for Adam (11/26). The old lead bot is only the fallback.
    // Only switch bots when BOTH notify values are set (never a bot + a chat it isn't in).
    const notifyToken = Deno.env.get("SWS_NOTIFY_BOT_TOKEN");
    const notifyChat = Deno.env.get("SWS_NOTIFY_CHAT_ID");
    const leadToken = Deno.env.get("SWS_TELEGRAM_BOT_TOKEN");
    const leadChat = Deno.env.get("SWS_TELEGRAM_CHAT_ID");
    const useNotify = Boolean(notifyToken && notifyChat);
    const kind: LeadKind =
      source === "phone" ? "phone"
      : source === "chat" ? "chat"
      : referral || isReferralMessage(clean.message) ? "referral"
      : isSmsOptIn(clean.message) ? "sms"
      : "website";
    const tgToken = useNotify ? notifyToken : leadToken;
    const tgChat = useNotify ? notifyChat : leadChat;
    if (tgToken && tgChat) {
      try {
        const tgBody = gift
          ? {
              chat_id: tgChat,
              ...giftAlert({
                gift,
                name: clean.name,
                email: clean.email,
                phone: clean.phone,
                business: clean.website,
                utm,
                foundUs,
                autoTexted,
              }),
            }
          : {
              chat_id: tgChat,
              ...leadAlert({
                kind,
                name: clean.name,
                email: clean.email,
                phone: clean.phone,
                business: clean.website,
                message: clean.message,
                foundUs,
                referral,
                referralNote,
              }),
            };
        const res = await fetch(`https://api.telegram.org/bot${tgToken}/sendMessage`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(tgBody),
        });
        // An alert that bounces (403, HTML parse error) falls back to the plain
        // summary on the lead bot, so a lead is never silent.
        if (res.ok) console.log("lead alert sent:", useNotify ? "swsnotifybot" : "lead bot", kind);
        if (!res.ok && useNotify && leadToken && leadChat) {
          console.warn("Lead alert failed, falling back:", res.status, await res.text());
          await fetch(`https://api.telegram.org/bot${leadToken}/sendMessage`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ chat_id: leadChat, text: summary }),
          });
        }
      } catch (e) {
        console.warn("Telegram notify failed (non-fatal):", e);
      }
    }

    // Email via Resend (fires only if both secrets are set)
    const resendKey = Deno.env.get("RESEND_API_KEY");
    const notifyEmail = Deno.env.get("NOTIFY_EMAIL");
    if (resendKey && notifyEmail) {
      try {
        await fetch("https://api.resend.com/emails", {
          method: "POST",
          headers: {
            Authorization: `Bearer ${resendKey}`,
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            from: Deno.env.get("RESEND_FROM_EMAIL") ?? "leads@saltarelliwebstudio.ca",
            to: notifyEmail,
            subject: `${gift ? `🎁 ${GIFTS[gift].label}` : source === "phone" ? "📞 Phone" : source === "chat" ? "💬 Chat" : "🌐 Website"} lead: ${clean.name}${clean.website ? " — " + clean.website : ""}`,
            text: summary,
          }),
        });
      } catch (e) {
        console.warn("Email notify failed (non-fatal):", e);
      }
    }

    // --- Auto-reply to the SUBMITTER (best-effort; never blocks the saved lead) ---
    // Sent for every lead (website form + Sam phone agent), per Adam 2026-07-17.
    const autoReplyText =
      `Hey ${clean.name}, Adam here from Saltarelli Web Studio. ` +
      `Got your message and I'll personally get back to you shortly. ` +
      `Feel free to reply right here if it's easier.`;
    // Gifts get the gift (kit PDF link etc.) instead of "got your message".
    const giftReply = gift ? giftReplyEmail(gift, clean.name, { onWorkshopList: src.list_opt_in === true }) : null;

    // Auto-reply EMAIL (reuses the Resend key already used for Adam's notify)
    if (resendKey && clean.email) {
      try {
        await fetch("https://api.resend.com/emails", {
          method: "POST",
          headers: {
            Authorization: `Bearer ${resendKey}`,
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            from: Deno.env.get("RESEND_FROM_EMAIL") ?? "leads@saltarelliwebstudio.ca",
            to: clean.email,
            reply_to: "saltarelliwebstudio@gmail.com",
            subject: giftReply?.subject ?? "Got your message - Saltarelli Web Studio",
            text: giftReply?.text ?? autoReplyText,
          }),
        });
      } catch (e) {
        console.warn("Auto-reply email failed (non-fatal):", e);
      }
    }

    // Auto-reply TEXT via Quo/OpenPhone business line.
    // Normalize to E.164 (form often gets bare 10-digit input like "2899314142").
    // NOTE: the Quo line is A2P-approved for CANADIAN SMS only; US numbers 400 and
    // fail soft here (submitter still got the email above).
    const quoKey = Deno.env.get("QUO_BUSINESS_API_KEY");
    const quoFrom = Deno.env.get("QUO_BUSINESS_FROM");
    // A referrer who typed the owner's number as their own would make this text
    // land on the REFERRED person. Never: skip the SMS when the numbers match.
    const smsHitsReferred = !!referral && sameNumber(clean.phone, referral.referredPhone);
    if (smsHitsReferred) console.warn("qualify-submit: referrer phone = referred phone, auto-reply SMS skipped");
    // Gifts never get this generic text; their follow-up is the flagged one above.
    if (!gift && quoKey && quoFrom && clean.phone && !smsHitsReferred) {
      const digits = clean.phone.replace(/\D/g, "");
      const e164 =
        clean.phone.trim().startsWith("+") ? clean.phone.trim()
        : digits.length === 10 ? `+1${digits}`
        : digits.length === 11 && digits.startsWith("1") ? `+${digits}`
        : null;
      if (e164) {
        try {
          await fetch("https://api.openphone.com/v1/messages", {
            method: "POST",
            headers: { Authorization: quoKey, "Content-Type": "application/json" },
            body: JSON.stringify({ content: autoReplyText, from: quoFrom, to: [e164] }),
          });
        } catch (e) {
          console.warn("Auto-reply SMS failed (non-fatal):", e);
        }
      }
    }

    return new Response(JSON.stringify({ success: true }), {
      status: 200,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (err) {
    console.error("Unexpected error:", err);
    return new Response(JSON.stringify({ error: "Internal server error" }), {
      status: 500,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
