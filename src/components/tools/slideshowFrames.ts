/**
 * Các kiểu khung Signature và Ambient của slideshow (canvas 1920×1080). Mỗi hàm vẽ trọn một cảnh ảnh.
 * Cảnh thứ k luôn bắt đầu đúng ở trạng thái kết thúc của cảnh k-1 (máy quay, trang sách, cuộn phim…),
 * nên lớp mờ dần chung của bộ vẽ không làm hình bị nhân đôi khi chuyển ảnh.
 * Ambient chạy theo c.t / c.total với số vòng nguyên, vì vậy vòng chiếu nối liền mạch.
 */
import type { SlideLook } from "@/lib/slideLooks";
import { clamp01, easeOut, fitFont } from "@/lib/videoRecorder";
import { heading, headingItalic, hexA, hexToHsl, hsl, kenBurns, roundRect, script, setSpacing, SLIDE_H as H, SLIDE_W as W, smooth, tilePhoto, wrapLines, type Ctx, type SlidePhoto } from "./slideshowScenes";

type Draw = (c: Ctx, k: number, local: number, len: number) => void;

const capOf = (c: Ctx, k: number) => c.captions[k]?.trim() || "";
const two = (n: number) => String(n).padStart(2, "0");
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const ratioOf = (p: SlidePhoto) => p.image.width / p.image.height;
/** Mực đậm / nhạt theo bảng màu, để khung nào cần nền tối (rạp, phòng tối) vẫn đúng tông. */
const darkOf = (l: SlideLook) => (l.light ? l.text : l.bg);
const paleOf = (l: SlideLook) => (l.light ? l.bg : l.text);

function fill(c: Ctx, color: string | CanvasGradient) {
  c.ctx.fillStyle = color;
  c.ctx.fillRect(0, 0, W, H);
}

/* ---------------- Ảnh thu nhỏ đã chỉnh màu, dùng khi một khung hình cần vẽ nhiều ảnh ---------------- */

const minis = new WeakMap<SlidePhoto, { grade: string; cv: HTMLCanvasElement }>();
function mini(p: SlidePhoto, look: SlideLook) {
  const hit = minis.get(p);
  if (hit && hit.grade === look.grade) return hit.cv;
  const s = Math.min(1, 760 / Math.max(p.image.width, p.image.height));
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
  ctx.drawImage(img, (img.width - sw) / 2, (img.height - sh) * (img.width / img.height < w / h ? 0.32 : 0.5), sw, sh, x, y, w, h);
}

/** Ngắt dòng cân nhau: thu hẹp bề ngang chừng nào số dòng chưa tăng, để không rớt một chữ lẻ. */
function balanced(ctx: CanvasRenderingContext2D, text: string, maxW: number, maxLines: number) {
  let lines = wrapLines(ctx, text, maxW, maxLines);
  if (lines.length < 2) return lines;
  for (let w = maxW - 24; w > maxW * 0.5; w -= 24) {
    const next = wrapLines(ctx, text, w, maxLines + 1);
    if (next.length > lines.length || next.some((l) => ctx.measureText(l).width > w)) break;
    lines = next;
  }
  return lines;
}

/* ---------------- 1. Cuộn Phim ---------------- */

const drawFilm: Draw = (c, k, local) => {
  const { ctx, look } = c;
  const n = c.photos.length;
  fill(c, look.bg);
  const FW = 1120;
  const FH = 700;
  const STEP = FW + 44;
  const pos = lerp(Math.max(0, k - 1), k, smooth(local / 1300));
  ctx.save();
  ctx.translate(W / 2, 480);
  ctx.rotate(-0.022);
  // Dải phim chạy hết màn hình
  ctx.fillStyle = "#17110d";
  ctx.fillRect(-1300, -FH / 2 - 92, 2600, FH + 184);
  const off = -pos * STEP;
  ctx.fillStyle = look.bg;
  const hole = 74;
  for (let x = -1300 + (((off % hole) + hole) % hole) - hole; x < 1300; x += hole) {
    for (const y of [-FH / 2 - 72, FH / 2 + 38]) {
      roundRect(ctx, x, y, 40, 34, 8);
      ctx.fill();
    }
  }
  for (let i = Math.max(0, Math.floor(pos) - 1); i <= Math.min(n - 1, Math.ceil(pos) + 1); i++) {
    const x = i * STEP + off - FW / 2;
    const near = clamp01(1 - Math.abs(i - pos));
    kenBurns(c, c.photos[i], i, i === k ? clamp01(local / 7000) : 0.5, x, -FH / 2, FW, FH, false);
    // Khung chưa tới lượt chìm trong màu nâu của phim âm bản
    ctx.fillStyle = `rgba(36,18,8,${0.68 * (1 - near)})`;
    ctx.fillRect(x, -FH / 2, FW, FH);
    ctx.fillStyle = "#f0a04b";
    ctx.textAlign = "left";
    ctx.font = "600 24px ui-monospace, Consolas, monospace";
    ctx.fillText(`${two(i + 1)}  ▸  ${two(i + 1)}A`, x + 18, FH / 2 + 30);
  }
  ctx.restore();
  const cap = capOf(c, k);
  ctx.save();
  ctx.globalAlpha *= easeOut((local - 900) / 800);
  ctx.textAlign = "left";
  fitFont(ctx, cap || c.names, (s) => (cap ? headingItalic(c, s) : script(c, s)), 62, 1150);
  ctx.fillStyle = look.text;
  ctx.fillText(cap || c.names, 150, 1016);
  ctx.textAlign = "right";
  ctx.font = heading(c, 34);
  ctx.fillStyle = hexA(look.text, 0.75);
  ctx.fillText(`${k + 1} / ${n}`, W - 150, 1016);
  ctx.restore();
};

/* ---------------- 2. Tạp Chí: ba bố cục trang luân phiên ---------------- */

