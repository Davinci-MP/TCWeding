/**
 * Các kiểu khung Signature và Ambient của slideshow (canvas 1920×1080). Mỗi hàm vẽ trọn một cảnh ảnh.
 *
 * Nguyên tắc: ảnh là nhân vật chính, nền phẳng, chữ đủ lớn để đọc từ cuối sảnh (từ 34px), mỗi khung một chuyển động.
 * Cảnh thứ k luôn bắt đầu đúng ở trạng thái kết thúc của cảnh k-1 (máy quay, trang sách, cuộn phim…),
 * nên lớp mờ dần chung của bộ vẽ không làm hình bị nhân đôi khi chuyển ảnh.
 * Ambient chạy theo c.t / c.total với số vòng nguyên, vì vậy vòng chiếu nối liền mạch.
 */
import type { SlideLook } from "@/lib/slideLooks";
import { clamp01, easeOut } from "@/lib/videoRecorder";
import { heading, hexA, hexToHsl, hsl, kenBurns, SLIDE_H as H, SLIDE_W as W, smooth, tilePhoto, type Ctx, type SlidePhoto } from "./slideshowScenes";

type Draw = (c: Ctx, k: number, local: number, len: number) => void;

const capOf = (c: Ctx, k: number) => c.captions[k]?.trim() || "";
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const ratioOf = (p: SlidePhoto) => p.image.width / p.image.height;
const darkOf = (l: SlideLook) => (l.light ? l.text : l.bg);
const paleOf = (l: SlideLook) => (l.light ? l.bg : l.text);
const pairOf = (c: Ctx) => c.names.split("&").map((x) => x.trim()) as [string, string];
const namesOf = (c: Ctx) => pairOf(c).join(" & ");
const dateOf = (c: Ctx) => c.dots.replaceAll(" · ", ".");

function fill(c: Ctx, color: string | CanvasGradient) {
  c.ctx.fillStyle = color;
  c.ctx.fillRect(0, 0, W, H);
}

/* ---------------- Chữ ---------------- */

function wrap(ctx: CanvasRenderingContext2D, text: string, maxW: number) {
  const lines: string[] = [];
  let cur = "";
  for (const w of text.split(/\s+/)) {
    const next = cur ? `${cur} ${w}` : w;
    if (cur && ctx.measureText(next).width > maxW) {
      lines.push(cur);
      cur = w;
    } else cur = next;
  }
  return cur ? [...lines, cur] : lines;
}

/** Chữ nhỏ dùng nét đậm hơn: nét mảnh của font có chân biến mất khi nhìn từ xa. */
const face = (c: Ctx, size: number) => (size < 66 ? `600 ${size}px ${c.look.heading}` : heading(c, size));

type Para = { size: number; w: number; lines?: number; color: string; align?: CanvasTextAlign; lh?: number; /** y là dòng cuối (chữ mọc lên trên) thay vì dòng đầu. */ up?: boolean };

/** Đoạn chữ tự thu nhỏ cho vừa số dòng, ngắt dòng cân nhau. Trả về vị trí dòng cuối. */
function para(c: Ctx, text: string, x: number, y: number, o: Para) {
  const { ctx } = c;
  const max = o.lines ?? 1;
  let size = o.size;
  const tooBig = (l: string[]) => l.length > max || l.some((s) => ctx.measureText(s).width > o.w);
  ctx.font = face(c, size);
  let lines = wrap(ctx, text, o.w);
  while (size > 34 && tooBig(lines)) {
    ctx.font = face(c, (size -= 3));
    lines = wrap(ctx, text, o.w);
  }
  lines = lines.slice(0, Math.max(max, 1));
  // Thu bề ngang chừng nào số dòng chưa tăng, để không rớt một chữ lẻ
  for (let w = o.w - 24; lines.length > 1 && w > o.w * 0.5; w -= 24) {
    const next = wrap(ctx, text, w);
    if (next.length > lines.length || next.some((l) => ctx.measureText(l).width > w)) break;
    lines = next;
  }
  const lh = size * (o.lh ?? 1.16);
  const y0 = o.up ? y - (lines.length - 1) * lh : y;
  ctx.textAlign = o.align ?? "left";
  ctx.fillStyle = o.color;
  lines.forEach((l, i) => ctx.fillText(l, x, y0 + i * lh));
  return y0 + (lines.length - 1) * lh;
}

/** Tên đôi hai dòng cùng cỡ chữ: "Thành Công" / "& Võ Thùy". Trả về vị trí dòng thứ hai. */
function couple(c: Ctx, x: number, y: number, size: number, w: number, color: string, align: CanvasTextAlign = "left") {
  const { ctx } = c;
  const [g, b] = pairOf(c);
  const two = [g, `& ${b}`];
  let s = size;
  ctx.font = heading(c, s);
  while (s > 34 && two.some((l) => ctx.measureText(l).width > w)) ctx.font = heading(c, (s -= 2));
  ctx.textAlign = align;
  ctx.fillStyle = color;
  ctx.fillText(two[0], x, y);
  ctx.fillText(two[1], x, y + s * 1.08);
  return y + s * 1.08;
}

/* ---------------- Ảnh ---------------- */

