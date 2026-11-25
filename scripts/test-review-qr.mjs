/**
 * End-to-end check for the Review QR wallpaper on /free-resources.
 *
 *   npm run build:seo && node scripts/test-review-qr.mjs
 *
 * Serves dist/, drives headless Chrome through the real page, and MOCKS every
 * Supabase call (the Hub subscribe endpoint and the page-view tracker), so no
 * live endpoint ever sees test data. Every other third-party request is aborted.
 *
 * Proves:
 *  - a non-Google link is refused and the download stays locked
 *  - the wallpaper downloads with NO email; the Hub is called only when the
 *    (unticked by default) opt-in box is ticked, with name + email
 *  - on submit the Hub subscribe path is called with source "qr-wallpaper"
 *  - the PNG downloads, is 1290x2796, and its QR DECODES to the pasted URL
 *  - the QR sits below the iOS clock area (top 28%)
 *  - qr_start fires once and qr_download fires, both carrying ?src=
 *  - a Hub failure still hands over the wallpaper
 */

import http from "node:http";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import puppeteer from "puppeteer";
import jsQR from "jsqr";
import { PNG } from "pngjs";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, "..");
const DIST = path.join(ROOT, "dist");
const CLEAR_TOP = 786;
const MIME = { ".html": "text/html", ".js": "text/javascript", ".css": "text/css", ".png": "image/png", ".webp": "image/webp", ".svg": "image/svg+xml", ".jpg": "image/jpeg", ".woff2": "font/woff2", ".woff": "font/woff", ".ico": "image/x-icon" };

if (!fs.existsSync(path.join(DIST, "free-resources", "index.html"))) {
  console.error("dist/free-resources/index.html missing. Run npm run build:seo first.");
  process.exit(1);
}

const shell = fs.readFileSync(path.join(DIST, "index.html"));
const server = http.createServer((req, res) => {
  const p = decodeURIComponent((req.url || "/").split("?")[0]);
  let f = path.join(DIST, p);
  if (fs.existsSync(f) && fs.statSync(f).isDirectory()) f = path.join(f, "index.html");
  if (f.startsWith(DIST) && fs.existsSync(f) && fs.statSync(f).isFile()) {
    res.writeHead(200, { "Content-Type": MIME[path.extname(f)] || "application/octet-stream" });
    return fs.createReadStream(f).pipe(res);
  }
  res.writeHead(200, { "Content-Type": "text/html" });
  res.end(shell);
});
await new Promise((r) => server.listen(0, "127.0.0.1", r));
// PageTracker drops events on localhost/127.0.0.1 (so dev never writes prod
// analytics). Serve under a non-local name mapped to 127.0.0.1 so qr_start /
// qr_download still fire; they are captured in-page and never sent anywhere.
const TEST_HOST = "qr-test.sws.invalid";
const BASE = `http://${TEST_HOST}:${server.address().port}`;

let failures = 0;
const ok = (cond, msg) => {
  console.log(`${cond ? "  PASS" : "  FAIL"}  ${msg}`);
  if (!cond) failures++;
};

const CORS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "*",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

function decodePng(file) {
  const png = PNG.sync.read(fs.readFileSync(file));
  const code = jsQR(new Uint8ClampedArray(png.data), png.width, png.height);
  return { width: png.width, height: png.height, code };
}

