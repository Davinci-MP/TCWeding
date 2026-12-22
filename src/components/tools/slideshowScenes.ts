/**
 * Dựng khung hình slideshow ảnh cưới trên canvas 1920×1080. Mọi thứ là hàm của thời gian t (ms),
 * nên xem trước, trình chiếu và ghi video đều cho cùng một kết quả.
 *
 * Hai cách chạy:
 * - "story" (phim kể chuyện): thẻ mở đầu → từng ảnh (kèm chú thích) → thẻ cảm ơn, mở và khép bằng màn đen.
 * - "loop" (chiếu lặp buổi lễ): thẻ tên đôi → các ảnh → quay lại thẻ tên, nối vòng liền mạch không có màn đen.
 */
import { lunarText } from "@/lib/lunar";
import { getSlideLook, type SlideLook } from "@/lib/slideLooks";
import { clamp01, easeOut, fitFont, formatViDate } from "@/lib/videoRecorder";
import { isSpecialFrame, SPECIAL_FRAMES, type SpecialFrame } from "./slideshowFrames";

export const SLIDE_W = 1920;
export const SLIDE_H = 1080;
const INTRO_MS = 5500;
const OUTRO_MS = 6000;
const TITLE_MS = 6500;
/** Thời gian chuyển cảnh: cảnh cũ vẫn nằm dưới trong lúc cảnh mới vào. */
const TR = 1100;

export type SlideMode = "story" | "loop";
export type SlideFrame = "full" | "cinema" | "mat" | "polaroid" | "split" | "outtakes" | "route" | "ambient" | SpecialFrame;
export type SlideTransition = "fade" | "flash" | "zoom" | "push" | "wipe" | "drop";
export type SlideOverlay = "none" | "lower" | "corner";

export const SLIDE_MODES: Record<SlideMode, { name: string; note: string }> = {
  story: { name: "Phim kể chuyện", note: "Mở đầu, từng ảnh có chú thích, lời cảm ơn" },
  loop: { name: "Chiếu lặp buổi lễ", note: "Tên đôi và ảnh quay vòng liên tục" },
};
export const SLIDE_FRAMES: Record<SlideFrame, { name: string; note: string }> = {
  full: { name: "Tràn màn hình", note: "Ảnh phủ kín, trôi chậm" },
  cinema: { name: "Khung điện ảnh", note: "Hai dải đen như phim chiếu rạp" },
  mat: { name: "Ảnh lồng khung", note: "Ảnh đặt giữa nền màu, viền mảnh" },
  polaroid: { name: "Ảnh polaroid", note: "Ảnh in rơi xuống, xếp chồng" },
  split: { name: "Chia đôi", note: "Ảnh một bên, tên và chú thích một bên" },
  outtakes: { name: "Mặt A · Mặt B", note: "Đĩa than trượt khỏi bìa, mỗi ảnh một bài" },
  route: { name: "Hành trình", note: "Đường đi trên bản đồ, mỗi ảnh một điểm dừng" },
  ambient: { name: "Bento đổi màu", note: "Lưới nhiều ảnh, đổi từng ô, nền đổi màu chậm" },
  film: { name: "Cuộn phim", note: "Dải phim âm bản chạy ngang, từng khung sáng lên" },
  magazine: { name: "Tạp chí", note: "Ba kiểu dàn trang luân phiên, chú thích thành tít lớn" },
  tiles: { name: "Tường gạch lật", note: "40 ô gạch lật theo đường chéo thành ảnh mới" },
  gallery: { name: "Hành lang tranh", note: "Máy quay đi dọc bức tường treo ảnh" },
  crt: { name: "Tivi cổ", note: "Mỗi ảnh một kênh, nhiễu sóng khi đổi kênh" },
  stamp: { name: "Con tem", note: "Ảnh thành tem thư, đóng dấu ngày cưới" },
  triptych: { name: "Bình phong", note: "Ảnh chia ba tấm trượt vào khớp nhau" },
  book: { name: "Lật album", note: "Cuốn album mở, trang giấy lật qua" },
  fall: { name: "Thác ảnh", note: "Ba cột ảnh trôi ngược chiều nhau" },
  bubbles: { name: "Bong bóng", note: "Ảnh tròn trôi lơ lửng" },
  aurora: { name: "Cực quang", note: "Dải sáng uốn lượn sau ảnh" },
  carousel: { name: "Đèn kéo quân", note: "Ảnh xoay vòng trên sàn bóng" },
};
/** Khung không dùng lớp chữ phủ (đã có chữ riêng trong bố cục). */
export const hasOwnText = (f: SlideFrame) => ["split", "outtakes", "route", "ambient"].includes(f) || isSpecialFrame(f);
export const SLIDE_TRANSITIONS: Record<SlideTransition, string> = {
  fade: "Mờ dần",
  flash: "Lộ sáng phim",
  zoom: "Phóng nhẹ",
  push: "Lướt ngang",
  wipe: "Quét sang",
  drop: "Rơi xuống",
};
export const SLIDE_OVERLAYS: Record<SlideOverlay, { name: string; note: string }> = {
  none: { name: "Không", note: "Chỉ có ảnh" },
  lower: { name: "Dải tên dưới", note: "Tên đôi và ngày ở mép dưới" },
  corner: { name: "Góc nhỏ", note: "Chữ lồng tên ở góc trên" },
};

export type SlideOpts = {
  look: string;
  mode: SlideMode;
  frame: SlideFrame;
  transition: SlideTransition;
  overlay: SlideOverlay;
  /** Thời gian mỗi ảnh (ms). */
  pace: number;
  /** Độ trôi/phóng của ảnh (0 = đứng yên). */
  motion: number;
  lunarOn: boolean;
};

export type SlideText = { eyebrow: string; groom: string; bride: string; date: string; thanks: string; /** Để trống = tự tính. */ lunar: string };

export type SlidePhoto = {
  id: string;
  /** Ảnh đã thu nhỏ (tối đa 1920 px cạnh dài). */
  image: HTMLCanvasElement;
  /** Bản rất nhỏ, đã làm mờ, để phủ nền cho ảnh dọc và thẻ chữ. */
  backdrop: HTMLCanvasElement;
  thumb: string;
};

/** Nạp font của phong cách (cả phần dấu tiếng Việt) trước khi vẽ. */
export async function loadLookFonts(look: SlideLook) {
  if (typeof document === "undefined" || !document.fonts) return;
  const sample = "Lễ Thành Hôn Cảm ơn quý khách Đẹp ẩ ữ ộ ƯỚC";
  await Promise.all([`500 64px ${look.heading}`, `italic 500 64px ${look.heading}`, `64px ${look.script}`].map((f) => document.fonts.load(f, sample).catch(() => null)));
}

/** Chuẩn bị ảnh (file người dùng chọn hoặc ảnh đã lưu). */
export async function preparePhoto(file: Blob, id: string = crypto.randomUUID()): Promise<SlidePhoto> {
  const bmp = await createImageBitmap(file);
  const scale = Math.min(1, 1920 / Math.max(bmp.width, bmp.height));
  const image = document.createElement("canvas");
  image.width = Math.round(bmp.width * scale);
  image.height = Math.round(bmp.height * scale);
  const ictx = image.getContext("2d")!;
  ictx.imageSmoothingQuality = "high";
  ictx.drawImage(bmp, 0, 0, image.width, image.height);
  bmp.close();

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
  return { id, image, backdrop, thumb: thumb.toDataURL("image/jpeg", 0.8) };
}