/** Bản thu nhỏ đã chỉnh màu, dùng khi một khung hình cần vẽ nhiều ảnh. */
const minis = new WeakMap<SlidePhoto, { grade: string; cv: HTMLCanvasElement }>();
function mini(p: SlidePhoto, look: SlideLook) {
  const hit = minis.get(p);
  if (hit && hit.grade === look.grade) return hit.cv;
  const s = Math.min(1, 900 / Math.max(p.image.width, p.image.height));
  const cv = document.createElement("canvas");
  cv.width = Math.max(1, Math.round(p.image.width * s));
  cv.height = Math.max(1, Math.round(p.image.height * s));
  const x = cv.getContext("2d")!;
  x.filter = look.grade;
  x.drawImage(p.image, 0, 0, cv.width, cv.height);
  minis.set(p, { grade: look.grade, cv });
  return cv;
}

/** Vẽ ảnh phủ kín ô, cắt trực tiếp từ nguồn (không cần clip). Ảnh dọc giữ phần trên. */
function coverRect(ctx: CanvasRenderingContext2D, img: HTMLCanvasElement, x: number, y: number, w: number, h: number, zoom = 1) {
  const s = Math.max(w / img.width, h / img.height) * zoom;
  const sw = w / s;
  const sh = h / s;
  ctx.drawImage(img, (img.width - sw) / 2, (img.height - sh) * (img.width / img.height < w / h ? 0.26 : 0.5), sw, sh, x, y, w, h);
}

/** Ảnh phủ kín màn đã chỉnh màu; chỉ giữ 3 bản gần nhất để không tốn bộ nhớ. */
const fulls: { p: SlidePhoto; grade: string; cv: HTMLCanvasElement }[] = [];
function fullOf(p: SlidePhoto, look: SlideLook) {
  const i = fulls.findIndex((x) => x.p === p && x.grade === look.grade);
  if (i >= 0) return fulls[i].cv;
  const old = fulls.length >= 3 ? fulls.shift() : undefined;
  const cv = old?.cv ?? document.createElement("canvas");
  cv.width = W;
  cv.height = H;
  const x = cv.getContext("2d")!;
  x.filter = look.grade;
  coverRect(x, p.image, 0, 0, W, H);
  fulls.push({ p, grade: look.grade, cv });
  return cv;
}

/** Màu trung bình của ảnh (sắc độ, độ đậm). */
const tones = new WeakMap<SlidePhoto, { h: number; s: number }>();
function toneOf(p: SlidePhoto) {
  const hit = tones.get(p);
  if (hit) return hit;
  const cv = document.createElement("canvas");
  cv.width = cv.height = 12;
  const x = cv.getContext("2d", { willReadFrequently: true })!;
  x.drawImage(p.image, 0, 0, 12, 12);
  const d = x.getImageData(0, 0, 12, 12).data;
  const sum = [0, 0, 0];
  for (let i = 0; i < d.length; i += 4) for (let j = 0; j < 3; j++) sum[j] += d[i + j];
  const hex = `#${sum.map((v) => Math.round(v / 144).toString(16).padStart(2, "0")).join("")}`;
  const { h, s } = hexToHsl(hex);
  tones.set(p, { h, s });
  return { h, s };
}

const clampRatio = (p: SlidePhoto, lo: number, hi: number) => Math.min(hi, Math.max(lo, ratioOf(p)));

/* ---------------- Thẻ mở đầu, thẻ kết ---------------- */

const PHOTO_CARDS = ["film", "tiles", "triptych", "crt", "magazine"];

/** Phim: tên đặt trên ảnh tràn màn. Khung nền phẳng: ảnh nửa phải, tên nửa trái. */
export function drawSigCard(c: Ctx, photo: SlidePhoto | undefined, local: number, o: { small: string; title: string; notes: string[] }) {
  const { ctx, look } = c;
  const onPhoto = !!photo && PHOTO_CARDS.includes(c.opts.frame);
  const ink = onPhoto ? "#fff" : look.text;
  const w = onPhoto || !photo ? 1500 : 800;
  fill(c, look.bg);
  if (photo) {
    if (onPhoto) {
      kenBurns(c, photo, 0, clamp01(local / 9000), 0, 0, W, H, false);
      const g = ctx.createLinearGradient(0, H * 0.25, 0, H);
      g.addColorStop(0, "rgba(0,0,0,.08)");
      g.addColorStop(1, "rgba(0,0,0,.76)");
      fill(c, g);
    } else kenBurns(c, photo, 0, clamp01(local / 9000), 960, 0, 960, H, false);
  }
  const base = ctx.globalAlpha;
  const x = 100;
  ctx.globalAlpha = base * easeOut((local - 900) / 900);
  let y = H - 100;
  for (const n of [...o.notes].reverse()) {
    if (!n) continue;
    para(c, n, x, y, { size: 40, w, color: ink });
    y -= 56;
  }
  ctx.globalAlpha = base * easeOut((local - 350) / 900);
  if (o.title) para(c, o.title, x, y - 34, { size: onPhoto ? 128 : 112, w, lines: 3, color: ink, up: true, lh: 1.08 });
  else {
    const size = onPhoto ? 168 : 132;
    ctx.font = heading(c, size);
    const [g, b] = pairOf(c);
    const fit = Math.min(1, w / Math.max(ctx.measureText(g).width, ctx.measureText(`& ${b}`).width));
    couple(c, x, y - 34 - size * fit * 1.08, size * fit, w, ink);
  }
  ctx.globalAlpha = base * easeOut((local - 150) / 900);
  if (o.small) para(c, o.small, x, 130, { size: 44, w, color: ink });
  ctx.globalAlpha = base;
}

