/**
 * Dựng khung hình slideshow ảnh cưới: thẻ mở đầu, từng ảnh chuyển mờ dần kèm hiệu ứng Ken Burns,
 * thẻ cảm ơn ở cuối. Mọi thứ là hàm của thời gian t (ms).
 */
import { getSlideLook, type SlideLook } from "@/lib/slideLooks";
import { clamp01, easeOut, fitFont, formatViDate } from "@/lib/videoRecorder";

export const SLIDE_W = 1920;
export const SLIDE_H = 1080;
export const INTRO_MS = 5000;
export const OUTRO_MS = 6000;
export const FADE_MS = 1000;

export type SlidePhoto = {
  id: string;
  name: string;
  /** Ảnh đã thu nhỏ (tối đa 1920 px cạnh dài). */
  image: HTMLCanvasElement;
  /** Bản rất nhỏ, đã làm mờ, để phủ nền cho ảnh dọc. */
  backdrop: HTMLCanvasElement;
  thumb: string;
};

export type SlideText = { groom: string; bride: string; date: string; thanks: string; /** Mã phong cách màu (src/lib/slideLooks.ts). */ look?: string };

/** Nạp font của phong cách (cả phần dấu tiếng Việt) trước khi vẽ. */
export async function loadLookFonts(look: SlideLook) {
  if (typeof document === "undefined" || !document.fonts) return;
  const sample = "Lễ Thành Hôn Cảm ơn quý khách Đẹp ẩ ữ ộ ƯỚC";
  await Promise.all([`500 64px ${look.heading}`, `italic 500 64px ${look.heading}`, `64px ${look.script}`].map((f) => document.fonts.load(f, sample).catch(() => null)));
}

/** Tải và chuẩn bị ảnh từ file người dùng chọn. Ảnh không rời khỏi máy. */
export async function preparePhoto(file: File): Promise<SlidePhoto> {
  const bmp = await createImageBitmap(file);
  const scale = Math.min(1, 1920 / Math.max(bmp.width, bmp.height));
  const image = document.createElement("canvas");
  image.width = Math.round(bmp.width * scale);
  image.height = Math.round(bmp.height * scale);
  const ictx = image.getContext("2d")!;
  ictx.imageSmoothingQuality = "high";
  ictx.drawImage(bmp, 0, 0, image.width, image.height);

  const backdrop = document.createElement("canvas");
  backdrop.width = 160;
  backdrop.height = 90;
  const bctx = backdrop.getContext("2d")!;
  bctx.filter = "blur(6px) brightness(0.55) saturate(1.15)";
  coverDraw(bctx, image, 160, 90, 1.15, 0, 0);

  const thumb = document.createElement("canvas");
  const ts = 240 / Math.max(image.width, image.height);
  thumb.width = Math.round(image.width * ts);
  thumb.height = Math.round(image.height * ts);
  thumb.getContext("2d")!.drawImage(image, 0, 0, thumb.width, thumb.height);
  bmp.close();
  return { id: crypto.randomUUID(), name: file.name, image, backdrop, thumb: thumb.toDataURL("image/jpeg", 0.8) };
}

function coverDraw(ctx: CanvasRenderingContext2D, img: CanvasImageSource & { width: number; height: number }, W: number, H: number, zoom: number, panX: number, panY: number) {
  const s = Math.max(W / img.width, H / img.height) * zoom;
  const w = img.width * s;
  const h = img.height * s;
  ctx.drawImage(img, (W - w) / 2 + panX * (w - W) / 2, (H - h) / 2 + panY * (h - H) / 2, w, h);
}

export function totalDuration(count: number, perPhotoMs: number) {
  const lens = [INTRO_MS, ...Array(count).fill(perPhotoMs), OUTRO_MS];
  return lens.reduce((n, l) => n + l, 0) - FADE_MS * (lens.length - 1);
}