export async function preparePhotoUrl(url: string) {
  const r = await fetch(url);
  if (!r.ok) throw new Error("Không tải được ảnh");
  return preparePhoto(await r.blob(), url);
}

type Img = CanvasImageSource & { width: number; height: number };

function coverDraw(ctx: CanvasRenderingContext2D, img: Img, W: number, H: number, zoom: number, panX: number, panY: number, x0 = 0, y0 = 0) {
  const s = Math.max(W / img.width, H / img.height) * zoom;
  const w = img.width * s;
  const h = img.height * s;
  ctx.drawImage(img, x0 + (W - w) / 2 + (panX * (w - W)) / 2, y0 + (H - h) / 2 + (panY * (h - H)) / 2, w, h);
}

/* ---------------- Dòng thời gian ---------------- */

type Seg = { kind: "intro" | "outro" | "title" | "photo"; start: number; len: number; k: number };

function timeline(count: number, opts: SlideOpts) {
  const photos = Array.from({ length: count }, (_, k) => ({ kind: "photo" as const, len: opts.pace, k }));
  const items: Omit<Seg, "start">[] =
    opts.mode === "loop"
      ? [{ kind: "title", len: TITLE_MS, k: -1 }, ...photos]
      : [{ kind: "intro", len: INTRO_MS, k: -1 }, ...photos, { kind: "outro", len: OUTRO_MS, k: -1 }];
  const segs: Seg[] = [];
  let at = 0;
  for (const it of items) {
    segs.push({ ...it, start: at });
    at += it.len - TR;
  }
  // Lặp: cảnh cuối gối lên cảnh đầu của vòng sau. Phim: kết thúc khi cảnh cuối hết.
  const total = opts.mode === "loop" ? (segs.length > 1 ? at : TITLE_MS) : at + TR;
  return { segs, total };
}

export const slideTotal = (count: number, opts: SlideOpts) => timeline(count, opts).total;

/** Thời điểm đẹp để vẽ ảnh thu nhỏ: giữa ảnh đầu tiên (hoặc giữa thẻ tên nếu chưa có ảnh). */
export function sampleTime(count: number, opts: SlideOpts) {
  const { segs } = timeline(count, opts);
  const s = segs.find((x) => x.kind === "photo") ?? segs[0];
  return s.start + s.len * 0.55;
}

/** Giữa cảnh của ảnh thứ i (để nhảy tới khi bấm vào ảnh). */
export function photoTime(i: number, count: number, opts: SlideOpts) {
  const s = timeline(count, opts).segs.find((x) => x.kind === "photo" && x.k === i);
  return s ? s.start + s.len * 0.5 : 0;
}

/* ---------------- Nét vẽ chung ---------------- */

export function setSpacing(ctx: CanvasRenderingContext2D, px: number) {
  if ("letterSpacing" in ctx) (ctx as CanvasRenderingContext2D & { letterSpacing: string }).letterSpacing = `${px}px`;
}

export function hexA(hex: string, a: number) {
  const n = parseInt(hex.slice(1, 7), 16);
  return `rgba(${(n >> 16) & 255},${(n >> 8) & 255},${n & 255},${a})`;
}

export const smooth = (x: number) => {
  const v = clamp01(x);
  return v * v * (3 - 2 * v);
};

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

/** Đường kẻ mảnh hai bên một hình thoi nhỏ. */
function drawRule(ctx: CanvasRenderingContext2D, cx: number, y: number, half: number, color: string, a: number) {
  const lw = half * a;
  for (const dir of [-1, 1]) {
    const lg = ctx.createLinearGradient(cx + dir * 22, 0, cx + dir * (22 + lw), 0);
    lg.addColorStop(0, color);
    lg.addColorStop(1, hexA(color, 0));
    ctx.fillStyle = lg;
    ctx.fillRect(Math.min(cx + dir * 22, cx + dir * (22 + lw)), y - 1, lw, 1.6);
  }
  ctx.save();
  ctx.translate(cx, y);
  ctx.rotate(Math.PI / 4);
  ctx.strokeStyle = color;
  ctx.lineWidth = 1.6;
  ctx.strokeRect(-6, -6, 12, 12);
  ctx.restore();
}

export type Ctx = {
  /** Thời điểm trong vòng chiếu và độ dài vòng (nền đổi màu của Ambient khép vòng liền mạch). */
  t: number;
  total: number;
  ctx: CanvasRenderingContext2D;
  look: SlideLook;
  opts: SlideOpts;
  photos: SlidePhoto[];
  captions: string[];
  names: string;
  initials: string;
  dots: string;
  lunar: string;
  text: SlideText;
};

export const heading = (c: Ctx, s: number) => `500 ${s}px ${c.look.heading}`;
export const headingItalic = (c: Ctx, s: number) => `italic 500 ${s}px ${c.look.heading}`;
export const script = (c: Ctx, s: number) => `${s}px ${c.look.script}`;

/* ---------------- Thẻ chữ (mở đầu, kết thúc, thẻ tên) ---------------- */

