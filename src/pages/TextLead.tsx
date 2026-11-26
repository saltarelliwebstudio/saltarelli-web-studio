import React, { useEffect } from "react";
import { useSearchParams } from "react-router-dom";
import { MessageSquare } from "lucide-react";
import { Button } from "@/components/ui/button";
import { SEO } from "@/components/SEO";

// One-tap text for Adam (gift capture, 11/26). Telegram buttons only open
// https links, so the gift-signup alert links here and this page hands off to
// Messages with the follow-up text prefilled. Nothing is sent from here: Adam
// still taps Send on his own phone. Not prerendered, not in the sitemap.

const E164 = /^\+[1-9]\d{9,14}$/;
const MAX_BODY = 320;

function smsHref(to: string, body: string): string {
  // "?&body=" works in both iOS Messages and Android.
  return `sms:${to}?&body=${encodeURIComponent(body)}`;
}

const TextLead = () => {
  const [params] = useSearchParams();
  const to = (params.get("to") || "").trim();
  const body = (params.get("body") || "").slice(0, MAX_BODY);
  const valid = E164.test(to);
  const href = valid ? smsHref(to, body) : "";

  useEffect(() => {
    if (href) window.location.href = href;
  }, [href]);

  return (
    <>
      <SEO title="Text" canonical="/text" noindex />
      <main className="min-h-screen bg-background text-foreground flex items-center justify-center px-4">
        <div className="max-w-sm w-full text-center space-y-4">
          {valid ? (
            <>
              <p className="text-muted-foreground text-sm">Opening Messages for {to}…</p>
              <p className="rounded-xl bg-white/5 border border-white/15 p-4 text-left text-sm whitespace-pre-wrap">{body}</p>
              <Button asChild size="lg" className="w-full">
                <a href={href}>
                  <MessageSquare className="w-4 h-4 mr-2" /> Open Messages
                </a>
              </Button>
            </>
          ) : (
            <p className="text-muted-foreground">This text link is missing a valid phone number.</p>
          )}
        </div>
      </main>
    </>
  );
};

export default TextLead;