/* ---------------- 1. Cuộn Phim ---------------- */

const drawFilm: Draw = (c, k, local) => {
  const { ctx, look } = c;
  const n = c.photos.length;
  fill(c, look.bg);
  const FW = 1200;
  const FH = 780;
  const STEP = FW + 36;
  const TOP = 76;
  const pos = lerp(Math.max(0, k - 1), k, smooth(local / 1400));
  const off = -pos * STEP;
  ctx.fillStyle = "#0b0a09";
  ctx.fillRect(0, 0, W, FH + TOP * 2);
  ctx.fillStyle = hexA(look.text, 0.2);
  const hole = 66;
  for (let x = (((off % hole) + hole) % hole) - hole; x < W + hole; x += hole)
    for (const y of [22, TOP + FH + 22]) {
      ctx.beginPath();
      ctx.roundRect(x, y, 36, 32, 6);
      ctx.fill();
    }
  for (let i = Math.max(0, Math.floor(pos) - 1); i <= Math.min(n - 1, Math.ceil(pos) + 1); i++) {
    const x = W / 2 + i * STEP + off - FW / 2;
    kenBurns(c, c.photos[i], i, i === k ? clamp01(local / 7000) : 0.5, x, TOP, FW, FH, false);
    ctx.fillStyle = `rgba(11,10,9,${0.72 * clamp01(Math.abs(i - pos))})`;
    ctx.fillRect(x, TOP, FW, FH);
  }
  ctx.save();
  ctx.globalAlpha *= easeOut((local - 900) / 800);
  para(c, capOf(c, k) || namesOf(c), W / 2 - FW / 2, 1024, { size: 58, w: FW, color: look.text });
  ctx.restore();
};

/* ---------------- 2. Tạp Chí: ba bố cục trang luân phiên ---------------- */

const drawMagazine: Draw = (c, k, local, len) => {
  const { ctx, look } = c;
  const p = c.photos[k];
  const prog = clamp01(local / len);
  const title = capOf(c, k) || namesOf(c);
  const a = easeOut((local - 350) / 900);
  fill(c, look.bg);
  if (k % 3 === 0) {
    // Ảnh tràn ba mép, tít ở cột trái
    kenBurns(c, p, k, prog, 720, 0, W - 720, H, false);
    ctx.save();
    ctx.globalAlpha *= a;
    para(c, title, 80, H - 90, { size: 112, w: 570, lines: 5, color: look.text, up: true, lh: 1.04 });
    para(c, namesOf(c), 80, 118, { size: 40, w: 570, color: look.accent });
    ctx.restore();
  } else if (k % 3 === 1) {
    // Ảnh tràn hai trang, tít đặt trên chân ảnh
    kenBurns(c, p, k, prog, 0, 0, W, H, false);
    const g = ctx.createLinearGradient(0, H * 0.5, 0, H);
    g.addColorStop(0, "rgba(0,0,0,0)");
    g.addColorStop(1, "rgba(0,0,0,.7)");
    fill(c, g);
    ctx.save();
    ctx.globalAlpha *= a;
    para(c, title, 80, H - 90, { size: 168, w: W - 160, lines: 2, color: "#fff", up: true, lh: 1.04 });
    ctx.restore();
  } else {
    // Ảnh lớn bên trái, một ô cận cảnh cắt từ chính ảnh đó và tít bên phải
    kenBurns(c, p, k, prog, 0, 0, 1240, H, false);
    ctx.save();
    ctx.filter = look.grade;
    coverRect(ctx, p.image, 1300, 0, 620, 520, 1.7);
    ctx.filter = "none";
    ctx.globalAlpha *= a;
    para(c, title, 1300, 650, { size: 88, w: 550, lines: 4, color: look.text, lh: 1.08 });
    ctx.restore();
  }
};

/* ---------------- 3. Màn Chớp: các lá dọc xoay lần lượt, mở ra ảnh mới ---------------- */

const drawTiles: Draw = (c, k, local) => {
  const { ctx, look } = c;
  const N = 12;
  const tw = W / N;
  const next = fullOf(c.photos[k], look);
  const prev = k > 0 ? fullOf(c.photos[k - 1], look) : null;
  const end = 700 + (N - 1) * 90 + 800;
  fill(c, darkOf(look));
  if (local >= end) ctx.drawImage(next, 0, 0);
  else
    for (let i = 0; i < N; i++) {
      const p = smooth((local - 700 - i * 90) / 800);
      const src = p < 0.5 ? prev : next;
      const s = Math.abs(Math.cos(p * Math.PI));
      const w = Math.max(1, tw * s);
      const x = i * tw + (tw - w) / 2;
      if (!src) continue;
      ctx.drawImage(src, i * tw, 0, tw, H, x, 0, w + 0.6, H);
      if (p > 0 && p < 1) {
        ctx.fillStyle = `rgba(0,0,0,${0.55 * (1 - s)})`;
        ctx.fillRect(x, 0, w + 0.6, H);
      }
    }
  const cap = capOf(c, k);
  const a = easeOut((local - end) / 700);
  if (cap && a > 0) {
    ctx.save();
    ctx.globalAlpha *= a;
    const g = ctx.createLinearGradient(0, H - 380, 0, H);
    g.addColorStop(0, "rgba(0,0,0,0)");
    g.addColorStop(1, "rgba(0,0,0,.68)");
    ctx.fillStyle = g;
    ctx.fillRect(0, H - 380, W, 380);
    para(c, cap, 90, H - 90, { size: 76, w: 1400, lines: 2, color: "#fff", up: true });
    ctx.restore();
  }
};