function drawCard(c: Ctx, photo: SlidePhoto | undefined, local: number, lines: { eyebrow: string; title: string; sub: string; note?: string }) {
  const { ctx, look } = c;
  const W = SLIDE_W;
  const H = SLIDE_H;
  const base = ctx.globalAlpha;
  if (photo) {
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
  const lift = lines.note ? 30 : 0;

  ctx.globalAlpha = base * a1;
  setSpacing(ctx, 16);
  fitFont(ctx, lines.eyebrow.toUpperCase(), (s) => heading(c, s), 30, W * 0.7);
  ctx.fillStyle = hexA(look.text, 0.72);
  ctx.fillText(lines.eyebrow.toUpperCase(), W / 2, H / 2 - 150 - lift + (1 - a1) * 16);
  setSpacing(ctx, 0);

  ctx.globalAlpha = base * a2;
  fitFont(ctx, lines.title, (s) => script(c, s), 156, W * 0.8);
  ctx.fillStyle = look.light ? look.accent : look.text;
  if (!look.light) {
    ctx.shadowColor = hexA(look.accent, 0.35);
    ctx.shadowBlur = 36;
  }
  ctx.fillText(lines.title, W / 2, H / 2 + 40 - lift + (1 - a2) * 24);
  ctx.shadowBlur = 0;

  ctx.globalAlpha = base * a3;
  drawRule(ctx, W / 2, H / 2 + 100 - lift, 150, look.accent, a3);
  if (lines.sub) {
    setSpacing(ctx, 6);
    ctx.font = headingItalic(c, 38);
    ctx.fillStyle = hexA(look.text, 0.86);
    ctx.fillText(lines.sub, W / 2, H / 2 + 172 - lift);
    setSpacing(ctx, 0);
  }
  if (lines.note) {
    fitFont(ctx, lines.note, (s) => headingItalic(c, s), 30, W * 0.7);
    ctx.fillStyle = hexA(look.text, 0.66);
    ctx.fillText(lines.note, W / 2, H / 2 + 222 - lift);
  }
  ctx.globalAlpha = base;
}

/* ---------------- Cảnh ảnh theo từng kiểu khung ---------------- */

/** Ảnh phủ kín khung (x0,y0,W,H), trôi chậm. fitPortrait: ảnh dọc đặt giữa trên nền mờ thay vì bị cắt. */
export function kenBurns(c: Ctx, p: SlidePhoto, k: number, prog: number, x0: number, y0: number, W: number, H: number, fitPortrait: boolean) {
  const { ctx, opts } = c;
  const m = opts.motion;
  const dir = k % 2 === 0 ? 1 : -1;
  const ratio = p.image.width / p.image.height;
  const boxRatio = W / H;
  ctx.save();
  ctx.beginPath();
  ctx.rect(x0, y0, W, H);
  ctx.clip();
  ctx.filter = c.look.grade;
  if (!fitPortrait || ratio > boxRatio * 0.78) {
    const zoom = 1.02 + 0.08 * m * (k % 2 === 0 ? prog : 1 - prog);
    // Ảnh bị cắt bớt chiều cao thì giữ phần trên (thường là gương mặt)
    coverDraw(ctx, p.image, W, H, zoom, dir * (prog - 0.5) * 0.6 * m, ratio < boxRatio ? -0.35 : 0, x0, y0);
  } else {
    ctx.imageSmoothingQuality = "low";
    coverDraw(ctx, p.backdrop, W, H, 1.1, 0, 0, x0, y0);
    ctx.imageSmoothingQuality = "high";
    const h = H * 0.9;
    const w = h * ratio;
    ctx.translate(x0 + W / 2, y0 + H / 2);
    const s = 1 + 0.035 * m * prog;
    ctx.scale(s, s);
    ctx.shadowColor = "rgba(0,0,0,.45)";
    ctx.shadowBlur = 40;
    ctx.shadowOffsetY = 12;
    ctx.drawImage(p.image, -w / 2, -h / 2, w, h);
  }
  ctx.restore();
}

/** Độ hiện của chú thích trong một cảnh ảnh. */
const captionAlpha = (local: number, len: number) => easeOut((local - 700) / 900) * (1 - smooth((local - (len - TR - 500)) / 600));

function drawFull(c: Ctx, k: number, local: number, len: number) {
  const { ctx } = c;
  kenBurns(c, c.photos[k], k, clamp01(local / len), 0, 0, SLIDE_W, SLIDE_H, true);
  const cap = c.captions[k]?.trim();
  if (cap && c.opts.overlay !== "lower") {
    const a = captionAlpha(local, len);
    const g = ctx.createLinearGradient(0, SLIDE_H - 300, 0, SLIDE_H);
    g.addColorStop(0, "rgba(0,0,0,0)");
    g.addColorStop(1, `rgba(0,0,0,${0.5 * a})`);
    ctx.fillStyle = g;
    ctx.fillRect(0, SLIDE_H - 300, SLIDE_W, 300);
    ctx.save();
    ctx.globalAlpha *= a;
    ctx.textAlign = "center";
    fitFont(ctx, cap, (s) => headingItalic(c, s), 46, SLIDE_W * 0.7);
    ctx.fillStyle = "#fff";
    ctx.shadowColor = "rgba(0,0,0,.6)";
    ctx.shadowBlur = 18;
    ctx.fillText(cap, SLIDE_W / 2, SLIDE_H - 92 + (1 - a) * 14);
    ctx.restore();
  }
}

const BAND = Math.round(SLIDE_W / 2.39);
const BAND_Y = Math.round((SLIDE_H - BAND) / 2);

function drawCinema(c: Ctx, k: number, local: number, len: number) {
  const { ctx } = c;
  ctx.fillStyle = "#000";
  ctx.fillRect(0, 0, SLIDE_W, SLIDE_H);
  kenBurns(c, c.photos[k], k, clamp01(local / len), 0, BAND_Y, SLIDE_W, BAND, false);
  const cap = c.captions[k]?.trim();
  if (cap && c.opts.overlay !== "lower") {
    const a = captionAlpha(local, len);
    ctx.save();
    ctx.globalAlpha *= a;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    setSpacing(ctx, 2);
    fitFont(ctx, cap, (s) => headingItalic(c, s), 40, SLIDE_W * 0.75);
    ctx.fillStyle = "rgba(255,255,255,.88)";
    ctx.fillText(cap, SLIDE_W / 2, SLIDE_H - BAND_Y / 2);
    setSpacing(ctx, 0);
    ctx.restore();
  }
}

/** Khung chứa ảnh vừa với hộp (maxW × maxH), giữ tỉ lệ ảnh nhưng không quá dẹt. */
function fitBox(p: SlidePhoto, maxW: number, maxH: number) {
  const r = Math.min(1.6, Math.max(0.68, p.image.width / p.image.height));
  let w = maxW;
  let h = w / r;
  if (h > maxH) {
    h = maxH;
    w = h * r;
  }
  return { w, h };
}

function paper(c: Ctx) {
  const { ctx, look } = c;
  ctx.fillStyle = look.bg;
  ctx.fillRect(0, 0, SLIDE_W, SLIDE_H);
  const g = ctx.createRadialGradient(SLIDE_W / 2, SLIDE_H * 0.42, 0, SLIDE_W / 2, SLIDE_H * 0.42, SLIDE_W * 0.6);
  g.addColorStop(0, look.light ? "rgba(255,255,255,.5)" : hexA(look.accent, 0.12));
  g.addColorStop(1, "rgba(0,0,0,0)");
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, SLIDE_W, SLIDE_H);
}

function drawMat(c: Ctx, k: number, local: number, len: number) {
  const { ctx, look } = c;
  const p = c.photos[k];
  paper(c);
  // Dải tên dưới đã có chỗ cho chú thích/ngày: khung ảnh nhường chỗ, không vẽ chú thích riêng
  const lower = c.opts.overlay === "lower";
  const cap = lower ? "" : c.captions[k]?.trim();
  const { w, h } = fitBox(p, SLIDE_W * 0.7, SLIDE_H * (cap || lower ? 0.66 : 0.76));
  const x = (SLIDE_W - w) / 2;
  const y = (SLIDE_H - h) / 2 - (cap ? 44 : lower ? 40 : 0);
  ctx.save();
  ctx.shadowColor = look.light ? "rgba(60,40,20,.25)" : "rgba(0,0,0,.5)";
  ctx.shadowBlur = 50;
  ctx.shadowOffsetY = 18;
  ctx.fillStyle = look.light ? "#fff" : look.bg;
  ctx.fillRect(x - 14, y - 14, w + 28, h + 28);
  ctx.restore();
  kenBurns(c, p, k, clamp01(local / len), x, y, w, h, false);
  ctx.strokeStyle = hexA(look.accent, 0.8);
  ctx.lineWidth = 1.5;
  ctx.strokeRect(x - 30, y - 30, w + 60, h + 60);
  if (cap) {
    const a = captionAlpha(local, len);
    ctx.save();
    ctx.globalAlpha *= a;
    ctx.textAlign = "center";
    fitFont(ctx, cap, (s) => headingItalic(c, s), 40, SLIDE_W * 0.7);
    ctx.fillStyle = hexA(look.text, 0.88);
    ctx.fillText(cap, SLIDE_W / 2, y + h + 96);
    ctx.restore();
  }
}

/** Vị trí nằm yên của tấm ảnh polaroid thứ k trên mặt bàn. */
function restOf(k: number) {
  const r = (((k * 37) % 9) - 4) * 0.012;
  return { rot: r === 0 ? 0.02 : r, dx: (((k * 53) % 7) - 3) * 22, dy: (((k * 29) % 5) - 2) * 12 };
}