function drawPhoto(ctx: CanvasRenderingContext2D, p: SlidePhoto, progress: number, index: number, look: SlideLook) {
  const W = SLIDE_W;
  const H = SLIDE_H;
  ctx.filter = look.grade;
  const ratio = p.image.width / p.image.height;
  const dir = index % 2 === 0 ? 1 : -1;
  const zoom = 1.02 + 0.07 * (index % 2 === 0 ? progress : 1 - progress);
  if (ratio > 1.35) {
    // Ảnh ngang: phủ kín khung, trôi nhẹ theo chiều ngang
    coverDraw(ctx, p.image, W, H, zoom, dir * (progress - 0.5) * 0.6, 0);
    ctx.filter = "none";
    return;
  }
  // Ảnh dọc hoặc vuông: nền mờ từ chính ảnh, ảnh đặt giữa có bóng đổ
  ctx.imageSmoothingQuality = "low";
  coverDraw(ctx, p.backdrop, W, H, 1.1, 0, 0);
  ctx.imageSmoothingQuality = "high";
  const h = H * 0.9;
  const w = h * ratio;
  ctx.save();
  ctx.translate(W / 2, H / 2);
  const s = 1 + 0.035 * progress;
  ctx.scale(s, s);
  ctx.shadowColor = "rgba(0,0,0,.45)";
  ctx.shadowBlur = 40;
  ctx.shadowOffsetY = 12;
  ctx.drawImage(p.image, -w / 2, -h / 2, w, h);
  ctx.restore();
  ctx.filter = "none";
}

function setSpacing(ctx: CanvasRenderingContext2D, px: number) {
  if ("letterSpacing" in ctx) (ctx as CanvasRenderingContext2D & { letterSpacing: string }).letterSpacing = `${px}px`;
}

function hexA(hex: string, a: number) {
  const n = parseInt(hex.slice(1, 7), 16);
  return `rgba(${(n >> 16) & 255},${(n >> 8) & 255},${n & 255},${a})`;
}