/* ---------------- 4. Phòng Tranh: máy quay đi dọc bức tường ---------------- */

const GAP = 1720;

const drawGallery: Draw = (c, k, local) => {
  const { ctx, look } = c;
  const n = c.photos.length;
  const pos = lerp(Math.max(0, k - 1), k, smooth(local / 2000));
  const cam = pos * GAP - 760;
  fill(c, look.bg);
  // Sàn: một mảng phẳng, sẫm hơn tường một bậc
  ctx.fillStyle = hexA(look.text, 0.1);
  ctx.fillRect(0, 984, W, H - 984);
  for (let i = Math.max(0, Math.floor(pos) - 1); i <= Math.min(n - 1, Math.ceil(pos) + 1); i++) {
    const p = c.photos[i];
    const r = clampRatio(p, 0.72, 1.5);
    const h = r > 1.1 ? 700 : 800;
    const w = h * r;
    const x = i * GAP - cam - w / 2;
    const y = 490 - h / 2;
    ctx.save();
    ctx.shadowColor = "rgba(0,0,0,.28)";
    ctx.shadowBlur = 26;
    ctx.shadowOffsetY = 14;
    ctx.fillStyle = "#1b1a18";
    ctx.fillRect(x - 12, y - 12, w + 24, h + 24);
    ctx.restore();
    kenBurns(c, p, i, 0.5, x, y, w, h, false);
    // Nhãn tranh in thẳng lên tường
    const tx = x + w + 70;
    const room = Math.min(430, W - 60 - (760 + w / 2 + 70));
    const cap = capOf(c, i);
    const last = para(c, cap || namesOf(c), tx, y + 46, { size: 54, w: room, lines: 6, color: look.text });
    if (cap) para(c, namesOf(c), tx, last + 66, { size: 34, w: room, lines: 2, color: hexA(look.text, 0.72) });
  }
};

/* ---------------- 5. Máy Chiếu Slide: tấm phim rơi vào khe, hình từ nhoè tới nét ---------------- */

const drawProjector: Draw = (c, k, local) => {
  const { ctx, look } = c;
  fill(c, darkOf(look));
  /** Khung hình trên tường của ảnh i, lệch dọc dy. */
  const shot = (i: number, dy: number, soft: number) => {
    const p = c.photos[i];
    const r = clampRatio(p, 0.74, 1.62);
    const h = 880;
    const w = h * r;
    const x = (W - w) / 2;
    ctx.save();
    ctx.beginPath();
    ctx.roundRect(x, 50, w, h, 14);
    ctx.clip();
    ctx.fillStyle = "#000";
    ctx.fillRect(x, 50, w, h);
    const img = mini(p, look);
    if (soft > 0) {
      ctx.imageSmoothingQuality = "low";
      coverRect(ctx, tiny(p, img), x, 50 + dy, w, h);
      ctx.imageSmoothingQuality = "high";
    }
    ctx.globalAlpha *= 1 - soft;
    kenBurns(c, p, i, 0.5, x, 50 + dy, w, h, false);
    ctx.restore();
  };
  const out = smooth((local - 500) / 320);
  const into = easeOut((local - 900) / 380);
  if (k > 0 && out < 1) shot(k - 1, out * 900, 0);
  else if (into > 0) shot(k, (1 - into) * -900, 1 - smooth((local - 1250) / 750));
  ctx.save();
  ctx.globalAlpha *= easeOut((local - 1700) / 700);
  para(c, capOf(c, k) || namesOf(c), W / 2, 1022, { size: 56, w: 1500, color: paleOf(look), align: "center" });
  ctx.restore();
};

/** Bản cực nhỏ: phóng to lên là hình nhoè, rẻ hơn nhiều so với bộ lọc blur trên khung lớn. */
const tinies = new WeakMap<SlidePhoto, HTMLCanvasElement>();
function tiny(p: SlidePhoto, from: HTMLCanvasElement) {
  const hit = tinies.get(p);
  if (hit) return hit;
  const cv = document.createElement("canvas");
  const s = 40 / Math.max(from.width, from.height);
  cv.width = Math.max(1, Math.round(from.width * s));
  cv.height = Math.max(1, Math.round(from.height * s));
  const x = cv.getContext("2d")!;
  x.imageSmoothingQuality = "high";
  x.drawImage(from, 0, 0, cv.width, cv.height);
  tinies.set(p, cv);
  return cv;
}

/* ---------------- 6. Con Tem ---------------- */