function polaroidCard(c: Ctx, k: number, local: number, len: number, y: number, rot: number) {
  const { ctx } = c;
  const p = c.photos[k];
  const ratio = p.image.width / p.image.height;
  const pw = ratio > 1.15 ? 780 : ratio < 0.87 ? 480 : 580;
  const ph = ratio > 1.15 ? 530 : ratio < 0.87 ? 610 : 580;
  const pad = 26;
  const bottom = 118;
  const cw = pw + pad * 2;
  const ch = ph + pad + bottom;
  const rest = restOf(k);
  ctx.save();
  ctx.translate(SLIDE_W / 2 + rest.dx, SLIDE_H / 2 + rest.dy + y);
  ctx.rotate(rest.rot + rot);
  ctx.save();
  ctx.shadowColor = "rgba(40,25,10,.35)";
  ctx.shadowBlur = 40;
  ctx.shadowOffsetY = 16;
  ctx.fillStyle = "#fbf9f4";
  ctx.fillRect(-cw / 2, -ch / 2, cw, ch);
  ctx.restore();
  kenBurns(c, p, k, clamp01(local / len), -cw / 2 + pad, -ch / 2 + pad, pw, ph, false);
  const cap = c.captions[k]?.trim();
  if (cap) {
    ctx.textAlign = "center";
    fitFont(ctx, cap, (s) => script(c, s), 54, pw);
    ctx.fillStyle = "#3a332c";
    ctx.fillText(cap, 0, ch / 2 - bottom / 2 + 20);
  }
  ctx.restore();
}

/** Mặt bàn, tấm ảnh trước (mờ dần khi tấm sau rơi xuống) và tấm ảnh hiện tại. */
function drawPolaroid(c: Ctx, k: number, local: number, len: number, exit: number, cardOnly: boolean, drop: number) {
  const { ctx } = c;
  if (!cardOnly) {
    paper(c);
    if (k > 0 && exit < 1) {
      ctx.save();
      ctx.globalAlpha *= 1 - exit;
      polaroidCard(c, k - 1, len, len, 0, 0);
      ctx.restore();
    }
  }
  const e = easeOut(drop);
  polaroidCard(c, k, local, len, -(1 - e) * SLIDE_H * 0.9, (1 - e) * (k % 2 ? 0.25 : -0.25));
}

function drawSplit(c: Ctx, k: number, local: number, len: number) {
  const { ctx, look } = c;
  const right = k % 2 === 1;
  const pw = Math.round(SLIDE_W * 0.58);
  const px = right ? SLIDE_W - pw : 0;
  ctx.fillStyle = look.bg;
  ctx.fillRect(0, 0, SLIDE_W, SLIDE_H);
  kenBurns(c, c.photos[k], k, clamp01(local / len), px, 0, pw, SLIDE_H, false);
  const cx = right ? (SLIDE_W - pw) / 2 : pw + (SLIDE_W - pw) / 2;
  const colW = (SLIDE_W - pw) * 0.78;
  const base = ctx.globalAlpha;
  const a1 = easeOut((local - 400) / 1000);
  const a2 = easeOut((local - 800) / 1100);
  ctx.save();
  ctx.textAlign = "center";
  ctx.globalAlpha = base * a1;
  setSpacing(ctx, 10);
  fitFont(ctx, c.text.eyebrow.toUpperCase(), (s) => heading(c, s), 24, colW);
  ctx.fillStyle = hexA(look.text, 0.7);
  ctx.fillText(c.text.eyebrow.toUpperCase(), cx, SLIDE_H / 2 - 120);
  setSpacing(ctx, 0);
  ctx.globalAlpha = base * a2;
  fitFont(ctx, c.names, (s) => script(c, s), 96, colW);
  ctx.fillStyle = look.light ? look.accent : look.text;
  ctx.fillText(c.names, cx, SLIDE_H / 2 + 6);
  drawRule(ctx, cx, SLIDE_H / 2 + 58, 90, look.accent, a2);
  const cap = c.captions[k]?.trim();
  const line = cap || c.dots;
  if (line) {
    fitFont(ctx, line, (s) => headingItalic(c, s), cap ? 36 : 32, colW);
    ctx.fillStyle = hexA(look.text, 0.85);
    ctx.fillText(line, cx, SLIDE_H / 2 + 124);
  }
  ctx.restore();
}

/* ---------------- Mặt A · Mặt B: mỗi ảnh một "bài hát" ---------------- */

export function wrapLines(ctx: CanvasRenderingContext2D, text: string, maxW: number, maxLines: number) {
  const words = text.split(/\s+/);
  const lines: string[] = [];
  let cur = "";
  for (const w of words) {
    const next = cur ? `${cur} ${w}` : w;
    if (ctx.measureText(next).width > maxW && cur) {
      lines.push(cur);
      cur = w;
      if (lines.length === maxLines - 1) break;
    } else cur = next;
  }
  if (cur && lines.length < maxLines) lines.push(cur);
  return lines;
}

