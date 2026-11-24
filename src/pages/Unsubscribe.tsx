import { useState } from "react";
import { useSearchParams } from "react-router-dom";
import { CheckCircle2, MailX } from "lucide-react";
import { Header } from "@/components/Header";
import { Footer } from "@/components/Footer";
import { SEO } from "@/components/SEO";
import { Starfield } from "@/components/Starfield";
import { Button } from "@/components/ui/button";
import { supabase } from "@/integrations/supabase/client";

/**
 * /unsubscribe?token=<uuid>: the visible "Unsubscribe" link in every event
 * email lands here. Nothing changes until the person presses the button,
 * because inbox link scanners open every URL in an email (a GET that
 * unsubscribed would opt people out on its own). The button POSTs to the Hub
 * event-signup function, which also handles RFC 8058 one-click from the
 * List-Unsubscribe header.
 *
 * This lives on the site, not the edge function, because Supabase serves
 * function HTML as text/plain with a sandbox CSP, so a page there can't render.
 */
const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const CONTACT = "saltarelliwebstudio@gmail.com";

type Status = "idle" | "working" | "done" | "error";

const Unsubscribe = () => {
  const [params] = useSearchParams();
  const token = (params.get("token") ?? "").trim();
  const valid = UUID_RE.test(token);
  const [status, setStatus] = useState<Status>("idle");

  const confirm = async () => {
    setStatus("working");
    try {
      const { data, error } = await supabase.functions.invoke(`event-signup?unsubscribe=${encodeURIComponent(token)}`, {
        method: "POST",
        body: {},
      });
      if (error || !(data as { ok?: boolean } | null)?.ok) throw new Error("unsubscribe failed");
      setStatus("done");
    } catch {
      setStatus("error");
    }
  };

  return (
    <>
      <SEO title="Unsubscribe" description="Stop emails from Saltarelli Web Studio." canonical="/unsubscribe" noindex />
      <div className="min-h-screen bg-background text-foreground relative flex flex-col overflow-x-hidden">
        <Starfield />
        <div className="fixed inset-0 bg-mesh pointer-events-none z-0" />
        <Header />
        <main className="relative z-10 flex-1 px-4 md:px-6 pt-32 md:pt-40 pb-20">
          <div className="container mx-auto max-w-md">
            <div className="glass-strong rounded-2xl border border-primary/30 shadow-glow p-8 text-center" role="status" aria-live="polite">
              {!valid ? (
                <>
                  <MailX className="w-10 h-10 text-primary mx-auto mb-4" />
                  <h1 className="font-heading text-2xl font-bold mb-2">That link looks off</h1>
                  <p className="text-muted-foreground">
                    Email{" "}
                    <a href={`mailto:${CONTACT}`} className="text-primary underline underline-offset-4">
                      {CONTACT}
                    </a>{" "}
                    and Adam will remove you by hand.
                  </p>
                </>
              ) : status === "done" ? (
                <>
                  <CheckCircle2 className="w-10 h-10 text-primary mx-auto mb-4" />
                  <h1 className="font-heading text-2xl font-bold mb-2">You're unsubscribed</h1>
                  <p className="text-muted-foreground">No more emails from Saltarelli Web Studio.</p>
                </>
              ) : (
                <>
                  <MailX className="w-10 h-10 text-primary mx-auto mb-4" />
                  <h1 className="font-heading text-2xl font-bold mb-2">Unsubscribe?</h1>
                  <p className="text-muted-foreground mb-6">
                    You'll stop getting event and tips emails from Saltarelli Web Studio.
                  </p>
                  <Button
                    type="button"
                    size="lg"
                    className="w-full min-h-[48px]"
                    onClick={confirm}
                    disabled={status === "working"}
                  >
                    {status === "working" ? "Unsubscribing…" : "Confirm unsubscribe"}
                  </Button>
                  {status === "error" && (
                    <p className="text-sm text-red-400 mt-4" role="alert">
                      Something went wrong. Try again, or email{" "}
                      <a href={`mailto:${CONTACT}`} className="underline">
                        {CONTACT}
                      </a>
                      .
                    </p>
                  )}
                </>
              )}
            </div>
          </div>
        </main>
        <Footer />
      </div>
    </>
  );
};

export default Unsubscribe;
