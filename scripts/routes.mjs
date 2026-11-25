/**
 * Single source of truth for every public route.
 *
 * Consumed by:
 *   - scripts/prerender.mjs       (which routes to snapshot)
 *   - scripts/generate-sitemap.mjs (which URLs go in sitemap.xml)
 *
 * Adding a route here is the ONLY step needed to get it prerendered AND
 * into the sitemap. Previously the sitemap was hand-maintained, which is
 * why /get-started was live but missing from it for months.
 */

import { readFileSync } from "node:fs";

export const SITE_URL = "https://saltarelliwebstudio.ca";

/**
 * Event pages come from src/lib/events.ts (one object per event). That file is
 * TypeScript, so read the slugs out of it rather than keeping a second list
 * here that would drift. Every event (past ones too) keeps its page.
 */
const EVENTS_SOURCE = "src/lib/events.ts";
const EVENT_SLUGS = [
  ...readFileSync(new URL(`../${EVENTS_SOURCE}`, import.meta.url), "utf8").matchAll(/^\s{4}slug:\s*"([a-z0-9-]+)"/gm),
].map((m) => m[1]);
if (EVENT_SLUGS.length === 0) throw new Error(`routes.mjs: no event slugs found in ${EVENTS_SOURCE}`);

/**
 * `source` is the page component backing the route. generate-sitemap.mjs reads
 * its last commit date for <lastmod>, so the sitemap reports when a page really
 * changed rather than stamping every URL with the build date.
 *
 * @type {{ path: string, source: string, changefreq: string, priority: string }[]}
 */
export const ROUTES = [
  { path: "/", source: "src/pages/Index.tsx", changefreq: "weekly", priority: "1.0" },
  { path: "/portfolio", source: "src/pages/Portfolio.tsx", changefreq: "weekly", priority: "0.8" },
  { path: "/google-ads-niagara", source: "src/pages/GoogleAdsNiagara.tsx", changefreq: "monthly", priority: "0.9" },
  { path: "/web-design-port-colborne", source: "src/pages/WebDesignPortColborne.tsx", changefreq: "monthly", priority: "0.8" },
  { path: "/web-design-welland", source: "src/pages/WebDesignWelland.tsx", changefreq: "monthly", priority: "0.8" },
  { path: "/web-design-st-catharines", source: "src/pages/WebDesignStCatharines.tsx", changefreq: "monthly", priority: "0.8" },
  { path: "/web-design-fort-erie", source: "src/pages/WebDesignFortErie.tsx", changefreq: "monthly", priority: "0.8" },
  { path: "/web-design-crystal-beach", source: "src/pages/WebDesignCrystalBeach.tsx", changefreq: "monthly", priority: "0.8" },
  { path: "/web-design-niagara-falls", source: "src/pages/WebDesignNiagaraFalls.tsx", changefreq: "monthly", priority: "0.8" },
  { path: "/web-design-grimsby", source: "src/pages/WebDesignGrimsby.tsx", changefreq: "monthly", priority: "0.8" },
  { path: "/web-design-fonthill-pelham", source: "src/pages/WebDesignFonthillPelham.tsx", changefreq: "monthly", priority: "0.8" },
  { path: "/web-design-thorold-niagara-on-the-lake", source: "src/pages/WebDesignThoroldNotl.tsx", changefreq: "monthly", priority: "0.8" },
  { path: "/refer", source: "src/pages/Refer.tsx", changefreq: "monthly", priority: "0.6" },
  { path: "/get-started", source: "src/pages/GetStarted.tsx", changefreq: "monthly", priority: "0.7" },
  { path: "/score", source: "src/pages/GetFoundScore.tsx", changefreq: "monthly", priority: "0.6" },
  { path: "/free-resources", source: "src/pages/FreeResources.tsx", changefreq: "monthly", priority: "0.7" },
  { path: "/ai-operator-kit", source: "src/pages/AiOperatorKit.tsx", changefreq: "monthly", priority: "0.7" },
  { path: "/events", source: "src/pages/Events.tsx", changefreq: "weekly", priority: "0.7" },
  ...EVENT_SLUGS.map((slug) => ({
    path: `/events/${slug}`,
    source: EVENTS_SOURCE,
    changefreq: "weekly",
    priority: "0.7",
  })),
  { path: "/about", source: "src/pages/About.tsx", changefreq: "monthly", priority: "0.5" },
  { path: "/sms", source: "src/pages/SmsOptIn.tsx", changefreq: "yearly", priority: "0.3" },
  { path: "/privacy", source: "src/pages/Privacy.tsx", changefreq: "yearly", priority: "0.2" },
  { path: "/terms", source: "src/pages/Terms.tsx", changefreq: "yearly", priority: "0.2" },
];

/**
 * Routes to snapshot but NOT list in the sitemap.
 * `outFile` overrides the default `<path>/index.html` placement.
 */
export const EXTRA_PRERENDER = [
  // Vercel's error phase serves /404.html; it currently doesn't exist.
  { path: "/__not-found", outFile: "404.html" },
];