async function run(browser, { label, url, expect = url, business, logo, color, hubStatus, optIn = true, typedEmailNoTick = false }) {
  console.log(`\n▶ ${label}`);
  const page = await browser.newPage();
  await page.setViewport({ width: 1280, height: 900 });
  const dl = fs.mkdtempSync(path.join(os.tmpdir(), "qr-dl-"));
  const cdp = await page.createCDPSession();
  await cdp.send("Browser.setDownloadBehavior", { behavior: "allow", downloadPath: dl, eventsEnabled: true });

  const signups = [];
  const events = [];
  await page.setRequestInterception(true);
  page.on("request", (req) => {
    const u = req.url();
    if (u.startsWith(BASE)) return req.continue();
    if (u.includes(".supabase.co/functions/v1/event-signup")) {
      if (req.method() === "OPTIONS") return req.respond({ status: 204, headers: CORS });
      signups.push(JSON.parse(req.postData() || "{}"));
      return req.respond({
        status: hubStatus,
        headers: { ...CORS, "Content-Type": "application/json" },
        body: JSON.stringify(hubStatus === 200 ? { ok: true } : { error: "server_error", message: "mock failure" }),
      });
    }
    if (u.includes(".supabase.co/functions/v1/track-pageview")) {
      try {
        const b = JSON.parse(req.postData() || "{}");
        if (b.type === "event") events.push(b);
      } catch {
        /* ignore */
      }
      return req.respond({ status: 200, headers: CORS, body: "{}" });
    }
    return req.abort(); // GA, Calendly, Vercel, anything else external
  });

  // PageTracker sends with navigator.sendBeacon, whose Blob body request
  // interception can't read. Record the beacons in the page instead (and
  // don't send them anywhere).
  await page.evaluateOnNewDocument(() => {
    window.__beacons = [];
    navigator.sendBeacon = (u, body) => {
      if (body && typeof body.text === "function") body.text().then((t) => window.__beacons.push({ u: String(u), t }));
      return true;
    };
  });

  await page.goto(`${BASE}/free-resources?src=test#review-qr`, { waitUntil: "networkidle0" });
  await page.waitForSelector('[data-testid="qr-wallpaper-canvas"]');

  // 1. A non-Google link is refused.
  await page.type('input[name="qr_business"]', business);
  await page.type('input[name="qr_review_link"]', "https://maps.google.com/?cid=123");
  await page.focus('input[name="qr_business"]'); // blur the link field
  const refused = await page.$eval("#qr-link-msg", (el) => el.textContent || "");
  ok(/isn't a Google review link/.test(refused), "non-review link is refused with a fix-it message");

  // 2. Valid link is accepted.
  await page.$eval('input[name="qr_review_link"]', (el) => {
    const set = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value").set;
    set.call(el, "");
    el.dispatchEvent(new Event("input", { bubbles: true }));
  });
  await page.type('input[name="qr_review_link"]', url);
  const accepted = await page.$eval("#qr-link-msg", (el) => el.textContent || "");
  ok(/looks good/.test(accepted), "valid review link accepted");

  if (logo) {
    const input = await page.$('input[name="qr_logo"]');
    await input.uploadFile(logo);
    await page.waitForFunction(() => document.body.innerText.includes("Change logo"));
  }
  if (color) {
    await page.$eval(
      'input[name="qr_color"]',
      (el, c) => {
        const set = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value").set;
        set.call(el, c);
        el.dispatchEvent(new Event("input", { bubbles: true }));
      },
      color,
    );
  }

  const submit = 'form[aria-label$="builder"] button[type="submit"]';
  const waitPng = async () => {
    const deadline = Date.now() + 15000;
    while (Date.now() < deadline) {
      const f = fs.readdirSync(dl).find((x) => x.endsWith(".png"));
      if (f) return f;
      await new Promise((r) => setTimeout(r, 200));
    }
    return undefined;
  };
  ok(!(await page.$eval('input[name="qr_consent"]', (el) => el.checked)), "opt-in box starts unticked");
  let file;

  if (!optIn) {
    // 3a. CASL path: no email, no tick -> the wallpaper still downloads, Hub never called.
    //     Typing an email without ticking must not subscribe either.
    if (typedEmailNoTick) await page.type('input[name="qr_email"]', "not-opted-in@example.com");
    await page.click(submit);
    file = await waitPng();
    ok(Boolean(file), `PNG downloaded with no opt-in (${file || "none"})`);
    await new Promise((r) => setTimeout(r, 500));
    ok(signups.length === 0, `Hub subscribe NOT called without the tick (got ${signups.length})`);
  } else {
    // 3b. Ticked but no name/email -> asks for them, nothing downloads or sends.
    await page.click('input[name="qr_consent"]');
    await page.click(submit);
    await new Promise((r) => setTimeout(r, 400));
    ok(signups.length === 0 && fs.readdirSync(dl).length === 0, "ticked opt-in without name/email is held with a message");
    ok(await page.evaluate(() => document.body.innerText.includes("untick the box to just download")), "message offers untick-to-download");

    // 3c. Ticked + name + email -> download AND one Hub subscribe (mocked).
    await page.type('input[name="qr_first_name"]', "Testy");
    await page.type('input[name="qr_email"]', "qa-test@example.com");
    await page.click(submit);
    file = await waitPng();
    ok(Boolean(file), `PNG downloaded with opt-in (${file || "none"})`);
    ok(signups.length === 1, `Hub subscribe called once (got ${signups.length})`);
    const s = signups[0] || {};
    ok(s.mode === "subscribe" && s.source === "qr-wallpaper" && s.consent === true, `subscribe body: mode=${s.mode} source=${s.source} consent=${s.consent}`);
    ok(s.first_name === "Testy" && s.email === "qa-test@example.com" && s.company_website === "", "subscribe body carries name, email, empty honeypot");
    ok(s.utm?.src === "test", `utm.src passed through (${JSON.stringify(s.utm)})`);
  }

  if (file) {
    await new Promise((r) => setTimeout(r, 300));
    const { width, height, code } = decodePng(path.join(dl, file));
    ok(width === 1290 && height === 2796, `PNG is ${width}x${height}`);
    ok(code?.data === expect, `QR decodes to the review URL\n          got:  ${code?.data}\n          want: ${expect}`);
    const top = code ? Math.min(code.location.topLeftCorner.y, code.location.topRightCorner.y) : -1;
    ok(top >= CLEAR_TOP, `QR top edge y=${Math.round(top)} is below the clock area (${CLEAR_TOP})`);
    fs.copyFileSync(path.join(dl, file), path.join(os.tmpdir(), `qr-test-${label.replace(/\W+/g, "-")}.png`));
  }

  await new Promise((r) => setTimeout(r, 300));
  for (const b of await page.evaluate(() => window.__beacons)) {
    try {
      const j = JSON.parse(b.t);
      if (j.type === "event") events.push(j);
    } catch {
      /* ignore */
    }
  }
  const starts = events.filter((e) => e.event === "qr_start");
  const downloads = events.filter((e) => e.event === "qr_download");
  ok(starts.length === 1 && starts[0].metadata?.source === "test", `qr_start fired once with source=test (${starts.length})`);
  ok(downloads.length === 1 && downloads[0].metadata?.source === "test", `qr_download fired with source=test (${downloads.length})`);
  ok(await page.evaluate(() => document.body.innerText.includes("Your wallpaper is ready")), "success state shown");
  ok(Boolean(await page.$('[data-testid="qr-wallpaper-result"]')), "inline image shown for iPhone press-and-hold save");

  await page.close();
}

const browser = await puppeteer.launch({ headless: true, args: ["--no-sandbox", `--host-resolver-rules=MAP ${TEST_HOST} 127.0.0.1`] });
try {
  await run(browser, {
    label: "g.page link + logo + brand colour",
    url: "https://g.page/r/CQeXamPLE1234EBM/review",
    business: "Powell Electrical",
    logo: path.join(ROOT, "src/assets/sws-logo.png"),
    color: "#1e90ff",
    hubStatus: 200,
  });
  await run(browser, {
    label: "messy paste (no https, tracking param) is normalised",
    url: "g.page/r/CQeXamPLE1234EBM/review?rc=1#x",
    expect: "https://g.page/r/CQeXamPLE1234EBM/review",
    business: "Joe's Roofing",
    logo: null,
    color: "#22aa55",
    hubStatus: 200,
  });
  await run(browser, {
    label: "writereview placeid link, no logo, long name, Hub down",
    url: "https://search.google.com/local/writereview?placeid=ChIJN1t_tDeuEmsRUsoyG83frY4",
    business: "Niagara Heritage Plumbing Heating and Drain Cleaning Services",
    logo: null,
    color: null,
    hubStatus: 500,
  });
  await run(browser, {
    label: "no email at all: download works, Hub never called",
    url: "https://g.page/r/CQeXamPLE1234EBM/review",
    business: "Powell Electrical",
    logo: null,
    color: null,
    hubStatus: 200,
    optIn: false,
  });
  await run(browser, {
    label: "email typed but box NOT ticked: download works, Hub never called",
    url: "https://g.page/r/CQeXamPLE1234EBM/review",
    business: "Joe's Roofing",
    logo: null,
    color: null,
    hubStatus: 200,
    optIn: false,
    typedEmailNoTick: true,
  });
} finally {
  await browser.close();
  server.close();
}

console.log(failures ? `\n✗ ${failures} check(s) failed` : "\n✓ all checks passed");
process.exit(failures ? 1 : 0);
