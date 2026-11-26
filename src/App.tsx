import React, { Suspense } from "react";
import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route } from "react-router-dom";
import { HelmetProvider } from "react-helmet-async";
import { ScrollToTop } from "@/components/ScrollToTop";
import { PageTracker } from "@/components/PageTracker";
import { StickyBookButton } from "@/components/StickyBookButton";
import { Chatbot } from "@/components/Chatbot";
import { DemoPopup } from "@/components/DemoPopup";
import { AnnouncementBanner } from "@/components/AnnouncementBanner";
import { Analytics } from "@vercel/analytics/react";
import { SpeedInsights } from "@vercel/speed-insights/react";
import Index from "./pages/Index";

const About = React.lazy(() => import("./pages/About"));
import Privacy from "./pages/Privacy";
import Terms from "./pages/Terms";
import SmsOptIn from "./pages/SmsOptIn";
import Refer from "./pages/Refer";
const Portfolio = React.lazy(() => import("./pages/Portfolio"));
const GoogleAdsNiagara = React.lazy(() => import("./pages/GoogleAdsNiagara"));
const GetStarted = React.lazy(() => import("./pages/GetStarted"));
const AiOperatorKit = React.lazy(() => import("./pages/AiOperatorKit"));
const GetFoundScore = React.lazy(() => import("./pages/GetFoundScore"));
const FreeResources = React.lazy(() => import("./pages/FreeResources"));
const Events = React.lazy(() => import("./pages/Events"));
const EventDetail = React.lazy(() => import("./pages/EventDetail"));
const Unsubscribe = React.lazy(() => import("./pages/Unsubscribe"));
const TextLead = React.lazy(() => import("./pages/TextLead"));
const NotFound = React.lazy(() => import("./pages/NotFound"));
const WebDesignPortColborne = React.lazy(() => import("./pages/WebDesignPortColborne"));
const WebDesignWelland = React.lazy(() => import("./pages/WebDesignWelland"));
const WebDesignFortErie = React.lazy(() => import("./pages/WebDesignFortErie"));
const WebDesignCrystalBeach = React.lazy(() => import("./pages/WebDesignCrystalBeach"));
const WebDesignStCatharines = React.lazy(() => import("./pages/WebDesignStCatharines"));
const WebDesignNiagaraFalls = React.lazy(() => import("./pages/WebDesignNiagaraFalls"));
const WebDesignGrimsby = React.lazy(() => import("./pages/WebDesignGrimsby"));
const WebDesignFonthillPelham = React.lazy(() => import("./pages/WebDesignFonthillPelham"));
const WebDesignThoroldNotl = React.lazy(() => import("./pages/WebDesignThoroldNotl"));

const queryClient = new QueryClient();

const App = () => (
  <HelmetProvider>
  <QueryClientProvider client={queryClient}>
    <TooltipProvider>
      <Toaster />
      <Sonner />
      <BrowserRouter>
        {/* Countdown to the Dec 4 workshop (src/lib/liveSession.ts). Hides itself at the start time. */}
        <AnnouncementBanner />
        <ScrollToTop />
        <PageTracker />
        <Suspense fallback={<div className="min-h-screen" />}>
        <Routes>
          <Route path="/" element={<Index />} />
          <Route path="/about" element={<About />} />
          <Route path="/privacy" element={<Privacy />} />
          <Route path="/terms" element={<Terms />} />
          <Route path="/sms" element={<SmsOptIn />} />
          <Route path="/refer" element={<Refer />} />
          <Route path="/portfolio" element={<Portfolio />} />
          {/* Service page. Also in scripts/routes.mjs (prerender + sitemap). */}
          <Route path="/google-ads-niagara" element={<GoogleAdsNiagara />} />
          <Route path="/get-started" element={<GetStarted />} />
          <Route path="/ai-operator-kit" element={<AiOperatorKit />} />
          <Route path="/score" element={<GetFoundScore />} />
          <Route path="/free-resources" element={<FreeResources />} />
          {/* Events (src/lib/events.ts). Slugs are picked up by scripts/routes.mjs. */}
          <Route path="/events" element={<Events />} />
          <Route path="/events/:slug" element={<EventDetail />} />
          <Route path="/unsubscribe" element={<Unsubscribe />} />
          <Route path="/text" element={<TextLead />} />

          {/* Niagara city landing pages. Also listed in scripts/routes.mjs,
              which drives both prerendering and sitemap.xml. */}
          <Route path="/web-design-port-colborne" element={<WebDesignPortColborne />} />
          <Route path="/web-design-welland" element={<WebDesignWelland />} />
          <Route path="/web-design-fort-erie" element={<WebDesignFortErie />} />
          <Route path="/web-design-crystal-beach" element={<WebDesignCrystalBeach />} />
          <Route path="/web-design-st-catharines" element={<WebDesignStCatharines />} />
          <Route path="/web-design-niagara-falls" element={<WebDesignNiagaraFalls />} />
          <Route path="/web-design-grimsby" element={<WebDesignGrimsby />} />
          <Route path="/web-design-fonthill-pelham" element={<WebDesignFonthillPelham />} />
          <Route path="/web-design-thorold-niagara-on-the-lake" element={<WebDesignThoroldNotl />} />

          {/* ADD ALL CUSTOM ROUTES ABOVE THE CATCH-ALL "*" ROUTE */}
          <Route path="*" element={<NotFound />} />
        </Routes>
        </Suspense>
        <StickyBookButton />
        <Chatbot />
        <DemoPopup />
      </BrowserRouter>
      <Analytics />
      <SpeedInsights />
    </TooltipProvider>
  </QueryClientProvider>
  </HelmetProvider>
);

export default App;