function drawOuttakes(c: Ctx, k: number, local: number, len: number) {
  const { ctx, look } = c;
  const n = c.photos.length;
  const half = Math.ceil(n / 2);
  const sideB = n > 1 && k >= half;
  const no = sideB ? k - half + 1 : k + 1;
  const ink = look.light ? look.bg : look.text;
  // Nền tối như bìa đĩa trong phòng thu
  ctx.fillStyle = look.light ? look.text : look.bg;
  ctx.fillRect(0, 0, SLIDE_W, SLIDE_H);
  const glow = ctx.createRadialGradient(560, 540, 0, 560, 540, 900);
  glow.addColorStop(0, hexA(look.accent, 0.18));
  glow.addColorStop(1, "rgba(0,0,0,0)");
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, SLIDE_W, SLIDE_H);

  const S = 740;
  const sx = 150;
  const sy = (SLIDE_H - S) / 2;
  // Đĩa than trượt ra khỏi bìa rồi quay
  const slide = easeOut((local - 250) / 1300);
  const cx = sx + S / 2 + slide * S * 0.42;
  const cy = sy + S / 2;
  const R = S * 0.47;
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate((local / 1000) * 0.9);
  ctx.fillStyle = "#111";
  ctx.beginPath();
  ctx.arc(0, 0, R, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = "rgba(255,255,255,.05)";
  for (let r = R * 0.42; r < R * 0.98; r += 7) {
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, Math.PI * 2);
    ctx.stroke();
  }
  // Vệt sáng trên rãnh đĩa
  const sheen = ctx.createLinearGradient(-R, -R, R, R);
  sheen.addColorStop(0.35, "rgba(255,255,255,0)");
  sheen.addColorStop(0.5, "rgba(255,255,255,.10)");
  sheen.addColorStop(0.65, "rgba(255,255,255,0)");
  ctx.fillStyle = sheen;
  ctx.beginPath();
  ctx.arc(0, 0, R, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = look.accent;
  ctx.beginPath();
  ctx.arc(0, 0, R * 0.32, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = look.light ? look.text : look.bg;
  ctx.textAlign = "center";
  ctx.font = heading(c, 34);
  ctx.fillText(sideB ? "MẶT B" : "MẶT A", 0, -8);
  ctx.font = script(c, 40);
  ctx.fillText(c.initials, 0, 44);
  ctx.beginPath();
  ctx.arc(0, 0, 8, 0, Math.PI * 2);
  ctx.fillStyle = "#111";
  ctx.fill();
  ctx.restore();

  // Bìa đĩa: ảnh cưới
  ctx.save();
  ctx.shadowColor = "rgba(0,0,0,.55)";
  ctx.shadowBlur = 50;
  ctx.shadowOffsetX = 18;
  ctx.fillStyle = "#000";
  ctx.fillRect(sx, sy, S, S);
  ctx.restore();
  kenBurns(c, c.photos[k], k, clamp01(local / len), sx, sy, S, S, false);
  ctx.strokeStyle = "rgba(255,255,255,.08)";
  ctx.lineWidth = 2;
  ctx.strokeRect(sx + 1, sy + 1, S - 2, S - 2);

  // Danh sách bài
  const x0 = 1180;
  const colW = SLIDE_W - x0 - 120;
  const a = easeOut((local - 500) / 900);
  ctx.save();
  ctx.globalAlpha *= a;
  ctx.textAlign = "left";
  setSpacing(ctx, 8);
  ctx.font = heading(c, 24);
  ctx.fillStyle = hexA(look.accent, 0.95);
  ctx.fillText(`${sideB ? "MẶT B" : "MẶT A"} · BÀI ${String(no).padStart(2, "0")}`, x0, 300);
  setSpacing(ctx, 0);
  const title = c.captions[k]?.trim() || `Khoảnh khắc ${String(k + 1).padStart(2, "0")}`;
  ctx.font = headingItalic(c, 76);
  ctx.fillStyle = ink;
  const lines = wrapLines(ctx, title, colW, 2);
  lines.forEach((l, i) => ctx.fillText(l, x0, 400 + i * 86));
  const yy = 400 + lines.length * 86 + 10;
  fitFont(ctx, c.names, (s) => script(c, s), 54, colW);
  ctx.fillStyle = hexA(ink, 0.8);
  ctx.fillText(c.names, x0, yy);
  // Thanh tiến độ của "bài"
  const p = clamp01(local / len);
  ctx.fillStyle = hexA(ink, 0.18);
  ctx.fillRect(x0, yy + 50, colW, 4);
  ctx.fillStyle = look.accent;
  ctx.fillRect(x0, yy + 50, colW * p, 4);
  const sec = Math.round((len / 1000) * p);
  ctx.font = heading(c, 22);
  ctx.fillStyle = hexA(ink, 0.6);
  ctx.fillText(`0:${String(sec).padStart(2, "0")}`, x0, yy + 90);
  ctx.textAlign = "right";
  ctx.fillText(`0:${String(Math.round(len / 1000)).padStart(2, "0")}`, x0 + colW, yy + 90);
  // Vài bài kế tiếp, mờ dần
  ctx.textAlign = "left";
  for (let j = 1; j <= 3; j++) {
    const kk = k + j;
    if (kk >= n) break;
    const nb = kk >= half && n > 1;
    ctx.globalAlpha = a * (0.55 - j * 0.13);
    ctx.font = heading(c, 26);
    ctx.fillStyle = ink;
    const t2 = c.captions[kk]?.trim() || `Khoảnh khắc ${String(kk + 1).padStart(2, "0")}`;
    ctx.fillText(`${nb ? "B" : "A"}${(nb ? kk - half : kk) + 1}  ${t2}`.slice(0, 48), x0, yy + 150 + j * 46);
  }
  ctx.restore();

  // Thẻ lật sang mặt B
  if (sideB && k === half) {
    const f = 1 - smooth((local - 900) / 700);
    if (f > 0) {
      ctx.save();
      ctx.globalAlpha *= f;
      ctx.fillStyle = hexA(look.light ? look.text : look.bg, 0.92);
      ctx.fillRect(0, 0, SLIDE_W, SLIDE_H);
      ctx.textAlign = "center";
      ctx.fillStyle = look.accent;
      ctx.font = heading(c, 220);
      ctx.fillText("B", SLIDE_W / 2, SLIDE_H / 2 + 70);
      setSpacing(ctx, 14);
      ctx.font = heading(c, 30);
      ctx.fillStyle = ink;
      ctx.fillText("LẬT SANG MẶT B", SLIDE_W / 2, SLIDE_H / 2 + 170);
      setSpacing(ctx, 0);
      ctx.restore();
    }
  }
}

/* ---------------- Hành trình: đường đi trên bản đồ ---------------- */

/** Toạ độ điểm dừng thứ k trên bản đồ (cố định theo k để mọi khung hình khớp nhau). */
const stop = (k: number) => ({ x: 760 + k * 760, y: 560 + Math.sin(k * 1.25 + 0.6) * 210 });

function drawRoute(c: Ctx, k: number, local: number) {
  const { ctx, look } = c;
  const n = c.photos.length;
  const paper = look.light ? look.bg : look.bg;
  const ink = look.text;
  const m = smooth((local - 150) / 1700);
  const from = stop(Math.max(0, k - 1));
  const to = stop(k);
  const here = { x: from.x + (to.x - from.x) * m, y: from.y + (to.y - from.y) * m };
  // Điểm đang đứng nằm ở một phần ba dưới màn hình, thẻ ảnh mở ra phía trên
  const camX = here.x - 960;
  const camY = here.y - 790;
  ctx.fillStyle = paper;
  ctx.fillRect(0, 0, SLIDE_W, SLIDE_H);
  ctx.save();
  ctx.translate(-camX, -camY);
  // Lưới và đường đồng mức
  const x0 = camX - 200;
  const x1 = camX + SLIDE_W + 200;
  ctx.strokeStyle = hexA(ink, 0.05);
  ctx.lineWidth = 1;
  for (let gx = Math.floor(x0 / 160) * 160; gx < x1; gx += 160) {
    ctx.beginPath();
    ctx.moveTo(gx, camY - 200);
    ctx.lineTo(gx, camY + SLIDE_H + 200);
    ctx.stroke();
  }
  for (let gy = Math.floor((camY - 200) / 160) * 160; gy < camY + SLIDE_H + 200; gy += 160) {
    ctx.beginPath();
    ctx.moveTo(x0, gy);
    ctx.lineTo(x1, gy);
    ctx.stroke();
  }
  ctx.strokeStyle = hexA(ink, 0.07);
  for (let j = 0; j < 9; j++) {
    ctx.beginPath();
    for (let x = x0; x <= x1; x += 40) {
      const y = 80 + j * 120 + Math.sin(x / 260 + j * 0.9) * 46 + Math.sin(x / 90 + j) * 8;
      if (x === x0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.stroke();
  }
  // Toàn bộ đường đi (nét đứt) và đoạn đã đi (nét liền)
  const curve = (a: { x: number; y: number }, b: { x: number; y: number }) => ctx.bezierCurveTo(a.x + 300, a.y, b.x - 300, b.y, b.x, b.y);
  ctx.setLineDash([14, 14]);
  ctx.strokeStyle = hexA(ink, 0.28);
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(stop(0).x - 600, stop(0).y);
  for (let i = 0; i < n; i++) curve(i === 0 ? { x: stop(0).x - 600, y: stop(0).y } : stop(i - 1), stop(i));
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.strokeStyle = look.accent;
  ctx.lineWidth = 8;
  ctx.lineCap = "round";
  ctx.beginPath();
  ctx.moveTo(stop(0).x - 600, stop(0).y);
  for (let i = 0; i < k; i++) curve(i === 0 ? { x: stop(0).x - 600, y: stop(0).y } : stop(i - 1), stop(i));
  if (k > 0 && m > 0) {
    // Đoạn đang đi: vẽ một phần đường cong tới vị trí hiện tại
    const steps = Math.max(2, Math.round(m * 30));
    for (let s2 = 1; s2 <= steps; s2++) {
      const uu = (m * s2) / steps;
      const bx = (1 - uu) ** 3 * from.x + 3 * (1 - uu) ** 2 * uu * (from.x + 300) + 3 * (1 - uu) * uu ** 2 * (to.x - 300) + uu ** 3 * to.x;
      const by = (1 - uu) ** 3 * from.y + 3 * (1 - uu) ** 2 * uu * from.y + 3 * (1 - uu) * uu ** 2 * to.y + uu ** 3 * to.y;
      ctx.lineTo(bx, by);
    }
  }
  ctx.stroke();
  // Ghim các điểm dừng
  for (let i = 0; i < n; i++) {
    const p = stop(i);
    if (p.x < x0 || p.x > x1) continue;
    const done = i < k || (i === k && m > 0.95);
    ctx.fillStyle = done ? look.accent : paper;
    ctx.strokeStyle = done ? look.accent : hexA(ink, 0.4);
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(p.x, p.y, 16, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = done ? (look.light ? "#fff" : look.bg) : hexA(ink, 0.6);
    ctx.font = heading(c, 18);
    ctx.textAlign = "center";
    ctx.fillText(String(i + 1), p.x, p.y + 6);
  }
  // Thẻ ảnh của điểm dừng hiện tại
  const a = easeOut((local - 1300) / 800);
  if (a > 0) {
    const CW = 600;
    const CH = 680;
    const cxp = Math.max(camX + 80, Math.min(to.x - CW / 2 + 120, camX + SLIDE_W - CW - 80));
    const cyp = Math.max(camY + 40, to.y - CH - 60);
    ctx.save();
    ctx.globalAlpha *= a;
    ctx.translate(0, (1 - a) * 24);
    ctx.strokeStyle = hexA(ink, 0.35);
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(to.x, to.y - 16);
    ctx.lineTo(Math.min(Math.max(to.x, cxp + 30), cxp + CW - 30), cyp + CH);
    ctx.stroke();
    ctx.shadowColor = "rgba(0,0,0,.25)";
    ctx.shadowBlur = 40;
    ctx.shadowOffsetY = 14;
    ctx.fillStyle = look.light ? "#fff" : look.bg;
    ctx.fillRect(cxp, cyp, CW, CH);
    ctx.shadowColor = "transparent";
    kenBurns(c, c.photos[k], k, clamp01((local - 1300) / 6000), cxp + 18, cyp + 18, CW - 36, CW - 36, false);
    ctx.textAlign = "left";
    const cap = c.captions[k]?.trim() || `Điểm dừng ${String(k + 1).padStart(2, "0")}`;
    fitFont(ctx, cap, (s) => headingItalic(c, s), 44, CW - 40);
    ctx.fillStyle = ink;
    ctx.fillText(cap, cxp + 22, cyp + CW + 24);
    ctx.restore();
  }
  ctx.restore();
  // Bảng chú giải cố định góc trên
  ctx.save();
  ctx.textAlign = "left";
  setSpacing(ctx, 8);
  ctx.font = heading(c, 22);
  ctx.fillStyle = hexA(ink, 0.65);
  ctx.fillText(`HÀNH TRÌNH · CHẶNG ${k + 1}/${n}`, 90, 100);
  setSpacing(ctx, 0);
  fitFont(ctx, c.names, (s) => script(c, s), 58, 760);
  ctx.fillStyle = look.light ? look.accent : look.text;
  ctx.fillText(c.names, 90, 170);
  ctx.restore();
}

/* ---------------- Ambient: lưới bento, nền đổi màu chậm ---------------- */

export function hexToHsl(hex: string) {
  const n = parseInt(hex.slice(1, 7), 16);
  const r = ((n >> 16) & 255) / 255;
  const g = ((n >> 8) & 255) / 255;
  const b = (n & 255) / 255;
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  const l = (max + min) / 2;
  const d2 = max - min;
  const s2 = d2 === 0 ? 0 : d2 / (1 - Math.abs(2 * l - 1));
  let h = 0;
  if (d2) h = max === r ? ((g - b) / d2) % 6 : max === g ? (b - r) / d2 + 2 : (r - g) / d2 + 4;
  return { h: (h * 60 + 360) % 360, s: s2, l };
}
export const hsl = (h: number, s2: number, l: number) => `hsl(${((h % 360) + 360) % 360} ${Math.round(s2 * 100)}% ${Math.round(l * 100)}%)`;

/** Ô ảnh bento: ảnh mới nhất thuộc ô j (theo thứ tự ảnh) tính tới ảnh k. */
export function tilePhoto(n: number, k: number, j: number, tiles: number) {
  for (let i = k; i >= 0; i--) if (i % tiles === j) return i;
  // Đầu vòng: lấy ảnh cuối cùng thuộc ô đó (khớp với cuối vòng trước)
  for (let i = n - 1; i >= 0; i--) if (i % tiles === j) return i;
  return 0;
}

export function roundRect(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function drawAmbient(c: Ctx, k: number, local: number, len: number) {
  const { ctx, look } = c;
  const n = c.photos.length;
  // Nền đổi màu: sắc độ xoay quanh màu nhấn, đúng một vòng mỗi vòng chiếu nên nối liền mạch
  const phase = c.total ? (c.t / c.total) * Math.PI * 2 : 0;
  const base = hexToHsl(look.accent);
  const s2 = Math.min(0.55, Math.max(0.25, base.s));
  const l1 = look.light ? 0.86 : 0.2;
  const g = ctx.createLinearGradient(0, 0, SLIDE_W, SLIDE_H);
  g.addColorStop(0, hsl(base.h + Math.sin(phase) * 38, s2, l1));
  g.addColorStop(1, hsl(base.h + 60 + Math.cos(phase) * 38, s2, l1 + (look.light ? -0.06 : 0.06)));
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, SLIDE_W, SLIDE_H);

  const M = 48;
  const G = 24;
  const tiles = [
    { x: M, y: M, w: 1080, h: SLIDE_H - 2 * M },
    { x: M + 1080 + G, y: M, w: SLIDE_W - 2 * M - 1080 - G, h: 470 },
    { x: M + 1080 + G, y: M + 470 + G, w: 340, h: SLIDE_H - 2 * M - 470 - G },
  ];
  tiles.forEach((tl, j) => {
    const idx = tilePhoto(n, k, j, tiles.length);
    ctx.save();
    roundRect(ctx, tl.x, tl.y, tl.w, tl.h, 28);
    ctx.clip();
    // Ảnh vừa đổi trôi chậm hơn ảnh cũ để mắt nhìn vào ô mới
    const prog = idx === k ? clamp01(local / len) : 0.5;
    kenBurns(c, c.photos[idx], idx, prog, tl.x, tl.y, tl.w, tl.h, false);
    ctx.restore();
  });
  // Ô chữ: tên đôi, ngày
  const tx = M + 1080 + G + 340 + G;
  const ty = M + 470 + G;
  const tw = SLIDE_W - M - tx;
  const th = SLIDE_H - M - ty;
  ctx.save();
  roundRect(ctx, tx, ty, tw, th, 28);
  ctx.fillStyle = hexA(look.light ? "#ffffff" : look.bg, 0.78);
  ctx.fill();
  ctx.textAlign = "center";
  const cx = tx + tw / 2;
  setSpacing(ctx, 6);
  ctx.font = heading(c, 18);
  ctx.fillStyle = hexA(look.text, 0.65);
  ctx.fillText((c.text.eyebrow || "Lễ Thành Hôn").toUpperCase(), cx, ty + 90);
  setSpacing(ctx, 0);
  const [g1, b1] = c.names.split("&").map((x) => x.trim());
  ctx.fillStyle = look.light ? look.accent : look.text;
  fitFont(ctx, g1, (s) => script(c, s), 58, tw - 40);
  ctx.fillText(g1, cx, ty + 180);
  ctx.font = script(c, 40);
  ctx.fillText("&", cx, ty + 232);
  fitFont(ctx, b1 ?? "", (s) => script(c, s), 58, tw - 40);
  ctx.fillText(b1 ?? "", cx, ty + 300);
  if (c.dots) {
    setSpacing(ctx, 4);
    ctx.font = heading(c, 22);
    ctx.fillStyle = hexA(look.text, 0.8);
    ctx.fillText(c.dots, cx, ty + th - 50);
    setSpacing(ctx, 0);
  }
  ctx.restore();
}

/* ---------------- Lớp chữ phủ trên ảnh ---------------- */

function drawOverlay(c: Ctx, k: number, local: number, len: number) {
  const { ctx, look, opts } = c;
  const onPhoto = opts.frame === "full" || opts.frame === "cinema";
  const nameInk = onPhoto ? "#fff" : look.light ? look.accent : look.text;
  if (opts.overlay === "lower") {
    if (opts.frame === "full") {
      const g = ctx.createLinearGradient(0, SLIDE_H - 340, 0, SLIDE_H);
      g.addColorStop(0, "rgba(0,0,0,0)");
      g.addColorStop(1, "rgba(0,0,0,.55)");
      ctx.fillStyle = g;
      ctx.fillRect(0, SLIDE_H - 340, SLIDE_W, 340);
    }
    // Khung điện ảnh: tên nằm trong dải đen dưới. Khung khác: sát mép dưới.
    const y = opts.frame === "cinema" ? SLIDE_H - BAND_Y / 2 + 4 : opts.frame === "full" ? SLIDE_H - 120 : SLIDE_H - 64;
    const big = opts.frame === "cinema" ? 58 : opts.frame === "full" ? 92 : 56;
    ctx.save();
    ctx.textAlign = "center";
    if (onPhoto) {
      ctx.shadowColor = "rgba(0,0,0,.5)";
      ctx.shadowBlur = 20;
    }
    const cap = c.captions[k]?.trim();
    const line = (opts.mode === "story" && cap) || c.dots;
    if (opts.frame === "full") {
      fitFont(ctx, c.names, (s) => script(c, s), big, SLIDE_W * 0.6);
      ctx.fillStyle = nameInk;
      ctx.fillText(c.names, SLIDE_W / 2, y);
      ctx.shadowBlur = 0;
      if (line) {
        ctx.globalAlpha *= cap && opts.mode === "story" ? captionAlpha(local, len) : 1;
        setSpacing(ctx, cap ? 2 : 8);
        fitFont(ctx, line, (s) => headingItalic(c, s), 30, SLIDE_W * 0.6);
        ctx.fillStyle = "rgba(255,255,255,.86)";
        ctx.fillText(line, SLIDE_W / 2, y + 58);
        setSpacing(ctx, 0);
      }
    } else {
      // Một dòng: tên · ngày (hoặc chú thích)
      const both = c.names;
      fitFont(ctx, both, (s) => script(c, s), big, SLIDE_W * 0.42);
      const nw = ctx.measureText(both).width;
      ctx.font = headingItalic(c, 26);
      const lw = line ? ctx.measureText(line).width + 40 : 0;
      const x0 = SLIDE_W / 2 - (nw + lw) / 2;
      ctx.textAlign = "left";
      fitFont(ctx, both, (s) => script(c, s), big, SLIDE_W * 0.42);
      ctx.fillStyle = nameInk;
      ctx.fillText(both, x0, y);
      ctx.shadowBlur = 0;
      if (line) {
        ctx.font = headingItalic(c, 26);
        ctx.fillStyle = onPhoto ? "rgba(255,255,255,.8)" : hexA(look.text, 0.75);
        ctx.fillText(line, x0 + nw + 40, y - 6);
      }
    }
    ctx.restore();
  } else if (opts.overlay === "corner") {
    const y0 = opts.frame === "cinema" ? BAND_Y / 2 + 12 : 120;
    ctx.save();
    ctx.textAlign = "left";
    ctx.font = script(c, 76);
    ctx.fillStyle = nameInk;
    if (onPhoto) {
      ctx.shadowColor = "rgba(0,0,0,.45)";
      ctx.shadowBlur = 16;
    }
    ctx.globalAlpha *= 0.92;
    ctx.fillText(c.initials, 96, y0 + 8);
    const iw = ctx.measureText(c.initials).width;
    ctx.shadowBlur = 0;
    if (c.dots) {
      setSpacing(ctx, 6);
      ctx.font = heading(c, 26);
      ctx.fillStyle = onPhoto ? "rgba(255,255,255,.85)" : hexA(look.text, 0.75);
      ctx.fillText(c.dots, 96 + iw + 28, y0);
      setSpacing(ctx, 0);
    }
    ctx.restore();
  }
}

/* ---------------- Lớp hoàn thiện ---------------- */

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

/** Vệt sáng lúc chuyển cảnh, như phim nhựa lộ sáng. */
function drawLeak(c: Ctx, e: number, k: number) {
  const { ctx, look } = c;
  const a = e < 0.4 ? e / 0.4 : (1 - e) / 0.6;
  if (a <= 0) return;
  const cx = k % 2 ? SLIDE_W * 0.88 : SLIDE_W * 0.12;
  const lg = ctx.createRadialGradient(cx, SLIDE_H * 0.3, 0, cx, SLIDE_H * 0.3, SLIDE_W * 0.6);
  lg.addColorStop(0, look.leak ?? "rgba(255,205,160,.5)");
  lg.addColorStop(1, "rgba(0,0,0,0)");
  ctx.save();
  ctx.globalCompositeOperation = "screen";
  ctx.globalAlpha = a;
  ctx.fillStyle = lg;
  ctx.fillRect(0, 0, SLIDE_W, SLIDE_H);
  ctx.restore();
}

function drawFinish(c: Ctx, t: number) {
  const { ctx, look } = c;
  const v = ctx.createRadialGradient(SLIDE_W / 2, SLIDE_H / 2, SLIDE_H * 0.45, SLIDE_W / 2, SLIDE_H / 2, SLIDE_W * 0.62);
  v.addColorStop(0, "rgba(0,0,0,0)");
  v.addColorStop(1, look.light ? "rgba(70,48,24,.1)" : "rgba(0,0,0,.34)");
  ctx.fillStyle = v;
  ctx.fillRect(0, 0, SLIDE_W, SLIDE_H);
  if (look.grain > 0) {
    const f = Math.floor(t / 42);
    ctx.save();
    ctx.globalCompositeOperation = "overlay";
    ctx.globalAlpha = 0.1 * look.grain;
    ctx.fillStyle = ctx.createPattern(grain(), "repeat")!;
    ctx.translate(-((f * 97) % 256), -((f * 61) % 256));
    ctx.fillRect(0, 0, SLIDE_W + 256, SLIDE_H + 256);
    ctx.restore();
  }
}

/* ---------------- Ghép cảnh ---------------- */

/** Lớp vẽ rời: khung nhiều lớp phải mờ dần như một tấm, nếu không các lớp nhìn xuyên qua nhau. */
let layer: HTMLCanvasElement | null = null;
function drawAsLayer(c: Ctx, alpha: number, draw: (c: Ctx) => void) {
  if (!layer) {
    layer = document.createElement("canvas");
    layer.width = SLIDE_W;
    layer.height = SLIDE_H;
  }
  const lx = layer.getContext("2d")!;
  lx.save();
  lx.textBaseline = "alphabetic";
  draw({ ...c, ctx: lx });
  lx.restore();
  c.ctx.save();
  c.ctx.globalAlpha = alpha;
  c.ctx.drawImage(layer, 0, 0, SLIDE_W, SLIDE_H);
  c.ctx.restore();
}

/** Các khung tự lo phần chữ của mình. */
function drawOwn(c: Ctx, k: number, local: number, len: number) {
  const f = c.opts.frame;
  if (f === "split") drawSplit(c, k, local, len);
  else if (f === "outtakes") drawOuttakes(c, k, local, len);
  else if (f === "route") drawRoute(c, k, local);
  else if (f === "ambient") drawAmbient(c, k, local, len);
  else if (isSpecialFrame(f)) SPECIAL_FRAMES[f](c, k, local, len);
}

function drawSeg(c: Ctx, seg: Seg, local: number, enter: number, exit: number) {
  const { ctx, opts, text } = c;
  // Khung Signature có chuyển cảnh riêng (lật trang, chạy phim…), chỉ cần lớp mờ dần
  const tr = isSpecialFrame(opts.frame) ? "fade" : opts.transition;
  const entering = enter < 1;
  const e = smooth(enter);
  // Polaroid rơi xuống: tấm mới rơi lên mặt bàn của cảnh trước (ảnh đầu tiên thì mờ dần như thường)
  const dropping = tr === "drop" && seg.kind === "photo" && opts.frame === "polaroid" && seg.k > 0;
  ctx.save();
  if (entering) {
    if (tr === "push") ctx.translate((1 - e) * SLIDE_W, 0);
    else if (tr === "wipe") {
      ctx.beginPath();
      ctx.rect(0, 0, e * SLIDE_W, SLIDE_H);
      ctx.clip();
    } else if (tr === "zoom") {
      const s = 1.12 - 0.12 * e;
      ctx.translate(SLIDE_W / 2, SLIDE_H / 2);
      ctx.scale(s, s);
      ctx.translate(-SLIDE_W / 2, -SLIDE_H / 2);
      ctx.globalAlpha = e;
    } else if (!dropping) ctx.globalAlpha = e;
  }
  // Lướt ngang: cảnh cũ trôi theo một đoạn (thị sai)
  if (tr === "push" && exit > 0) ctx.translate(-smooth(exit) * SLIDE_W * 0.35, 0);

  if (seg.kind === "photo") {
    const { k, len } = seg;
    if (opts.frame === "polaroid") drawPolaroid(c, k, local, len, tr === "drop" ? exit : 0, dropping && entering, dropping ? enter : 1);
    else if (opts.frame === "cinema") drawCinema(c, k, local, len);
    else if (opts.frame === "mat") drawMat(c, k, local, len);
    else if (hasOwnText(opts.frame) && ctx.globalAlpha < 1) {
      drawAsLayer(c, ctx.globalAlpha, (lc) => drawOwn(lc, k, local, len));
    } else if (hasOwnText(opts.frame)) drawOwn(c, k, local, len);
    else drawFull(c, k, local, len);
    if (opts.overlay !== "none" && !hasOwnText(opts.frame)) drawOverlay(c, k, local, len);
  } else {
    const note = opts.lunarOn ? c.lunar : "";
    if (seg.kind === "outro") drawCard(c, c.photos[c.photos.length - 1], local, { eyebrow: c.names, title: text.thanks.trim() || "Cảm ơn quý khách", sub: c.dots });
    else drawCard(c, c.photos[0], local, { eyebrow: text.eyebrow.trim() || "Lễ Thành Hôn", title: c.names, sub: c.dots, note });
  }
  ctx.restore();
  if (entering && tr === "wipe") {
    ctx.save();
    ctx.fillStyle = hexA(c.look.accent, 0.85);
    ctx.globalAlpha = 1 - Math.abs(e - 0.5) * 2;
    ctx.fillRect(e * SLIDE_W - 1.5, 0, 3, SLIDE_H);
    ctx.restore();
  }
  if (entering && tr === "flash") drawLeak(c, enter, seg.k + 2);
}

export function drawSlideshow(ctx: CanvasRenderingContext2D, rawT: number, photos: SlidePhoto[], captions: string[], text: SlideText, opts: SlideOpts) {
  const look = getSlideLook(opts.look);
  const { segs, total } = timeline(photos.length, opts);
  const loop = opts.mode === "loop";
  const t = loop ? ((rawT % total) + total) % total : Math.min(Math.max(0, rawT), total);
  const g = text.groom.trim() || "Chú rể";
  const b = text.bride.trim() || "Cô dâu";
  const initial = (s: string) => [...(s.split(/\s+/).pop() ?? "")][0] ?? "";
  const c: Ctx = {
    t,
    total,
    ctx,
    look,
    opts,
    photos,
    captions,
    text,
    names: `${g}  &  ${b}`,
    initials: `${initial(g)} & ${initial(b)}`,
    dots: formatViDate(text.date).dots,
    lunar: text.lunar.trim() || lunarText(text.date),
  };
  ctx.save();
  ctx.fillStyle = "#000";
  ctx.fillRect(0, 0, SLIDE_W, SLIDE_H);
  ctx.textBaseline = "alphabetic";

  // Cảnh đang hiện: cảnh cũ vẽ trước, cảnh mới đang vào vẽ đè lên
  const live: { seg: Seg; local: number; enter: number }[] = [];
  segs.forEach((seg, i) => {
    let local = t - seg.start;
    // Vòng lặp: đầu vòng, cảnh cuối của vòng trước vẫn đang rời đi
    if (loop && segs.length > 1 && i === segs.length - 1 && t < TR) local = t + total - seg.start;
    if (local < 0 || local >= seg.len) return;
    const still = (i === 0 && !loop) || (loop && segs.length === 1);
    live.push({ seg, local, enter: still ? 1 : clamp01(local / TR) });
  });
  live.sort((x, y) => Number(x.enter < 1) - Number(y.enter < 1));
  for (const { seg, local, enter } of live) drawSeg(c, seg, local, enter, clamp01((local - (seg.len - TR)) / TR));

  drawFinish(c, t);
  if (!loop) {
    const fade = Math.max(1 - clamp01(t / 1200), clamp01((t - (total - 1500)) / 1500));
    if (fade > 0) {
      ctx.fillStyle = `rgba(0,0,0,${fade})`;
      ctx.fillRect(0, 0, SLIDE_W, SLIDE_H);
    }
  }
  ctx.restore();
}