const drawMagazine: Draw = (c, k, local, len) => {
  const { ctx, look } = c;
  const p = c.photos[k];
  const prog = clamp01(local / len);
  const title = capOf(c, k) || c.names;
  const inA = (ms: number) => easeOut((local - ms) / 800);
  const page = (x: number, align: CanvasTextAlign, color: string) => {
    ctx.font = heading(c, 26);
    ctx.fillStyle = color;
    ctx.textAlign = align;
    ctx.fillText(`${c.initials}   ${c.dots}   trang ${k + 1}`, x, H - 52);
  };
  fill(c, look.bg);
  const kind = k % 3;
  if (kind === 0) {
    // Ảnh tràn mép phải, số trang khổng lồ và tít lớn ở cột trái
    kenBurns(c, p, k, prog, 800, 0, W - 800, H, false);
    ctx.save();
    ctx.globalAlpha *= inA(300);
    ctx.textAlign = "left";
    ctx.font = heading(c, 330);
    ctx.fillStyle = hexA(look.accent, 0.32);
    ctx.fillText(two(k + 1), 70, 330);
    ctx.fillStyle = look.text;
    let size = 104;
    ctx.font = heading(c, size);
    let lines = wrapLines(ctx, title, 600, 4);
    while (size > 56 && (lines.length > 3 || lines.some((l) => ctx.measureText(l).width > 600))) {
      ctx.font = heading(c, (size -= 8));
      lines = wrapLines(ctx, title, 600, 4);
    }
    lines = balanced(ctx, title, 600, 4);
    lines.forEach((l, i) => ctx.fillText(l, 90 - (1 - inA(300 + i * 160)) * 40, 520 + i * size * 1.1));
    page(90, "left", hexA(look.text, 0.75));
    ctx.restore();
  } else if (kind === 1) {
    // Ảnh tràn hai trang, tít nằm đè chân ảnh
    kenBurns(c, p, k, prog, 0, 0, W, H, false);
    const g = ctx.createLinearGradient(0, H * 0.45, 0, H);
    g.addColorStop(0, "rgba(0,0,0,0)");
    g.addColorStop(1, "rgba(0,0,0,.72)");
    fill(c, g);
    // Gáy tạp chí giữa hai trang
    const spine = ctx.createLinearGradient(W / 2 - 70, 0, W / 2 + 70, 0);
    spine.addColorStop(0, "rgba(0,0,0,0)");
    spine.addColorStop(0.5, "rgba(0,0,0,.3)");
    spine.addColorStop(1, "rgba(0,0,0,0)");
    fill(c, spine);
    ctx.save();
    ctx.globalAlpha *= inA(300);
    ctx.textAlign = "left";
    const s = fitFont(ctx, title, (z) => headingItalic(c, z), 190, W - 180);
    ctx.fillStyle = "#fff";
    ctx.fillText(title, 90, H - 120 - s * 0.05 + (1 - inA(300)) * 40);
    page(W - 90, "right", "rgba(255,255,255,.88)");
    ctx.restore();
  } else {
    // Ảnh chính và một ô cận cảnh cắt từ chính ảnh đó, tít vắt qua mép ảnh
    kenBurns(c, p, k, prog, 90, 90, 1160, 800, false);
    const a = inA(250);
    ctx.save();
    ctx.beginPath();
    ctx.rect(1320, 90, 510, 510 * a);
    ctx.clip();
    ctx.filter = look.grade;
    coverRect(ctx, p.image, 1320, 90, 510, 510, 1.45);
    ctx.restore();
    ctx.save();
    ctx.globalAlpha *= inA(550);
    ctx.textAlign = "right";
    ctx.font = headingItalic(c, 92);
    let lines = wrapLines(ctx, title, 960, 2);
    if (lines.length > 1) {
      ctx.font = headingItalic(c, 76);
      lines = wrapLines(ctx, title, 900, 3);
    }
    const lh = lines.length > 1 ? 86 : 100;
    const wide = Math.max(...lines.map((l) => ctx.measureText(l).width));
    ctx.fillStyle = look.bg;
    ctx.fillRect(1830 - wide - 44, 690, wide + 90, lines.length * lh + 60);
    ctx.fillStyle = look.text;
    lines.forEach((l, i) => ctx.fillText(l, 1830, 780 + i * lh));
    page(90, "left", hexA(look.text, 0.75));
    ctx.restore();
  }
};

/* ---------------- 3. Tường Gạch Lật: ảnh mới lật ra từng ô ---------------- */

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

const drawTiles: Draw = (c, k, local) => {
  const { ctx, look } = c;
  const cols = 8;
  const rows = 5;
  const tw = W / cols;
  const th = H / rows;
  const next = fullOf(c.photos[k], look);
  const prev = k > 0 ? fullOf(c.photos[k - 1], look) : null;
  fill(c, darkOf(look));
  const end = 700 + (cols + rows - 2) * 95 + 520;
  if (local >= end) ctx.drawImage(next, 0, 0);
  else
    for (let r = 0; r < rows; r++)
      for (let q = 0; q < cols; q++) {
        const p = clamp01((local - 700 - (q + r) * 95) / 520);
        const src = p < 0.5 ? prev : next;
        const s = Math.abs(Math.cos(p * Math.PI));
        const x = q * tw;
        const y = r * th;
        const w = Math.max(1, tw * s);
        if (src) ctx.drawImage(src, x, y, tw, th, x + (tw - w) / 2, y, w + 0.6, th + 0.6);
        else {
          ctx.fillStyle = look.accent;
          ctx.fillRect(x + (tw - w) / 2, y, w + 0.6, th + 0.6);
        }
        // Mặt gạch tối đi lúc nghiêng
        if (p > 0 && p < 1) {
          ctx.fillStyle = `rgba(0,0,0,${0.5 * (1 - s)})`;
          ctx.fillRect(x + (tw - w) / 2, y, w, th);
        }
      }
  const cap = capOf(c, k);
  const a = easeOut((local - end) / 700);
  if (cap && a > 0) {
    // Chú thích chiếm đúng ba ô gạch góc trái dưới
    ctx.save();
    ctx.globalAlpha *= a;
    ctx.fillStyle = look.bg;
    ctx.fillRect(0, H - th, tw * 3, th);
    ctx.textAlign = "left";
    ctx.font = headingItalic(c, 60);
    let lines = wrapLines(ctx, cap, tw * 3 - 110, 2);
    if (lines.length > 1) {
      ctx.font = headingItalic(c, 50);
      lines = wrapLines(ctx, cap, tw * 3 - 110, 2);
    }
    ctx.fillStyle = look.text;
    lines.forEach((l, i) => ctx.fillText(l, 56, H - th / 2 + 18 + (i - (lines.length - 1) / 2) * 62));
    ctx.restore();
  }
};