/** Góc khung kiểu thiệp in: hai nét cong lồng nhau, chấm nhỏ ở đầu nét. */
function drawCorners(ctx: CanvasRenderingContext2D, color: string, alpha: number) {
  const W = SLIDE_W;
  const H = SLIDE_H;
  const S = 120;
  ctx.save();
  ctx.strokeStyle = color;
  ctx.fillStyle = color;
  ctx.globalAlpha *= alpha;
  ctx.lineWidth = 1.6;
  for (const [x, y, sx, sy] of [[64, 64, 1, 1], [W - 64, 64, -1, 1], [64, H - 64, 1, -1], [W - 64, H - 64, -1, -1]]) {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(sx, sy);
    for (const o of [0, 16]) {
      ctx.beginPath();
      ctx.moveTo(o, S);
      ctx.lineTo(o, o + 26);
      ctx.quadraticCurveTo(o, o, o + 26, o);
      ctx.lineTo(S, o);
      ctx.stroke();
    }
    ctx.beginPath();
    ctx.arc(S, 0, 3, 0, Math.PI * 2);
    ctx.arc(0, S, 3, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
  ctx.restore();
}

function drawCard(ctx: CanvasRenderingContext2D, photo: SlidePhoto | undefined, local: number, lines: { eyebrow: string; title: string; sub: string }, base: number, look: SlideLook) {
  const W = SLIDE_W;
  const H = SLIDE_H;
  const heading = (s: number) => `500 ${s}px ${look.heading}`;
  const headingItalic = (s: number) => `italic 500 ${s}px ${look.heading}`;
  const script = (s: number) => `${s}px ${look.script}`;
  if (photo) {
    // Ảnh mờ phía sau, phủ màu nền của phong cách để chữ luôn rõ
    ctx.imageSmoothingQuality = "low";
    ctx.filter = look.grade;
    coverDraw(ctx, photo.backdrop, W, H, 1.1 + local / 60000, 0, 0);
    ctx.filter = "none";
    ctx.imageSmoothingQuality = "high";
    ctx.fillStyle = hexA(look.bg, look.light ? 0.8 : 0.7);
    ctx.fillRect(0, 0, W, H);
  } else {
    ctx.fillStyle = look.bg;
    ctx.fillRect(0, 0, W, H);
  }
  const g = ctx.createRadialGradient(W / 2, H * 0.44, 0, W / 2, H * 0.44, W * 0.5);
  g.addColorStop(0, look.light ? "rgba(255,255,255,.55)" : hexA(look.accent, 0.16));
  g.addColorStop(1, "rgba(0,0,0,0)");
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, W, H);

  const a0 = easeOut(local / 1400);
  ctx.globalAlpha = base * a0;
  ctx.strokeStyle = hexA(look.accent, 0.35);
  ctx.lineWidth = 1.5;
  ctx.strokeRect(36, 36, W - 72, H - 72);
  drawCorners(ctx, look.accent, 0.9);

  ctx.textAlign = "center";
  const a1 = easeOut((local - 300) / 1200);
  const a2 = easeOut((local - 800) / 1400);
  const a3 = easeOut((local - 1500) / 1200);

  ctx.globalAlpha = base * a1;
  setSpacing(ctx, 16);
  ctx.font = heading(30);
  ctx.fillStyle = hexA(look.text, 0.72);
  ctx.fillText(lines.eyebrow.toUpperCase(), W / 2, H / 2 - 150 + (1 - a1) * 16);
  setSpacing(ctx, 0);

  ctx.globalAlpha = base * a2;
  fitFont(ctx, lines.title, script, 156, W * 0.8);
  ctx.fillStyle = look.light ? look.accent : look.text;
  if (!look.light) {
    ctx.shadowColor = hexA(look.accent, 0.35);
    ctx.shadowBlur = 36;
  }
  ctx.fillText(lines.title, W / 2, H / 2 + 40 + (1 - a2) * 24);
  ctx.shadowBlur = 0;

  ctx.globalAlpha = base * a3;
  const lw = 150 * a3;
  for (const dir of [-1, 1]) {
    const lg = ctx.createLinearGradient(W / 2 + dir * 22, 0, W / 2 + dir * (22 + lw), 0);
    lg.addColorStop(0, look.accent);
    lg.addColorStop(1, hexA(look.accent, 0));
    ctx.fillStyle = lg;
    ctx.fillRect(Math.min(W / 2 + dir * 22, W / 2 + dir * (22 + lw)), H / 2 + 99, lw, 1.6);
  }
  ctx.save();
  ctx.translate(W / 2, H / 2 + 100);
  ctx.rotate(Math.PI / 4);
  ctx.strokeStyle = look.accent;
  ctx.lineWidth = 1.6;
  ctx.strokeRect(-6, -6, 12, 12);
  ctx.restore();
  setSpacing(ctx, 6);
  ctx.font = headingItalic(38);
  ctx.fillStyle = hexA(look.text, 0.86);
  ctx.fillText(lines.sub, W / 2, H / 2 + 172);
  setSpacing(ctx, 0);
  ctx.globalAlpha = base;
}

/** Hạt phim: một tấm nhiễu nhỏ, mỗi khung hình dời đi một chút. */
let grainTile: HTMLCanvasElement | null = null;
function grain() {
  if (grainTile) return grainTile;
  grainTile = document.createElement("canvas");
  grainTile.width = grainTile.height = 256;
  const g = grainTile.getContext("2d")!;
  const img = g.createImageData(256, 256);
  for (let k = 0; k < img.data.length; k += 4) {
    const v = 128 + (Math.random() - 0.5) * 255;
    img.data[k] = img.data[k + 1] = img.data[k + 2] = v;
    img.data[k + 3] = 255;
  }
  g.putImageData(img, 0, 0);
  return grainTile;
}

function drawFinish(ctx: CanvasRenderingContext2D, t: number, look: SlideLook, sceneStarts: number[]) {
  const W = SLIDE_W;
  const H = SLIDE_H;
  // Vệt sáng lúc chuyển cảnh, như phim nhựa lộ sáng
  if (look.leak) {
    for (let k = 1; k < sceneStarts.length; k++) {
      const x = (t - sceneStarts[k]) / (FADE_MS + 900);
      if (x < 0 || x > 1) continue;
      const a = x < 0.35 ? x / 0.35 : (1 - x) / 0.65;
      const cx = k % 2 ? W * 0.88 : W * 0.12;
      const lg = ctx.createRadialGradient(cx, H * 0.3, 0, cx, H * 0.3, W * 0.55);
      lg.addColorStop(0, look.leak);
      lg.addColorStop(1, "rgba(0,0,0,0)");
      ctx.save();
      ctx.globalCompositeOperation = "screen";
      ctx.globalAlpha = a;
      ctx.fillStyle = lg;
      ctx.fillRect(0, 0, W, H);
      ctx.restore();
    }
  }
  // Viền tối nhẹ
  const v = ctx.createRadialGradient(W / 2, H / 2, H * 0.45, W / 2, H / 2, W * 0.62);
  v.addColorStop(0, "rgba(0,0,0,0)");
  v.addColorStop(1, look.light ? "rgba(70,48,24,.1)" : "rgba(0,0,0,.34)");
  ctx.fillStyle = v;
  ctx.fillRect(0, 0, W, H);
  // Hạt phim
  if (look.grain > 0) {
    const f = Math.floor(t / 42);
    ctx.save();
    ctx.globalCompositeOperation = "overlay";
    ctx.globalAlpha = 0.1 * look.grain;
    ctx.fillStyle = ctx.createPattern(grain(), "repeat")!;
    ctx.translate(-((f * 97) % 256), -((f * 61) % 256));
    ctx.fillRect(0, 0, W + 256, H + 256);
    ctx.restore();
  }
}

export function drawSlideshow(ctx: CanvasRenderingContext2D, t: number, photos: SlidePhoto[], perPhotoMs: number, text: SlideText) {
  const W = SLIDE_W;
  const H = SLIDE_H;
  ctx.save();
  ctx.fillStyle = "#000";
  ctx.fillRect(0, 0, W, H);
  const names = `${text.groom.trim() || "Chú rể"}  &  ${text.bride.trim() || "Cô dâu"}`;
  const { dots } = formatViDate(text.date);
  const lens = [INTRO_MS, ...photos.map(() => perPhotoMs), OUTRO_MS];
  const total = totalDuration(photos.length, perPhotoMs);
  const look = getSlideLook(text.look ?? "");
  const starts: number[] = [];
  let start = 0;
  lens.forEach((len, i) => {
    starts.push(start);
    const local = t - start;
    if (local >= 0 && local < len + (i === lens.length - 1 ? 1 : 0)) {
      const base = i === 0 ? 1 : clamp01(local / FADE_MS);
      ctx.globalAlpha = base;
      if (i === 0) drawCard(ctx, photos[0], local, { eyebrow: "Lễ Thành Hôn", title: names, sub: dots }, base, look);
      else if (i === lens.length - 1) drawCard(ctx, photos[photos.length - 1], local, { eyebrow: names, title: text.thanks.trim() || "Cảm ơn quý khách", sub: dots }, base, look);
      else drawPhoto(ctx, photos[i - 1], clamp01(local / len), i - 1, look);
      ctx.globalAlpha = 1;
    }
    start += len - FADE_MS;
  });
  drawFinish(ctx, t, look, starts);
  // Mở từ đen và khép về đen
  const fade = Math.max(1 - clamp01(t / 1200), clamp01((t - (total - 1500)) / 1500));
  if (fade > 0) {
    ctx.fillStyle = `rgba(0,0,0,${fade})`;
    ctx.fillRect(0, 0, W, H);
  }
  ctx.restore();
}