const drawStamp: Draw = (c, k, local, len) => {
  const { ctx, look } = c;
  fill(c, look.bg);
  const move = smooth((local - 250) / 1300);
  const CX = 1290;
  /** Tem của ảnh i, tâm lệch dọc dy. Viền giấy có răng cưa, lề dưới in tên và năm. */
  const stamp = (i: number, dy: number) => {
    const p = c.photos[i];
    const r = clampRatio(p, 0.76, 1.34);
    const h = r > 1.1 ? 720 : 800;
    const w = Math.min(1000, h * r);
    const pad = 40;
    const foot = 100;
    const pw = w + pad * 2;
    const ph = h + pad + foot;
    const x = CX - pw / 2;
    const y = H / 2 - ph / 2 + dy;
    ctx.fillStyle = "#fffefa";
    ctx.fillRect(x, y, pw, ph);
    // Răng cưa: khoét bằng màu nền
    ctx.fillStyle = look.bg;
    const nx = Math.round(pw / 36);
    const ny = Math.round(ph / 36);
    ctx.beginPath();
    for (let j = 0; j <= nx; j++)
      for (const yy of [y, y + ph]) {
        const xx = x + (pw * j) / nx;
        ctx.moveTo(xx + 10, yy);
        ctx.arc(xx, yy, 10, 0, Math.PI * 2);
      }
    for (let j = 0; j <= ny; j++)
      for (const xx of [x, x + pw]) {
        const yy = y + (ph * j) / ny;
        ctx.moveTo(xx + 10, yy);
        ctx.arc(xx, yy, 10, 0, Math.PI * 2);
      }
    ctx.fill();
    kenBurns(c, p, i, i === k ? clamp01(local / len) : 0.5, x + pad, y + pad, w, h, false);
    const base = y + pad + h + 62;
    const year = dateOf(c).split(".").pop() ?? "";
    ctx.font = face(c, 40);
    const yw = ctx.measureText(year).width;
    para(c, year, x + pad + w, base, { size: 40, w: 200, color: "#1d1d1b", align: "right" });
    para(c, namesOf(c), x + pad, base, { size: 40, w: w - yw - 40, color: "#1d1d1b" });
  };
  if (k > 0 && move < 1) stamp(k - 1, -move * (H + 40));
  stamp(k, k > 0 ? (1 - move) * (H + 40) : 0);
  ctx.save();
  ctx.globalAlpha *= easeOut((local - 1100) / 800);
  para(c, capOf(c, k) || namesOf(c), 100, H - 110, { size: 92, w: 560, lines: 5, color: look.text, up: true, lh: 1.1 });
  ctx.restore();
};

/* ---------------- 7. Bình Phong: một ảnh chia ba tấm trượt ---------------- */

const drawTriptych: Draw = (c, k, local, len) => {
  const { ctx, look } = c;
  const p = c.photos[k];
  fill(c, look.bg);
  const G = 18;
  const ph = 930;
  const pw = (W - 2 * G) / 3;
  const wide = ratioOf(p) > 1.15;
  const z0 = 0.05 * clamp01(local / len) * c.opts.motion;
  for (let i = 0; i < 3; i++) {
    const e = smooth((local - i * 170) / 1250);
    const x = i * (pw + G);
    ctx.save();
    // Tấm giữa đi lên, hai tấm bên đi xuống
    ctx.translate(0, (1 - e) * (i === 1 ? 1 : -1) * H);
    ctx.beginPath();
    ctx.rect(x, 0, pw, ph);
    ctx.clip();
    ctx.filter = look.grade;
    const z = (wide ? 1.03 : i === 1 ? 1.02 : 1.9) + z0;
    const s = Math.max((wide ? W : pw) / p.image.width, ph / p.image.height) * z;
    const [iw, ih] = [p.image.width * s, p.image.height * s];
    // Ảnh ngang trải liền qua ba tấm; ảnh dọc: tấm giữa trọn ảnh, hai tấm bên là cận cảnh
    if (wide) ctx.drawImage(p.image, (W - iw) / 2, (ph - ih) * 0.4, iw, ih);
    else ctx.drawImage(p.image, x + (pw - iw) * [0.35, 0.5, 0.7][i], (ph - ih) * [0.22, 0.35, 0.62][i], iw, ih);
    ctx.restore();
  }
  ctx.save();
  ctx.globalAlpha *= easeOut((local - 1300) / 800);
  para(c, capOf(c, k) || namesOf(c), 60, 1026, { size: 62, w: 1300, color: look.text });
  if (capOf(c, k)) para(c, dateOf(c), W - 60, 1026, { size: 40, w: 400, color: look.text, align: "right" });
  ctx.restore();
};

/* ---------------- 8. Lật Album: sách ảnh mở, trang giấy lật qua ---------------- */

