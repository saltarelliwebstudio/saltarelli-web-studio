import { supabase } from "@/integrations/supabase/client";
import { readUtm } from "@/lib/signup";
import { trackFormLead } from "@/lib/analytics";

// Contact capture for the free gifts (Adam, 11/26): "we need to have them
// download some sort of PDF... and then we have a contact point." Every gift
// posts through the same qualify-submit path as the Get Found Score, so a
// download lands in qualify_leads and pings Adam like any other lead.
//
// `source` and `utm` are extra body fields. The deployed qualify-submit ignores
// unknown fields (it treats these as a plain website lead), so the gift and the
// UTM are ALSO written into `message`: the lead row and the alert show them
// whether or not the gift-aware function has shipped yet.

export type GiftSource =
  | "get-found-score"
  | "ai-operator-kit"
  | "lock-screen"
  | "ai-blueprint-scaling";

export const GIFT_LABEL: Record<GiftSource, string> = {
  "get-found-score": "Get Found Score",
  "ai-operator-kit": "AI Operator Kit",
  "lock-screen": "Five-Star Lock Screen",
  // Dec 4 workshop playbook (Adam, 12/4). Key must match the Hub qualify-submit GIFTS.
  // Only Scaling ships on the site; the Hub still accepts ai-blueprint-starter (harmless).
  "ai-blueprint-scaling": "AI Blueprint: Scaling Your Business",
};

/** CASL: say plainly what they get + that Adam may follow up once. Shown on every gift form.
 *  `whatYouGet` is a full sentence, e.g. "We'll email you the kit." */
export const giftConsentLine = (whatYouGet: string) =>
  `${whatYouGet} Adam from Saltarelli Web Studio may follow up once about it. Unsubscribe anytime.`;

/** Next to the optional phone field. Typing a cell after reading this is the text opt-in. */
export const PHONE_CONSENT_LINE = "Add your cell and I'll text you once about it. Reply STOP anytime.";

export const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/** Never hold a gift hostage to the Hub. */
const TIMEOUT_MS = 6000;

export type GiftLeadInput = {
  gift: GiftSource;
  firstName: string;
  email: string;
  phone?: string;
  business?: string;
  /** Extra lines for the lead message (e.g. the score summary). */
  details?: string;
  /** Lock Screen: they also ticked the workshop-list box. The gift email then
   *  says so in one line and the list sends no second email (Adam 11/26). */
  listOptIn?: boolean;
};

export function buildGiftMessage(input: GiftLeadInput, utm: Record<string, string>): string {
  const utmLine = Object.entries(utm)
    .map(([k, v]) => `${k}=${v}`)
    .join(" ");
  const lines = [
    `GIFT: ${GIFT_LABEL[input.gift]} (${input.gift})`,
    utmLine ? `UTM: ${utmLine}` : null,
    input.phone?.trim() ? `Cell: ${input.phone.trim()} (gave it next to "${PHONE_CONSENT_LINE}")` : "Cell: none given",
    input.details ? "" : null,
    input.details || null,
  ];
  return lines.filter((l) => l !== null).join("\n").slice(0, 2000);
}

/**
 * Save the lead. Resolves true when the Hub confirmed, false on error or after
 * TIMEOUT_MS. Callers show the gift either way.
 */
export async function submitGiftLead(input: GiftLeadInput): Promise<boolean> {
  const utm = readUtm();
  const phone = input.phone?.trim() || "";
  const invoke = supabase.functions
    .invoke("qualify-submit", {
      body: {
        name: input.firstName.trim(),
        email: input.email.trim(),
        // Cell goes as `cell`, NOT `phone`: the deployed (pre-gift) function
        // auto-texts anyone with a `phone`. The gift-aware function reads `cell`.
        // It is also in `message`, so Adam sees it either way.
        cell: phone || undefined,
        website: input.business?.trim() || undefined,
        message: buildGiftMessage(input, utm),
        source: input.gift,
        utm,
        sms_consent: Boolean(phone),
        list_opt_in: input.listOptIn === true,
      },
    })
    .then(({ data, error }) => {
      const payload = data as { error?: string } | null;
      if (error || payload?.error) throw new Error(payload?.error || error?.message);
      trackFormLead(input.gift.replace(/-/g, "_"));
      return true;
    })
    .catch((err) => {
      console.error(`${input.gift} lead submit failed:`, err);
      return false;
    });

  let timer: ReturnType<typeof setTimeout> | undefined;
  const result = await Promise.race([
    invoke,
    new Promise<boolean>((r) => {
      timer = setTimeout(() => r(false), TIMEOUT_MS);
    }),
  ]);
  clearTimeout(timer);
  return result;
}
