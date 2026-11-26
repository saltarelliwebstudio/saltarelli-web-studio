/**
 * Builds public/ai-operator-kit.pdf, the download behind the AI Operator Kit
 * gate (Adam, 11/26). Three pages: tools 1-4, tools 5-8, then the CTA.
 *
 *   node scripts/build-kit-pdf.mjs
 *
 * Re-run after changing TOOLS below. The PDF is committed, the build does not
 * regenerate it. CTA wording comes from ~/claude-life/cta.md ("Any 'Book a
 * call' → watch.saltarelliwebstudio.ca"); change it there first.
 */
import fs from "node:fs";
import path from "node:path";
import QRCode from "qrcode";

const ROOT = process.cwd();
const OUT = path.join(ROOT, "public", "ai-operator-kit.pdf");
const CTA_URL = "https://watch.saltarelliwebstudio.ca/?utm_source=kit_pdf&utm_medium=pdf&utm_campaign=ai_operator_kit";

const dataUri = (file, mime) =>
  `data:${mime};base64,${fs.readFileSync(path.join(ROOT, file)).toString("base64")}`;

const TOOLS = [
  {
    slug: "wispr", name: "Wispr Flow", category: "Voice Input", saved: "~2 hrs/week",
    what: "Dictate anything (emails, docs, AI prompts) at about 3x your typing speed, in any app.",
    how: "Every email, proposal and prompt I write starts as me talking. Between calls and shifts, I don't type.",
  },
  {
    slug: "granola", name: "Granola", category: "Meeting Notes", saved: "~3 hrs/week",
    what: "An AI notepad that listens in the background on every call and writes the notes for you.",
    how: "Runs on every sales and client call. After the call I pull the next steps and the exact words they used.",
  },
  {
    slug: "claudecode", name: "Claude Code", category: "Code & Build", saved: "~3 hrs/week",
    what: "Build real software by describing it in plain English: dashboards, automations, client tools.",
    how: "It builds and maintains my client dashboards, lead alerts and this website. It replaced a dev hire.",
  },
  {
    slug: "manus", name: "Manus", category: "Autonomous Agent", saved: "~2 hrs/week",
    what: "Hand it a multi-step task and walk away. It browses, researches, writes and comes back with the result.",
    how: "Research jobs I'd never get to: competitor checks, lead lists, \"find me every X in Niagara\".",
  },
  {
    slug: "opusclip", name: "Opus Clip", category: "Content Repurposing", saved: "~2 hrs/week",
    what: "Drop in one long video, get 7-10 short clips ready for Instagram, TikTok and YouTube.",
    how: "Every podcast and talk I record goes through it. One recording becomes a week of posts.",
  },
  {
    slug: "elevenlabs", name: "ElevenLabs", category: "Voice Cloning", saved: "~1 hr/week",
    what: "Clone your voice, or build AI voice agents that sound human on the phone.",
    how: "Voiceovers in my own voice without filming, and voice agents for client automation projects.",
  },
  {
    slug: "gamma", name: "Gamma", category: "Presentations", saved: "~1.5 hrs/week",
    what: "Good-looking decks generated in minutes from a prompt or a doc. No more hours in PowerPoint.",
    how: "Pitch decks and workshop slides. I give it the outline, it gives me a deck I only touch up.",
  },
  {
    slug: "notebooklm", name: "NotebookLM", category: "Research", saved: "~1 hr/week",
    what: "Upload any doc, PDF or video and ask it anything. Answers come with the source.",
    how: "I research a prospect's industry before a sales call, so I walk in knowing their world.",
  },
];

const logo = dataUri("scripts/assets/sws-logo-color-240.png", "image/png");
const toolLogo = (slug) => dataUri(`src/assets/tool-logos/${slug}.svg`, "image/svg+xml");

const card = (t, i) => `
  <div class="tool">
    <div class="tool-head">
      <div class="chip"><img src="${toolLogo(t.slug)}" alt=""></div>
      <div class="tool-title">
        <div class="cat">${String(i + 1).padStart(2, "0")} · ${t.category}</div>
        <div class="name">${t.name}</div>
      </div>
      <div class="saved">${t.saved}</div>
    </div>
    <p><b>What it does.</b> ${t.what}</p>
    <p><b>How I use it.</b> ${t.how}</p>
  </div>`;

const header = (sub) => `
  <div class="band">
    <img class="logo" src="${logo}" alt="Saltarelli Web Studio">
    <div>
      <div class="kicker">Free resource · Adam Saltarelli</div>
      <div class="title">AI <span>Operator</span> Kit</div>
      <div class="sub">${sub}</div>
    </div>
  </div>`;

const footer = (n) => `<div class="foot"><span>saltarelliwebstudio.ca</span><span>${n} / 3</span></div>`;

