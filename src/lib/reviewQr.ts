import QRCode from "qrcode";

/**
 * Review QR lock-screen wallpaper, drawn client-side on a canvas.
 *
 * Port of ~/.claude/skills/review-qr-wallpaper/scripts/generate_review_wallpaper.py
 * (the version Adam builds by hand for clients). Same layout rules:
 *  - 1290 x 2796, an iPhone Pro Max lock screen. Smaller iPhones scale it down.
 *  - Nothing above 28% of the height: on iOS 16+ the clock block reaches that far
 *    (Adam saw a logo land under the clock on a real phone, 2026-08-16).
 *  - Bottom kept clear of the flashlight / camera buttons and home indicator.
 *  - QR is error-correction M with a whole number of pixels per module, dark ink on
 *    white with a 4-module quiet zone. The brand colour is only ever an accent; it
 *    never touches the code, so no colour pick can make it unscannable.
 */

export const WALLPAPER_W = 1290;
export const WALLPAPER_H = 2796;
/** 262/932 of the height, same as the Python generator. */
export const CLEAR_TOP = 786;
export const CLEAR_BOTTOM = 285;

const INK = "#15171C";
const FONT = '-apple-system, "Helvetica Neue", Helvetica, Arial, sans-serif';
const SIDE_PAD = 90;
const QR_TARGET = 690;
const QR_MIN = 480;

export const DEFAULT_BRAND_COLOR = "#FF8519";
export const WALLPAPER_HEADLINE = "Scan to leave us a review";

/**
 * Google review links an owner can paste:
 *  - https://g.page/r/<id>/review           (Business Profile "Ask for reviews" share link)
 *  - https://search.google.com/local/writereview?placeid=<place id>
 * Returns the cleaned https URL, or an error a business owner can act on.
 */
export function validateReviewUrl(raw: string): { ok: true; url: string } | { ok: false; error: string } {
  const trimmed = raw.trim();
  if (!trimmed) return { ok: false, error: "Paste your Google review link." };
  let u: URL;
  try {
    u = new URL(/^https?:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`);
  } catch {
    return { ok: false, error: "That doesn't look like a link. Copy it again from Google." };
  }
  if (trimmed.length > 500) return { ok: false, error: "That link is too long. Copy the short review link from Google." };
  const host = u.hostname.toLowerCase().replace(/^www\./, "");
  // Rebuilt from the parts that matter, never passed through: drops tracking
  // params / hashes (keeps the QR small) and always lands on the write-a-review
  // box, not the profile.
  if (host === "g.page") {
    const short = u.pathname.match(/^\/r\/([A-Za-z0-9_-]{6,100})(?:\/review)?\/?$/);
    if (short) return { ok: true, url: `https://g.page/r/${short[1]}/review` };
    // Older profiles: custom short name, g.page/<name>/review
    const named = u.pathname.match(/^\/([A-Za-z0-9_-]{3,100})\/review\/?$/);
    if (named && named[1] !== "r") return { ok: true, url: `https://g.page/${named[1]}/review` };
  }
  const placeId = u.searchParams.get("placeid") || "";
  if (
    host === "search.google.com" &&
    u.pathname.replace(/\/$/, "") === "/local/writereview" &&
    /^[A-Za-z0-9_-]{10,200}$/.test(placeId)
  ) {
    return { ok: true, url: `https://search.google.com/local/writereview?placeid=${placeId}` };
  }
  return {
    ok: false,
    error:
      "That isn't a Google review link. It should start with g.page/r/ or search.google.com/local/writereview. Follow the 3 steps below to grab the right one.",
  };
}

export function slugify(name: string): string {
  return (
    name
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "") || "my-business"
  );
}

export type WallpaperInput = {
  businessName: string;
  reviewUrl: string;
  brandColor: string;
  logo?: HTMLImageElement | null;
};

function initials(name: string): string {
  const words = name.trim().split(/\s+/).filter(Boolean);
  if (words.length === 0) return "★";
  return (words[0][0] + (words.length > 1 ? words[1][0] : "")).toUpperCase();
}

/** Greedy word wrap, max `maxLines`, last line ellipsised if it still overflows. */
function wrap(ctx: CanvasRenderingContext2D, text: string, maxWidth: number, maxLines: number): string[] {
  const words = text.split(/\s+/).filter(Boolean);
  const lines: string[] = [];
  let line = "";
  for (const w of words) {
    const test = line ? `${line} ${w}` : w;
    if (ctx.measureText(test).width <= maxWidth || !line) line = test;
    else {
      lines.push(line);
      line = w;
    }
  }
  if (line) lines.push(line);
  if (lines.length > maxLines) {
    const kept = lines.slice(0, maxLines);
    let last = kept[maxLines - 1];
    while (last.length > 1 && ctx.measureText(`${last}…`).width > maxWidth) last = last.slice(0, -1);
    kept[maxLines - 1] = `${last.trimEnd()}…`;
    return kept;
  }
  // A single word wider than the column: shrink handled by caller via font size.
  return lines;
}