/* ---------------- 4. Hành Lang Tranh: máy quay đi dọc bức tường ---------------- */

const GAP = 1500;
function frameSize(p: SlidePhoto, i: number) {
  const r = Math.min(1.6, Math.max(0.72, ratioOf(p)));
  const h = r > 1.1 ? 560 : 690;
  return { w: h * r, h, y: 440 + (i % 3) * 22 - 22 };
}

const drawGallery: Draw = (c, k, local) => {
  const { ctx, look } = c;
  const n = c.photos.length;
  const pos = lerp(Math.max(0, k - 1), k, smooth(local / 1900));
  const cam = pos * GAP - W / 2;
  const wall = look.light ? hexA(look.accent, 0.42) : look.bg;
  fill(c, look.bg);
  fill(c, wall);
  // Sàn, chân tường
  ctx.fillStyle = "#4a3222";
  ctx.fillRect(0, 930, W, 150);
  ctx.fillStyle = "rgba(255,255,255,.06)";
  for (let x = -(cam % 240) - 240; x < W + 240; x += 240) {
    ctx.beginPath();
    ctx.moveTo(x, 930);
    ctx.lineTo(x + (x - W / 2) * 0.35, H);
    ctx.lineTo(x + (x - W / 2) * 0.35 + 4, H);
    ctx.lineTo(x + 3, 930);
    ctx.fill();
  }
  ctx.fillStyle = paleOf(look);
  ctx.fillRect(0, 904, W, 26);
  for (let i = Math.max(0, Math.floor(pos) - 1); i <= Math.min(n - 1, Math.ceil(pos) + 1); i++) {
    const p = c.photos[i];
    const { w, h, y } = frameSize(p, i);
    const x = i * GAP - cam;
    const lit = clamp01(1 - Math.abs(i - pos) * 1.3);
    // Đèn rọi
    const beam = ctx.createLinearGradient(0, 0, 0, 900);
    beam.addColorStop(0, `rgba(255,238,196,${0.12 + 0.42 * lit})`);
    beam.addColorStop(1, "rgba(255,238,196,0)");
    ctx.fillStyle = beam;
    ctx.beginPath();
    ctx.moveTo(x - 60, 0);
    ctx.lineTo(x + 60, 0);
    ctx.lineTo(x + w * 0.8, 900);
    ctx.lineTo(x - w * 0.8, 900);
    ctx.fill();
    ctx.save();
    ctx.shadowColor = "rgba(0,0,0,.5)";
    ctx.shadowBlur = 44;
    ctx.shadowOffsetY = 26;
    const gold = ctx.createLinearGradient(x - w / 2, y - h / 2, x + w / 2, y + h / 2);
    gold.addColorStop(0, "#d9b66e");
    gold.addColorStop(0.48, "#8a672c");
    gold.addColorStop(0.55, "#e6c889");
    gold.addColorStop(1, "#7a5a24");
    ctx.fillStyle = gold;
    ctx.fillRect(x - w / 2 - 40, y - h / 2 - 40, w + 80, h + 80);
    ctx.restore();
    ctx.fillStyle = "#f6f2e7";
    ctx.fillRect(x - w / 2 - 22, y - h / 2 - 22, w + 44, h + 44);
    kenBurns(c, p, i, 0.5, x - w / 2, y - h / 2, w, h, false);
    ctx.fillStyle = `rgba(0,0,0,${0.42 * (1 - lit)})`;
    ctx.fillRect(x - w / 2 - 40, y - h / 2 - 40, w + 80, h + 80);
    // Biển tên tác phẩm bên phải tranh
    const cap = capOf(c, i);
    const px = x + w / 2 + 80;
    ctx.fillStyle = "#fbfaf5";
    ctx.fillRect(px, y + h / 2 - 130, 330, 150);
    ctx.textAlign = "left";
    ctx.fillStyle = "#24201b";
    ctx.font = headingItalic(c, 36);
    const lines = wrapLines(ctx, cap || c.names, 285, 2);
    lines.forEach((l, j) => ctx.fillText(l, px + 22, y + h / 2 - 82 + j * 40));
    ctx.font = heading(c, 24);
    ctx.fillStyle = "#6a6259";
    ctx.fillText(`Tranh số ${i + 1}`, px + 22, y + h / 2 - 8);
  }
};

/* ---------------- 5. Tivi Cổ: mỗi ảnh một kênh ---------------- */