const drawBook: Draw = (c, k, local) => {
  const { ctx, look } = c;
  fill(c, look.bg);
  const PW = 850;
  const PH = 960;
  const paper = "#fcfbf8";
  const ink = "#1f1e1c";
  const left = (i: number) => {
    ctx.fillStyle = paper;
    ctx.fillRect(-PW, 0, PW, PH);
    if (i < 0) return;
    para(c, capOf(c, i) || namesOf(c), -PW + 90, PH - 100, { size: 92, w: PW - 200, lines: 5, color: ink, up: true, lh: 1.1 });
  };
  /** Trang phải: ảnh i in tràn trang. */
  const right = (i: number) => kenBurns(c, c.photos[i], i, 0.5, 0, 0, PW, PH, false);
  const shade = (x: number, w: number, from: number, to: number) => {
    const s = ctx.createLinearGradient(x, 0, x + w, 0);
    s.addColorStop(0, `rgba(0,0,0,${from})`);
    s.addColorStop(1, `rgba(0,0,0,${to})`);
    ctx.fillStyle = s;
    ctx.fillRect(x, 0, w, PH);
  };
  const turn = smooth((local - 500) / 1500);
  ctx.save();
  ctx.translate(W / 2, (H - PH) / 2);
  ctx.save();
  ctx.shadowColor = "rgba(0,0,0,.3)";
  ctx.shadowBlur = 40;
  ctx.shadowOffsetY = 18;
  ctx.fillStyle = paper;
  ctx.fillRect(-PW, 0, PW * 2, PH);
  ctx.restore();
  left(turn < 1 ? k - 1 : k);
  right(k);
  if (turn < 1) {
    // Tờ đang lật: nửa đầu thấy mặt ảnh cũ, nửa sau thấy trang chữ mới
    const cos = Math.cos(turn * Math.PI);
    ctx.fillStyle = `rgba(0,0,0,${0.22 * Math.sin(turn * Math.PI)})`;
    ctx.fillRect(cos > 0 ? 0 : -PW, 0, PW, PH);
    ctx.save();
    ctx.scale(Math.max(0.002, Math.abs(cos)), 1);
    if (cos <= 0) left(k);
    else if (k > 0) right(k - 1);
    else {
      ctx.fillStyle = paper;
      ctx.fillRect(0, 0, PW, PH);
    }
    ctx.fillStyle = `rgba(0,0,0,${0.22 * (1 - Math.abs(cos))})`;
    ctx.fillRect(cos > 0 ? 0 : -PW, 0, PW, PH);
    ctx.restore();
  }
  shade(-90, 90, 0, 0.16);
  shade(0, 60, 0.2, 0);
  ctx.restore();
};

/* ---------------- 9. Mặt A · Mặt B: mỗi ảnh một bài hát ---------------- */

const drawOuttakes: Draw = (c, k, local, len) => {
  const { ctx, look } = c;
  const n = c.photos.length;
  const half = Math.ceil(n / 2);
  const isB = (i: number) => n > 1 && i >= half;
  const nameOf = (i: number) => capOf(c, i) || `Khoảnh khắc ${i + 1}`;
  const posOf = (i: number) => `Mặt ${isB(i) ? "B" : "A"}, bài ${isB(i) ? i - half + 1 : i + 1}`;
  fill(c, look.bg);
  const S = 860;
  const sx = 90;
  const sy = (H - S) / 2;
  // Đĩa than trượt ra khỏi bìa rồi quay
  const R = S * 0.48;
  ctx.save();
  ctx.translate(sx + S / 2 + easeOut((local - 250) / 1300) * S * 0.33, H / 2);
  ctx.rotate((local / 1000) * 0.9);
  const disc = (r: number, color: string) => {
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, Math.PI * 2);
    ctx.fill();
  };
  disc(R, "#0d0d0d");
  // Khoảng nghỉ giữa các bài trên mặt đĩa
  ctx.strokeStyle = "#2b2b2b";
  ctx.lineWidth = 3;
  for (const q of [0.5, 0.63, 0.79, 0.92]) {
    ctx.beginPath();
    ctx.arc(0, 0, R * q, 0, Math.PI * 2);
    ctx.stroke();
  }
  disc(R * 0.34, look.accent);
  // Vạch trên nhãn để thấy đĩa đang quay
  ctx.fillStyle = look.bg;
  ctx.fillRect(R * 0.12, -4, R * 0.17, 8);
  disc(9, look.bg);
  ctx.restore();
  kenBurns(c, c.photos[k], k, clamp01(local / len), sx, sy, S, S, false);

  const x0 = 1330;
  const w = W - x0 - 80;
  ctx.save();
  ctx.globalAlpha *= easeOut((local - 500) / 900);
  para(c, posOf(k), x0, sy + 40, { size: 42, w, color: look.accent });
  para(c, nameOf(k), x0, sy + 150, { size: 88, w, lines: 5, color: look.text, lh: 1.08 });
  if (k + 1 < n) {
    para(c, "Bài tiếp theo", x0, sy + S - 62, { size: 34, w, color: hexA(look.text, 0.7) });
    para(c, nameOf(k + 1), x0, sy + S - 8, { size: 42, w, color: look.text });
  }
  ctx.restore();

  // Lật sang mặt B
  if (n > 1 && k === half) {
    const f = 1 - smooth((local - 1100) / 700);
    if (f > 0) {
      ctx.save();
      ctx.globalAlpha *= f;
      fill(c, look.accent);
      para(c, "Mặt B", W / 2, H / 2 + 90, { size: 280, w: W - 200, color: look.bg, align: "center" });
      ctx.restore();
    }
  }
};

/* ---------------- 10. Hành Trình: đi dọc con đường, mỗi ảnh một điểm dừng ---------------- */

const stop = (k: number) => ({ x: k * 980, y: 988 + Math.sin(k * 1.9 + 0.5) * 26 });