async function main() {
  const qr = await QRCode.toDataURL(CTA_URL, { margin: 1, width: 600, color: { dark: "#0b0817", light: "#ffffff" } });

  const html = `<!doctype html><html><head><meta charset="utf-8"><style>
    @page { size: Letter; margin: 0; }
    * { box-sizing: border-box; }
    body { margin: 0; font-family: "Poppins", "Inter", -apple-system, "Helvetica Neue", Arial, sans-serif; color: #1b1530; }
    .page { width: 8.5in; height: 11in; padding: 0.55in 0.6in 0.5in; position: relative; page-break-after: always; overflow: hidden; }
    .page:last-child { page-break-after: auto; }
    .band { display: flex; gap: 18px; align-items: center; background: #0b0817; color: #fff; border-radius: 18px; padding: 22px 26px; margin-bottom: 22px; }
    .band .logo { width: 70px; height: 70px; border-radius: 50%; background: #fff; }
    .kicker { font-size: 10px; letter-spacing: 2px; text-transform: uppercase; color: #FF8519; font-weight: 700; }
    .title { font-size: 34px; font-weight: 800; line-height: 1.05; margin-top: 2px; }
    .title span { color: #FF8519; }
    .sub { font-size: 12.5px; color: #cfc9e6; margin-top: 6px; }
    .intro { font-size: 13px; line-height: 1.55; margin: 0 0 16px; color: #3a3352; }
    .tool { border: 1px solid #e6e2f0; border-left: 4px solid #FF8519; border-radius: 12px; padding: 14px 16px; margin-bottom: 13px; }
    .tool-head { display: flex; align-items: center; gap: 12px; margin-bottom: 6px; }
    .chip { width: 38px; height: 38px; border-radius: 10px; background: #fff; border: 1px solid #e6e2f0; display: flex; align-items: center; justify-content: center; }
    .chip img { width: 22px; height: 22px; }
    .tool-title { flex: 1; }
    .cat { font-size: 9px; letter-spacing: 1.6px; text-transform: uppercase; color: #a855f7; font-weight: 700; }
    .name { font-size: 17px; font-weight: 700; }
    .saved { font-size: 10px; font-weight: 700; color: #c25a00; background: #fff1e5; border-radius: 6px; padding: 3px 8px; }
    .tool p { margin: 4px 0 0; font-size: 12px; line-height: 1.5; color: #3a3352; }
    .tool p b { color: #1b1530; }
    .foot { position: absolute; left: 0.6in; right: 0.6in; bottom: 0.35in; display: flex; justify-content: space-between; font-size: 9.5px; color: #8a83a3; }
    .cta { background: #0b0817; color: #fff; border-radius: 22px; padding: 44px 40px; text-align: center; margin-top: 30px; }
    .cta h2 { font-size: 34px; margin: 0 0 12px; line-height: 1.15; }
    .cta h2 span { color: #FF8519; }
    .cta p { font-size: 14px; color: #cfc9e6; line-height: 1.6; margin: 0 auto 22px; max-width: 5.4in; }
    .cta .qr { width: 2.1in; height: 2.1in; background: #fff; padding: 10px; border-radius: 14px; }
    .cta .url { display: inline-block; margin-top: 18px; font-size: 20px; font-weight: 800; color: #FF8519; text-decoration: none; }
    .cta .small { font-size: 11px; color: #8a83a3; margin-top: 10px; }
    .totals { display: flex; gap: 14px; margin: 26px 0 0; }
    .totals div { flex: 1; border: 1px solid #e6e2f0; border-radius: 12px; padding: 14px; text-align: center; }
    .totals b { display: block; font-size: 26px; color: #FF8519; }
    .totals span { font-size: 10px; letter-spacing: 1.5px; text-transform: uppercase; color: #6b6485; }
  </style></head><body>
    <section class="page">
      ${header("The exact 8 tools I use to run a full agency solo and save 10+ hours every week.")}
      <p class="intro">No fluff, no affiliate links. These are the tools I actually open every day running Saltarelli Web Studio.
      For each one: what it does, and how I use it. Most have a free plan, so you can try all eight this week for $0.</p>
      ${TOOLS.slice(0, 4).map((t, i) => card(t, i)).join("")}
      ${footer(1)}
    </section>
    <section class="page">
      ${header("Tools 5 to 8")}
      ${TOOLS.slice(4).map((t, i) => card(t, i + 4)).join("")}
      <div class="totals">
        <div><b>8</b><span>Tools</span></div>
        <div><b>10+</b><span>Hrs saved / week</span></div>
        <div><b>$0</b><span>Cost to start</span></div>
      </div>
      ${footer(2)}
    </section>
    <section class="page">
      ${header("Tools are the easy part. Setting them up for your business is where the hours come back.")}
      <div class="cta">
        <h2>Want this set up<br>for <span>your business?</span></h2>
        <p>Watch the short video, then book your free Google check. Fifteen minutes, no pitch, and you'll leave knowing where your calls and hours are leaking.</p>
        <img class="qr" src="${qr}" alt="QR code to watch.saltarelliwebstudio.ca">
        <br><a class="url" href="${CTA_URL}">watch.saltarelliwebstudio.ca</a>
        <div class="small">Scan the code or tap the link · Adam Saltarelli, Saltarelli Web Studio · Niagara, Ontario</div>
      </div>
      ${footer(3)}
    </section>
  </body></html>`;

  const { default: puppeteer } = await import("puppeteer");
  const browser = await puppeteer.launch({ headless: true });
  try {
    const page = await browser.newPage();
    await page.setContent(html, { waitUntil: "load" });
    await page.pdf({ path: OUT, format: "Letter", printBackground: true, preferCSSPageSize: true });
  } finally {
    await browser.close();
  }
  console.log(`[kit-pdf] wrote ${path.relative(ROOT, OUT)} (${(fs.statSync(OUT).size / 1024).toFixed(0)} KB)`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