const drawCrt: Draw = (c, k, local, len) => {
  const { ctx, look } = c;
  const wall = darkOf(look);
  fill(c, wall);
  const glow = ctx.createRadialGradient(800, 480, 100, 800, 480, 1150);
  glow.addColorStop(0, hexA(look.accent, 0.42));
  glow.addColorStop(1, "rgba(0,0,0,0)");
  fill(c, glow);
  // Kệ tivi
  ctx.fillStyle = "#3a2417";
  ctx.fillRect(0, 968, W, 112);
  ctx.fillStyle = "#5b3a25";
  ctx.fillRect(0, 956, W, 14);
  // Ăng ten
  ctx.strokeStyle = "#c9c3b6";
  ctx.lineWidth = 7;
  ctx.lineCap = "round";
  ctx.beginPath();
  ctx.moveTo(760, 132);
  ctx.lineTo(560, -30);
  ctx.moveTo(840, 132);
  ctx.lineTo(1090, -50);
  ctx.stroke();
  // Thùng gỗ
  const wood = ctx.createLinearGradient(0, 120, 0, 930);
  wood.addColorStop(0, "#9a6238");
  wood.addColorStop(1, "#6b3f22");
  roundRect(ctx, 170, 120, 1330, 800, 46);
  ctx.fillStyle = wood;
  ctx.fill();
  ctx.fillStyle = "#3a2417";
  ctx.fillRect(270, 920, 60, 38);
  ctx.fillRect(1340, 920, 60, 38);
  roundRect(ctx, 214, 164, 1010, 712, 60);
  ctx.fillStyle = "#1b1714";
  ctx.fill();
  // Màn hình
  const [sx, sy, sw, sh] = [250, 200, 938, 640];
  ctx.save();
  roundRect(ctx, sx, sy, sw, sh, 70);
  ctx.clip();
  kenBurns(c, c.photos[k], k, clamp01(local / len), sx, sy, sw, sh, true);
  // Nhiễu lúc chuyển kênh
  const noise = 1 - smooth((local - 350) / 550);
  if (noise > 0) {
    const seed = Math.floor(local / 45);
    let r = seed * 7919 + 17;
    ctx.fillStyle = `rgba(20,20,22,${noise * 0.7})`;
    ctx.fillRect(sx, sy, sw, sh);
    for (let i = 0; i < 260; i++) {
      r = (r * 1103515245 + 12345) & 0x7fffffff;
      const g = r % 255;
      ctx.fillStyle = `rgba(${g},${g},${g},${noise * 0.8})`;
      ctx.fillRect(sx + (r % sw), sy + ((r >> 9) % sh), 30 + (r % 170), 4);
    }
  }
  ctx.fillStyle = "rgba(0,0,0,.17)";
  for (let y = sy; y < sy + sh; y += 6) ctx.fillRect(sx, y, sw, 2);
  const shine = ctx.createLinearGradient(sx, sy, sx + sw * 0.7, sy + sh);
  shine.addColorStop(0, "rgba(255,255,255,.2)");
  shine.addColorStop(0.35, "rgba(255,255,255,0)");
  ctx.fillStyle = shine;
  ctx.fillRect(sx, sy, sw, sh);
  if (local < 3200) {
    ctx.globalAlpha *= 1 - smooth((local - 2700) / 500);
    ctx.textAlign = "right";
    ctx.font = "700 60px ui-monospace, Consolas, monospace";
    ctx.fillStyle = "#7dff9a";
    ctx.fillText(`KÊNH ${two(k + 1)}`, sx + sw - 50, sy + 90);
  }
  ctx.restore();
  // Núm vặn: xoay một nấc mỗi kênh
  const turn = lerp(Math.max(0, k - 1), k, smooth(local / 420)) * 0.6;
  for (const [cy, r, a] of [[290, 78, turn], [490, 60, -turn * 0.5]] as const) {
    ctx.save();
    ctx.translate(1362, cy);
    ctx.fillStyle = "#2a1c13";
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.rotate(a);
    ctx.fillStyle = "#d8c9a8";
    ctx.beginPath();
    ctx.arc(0, 0, r - 16, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#2a1c13";
    ctx.fillRect(-5, -r + 18, 10, r - 26);
    ctx.restore();
  }
  ctx.fillStyle = "#2a1c13";
  for (let y = 610; y < 850; y += 22) ctx.fillRect(1284, y, 156, 9);
  // Bản tin bên phải
  const x0 = 1560;
  ctx.save();
  ctx.globalAlpha *= easeOut((local - 700) / 800);
  ctx.textAlign = "left";
  ctx.fillStyle = paleOf(look);
  ctx.font = headingItalic(c, 54);
  const lines = balanced(ctx, capOf(c, k) || "Kênh hạnh phúc", 300, 5);
  lines.forEach((l, i) => ctx.fillText(l, x0, 420 + i * 64));
  ctx.font = script(c, 50);
  ctx.fillStyle = hexA(paleOf(look), 0.85);
  ctx.fillText(c.initials, x0, 420 + lines.length * 64 + 40);
  ctx.restore();
};

/* ---------------- 6. Con Tem: ảnh thành tem, đóng dấu bưu điện ---------------- */

const drawStamp: Draw = (c, k, local, len) => {
  const { ctx, look } = c;
  const p = c.photos[k];
  fill(c, look.bg);
  // Viền sọc thư máy bay
  const colors = [look.accent, look.bg, darkOf(look), look.bg];
  for (let i = -2; i < 90; i++) {
    ctx.fillStyle = colors[((i % 4) + 4) % 4];
    for (const y of [0, H - 34]) {
      ctx.beginPath();
      ctx.moveTo(i * 48, y + 34);
      ctx.lineTo(i * 48 + 48, y + 34);
      ctx.lineTo(i * 48 + 72, y);
      ctx.lineTo(i * 48 + 24, y);
      ctx.fill();
    }
  }
  const r = Math.min(1.45, Math.max(0.74, ratioOf(p)));
  const h = r > 1.1 ? 640 : 800;
  const w = h * r;
  const cx = W - 150 - w / 2 - 40;
  const cy = H / 2;
  const land = easeOut(local / 700);
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(0.028 + (1 - land) * 0.12);
  ctx.scale(1 + (1 - land) * 0.12, 1 + (1 - land) * 0.12);
  // Giấy tem có răng cưa
  const pad = 40;
  const [pw, ph] = [w + pad * 2, h + pad * 2];
  const R = 12;
  const [nx, ny] = [Math.round(pw / 38), Math.round(ph / 38)];
  ctx.beginPath();
  ctx.moveTo(-pw / 2, -ph / 2);
  for (let i = 0; i < nx; i++) ctx.arc(-pw / 2 + (pw * (i + 0.5)) / nx, -ph / 2, R, Math.PI, 0, true);
  ctx.lineTo(pw / 2, -ph / 2);
  for (let i = 0; i < ny; i++) ctx.arc(pw / 2, -ph / 2 + (ph * (i + 0.5)) / ny, R, -Math.PI / 2, Math.PI / 2, true);
  ctx.lineTo(pw / 2, ph / 2);
  for (let i = nx - 1; i >= 0; i--) ctx.arc(-pw / 2 + (pw * (i + 0.5)) / nx, ph / 2, R, 0, Math.PI, true);
  ctx.lineTo(-pw / 2, ph / 2);
  for (let i = ny - 1; i >= 0; i--) ctx.arc(-pw / 2, -ph / 2 + (ph * (i + 0.5)) / ny, R, Math.PI / 2, -Math.PI / 2, true);
  ctx.closePath();
  ctx.shadowColor = "rgba(0,0,0,.35)";
  ctx.shadowBlur = 34;
  ctx.shadowOffsetY = 14;
  ctx.fillStyle = "#fffdf6";
  ctx.fill();
  ctx.shadowColor = "transparent";
  kenBurns(c, p, k, clamp01(local / len), -w / 2, -h / 2, w, h, false);
  ctx.textAlign = "left";
  ctx.fillStyle = "#fff";
  ctx.shadowColor = "rgba(0,0,0,.6)";
  ctx.shadowBlur = 14;
  ctx.font = heading(c, 74);
  ctx.fillText(`${two(k + 1)}đ`, -w / 2 + 30, -h / 2 + 90);
  ctx.restore();
  // Dấu bưu điện đóng xuống
  const hit = clamp01((local - 950) / 200);
  if (hit > 0) {
    ctx.save();
    ctx.translate(cx - w / 2 - 20, cy + h * 0.24);
    ctx.rotate(-0.2);
    const s = 1.7 - 0.7 * easeOut(hit);
    ctx.scale(s, s);
    ctx.globalAlpha *= hit * 0.86;
    const ink = look.light ? "#2b2a55" : "#fffdf6";
    ctx.strokeStyle = ink;
    ctx.fillStyle = ink;
    ctx.lineWidth = 6;
    for (const q of [150, 104]) {
      ctx.beginPath();
      ctx.arc(0, 0, q, 0, Math.PI * 2);
      ctx.stroke();
    }
    for (let i = 0; i < 4; i++) {
      ctx.beginPath();
      for (let x = 158; x <= 430; x += 10) ctx.lineTo(x, -54 + i * 36 + Math.sin(x / 26) * 9);
      ctx.stroke();
    }
    ctx.textAlign = "center";
    const d = c.dots.split(" · ");
    ctx.font = heading(c, 46);
    ctx.fillText(d.length === 3 ? `${d[0]}.${d[1]}` : "Yêu", 0, 0);
    ctx.font = heading(c, 34);
    ctx.fillText(d[2] ?? "", 0, 42);
    ctx.restore();
  }
  // Phần viết tay của phong bì
  const x0 = 130;
  const room = cx - w / 2 - 230 - x0;
  ctx.save();
  ctx.globalAlpha *= easeOut((local - 500) / 900);
  ctx.textAlign = "left";
  ctx.fillStyle = look.text;
  ctx.font = script(c, 104);
  let size = 104;
  let lines = wrapLines(ctx, capOf(c, k) || "Gửi tới ngày mai", room, 4);
  while (size > 60 && (lines.length > 3 || lines.some((l) => ctx.measureText(l).width > room))) {
    ctx.font = script(c, (size -= 8));
    lines = wrapLines(ctx, capOf(c, k) || "Gửi tới ngày mai", room, 4);
  }
  lines = balanced(ctx, capOf(c, k) || "Gửi tới ngày mai", room, 4);
  const gapY = size * 1.32;
  lines.forEach((l, i) => {
    ctx.fillText(l, x0, 440 + i * gapY);
    ctx.fillRect(x0, 440 + i * gapY + size * 0.3, room, 2);
  });
  fitFont(ctx, `Người gửi: ${c.names}`, (s) => heading(c, s), 36, room);
  ctx.fillStyle = hexA(look.text, 0.8);
  ctx.fillText(`Người gửi: ${c.names}`, x0, 170);
  ctx.restore();
};

/* ---------------- 7. Bình Phong: một ảnh chia ba tấm trượt ---------------- */

const drawTriptych: Draw = (c, k, local, len) => {
  const { ctx, look } = c;
  const p = c.photos[k];
  fill(c, look.bg);
  const M = 90;
  const G = 34;
  const top = 70;
  const ph = 830;
  const pw = (W - 2 * M - 2 * G) / 3;
  const wide = ratioOf(p) > 1.15;
  const prog = clamp01(local / len);
  for (let i = 0; i < 3; i++) {
    const e = smooth((local - i * 170) / 1150);
    const x = M + i * (pw + G);
    // Tấm giữa đi lên, hai tấm bên đi xuống
    const dy = (1 - e) * (i === 1 ? 1 : -1) * H;
    ctx.save();
    ctx.translate(0, dy);
    ctx.shadowColor = "rgba(0,0,0,.35)";
    ctx.shadowBlur = 30;
    ctx.shadowOffsetY = 12;
    ctx.fillStyle = darkOf(look);
    ctx.fillRect(x, top, pw, ph);
    ctx.shadowColor = "transparent";
    ctx.beginPath();
    ctx.rect(x, top, pw, ph);
    ctx.clip();
    ctx.filter = look.grade;
    if (wide) {
      // Ảnh ngang trải liền qua ba tấm, mỗi tấm lệch nhẹ theo chiều dọc
      const z = 1.05 + 0.05 * prog * c.opts.motion;
      const s = Math.max((W - 2 * M) / p.image.width, ph / p.image.height) * z;
      const [iw, ih] = [p.image.width * s, p.image.height * s];
      ctx.drawImage(p.image, (W - iw) / 2, top + (ph - ih) * 0.4 + (i - 1) * Math.min(24, (ih - ph) / 3), iw, ih);
    } else {
      // Ảnh dọc: tấm giữa trọn ảnh, hai tấm bên là cận cảnh
      const z = (i === 1 ? 1.02 : 2) + 0.05 * prog * c.opts.motion;
      const s = Math.max(pw / p.image.width, ph / p.image.height) * z;
      const [iw, ih] = [p.image.width * s, p.image.height * s];
      ctx.drawImage(p.image, x + (pw - iw) * (i === 0 ? 0.35 : i === 2 ? 0.7 : 0.5), top + (ph - ih) * (i === 0 ? 0.22 : i === 2 ? 0.62 : 0.35), iw, ih);
    }
    ctx.restore();
  }
  ctx.save();
  ctx.globalAlpha *= easeOut((local - 1300) / 800);
  const cap = capOf(c, k);
  ctx.textAlign = "center";
  fitFont(ctx, cap || c.names, (s) => (cap ? headingItalic(c, s) : script(c, s)), 66, W - 2 * M);
  ctx.fillStyle = look.text;
  ctx.fillText(cap || c.names, W / 2, 1008);
  ctx.restore();
};

/* ---------------- 8. Lật Album: cuốn album mở, trang lật qua ---------------- */

const drawBook: Draw = (c, k, local) => {
  const { ctx, look } = c;
  fill(c, darkOf(look));
  const g = ctx.createRadialGradient(W / 2, H / 2, 200, W / 2, H / 2, 1200);
  g.addColorStop(0, hexA(look.accent, 0.34));
  g.addColorStop(1, "rgba(0,0,0,0)");
  fill(c, g);
  const PW = 790;
  const PH = 900;
  const cx = W / 2;
  const y = (H - PH) / 2;
  const paper = look.light ? look.bg : "#f6f0e4";
  const ink = look.light ? look.text : "#2b2420";
  // Bìa và mép các trang
  ctx.save();
  ctx.shadowColor = "rgba(0,0,0,.6)";
  ctx.shadowBlur = 70;
  ctx.shadowOffsetY = 30;
  ctx.fillStyle = look.accent;
  roundRect(ctx, cx - PW - 26, y - 22, PW * 2 + 52, PH + 44, 14);
  ctx.fill();
  ctx.restore();
  ctx.fillStyle = "#d9cfbc";
  ctx.fillRect(cx - PW - 9, y + 5, PW * 2 + 18, PH - 4);

  /** Trang trái: chữ của ảnh i. */
  const left = (i: number) => {
    ctx.fillStyle = paper;
    ctx.fillRect(-PW, 0, PW, PH);
    if (i < 0) {
      ctx.textAlign = "center";
      ctx.fillStyle = ink;
      fitFont(ctx, c.names, (s) => script(c, s), 92, PW - 120);
      ctx.fillText(c.names, -PW / 2, PH / 2);
      return;
    }
    ctx.textAlign = "left";
    ctx.fillStyle = ink;
    ctx.font = headingItalic(c, 78);
    const lines = balanced(ctx, capOf(c, i) || c.names, PW - 190, 4);
    lines.forEach((l, j) => ctx.fillText(l, -PW + 90, PH / 2 - 40 + (j - (lines.length - 1) / 2) * 92));
    ctx.font = heading(c, 28);
    ctx.fillStyle = hexA(ink, 0.75);
    ctx.fillText(`${i * 2 + 1}`, -PW + 90, PH - 60);
    if (c.dots) ctx.fillText(c.dots, -PW + 90, 100);
  };
  /** Trang phải: ảnh i dán vào trang. */
  const right = (i: number) => {
    ctx.fillStyle = paper;
    ctx.fillRect(0, 0, PW, PH);
    const p = c.photos[i];
    const r = Math.min(1.4, Math.max(0.78, ratioOf(p)));
    const w = Math.min(PW - 120, (PH - 170) * r);
    const h = w / r;
    const x = (PW - w) / 2;
    const yy = (PH - h) / 2 - 14;
    kenBurns(c, p, i, 0.5, x, yy, w, h, false);
    // Góc dán ảnh
    ctx.fillStyle = darkOf(look);
    for (const [px, py, sx, sy] of [[x, yy, 1, 1], [x + w, yy, -1, 1], [x, yy + h, 1, -1], [x + w, yy + h, -1, -1]]) {
      ctx.beginPath();
      ctx.moveTo(px - 8 * sx, py - 8 * sy);
      ctx.lineTo(px + 46 * sx, py - 8 * sy);
      ctx.lineTo(px - 8 * sx, py + 46 * sy);
      ctx.fill();
    }
    ctx.textAlign = "right";
    ctx.font = heading(c, 28);
    ctx.fillStyle = hexA(ink, 0.75);
    ctx.fillText(`${i * 2 + 2}`, PW - 60, PH - 36);
  };
  const shade = (x: number, w: number, from: string, to: string) => {
    const s = ctx.createLinearGradient(x, 0, x + w, 0);
    s.addColorStop(0, from);
    s.addColorStop(1, to);
    ctx.fillStyle = s;
    ctx.fillRect(x, 0, w, PH);
  };

  const turn = smooth((local - 500) / 1500);
  ctx.save();
  ctx.translate(cx, y);
  if (turn < 1) left(k - 1);
  else left(k);
  right(k);
  if (turn < 1) {
    // Tờ đang lật: nửa đầu thấy mặt ảnh cũ, nửa sau thấy trang chữ mới
    const cos = Math.cos(turn * Math.PI);
    ctx.save();
    ctx.fillStyle = `rgba(0,0,0,${0.28 * Math.sin(turn * Math.PI)})`;
    ctx.fillRect(cos > 0 ? 0 : -PW, 0, PW, PH);
    ctx.scale(Math.max(0.002, Math.abs(cos)), 1);
    if (cos > 0) {
      if (k > 0) right(k - 1);
      else {
        ctx.fillStyle = paper;
        ctx.fillRect(0, 0, PW, PH);
        ctx.textAlign = "center";
        ctx.fillStyle = ink;
        ctx.font = script(c, 96);
        ctx.fillText("Album cưới", PW / 2, PH / 2);
      }
    } else left(k);
    ctx.fillStyle = `rgba(0,0,0,${0.3 * (1 - Math.abs(cos))})`;
    ctx.fillRect(cos > 0 ? 0 : -PW, 0, PW, PH);
    ctx.restore();
  }
  shade(-130, 130, "rgba(0,0,0,0)", "rgba(0,0,0,.26)");
  shade(0, 130, "rgba(0,0,0,.26)", "rgba(0,0,0,0)");
  ctx.restore();
  ctx.textAlign = "center";
};

/* ====================== Ambient ====================== */

const phaseOf = (c: Ctx) => (c.total ? c.t / c.total : 0);

/** Nền đổi màu quanh màu nhấn, đúng một vòng mỗi vòng chiếu. */
function drift(c: Ctx, spread = 22, gap = 24) {
  const { ctx, look } = c;
  const a = phaseOf(c) * Math.PI * 2;
  const b = hexToHsl(look.accent);
  const s = Math.min(0.55, Math.max(0.25, b.s));
  const l = look.light ? 0.86 : 0.17;
  const g = ctx.createLinearGradient(0, 0, W, H);
  g.addColorStop(0, hsl(b.h + Math.sin(a) * spread, s, l));
  g.addColorStop(1, hsl(b.h + gap + Math.cos(a) * spread, s, l + (look.light ? -0.07 : 0.07)));
  fill(c, g);
}

/* ---------------- Thác Ảnh: các cột ảnh trôi ngược chiều nhau ---------------- */

const drawFall: Draw = (c) => {
  const { ctx, look } = c;
  const n = c.photos.length;
  drift(c);
  const CW = 430;
  const G = 28;
  ctx.save();
  ctx.translate(1290, H / 2);
  ctx.rotate(0.13);
  for (let j = 0; j < 3; j++) {
    const order = Array.from({ length: n }, (_, i) => c.photos[(i * (n % 2 ? 2 : 1) + j * Math.ceil(n / 3)) % n]);
    const hs = order.map((p) => CW / Math.min(1.5, Math.max(0.7, ratioOf(p))));
    const loop = hs.reduce((a, b) => a + b + G, 0);
    const dir = j % 2 ? 1 : -1;
    let y = -900 + (((dir * phaseOf(c) * loop) % loop) + loop) % loop - loop;
    const x = (j - 1.5) * (CW + G);
    for (let i = 0; y < 900; i++) {
      const h = hs[i % n];
      if (y + h > -900) {
        ctx.save();
        roundRect(ctx, x, y, CW, h, 18);
        ctx.clip();
        coverRect(ctx, mini(order[i % n], look), x, y, CW, h);
        ctx.restore();
      }
      y += h + G;
    }
  }
  ctx.restore();
  // Tên đôi đứng yên bên trái, trên nền trống
  ctx.textAlign = "left";
  const [g, b] = c.names.split("&").map((x) => x.trim());
  ctx.fillStyle = look.light ? look.text : paleOf(look);
  const z = Math.min(fitFont(ctx, g, (s) => script(c, s), 118, 440), fitFont(ctx, b, (s) => script(c, s), 118, 440));
  ctx.font = script(c, z);
  ctx.fillText(g, 90, 470);
  ctx.fillText(b, 90, 470 + z * 1.95);
  ctx.font = script(c, z * 0.7);
  ctx.fillText("&", 90, 470 + z * 0.98);
  ctx.font = heading(c, 38);
  ctx.fillText(c.dots, 90, 470 + z * 1.95 + 110);
};

/* ---------------- Bong Bóng: ảnh tròn trôi lơ lửng ---------------- */

const BALLS = [
  { x: 360, y: 400, r: 275, fx: 1, fy: 2, q: 0 },
  { x: 1550, y: 650, r: 285, fx: 2, fy: 1, q: 1.7 },
  { x: 950, y: 270, r: 190, fx: 1, fy: 1, q: 3.1 },
  { x: 160, y: 880, r: 170, fx: 2, fy: 1, q: 4.4 },
  { x: 1690, y: 190, r: 165, fx: 1, fy: 2, q: 5.3 },
  { x: 1120, y: 985, r: 140, fx: 2, fy: 2, q: 2.2 },
];

const drawBubbles: Draw = (c, k) => {
  const { ctx, look } = c;
  drift(c, 50, 60);
  const a = phaseOf(c) * Math.PI * 2;
  // Bong bóng nhỏ không ảnh
  for (let i = 0; i < 22; i++) {
    const r = 14 + ((i * 37) % 40);
    const y = H + 60 - (((phaseOf(c) * (2 + (i % 3)) + i / 22) % 1) * (H + 120));
    const x = ((i * 397) % W) + Math.sin(a * 2 + i) * 26;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fillStyle = "rgba(255,255,255,.16)";
    ctx.fill();
    ctx.lineWidth = 2;
    ctx.strokeStyle = "rgba(255,255,255,.55)";
    ctx.stroke();
  }
  BALLS.forEach((o, i) => {
    const x = o.x + Math.sin(a * o.fx + o.q) * 46;
    const y = o.y + Math.cos(a * o.fy + o.q) * 40;
    const p = c.photos[tilePhoto(c.photos.length, k, i, BALLS.length)];
    ctx.save();
    ctx.beginPath();
    ctx.arc(x, y, o.r, 0, Math.PI * 2);
    ctx.clip();
    coverRect(ctx, mini(p, look), x - o.r, y - o.r, o.r * 2, o.r * 2, 1.06);
    // Ánh sáng trên thành bong bóng
    const g = ctx.createRadialGradient(x - o.r * 0.3, y - o.r * 0.35, o.r * 0.5, x, y, o.r);
    g.addColorStop(0, "rgba(255,255,255,0)");
    g.addColorStop(0.82, "rgba(255,255,255,.05)");
    g.addColorStop(1, "rgba(255,255,255,.7)");
    ctx.fillStyle = g;
    ctx.fillRect(x - o.r, y - o.r, o.r * 2, o.r * 2);
    ctx.beginPath();
    ctx.ellipse(x - o.r * 0.48, y - o.r * 0.6, o.r * 0.2, o.r * 0.09, -0.7, 0, Math.PI * 2);
    ctx.fillStyle = "rgba(255,255,255,.75)";
    ctx.fill();
    ctx.restore();
  });
  ctx.textAlign = "center";
  ctx.fillStyle = look.light ? look.text : paleOf(look);
  // Tên hai dòng, nằm gọn trong khoảng trống giữa các bong bóng
  const [g, b] = c.names.split("&").map((x) => x.trim());
  const z = Math.min(fitFont(ctx, `${g} &`, (s) => script(c, s), 92, 470), fitFont(ctx, b, (s) => script(c, s), 92, 470));
  ctx.font = script(c, z);
  ctx.fillText(`${g} &`, 950, 600);
  ctx.fillText(b, 950, 600 + z * 1.05);
  ctx.font = heading(c, 36);
  ctx.fillText(c.dots, 950, 600 + z * 1.05 + 62);
};

/* ---------------- Cực Quang: dải sáng uốn lượn, một ảnh ở giữa ---------------- */

const drawAurora: Draw = (c, k, local, len) => {
  const { ctx, look } = c;
  const a = phaseOf(c) * Math.PI * 2;
  const b = hexToHsl(look.accent);
  const sky = ctx.createLinearGradient(0, 0, 0, H);
  sky.addColorStop(0, hsl(b.h + 190, 0.45, 0.07));
  sky.addColorStop(1, hsl(b.h + 170, 0.4, 0.15));
  fill(c, sky);
  ctx.save();
  ctx.globalCompositeOperation = "screen";
  for (let j = 0; j < 4; j++) {
    const hue = b.h + [70, 110, 150, 230][j] + Math.sin(a + j) * 30;
    const g = ctx.createLinearGradient(0, 120 + j * 60, 0, 900);
    g.addColorStop(0, "rgba(0,0,0,0)");
    g.addColorStop(0.4, `hsl(${hue} 75% 52% / .5)`);
    g.addColorStop(1, "rgba(0,0,0,0)");
    ctx.fillStyle = g;
    ctx.beginPath();
    const wave = (x: number, m: number) => Math.sin(x / (330 + j * 60) + a * (j % 2 ? -2 : 2) + j * 1.7) * 130 + Math.sin(x / 150 + a * 3 + m) * 34;
    for (let x = -20; x <= W + 20; x += 40) ctx.lineTo(x, 210 + j * 90 + wave(x, j));
    for (let x = W + 20; x >= -20; x -= 40) ctx.lineTo(x, 700 + j * 80 + wave(x, j + 2) * 0.6);
    ctx.fill();
  }
  ctx.restore();
  for (let i = 0; i < 90; i++) {
    ctx.fillStyle = `rgba(255,255,255,${0.25 + 0.5 * Math.abs(Math.sin(a * (1 + (i % 3)) + i))})`;
    ctx.fillRect((i * 733) % W, (i * 311) % 620, i % 7 ? 2 : 4, i % 7 ? 2 : 4);
  }
  const p = c.photos[k];
  const r = Math.min(1.5, Math.max(0.75, ratioOf(p)));
  const h = r > 1.1 ? 640 : 760;
  const w = h * r;
  const x = (W - w) / 2;
  const y = 440 - h / 2 + 10;
  ctx.save();
  ctx.shadowColor = `hsl(${b.h + 110} 80% 60% / .6)`;
  ctx.shadowBlur = 60;
  ctx.fillStyle = "#000";
  roundRect(ctx, x, y, w, h, 20);
  ctx.fill();
  ctx.shadowColor = "transparent";
  ctx.clip();
  kenBurns(c, p, k, clamp01(local / len), x, y, w, h, false);
  ctx.restore();
  ctx.textAlign = "center";
  ctx.fillStyle = "#fff";
  fitFont(ctx, c.names, (s) => script(c, s), 100, 1300);
  ctx.fillText(c.names, W / 2, 958);
  ctx.font = heading(c, 34);
  ctx.fillStyle = "rgba(255,255,255,.88)";
  ctx.fillText([capOf(c, k), c.dots].filter(Boolean).join("     "), W / 2, 1026);
};

/* ---------------- Vòng Quay: ảnh xoay vòng như đèn kéo quân ---------------- */

const drawCarousel: Draw = (c) => {
  const { ctx, look } = c;
  const n = c.photos.length;
  drift(c, 12, -18);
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
  const base = 860;
  for (const { u, p } of cards) {
    const ang = (u / 3.4) * (Math.PI / 2);
    const depth = Math.cos(ang);
    const s = 0.38 + 0.62 * depth;
    const r = Math.min(1.35, Math.max(0.74, ratioOf(p)));
    const h = (r > 1.05 ? 580 : 700) * s;
    const w = h * r * (0.55 + 0.45 * depth);
    const x = W / 2 + Math.sin(ang) * 960 - w / 2;
    const foot = base - (1 - depth) * 170;
    const img = mini(p, look);
    ctx.save();
    ctx.globalAlpha *= clamp01((3.4 - Math.abs(u)) * 1.6);
    coverRect(ctx, img, x, foot - h, w, h);
    ctx.fillStyle = `rgba(0,0,0,${0.5 * (1 - depth)})`;
    ctx.fillRect(x, foot - h, w, h);
    // Bóng ảnh trên mặt sàn bóng
    ctx.save();
    ctx.globalAlpha *= 0.2;
    ctx.translate(0, foot * 2 + 8);
    ctx.scale(1, -1);
    coverRect(ctx, img, x, foot - h, w, h);
    ctx.restore();
    ctx.restore();
  }
  // Sàn mờ dần để đặt chữ
  const g = ctx.createLinearGradient(0, base - 10, 0, H);
  const tint = look.light ? "255,255,255" : "0,0,0";
  g.addColorStop(0, `rgba(${tint},0)`);
  g.addColorStop(0.6, `rgba(${tint},.82)`);
  ctx.fillStyle = g;
  ctx.fillRect(0, base - 10, W, H - base + 10);
  ctx.textAlign = "center";
  ctx.fillStyle = look.light ? look.text : paleOf(look);
  fitFont(ctx, c.names, (s) => script(c, s), 88, 1100);
  ctx.fillText(c.names, W / 2, 984);
  setSpacing(ctx, 0);
  ctx.font = heading(c, 32);
  ctx.fillText(c.dots, W / 2, 1042);
};

export const SPECIAL_FRAMES = {
  film: drawFilm,
  magazine: drawMagazine,
  tiles: drawTiles,
  gallery: drawGallery,
  crt: drawCrt,
  stamp: drawStamp,
  triptych: drawTriptych,
  book: drawBook,
  fall: drawFall,
  bubbles: drawBubbles,
  aurora: drawAurora,
  carousel: drawCarousel,
} satisfies Record<string, Draw>;
export type SpecialFrame = keyof typeof SPECIAL_FRAMES;
export const isSpecialFrame = (f: string): f is SpecialFrame => f in SPECIAL_FRAMES;