const drawRoute: Draw = (c, k, local, len) => {
  const { ctx, look } = c;
  const n = c.photos.length;
  const m = smooth((local - 200) / 1700);
  const at = k > 0 ? k - 1 + m : 0;
  const PX = 640;
  const PH = 880;
  const PW = W - PX;
  fill(c, look.bg);
  // Ảnh mới mở ra từ phải sang trái, cùng nhịp với chặng đường đang đi
  if (k > 0 && m < 1) kenBurns(c, c.photos[k - 1], k - 1, 0.5, PX, 0, PW, PH, false);
  ctx.save();
  ctx.beginPath();
  ctx.rect(k > 0 ? PX + PW * (1 - m) : PX, 0, PW, PH);
  ctx.clip();
  kenBurns(c, c.photos[k], k, clamp01(local / len) * 0.5 + 0.25, PX, 0, PW, PH, false);
  ctx.restore();

  // Con đường: máy quay giữ điểm đang đứng ở mép trái của ảnh
  const cam = at * 980 - PX;
  const yAt = (x: number) => {
    const i = Math.floor(x / 980);
    return lerp(stop(i).y, stop(i + 1).y, smooth(x / 980 - i));
  };
  const road = (from: number, to: number, color: string, width: number) => {
    if (to <= from) return;
    ctx.strokeStyle = color;
    ctx.lineWidth = width;
    ctx.lineCap = "round";
    ctx.beginPath();
    for (let x = from; x < to; x += 20) ctx.lineTo(x - cam, yAt(x));
    ctx.lineTo(to - cam, yAt(to));
    ctx.stroke();
  };
  const here = at * 980;
  road(here, Math.min((n - 1) * 980, cam + W + 40), hexA(look.text, 0.28), 6);
  road(Math.max(-700, cam - 40), here, look.accent, 10);
  for (let i = 0; i < n; i++) {
    const x = stop(i).x - cam;
    if (x < -40 || x > W + 40) continue;
    ctx.beginPath();
    ctx.arc(x, stop(i).y, 15, 0, Math.PI * 2);
    ctx.fillStyle = i <= at ? look.accent : look.bg;
    ctx.fill();
    ctx.lineWidth = 6;
    ctx.strokeStyle = i <= at ? look.accent : hexA(look.text, 0.45);
    ctx.stroke();
  }
  ctx.beginPath();
  ctx.arc(here - cam, yAt(here), 26, 0, Math.PI * 2);
  ctx.fillStyle = look.accent;
  ctx.fill();

  ctx.save();
  ctx.globalAlpha *= easeOut((local - 1200) / 800);
  para(c, `Chặng ${k + 1} trên ${n}`, 80, 120, { size: 42, w: 490, color: look.accent });
  para(c, capOf(c, k) || namesOf(c), 80, PH - 40, { size: 92, w: 490, lines: 6, color: look.text, up: true, lh: 1.1 });
  ctx.restore();
};

/* ====================== Ambient ====================== */

const phaseOf = (c: Ctx) => (c.total ? c.t / c.total : 0);

/** Nền phẳng, sắc độ dao động nhẹ quanh màu nền của bảng màu, đúng một vòng mỗi vòng chiếu. */
function drift(c: Ctx) {
  const b = hexToHsl(c.look.bg);
  const a = phaseOf(c) * Math.PI * 2;
  fill(c, hsl(b.h + Math.sin(a) * 14, b.s, b.l + Math.cos(a) * 0.015));
}

/* ---------------- Bento: lưới nhiều ảnh, đổi từng ô ---------------- */

const drawAmbient: Draw = (c, k, local, len) => {
  const { ctx, look } = c;
  const n = c.photos.length;
  drift(c);
  const G = 14;
  const X = 1140 + G;
  const tiles = [
    { x: 0, y: 0, w: 1140, h: H },
    { x: X, y: 0, w: W - X, h: 520 },
    { x: X, y: 520 + G, w: 330, h: H - 520 - G },
  ];
  tiles.forEach((tl, j) => {
    const i = tilePhoto(n, k, j, tiles.length);
    kenBurns(c, c.photos[i], i, i === k ? clamp01(local / len) : 1, tl.x, tl.y, tl.w, tl.h, false);
  });
  const tx = X + 330 + 44;
  const w = W - tx - 36;
  para(c, c.text.eyebrow.trim() || "Lễ Thành Hôn", tx, 600, { size: 38, w, lines: 2, color: look.text });
  const y = couple(c, tx, 840, 84, w, look.text);
  para(c, dateOf(c), tx, y + 80, { size: 38, w, color: look.text });
};

/* ---------------- Thác Ảnh: ba cột ảnh trôi ngược chiều nhau ---------------- */

const drawFall: Draw = (c) => {
  const { ctx, look } = c;
  const n = c.photos.length;
  drift(c);
  const G = 14;
  const X = 600;
  const CW = (W - X - 2 * G) / 3;
  for (let j = 0; j < 3; j++) {
    const order = Array.from({ length: n }, (_, i) => c.photos[(i * (n % 2 ? 2 : 1) + j * Math.ceil(n / 3)) % n]);
    const hs = order.map((p) => CW / clampRatio(p, 0.7, 1.5));
    const loop = hs.reduce((a, b) => a + b + G, 0);
    const dir = j % 2 ? 1 : -1;
    let y = ((((dir * phaseOf(c) + j * 0.17) * loop) % loop) + loop) % loop - loop;
    for (let i = 0; y < H; i++) {
      const h = hs[i % n];
      if (y + h > 0) coverRect(ctx, mini(order[i % n], look), X + j * (CW + G), y, CW, h);
      y += h + G;
    }
  }
  const y = couple(c, 80, 500, 116, X - 150, look.text);
  para(c, dateOf(c), 80, y + 90, { size: 44, w: X - 150, color: look.text });
};