function roundRect(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

/** Fit `text` on one line by stepping the font size down, never below `min`. */
function fitFont(ctx: CanvasRenderingContext2D, text: string, weight: number, size: number, min: number, maxWidth: number) {
  let s = size;
  ctx.font = `${weight} ${s}px ${FONT}`;
  while (s > min && ctx.measureText(text).width > maxWidth) {
    s -= 2;
    ctx.font = `${weight} ${s}px ${FONT}`;
  }
  return s;
}

/**
 * Draw the wallpaper onto `canvas` (resized to 1290 x 2796).
 * Returns the QR's bounding box in canvas pixels, used by tests and by the
 * clock-area assertion.
 */
export function drawWallpaper(canvas: HTMLCanvasElement, input: WallpaperInput) {
  canvas.width = WALLPAPER_W;
  canvas.height = WALLPAPER_H;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Canvas not supported");
  const accent = /^#[0-9a-f]{6}$/i.test(input.brandColor) ? input.brandColor : DEFAULT_BRAND_COLOR;
  const name = input.businessName.trim() || "Your Business";
  const colW = WALLPAPER_W - SIDE_PAD * 2;
  const cx = WALLPAPER_W / 2;

  // Background: dark ink with a soft lift behind the code, plus an accent glow.
  ctx.fillStyle = INK;
  ctx.fillRect(0, 0, WALLPAPER_W, WALLPAPER_H);
  const lift = ctx.createRadialGradient(cx, WALLPAPER_H * 0.34, 0, cx, WALLPAPER_H * 0.34, WALLPAPER_H * 0.6);
  lift.addColorStop(0, "#262A33");
  lift.addColorStop(1, INK);
  ctx.fillStyle = lift;
  ctx.fillRect(0, 0, WALLPAPER_W, WALLPAPER_H);
  ctx.save();
  ctx.globalAlpha = 0.14;
  const glow = ctx.createRadialGradient(cx, WALLPAPER_H * 0.45, 0, cx, WALLPAPER_H * 0.45, 800);
  glow.addColorStop(0, accent);
  glow.addColorStop(1, "rgba(0,0,0,0)");
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, WALLPAPER_W, WALLPAPER_H);
  ctx.restore();

  // ── Measure the column so it can be centred in the safe band ──
  const qr = QRCode.create(input.reviewUrl, { errorCorrectionLevel: "M" });
  const modules = qr.modules.size + 8; // 4-module quiet zone each side

  const MARK = 250;
  const nameSize = fitFont(ctx, name, 800, 90, 60, colW);
  const nameLines = wrap(ctx, name, colW, 2);
  const nameLineH = nameSize * 1.15;
  const headSize = fitFont(ctx, WALLPAPER_HEADLINE, 800, 80, 60, colW);
  const headLines = wrap(ctx, WALLPAPER_HEADLINE, colW, 2);
  const headLineH = headSize * 1.2;
  const STARS = 80;
  const FOOT = 45;
  const CAP = 45;

  const fixed =
    MARK + 60 + nameLines.length * nameLineH + 70 + headLines.length * headLineH + 36 + STARS + 66 + /* card pad */ 60 + 36 + FOOT + 42 + 54 + CAP;
  const band = WALLPAPER_H - CLEAR_TOP - CLEAR_BOTTOM;
  const qrBudget = Math.max(QR_MIN, Math.min(QR_TARGET, band - fixed));
  const ppm = Math.max(3, Math.floor(qrBudget / modules));
  const qrSize = ppm * modules;
  const total = fixed + qrSize;
  let y = CLEAR_TOP + Math.max(0, (band - total) / 2);

  // ── Mark: logo in a light circle, or initials in the brand colour ──
  ctx.save();
  ctx.shadowColor = "rgba(0,0,0,0.4)";
  ctx.shadowBlur = 60;
  ctx.shadowOffsetY = 15;
  ctx.beginPath();
  ctx.arc(cx, y + MARK / 2, MARK / 2, 0, Math.PI * 2);
  ctx.fillStyle = "#F4F6FA";
  ctx.fill();
  ctx.restore();
  if (input.logo && input.logo.naturalWidth > 0) {
    const inner = MARK - 24;
    const img = input.logo;
    // Contain, not cover: most trades logos are wordmarks and cropping cuts the name.
    const scale = Math.min(inner / img.naturalWidth, inner / img.naturalHeight) * 0.86;
    const w = img.naturalWidth * scale;
    const h = img.naturalHeight * scale;
    ctx.save();
    ctx.beginPath();
    ctx.arc(cx, y + MARK / 2, inner / 2, 0, Math.PI * 2);
    ctx.clip();
    ctx.drawImage(img, cx - w / 2, y + MARK / 2 - h / 2, w, h);
    ctx.restore();
  } else {
    const ini = initials(name);
    ctx.fillStyle = accent;
    ctx.font = `800 ${ini.length > 1 ? 104 : 120}px ${FONT}`;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(ini, cx, y + MARK / 2 + 6);
  }
  y += MARK + 60;

  ctx.textAlign = "center";
  ctx.textBaseline = "top";

  // ── Business name ──
  ctx.fillStyle = "#FFFFFF";
  ctx.font = `800 ${nameSize}px ${FONT}`;
  for (const l of nameLines) {
    ctx.fillText(l, cx, y);
    y += nameLineH;
  }
  y += 70;

  // ── Headline + stars ──
  ctx.font = `800 ${headSize}px ${FONT}`;
  for (const l of headLines) {
    ctx.fillText(l, cx, y);
    y += headLineH;
  }
  y += 36;
  ctx.fillStyle = accent;
  ctx.font = `${STARS}px ${FONT}`;
  ctx.fillText("★ ★ ★ ★ ★", cx, y);
  y += STARS + 66;

  // ── QR card ──
  const cardPad = 60;
  const cardW = qrSize + cardPad * 2;
  const cardH = cardPad + qrSize + 36 + FOOT + 42;
  const cardX = cx - cardW / 2;
  ctx.save();
  ctx.shadowColor = "rgba(0,0,0,0.42)";
  ctx.shadowBlur = 90;
  ctx.shadowOffsetY = 24;
  ctx.fillStyle = "#FFFFFF";
  roundRect(ctx, cardX, y, cardW, cardH, 78);
  ctx.fill();
  ctx.restore();

  const qrX = Math.round(cx - qrSize / 2);
  const qrY = Math.round(y + cardPad);
  ctx.fillStyle = "#FFFFFF";
  ctx.fillRect(qrX, qrY, qrSize, qrSize);
  ctx.fillStyle = INK;
  const n = qr.modules.size;
  for (let r = 0; r < n; r++) {
    for (let c = 0; c < n; c++) {
      if (qr.modules.get(r, c)) ctx.fillRect(qrX + (c + 4) * ppm, qrY + (r + 4) * ppm, ppm, ppm);
    }
  }
  const qrBox = { x: qrX, y: qrY, size: qrSize, modules: n, ppm };

  // "G" ring + "Review us on Google"
  const footY = qrY + qrSize + 36;
  ctx.font = `700 ${FOOT}px ${FONT}`;
  const label = "Review us on Google";
  const labelW = ctx.measureText(label).width;
  const G = 60;
  const gap = 27;
  const startX = cx - (G + gap + labelW) / 2;
  const gcx = startX + G / 2;
  const gcy = footY + FOOT / 2;
  const colours = ["#EA4335", "#FBBC05", "#34A853", "#4285F4"];
  colours.forEach((col, i) => {
    ctx.beginPath();
    ctx.moveTo(gcx, gcy);
    ctx.arc(gcx, gcy, G / 2, -Math.PI * 0.75 + (i * Math.PI) / 2, -Math.PI * 0.75 + ((i + 1) * Math.PI) / 2);
    ctx.closePath();
    ctx.fillStyle = col;
    ctx.fill();
  });
  ctx.beginPath();
  ctx.arc(gcx, gcy, 13.5, 0, Math.PI * 2);
  ctx.fillStyle = "#FFFFFF";
  ctx.fill();
  ctx.fillStyle = INK;
  ctx.textAlign = "left";
  ctx.textBaseline = "middle";
  ctx.fillText(label, startX + G + gap, gcy + 2);
  ctx.textAlign = "center";
  ctx.textBaseline = "top";
  y += cardH + 54;

  // ── Caption ──
  ctx.fillStyle = accent;
  ctx.font = `600 ${CAP}px ${FONT}`;
  ctx.fillText("Point your camera here", cx, y);
  y += CAP;

  return { qrBox, contentTop: CLEAR_TOP + Math.max(0, (band - total) / 2), contentBottom: y };
}

/** Canvas -> PNG blob. */
export function canvasToPng(canvas: HTMLCanvasElement): Promise<Blob> {
  return new Promise((resolve, reject) =>
    canvas.toBlob((b) => (b ? resolve(b) : reject(new Error("Could not create the image"))), "image/png"),
  );
}