/* ---------------- Ảnh Tròn: sáu ảnh tròn trôi chậm ---------------- */

const BALLS = [
  { x: 330, y: 470, r: 370, fx: 1, fy: 1, q: 0 },
  { x: 1570, y: 700, r: 340, fx: 1, fy: 1, q: 1.7 },
  { x: 1010, y: 190, r: 235, fx: 1, fy: 1, q: 3.1 },
  { x: 1590, y: 170, r: 150, fx: 1, fy: 2, q: 5.3 },
  { x: 800, y: 960, r: 150, fx: 1, fy: 1, q: 2.2 },
];

const drawBubbles: Draw = (c, k) => {
  const { ctx, look } = c;
  drift(c);
  const a = phaseOf(c) * Math.PI * 2;
  BALLS.forEach((o, i) => {
    const x = o.x + Math.sin(a * o.fx + o.q) * 26;
    const y = o.y + Math.cos(a * o.fy + o.q) * 22;
    ctx.save();
    ctx.beginPath();
    ctx.arc(x, y, o.r, 0, Math.PI * 2);
    ctx.clip();
    coverRect(ctx, mini(c.photos[tilePhoto(c.photos.length, k, i, BALLS.length)], look), x - o.r, y - o.r, o.r * 2, o.r * 2);
    ctx.restore();
  });
  const y = couple(c, 965, 600, 96, 440, look.text, "center");
  para(c, dateOf(c), 965, y + 78, { size: 42, w: 440, color: look.text, align: "center" });
};

/* ---------------- Sắc Ảnh: nền lấy màu từ chính tấm ảnh đang chiếu ---------------- */

const drawTone: Draw = (c, k, local, len) => {
  const { ctx } = c;
  const p = c.photos[k];
  const t = toneOf(p);
  fill(c, hsl(t.h, Math.min(0.34, Math.max(0.1, t.s)), 0.19));
  const r = clampRatio(p, 0.75, 1.3);
  const w = Math.min(1180, H * r);
  // Ảnh dọc và ảnh ngang đều tràn hết chiều cao, sát mép phải
  kenBurns(c, p, k, clamp01(local / len), W - w, 0, w, H, false);
  const room = Math.min(W - w - 170, 700);
  const y = couple(c, 90, 190, 104, room, "#fff");
  para(c, dateOf(c), 90, y + 84, { size: 44, w: room, color: "#fff" });
  const cap = capOf(c, k);
  if (cap) {
    ctx.save();
    ctx.globalAlpha *= easeOut((local - 700) / 800);
    para(c, cap, 90, H - 90, { size: 54, w: room, lines: 4, color: "#fff", up: true });
    ctx.restore();
  }
};

/* ---------------- Đèn Kéo Quân: ảnh xoay vòng ---------------- */

const drawCarousel: Draw = (c) => {
  const { ctx, look } = c;
  const n = c.photos.length;
  drift(c);
  // Ít ảnh thì lặp lại để vòng luôn đầy
  const N = n * Math.ceil(7 / n);
  const pos = phaseOf(c) * N;
  const cards: { u: number; p: SlidePhoto }[] = [];
  for (let i = 0; i < N; i++) {
    let u = i - pos;
    u -= Math.round(u / N) * N;
    if (Math.abs(u) < 3.4) cards.push({ u, p: c.photos[i % n] });
  }
  cards.sort((a, b) => Math.abs(b.u) - Math.abs(a.u));
  const shade = hexToHsl(look.bg);
  for (const { u, p } of cards) {
    const ang = (u / 3.4) * (Math.PI / 2);
    const depth = Math.cos(ang);
    const s = 0.4 + 0.6 * depth;
    const r = clampRatio(p, 0.74, 1.35);
    const h = (r > 1.05 ? 700 : 800) * s;
    const w = h * r * (0.55 + 0.45 * depth);
    const x = W / 2 + Math.sin(ang) * 960 - w / 2;
    const y = 450 - h / 2;
    ctx.save();
    ctx.globalAlpha *= clamp01((3.4 - Math.abs(u)) * 1.6);
    coverRect(ctx, mini(p, look), x, y, w, h);
    // Ảnh ở xa chìm dần vào màu nền
    ctx.fillStyle = hsl(shade.h, shade.s, shade.l);
    ctx.globalAlpha *= 0.62 * (1 - depth);
    ctx.fillRect(x, y, w, h);
    ctx.restore();
  }
  para(c, namesOf(c), 90, 1000, { size: 84, w: 1300, color: look.text });
  para(c, dateOf(c), W - 90, 1000, { size: 48, w: 380, color: look.text, align: "right" });
};

export const SPECIAL_FRAMES = {
  film: drawFilm,
  magazine: drawMagazine,
  tiles: drawTiles,
  gallery: drawGallery,
  crt: drawProjector,
  stamp: drawStamp,
  triptych: drawTriptych,
  book: drawBook,
  outtakes: drawOuttakes,
  route: drawRoute,
  ambient: drawAmbient,
  fall: drawFall,
  bubbles: drawBubbles,
  aurora: drawTone,
  carousel: drawCarousel,
} satisfies Record<string, Draw>;
export type SpecialFrame = keyof typeof SPECIAL_FRAMES;
export const isSpecialFrame = (f: string): f is SpecialFrame => f in SPECIAL_FRAMES;
