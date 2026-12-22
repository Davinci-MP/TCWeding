/**
 * Nền có chất liệu cho màn hình LED, vẽ hoàn toàn bằng code nên nét ở mọi kích thước, đổi tông được,
 * và lặp liền mạch (mọi chuyển động có số vòng nguyên trong một vòng video).
 * - Sao rơi: trần và thảm sao lấp lánh, sao rơi từ trần xuống.
 * - Ngân hà: dải ngân hà vắt chéo, sao trôi theo chiều sâu.
 * - Trời sao: trời đêm dày sao, viền kim tuyến, sao băng lướt qua.
 * - Sao băng: sao băng rơi xuống đĩa ngân hà phát sáng.
 * - Lụa: lụa satin gợn sóng, ánh bóng chạy theo nếp.
 * Phần tĩnh (hàng nghìn ngôi sao) vẽ sẵn một lần vào canvas phụ; mỗi khung hình chỉ vẽ phần chuyển động.
 */

export type LedBackdrop = "plain" | "starfall" | "galaxy" | "nightsky" | "meteor" | "silk" | "lotus" | "beams" | "lanterns" | "garden";

/** floor: phần chân màn có hình vẽ (mặt nước, mái phố, khán giả), chữ dời lên để không đè vào. */
export const LED_BACKDROPS: Record<LedBackdrop, { name: string; note: string; dark: boolean; floor?: number }> = {
  plain: { name: "Màu trơn", note: "Nền màu theo bảng màu, kèm hiệu ứng hạt", dark: false },
  starfall: { name: "Sao rơi", note: "Trần và thảm sao lấp lánh, sao rơi nhẹ", dark: true },
  galaxy: { name: "Ngân hà", note: "Dải ngân hà vắt chéo, sao trôi theo chiều sâu", dark: true },
  nightsky: { name: "Trời sao", note: "Trời đêm dày sao, viền kim tuyến, sao băng", dark: true },
  meteor: { name: "Sao băng", note: "Sao băng rơi xuống đĩa ngân hà phát sáng", dark: true },
  silk: { name: "Lụa satin", note: "Lụa gợn sóng, bóng như satin thật", dark: false },
  lotus: { name: "Đầm sen", note: "Trăng rằm, núi xa, sen nở trên mặt nước", dark: true, floor: 0.2 },
  beams: { name: "Đèn sân khấu", note: "Đèn quét, quả cầu gương, khán giả", dark: true, floor: 0.08 },
  lanterns: { name: "Phố đèn lồng", note: "Phố cổ bên sông, đèn trời bay lên", dark: true, floor: 0.2 },
  garden: { name: "Lễ đường hoa", note: "Vòm hoa, tia nắng, cánh hoa rơi", dark: false },
};

export type Tone = {
  /** Màu nền tối của trời sao. */
  sky: string;
  /** Màu sao, kim tuyến. */
  star: string;
  /** Màu tinh vân, quầng sáng. */
  glow: string;
  /** Ba màu của lụa: chỗ tối, màu chính, chỗ bóng. */
  silk: [string, string, string];
  /** Màu gốc của bảng màu, dùng cho các nền sân khấu. */
  bg: [string, string];
  accent: string;
  particle: string;
  light: boolean;
};

export type BackdropClock = { P: number; L: number; t: number };
export const TAU = Math.PI * 2;
export const fract = (x: number) => x - Math.floor(x);
export const cycles = (c: BackdropClock, hz: number) => Math.max(1, Math.round(hz * c.L));
export const clamp01 = (x: number) => Math.min(1, Math.max(0, x));

function rgb(hex: string): [number, number, number] {
  const n = parseInt(hex.replace("#", "").slice(0, 6), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}
export const rgba = (hex: string, a: number) => `rgba(${rgb(hex).join(",")},${a})`;
export function mixHex(a: string, b: string, t: number) {
  const x = rgb(a);
  const y = rgb(b);
  return `#${x.map((v, i) => Math.round(Math.min(255, Math.max(0, v + (y[i] - v) * t))).toString(16).padStart(2, "0")).join("")}`;
}

export function rng(seed: number) {
  return () => {
    seed = (seed * 1664525 + 1013904223) % 4294967296;
    return seed / 4294967296;
  };
}
/** Phân phối chuẩn xấp xỉ (tổng 3 số ngẫu nhiên). */
export const gauss = (r: () => number) => (r() + r() + r() - 1.5) / 1.5;

/* ---------------- Lớp tĩnh vẽ sẵn ---------------- */

const layers = new Map<string, HTMLCanvasElement>();
export function layer(key: string, W: number, H: number, paint: (g: CanvasRenderingContext2D) => void) {
  const k = `${key}|${W}x${H}`;
  let cv = layers.get(k);
  if (!cv) {
    if (layers.size > 24) layers.clear();
    cv = document.createElement("canvas");
    cv.width = W;
    cv.height = H;
    paint(cv.getContext("2d")!);
    layers.set(k, cv);
  }
  return cv;
}

export function dot(g: CanvasRenderingContext2D, x: number, y: number, r: number) {
  if (r < 0.9) g.fillRect(x - r, y - r, r * 2, r * 2);
  else {
    g.beginPath();
    g.arc(x, y, r, 0, TAU);
    g.fill();
  }
}

/** Ngôi sao sáng có quầng và tia chữ thập mảnh. */
export function sparkle(ctx: CanvasRenderingContext2D, x: number, y: number, r: number, color: string, a: number) {
  if (a <= 0.02) return;
  const g = ctx.createRadialGradient(x, y, 0, x, y, r * 4);
  g.addColorStop(0, rgba(color, a));
  g.addColorStop(0.25, rgba(color, a * 0.35));
  g.addColorStop(1, rgba(color, 0));
  ctx.fillStyle = g;
  ctx.fillRect(x - r * 4, y - r * 4, r * 8, r * 8);
  if (r > 1.6) {
    ctx.strokeStyle = rgba(color, a * 0.55);
    ctx.lineWidth = Math.max(0.6, r * 0.22);
    ctx.beginPath();
    ctx.moveTo(x - r * 5, y);
    ctx.lineTo(x + r * 5, y);
    ctx.moveTo(x, y - r * 5);
    ctx.lineTo(x, y + r * 5);
    ctx.stroke();
  }
}

type Star = { x: number; y: number; r: number; ph: number; hz: number };
const starSets = new Map<string, Star[]>();
export function stars(key: string, n: number, make: (r: () => number) => Omit<Star, "ph" | "hz">) {
  const k = `${key}-${n}`;
  let s = starSets.get(k);
  if (!s) {
    const r = rng(key.length * 7919 + n * 13);
    s = Array.from({ length: n }, () => ({ ...make(r), ph: r() * TAU, hz: 0.25 + r() * 0.6 }));
    starSets.set(k, s);
  }
  return s;
}

/* ---------------- Sao rơi ---------------- */

function drawStarfall(ctx: CanvasRenderingContext2D, W: number, H: number, c: BackdropClock, t: Tone, density: number, speed: number) {
  const u = Math.min(W, H) / 1080;
  const ceil = H * 0.2;
  const floor = H * 0.84;
  const base = layer(`starfall|${t.sky}|${t.star}|${density}`, W, H, (g) => {
    const bg = g.createLinearGradient(0, 0, 0, H);
    bg.addColorStop(0, t.sky);
    bg.addColorStop(0.5, "#030308");
    bg.addColorStop(1, t.sky);
    g.fillStyle = bg;
    g.fillRect(0, 0, W, H);
    // Quầng sáng của trần và thảm sao
    for (const [y, h] of [[ceil, H * 0.16], [floor, H * 0.2]] as const) {
      g.save();
      g.translate(W / 2, y);
      g.scale(W / h, 1);
      const q = g.createRadialGradient(0, 0, 0, 0, 0, h);
      q.addColorStop(0, rgba(t.glow, 0.28));
      q.addColorStop(1, rgba(t.glow, 0));
      g.fillStyle = q;
      g.fillRect(-h, -h, h * 2, h * 2);
      g.restore();
    }
    // Hàng nghìn hạt sao nhỏ, dày ở trần và thảm
    const r = rng(4242);
    const n = Math.round(9000 * density * (W * H) / (1920 * 1080));
    g.fillStyle = t.star;
    for (let i = 0; i < n; i++) {
      const band = r() < 0.45 ? ceil : floor;
      const spread = band === ceil ? H * 0.07 : H * 0.085;
      const x = r() * W;
      const y = band + gauss(r) * spread * (1 + 0.5 * Math.abs(Math.sin(x / W * 5)));
      g.globalAlpha = 0.25 + r() * 0.65;
      dot(g, x, y, (0.35 + r() * r() * 1.4) * u);
    }
    // Sao lác đác giữa trời
    for (let i = 0; i < n * 0.08; i++) {
      g.globalAlpha = 0.15 + r() * 0.4;
      dot(g, r() * W, r() * H, (0.3 + r() * 0.7) * u);
    }
    g.globalAlpha = 1;
  });
  ctx.drawImage(base, 0, 0);

  // Màn tia sáng dọc mờ, thở chậm
  for (let i = 0; i < 16; i++) {
    const x = ((i + 0.5) / 16) * W + Math.sin(i * 7.3) * W * 0.02;
    const a = 0.035 + 0.03 * Math.sin(TAU * cycles(c, 0.08 * speed) * c.P + i * 1.7);
    const gw = W * (0.006 + 0.01 * fract(i * 0.618));
    const g = ctx.createLinearGradient(x - gw, 0, x + gw, 0);
    g.addColorStop(0, rgba(t.glow, 0));
    g.addColorStop(0.5, rgba(t.glow, Math.max(0, a)));
    g.addColorStop(1, rgba(t.glow, 0));
    ctx.fillStyle = g;
    ctx.fillRect(x - gw, ceil, gw * 2, floor - ceil);
  }

  // Sao lấp lánh ở hai dải
  const tw = stars("sf-tw", Math.round(260 * density), (r) => {
    const band = r() < 0.5 ? ceil / H : floor / H;
    return { x: r(), y: band + gauss(r) * 0.07, r: 0.8 + r() * r() * 2.6 };
  });
  for (const s of tw) {
    const a = Math.pow(0.5 + 0.5 * Math.sin(TAU * cycles(c, s.hz * speed) * c.P + s.ph), 3);
    sparkle(ctx, s.x * W, s.y * H, s.r * u, t.star, a * 0.95);
  }

  // Sao rơi từ trần xuống thảm, kéo vệt mảnh
  const fall = stars("sf-fall", Math.round(90 * density), (r) => ({ x: r(), y: r(), r: 0.6 + r() * 1.4 }));
  ctx.strokeStyle = t.star;
  for (const s of fall) {
    const p = fract(s.y + cycles(c, (0.05 + s.hz * 0.06) * speed) * c.P);
    const y = ceil + p * (floor - ceil);
    const a = Math.sin(p * Math.PI) * 0.75;
    const len = (14 + s.r * 16) * u;
    const x = s.x * W + Math.sin(p * 3 + s.ph) * 10 * u;
    const g = ctx.createLinearGradient(x, y - len, x, y);
    g.addColorStop(0, rgba(t.star, 0));
    g.addColorStop(1, rgba(t.star, a));
    ctx.strokeStyle = g;
    ctx.lineWidth = s.r * u;
    ctx.beginPath();
    ctx.moveTo(x, y - len);
    ctx.lineTo(x, y);
    ctx.stroke();
    ctx.fillStyle = rgba(t.star, a);
    dot(ctx, x, y, s.r * 0.9 * u);
  }
}

/* ---------------- Ngân hà ---------------- */

function galaxyTexture(W: number, H: number, t: Tone, density: number, key: string) {
  return layer(`galaxy|${key}|${t.sky}|${t.glow}|${density}`, W, H, (g) => {
    g.fillStyle = "#020208";
    g.fillRect(0, 0, W, H);
    const sky = g.createRadialGradient(W * 0.5, H * 0.5, 0, W * 0.5, H * 0.5, Math.hypot(W, H) * 0.6);
    sky.addColorStop(0, t.sky);
    sky.addColorStop(1, "#010104");
    g.fillStyle = sky;
    g.fillRect(0, 0, W, H);
    const r = rng(9001);
    // Trục dải ngân hà: từ góc dưới trái lên góc trên phải
    const ax = -W * 0.1, ay = H * 0.95, bx = W * 1.1, by = H * 0.05;
    const along = (s: number) => [ax + (bx - ax) * s, ay + (by - ay) * s];
    const nx = -(by - ay), ny = bx - ax;
    const nl = Math.hypot(nx, ny);
    const u = Math.min(W, H);
    // Mây tinh vân: nhiều quầng mờ chồng lên nhau, dày ở giữa dải
    g.globalCompositeOperation = "lighter";
    for (let i = 0; i < 260; i++) {
      const s = r();
      const off = gauss(r) * u * 0.16;
      const [x, y] = along(s);
      const px = x + (nx / nl) * off, py = y + (ny / nl) * off;
      const rad = u * (0.05 + r() * 0.16);
      const warm = r() < 0.25;
      const q = g.createRadialGradient(px, py, 0, px, py, rad);
      q.addColorStop(0, rgba(warm ? "#f3d9b8" : t.glow, 0.05 + r() * 0.06));
      q.addColorStop(1, "rgba(0,0,0,0)");
      g.fillStyle = q;
      g.fillRect(px - rad, py - rad, rad * 2, rad * 2);
    }
    // Lõi sáng
    for (let i = 0; i < 70; i++) {
      const s = 0.25 + r() * 0.5;
      const off = gauss(r) * u * 0.05;
      const [x, y] = along(s);
      const px = x + (nx / nl) * off, py = y + (ny / nl) * off;
      const rad = u * (0.03 + r() * 0.07);
      const q = g.createRadialGradient(px, py, 0, px, py, rad);
      q.addColorStop(0, "rgba(255,248,236,.09)");
      q.addColorStop(1, "rgba(0,0,0,0)");
      g.fillStyle = q;
      g.fillRect(px - rad, py - rad, rad * 2, rad * 2);
    }
    g.globalCompositeOperation = "source-over";
    // Vệt bụi tối chạy dọc dải
    for (let i = 0; i < 120; i++) {
      const s = r();
      const off = gauss(r) * u * 0.035 + u * 0.01;
      const [x, y] = along(s);
      const px = x + (nx / nl) * off, py = y + (ny / nl) * off;
      const rad = u * (0.015 + r() * 0.045);
      const q = g.createRadialGradient(px, py, 0, px, py, rad);
      q.addColorStop(0, "rgba(2,2,8,.32)");
      q.addColorStop(1, "rgba(2,2,8,0)");
      g.fillStyle = q;
      g.fillRect(px - rad, py - rad, rad * 2, rad * 2);
    }
    // Sao: dày trong dải, thưa ngoài dải
    const n = Math.round(14000 * density * (W * H) / (1920 * 1080));
    for (let i = 0; i < n; i++) {
      const inBand = r() < 0.7;
      let x: number, y: number;
      if (inBand) {
        const [bx0, by0] = along(r());
        const off = gauss(r) * u * 0.2;
        x = bx0 + (nx / nl) * off;
        y = by0 + (ny / nl) * off;
      } else {
        x = r() * W;
        y = r() * H;
      }
      g.globalAlpha = 0.2 + r() * 0.75;
      g.fillStyle = r() < 0.15 ? "#dfe8ff" : r() < 0.1 ? "#ffe9cf" : "#ffffff";
      dot(g, x, y, (0.3 + r() * r() * 1.2) * (u / 1080));
    }
    g.globalAlpha = 1;
  });
}

function drawGalaxy(ctx: CanvasRenderingContext2D, W: number, H: number, c: BackdropClock, t: Tone, density: number, speed: number) {
  // Kết cấu lớn hơn khung 12% để trôi chậm qua lại mà không lộ mép
  const S = 1.12;
  const tex = galaxyTexture(Math.round(W * S), Math.round(H * S), t, density, "g");
  const a = TAU * cycles(c, 0.02 * speed) * c.P;
  const dx = (W * (S - 1)) / 2;
  const dy = (H * (S - 1)) / 2;
  ctx.drawImage(tex, -dx + Math.sin(a) * dx * 0.8, -dy + Math.cos(a) * dy * 0.5);
  const u = Math.min(W, H) / 1080;
  // Sao trôi theo chiều sâu: bay từ tâm ra, to và sáng dần
  const deep = stars("gx-deep", Math.round(140 * density), (r) => ({ x: r() * TAU, y: r(), r: 0.6 + r() * 1.2 }));
  for (const s of deep) {
    const p = fract(s.y + cycles(c, (0.03 + s.hz * 0.03) * speed) * c.P);
    const d = Math.pow(p, 2.2);
    const x = W / 2 + Math.cos(s.x) * d * W * 0.75;
    const y = H / 2 + Math.sin(s.x) * d * H * 0.75;
    const a2 = Math.sin(p * Math.PI) * 0.9;
    ctx.fillStyle = rgba(t.star, a2);
    dot(ctx, x, y, s.r * (0.4 + d * 2.2) * u);
  }
  const tw = stars("gx-tw", Math.round(70 * density), (r) => ({ x: r(), y: r(), r: 1 + r() * r() * 2.4 }));
  for (const s of tw) {
    const a2 = Math.pow(0.5 + 0.5 * Math.sin(TAU * cycles(c, s.hz * speed) * c.P + s.ph), 4);
    sparkle(ctx, s.x * W, s.y * H, s.r * u, "#ffffff", a2 * 0.9);
  }
}

/* ---------------- Trời sao ---------------- */

function shootingStar(ctx: CanvasRenderingContext2D, W: number, H: number, p: number, sx: number, sy: number, ang: number, color: string) {
  if (p <= 0 || p >= 1) return;
  const u = Math.min(W, H);
  const dist = u * 0.7;
  const head = easeInOut(p);
  const x = sx * W + Math.cos(ang) * dist * head;
  const y = sy * H + Math.sin(ang) * dist * head;
  const len = u * 0.22 * Math.sin(p * Math.PI);
  const g = ctx.createLinearGradient(x - Math.cos(ang) * len, y - Math.sin(ang) * len, x, y);
  g.addColorStop(0, rgba(color, 0));
  g.addColorStop(1, rgba(color, 0.9 * Math.sin(p * Math.PI)));
  ctx.strokeStyle = g;
  ctx.lineWidth = Math.max(1, u * 0.0022);
  ctx.lineCap = "round";
  ctx.beginPath();
  ctx.moveTo(x - Math.cos(ang) * len, y - Math.sin(ang) * len);
  ctx.lineTo(x, y);
  ctx.stroke();
  sparkle(ctx, x, y, u * 0.0028, color, Math.sin(p * Math.PI));
}
const easeInOut = (x: number) => (x < 0.5 ? 2 * x * x : 1 - Math.pow(-2 * x + 2, 2) / 2);

function drawNightsky(ctx: CanvasRenderingContext2D, W: number, H: number, c: BackdropClock, t: Tone, density: number, speed: number) {
  const u = Math.min(W, H) / 1080;
  const base = layer(`night|${t.sky}|${t.star}|${density}`, W, H, (g) => {
    const bg = g.createRadialGradient(W / 2, H * 0.55, 0, W / 2, H * 0.55, Math.hypot(W, H) * 0.6);
    bg.addColorStop(0, t.sky);
    bg.addColorStop(1, "#000000");
    g.fillStyle = bg;
    g.fillRect(0, 0, W, H);
    const r = rng(777);
    const n = Math.round(11000 * density * (W * H) / (1920 * 1080));
    for (let i = 0; i < n; i++) {
      g.globalAlpha = 0.2 + r() * 0.8;
      g.fillStyle = r() < 0.12 ? "#dfe6f5" : t.star;
      dot(g, r() * W, r() * H, (0.3 + Math.pow(r(), 3) * 1.6) * u);
    }
    // Viền kim tuyến: hạt dày dần ra mép khung
    const m = Math.round(7000 * density * (W + H) / 3000);
    for (let i = 0; i < m; i++) {
      const side = Math.floor(r() * 4);
      const d = Math.pow(r(), 2.5) * Math.min(W, H) * 0.09;
      const along = r();
      const x = side === 0 ? along * W : side === 1 ? W - d : side === 2 ? along * W : d;
      const y = side === 0 ? d : side === 1 ? along * H : side === 2 ? H - d : along * H;
      g.globalAlpha = 0.35 + r() * 0.65;
      g.fillStyle = r() < 0.3 ? "#ffffff" : t.star;
      dot(g, x, y, (0.5 + r() * 1.6) * u);
    }
    g.globalAlpha = 1;
  });
  ctx.drawImage(base, 0, 0);
  // Kim tuyến và sao lấp lánh
  const tw = stars("ns-tw", Math.round(240 * density), (r) => {
    const edge = r() < 0.55;
    if (!edge) return { x: r(), y: r(), r: 0.8 + r() * r() * 2.2 };
    const side = Math.floor(r() * 4);
    const d = Math.pow(r(), 2) * 0.06;
    const a = r();
    return { x: side === 1 ? 1 - d : side === 3 ? d : a, y: side === 0 ? d : side === 2 ? 1 - d : a, r: 0.9 + r() * 2 };
  });
  for (const s of tw) {
    const a = Math.pow(0.5 + 0.5 * Math.sin(TAU * cycles(c, s.hz * 1.4 * speed) * c.P + s.ph), 5);
    sparkle(ctx, s.x * W, s.y * H, s.r * u, t.star, a);
  }
  // Hai sao băng mỗi vòng
  const n = cycles(c, 0.08 * speed);
  const ph = fract(c.P * n);
  shootingStar(ctx, W, H, (ph - 0.1) / 0.12, 0.12, 0.12, 0.42, "#ffffff");
  shootingStar(ctx, W, H, (ph - 0.6) / 0.1, 0.62, 0.08, 0.6, "#ffffff");
}

/* ---------------- Sao băng & đĩa ngân hà ---------------- */

function drawMeteor(ctx: CanvasRenderingContext2D, W: number, H: number, c: BackdropClock, t: Tone, density: number, speed: number) {
  const u = Math.min(W, H) / 1080;
  const cx = W / 2;
  const cy = H * 0.94;
  const rx = W * 0.62;
  const ry = H * 0.12;
  const base = layer(`meteor|${t.sky}|${t.glow}|${density}`, W, H, (g) => {
    const bg = g.createLinearGradient(0, 0, 0, H);
    bg.addColorStop(0, "#000000");
    bg.addColorStop(0.7, t.sky);
    bg.addColorStop(1, t.sky);
    g.fillStyle = bg;
    g.fillRect(0, 0, W, H);
    const r = rng(31337);
    const n = Math.round(4000 * density * (W * H) / (1920 * 1080));
    g.fillStyle = "#ffffff";
    for (let i = 0; i < n; i++) {
      g.globalAlpha = 0.15 + r() * 0.6;
      dot(g, r() * W, r() * H * 0.85, (0.3 + Math.pow(r(), 3) * 1.3) * u);
    }
    g.globalAlpha = 1;
    // Quầng của đĩa ngân hà
    g.save();
    g.translate(cx, cy);
    g.scale(rx / ry, 1);
    const q = g.createRadialGradient(0, 0, 0, 0, 0, ry * 2.4);
    q.addColorStop(0, "rgba(255,255,255,.9)");
    q.addColorStop(0.12, rgba(t.glow, 0.7));
    q.addColorStop(0.4, rgba(t.glow, 0.22));
    q.addColorStop(0.7, rgba(t.glow, 0.06));
    q.addColorStop(1, rgba(t.glow, 0));
    g.fillStyle = q;
    g.fillRect(-ry * 2.4, -ry * 2.4, ry * 4.8, ry * 4.8);
    g.restore();
  });
  ctx.drawImage(base, 0, 0);
  // Hạt sáng quay quanh đĩa
  const orbit = stars("mt-orbit", Math.round(700 * density), (r) => ({ x: r() * TAU, y: Math.pow(r(), 0.7), r: 0.4 + r() * r() * 1.8 }));
  const turns = cycles(c, 0.02 * speed);
  for (const s of orbit) {
    const ang = s.x + TAU * turns * c.P * (1.4 - s.y * 0.8);
    const x = cx + Math.cos(ang) * rx * s.y;
    const y = cy + Math.sin(ang) * ry * s.y;
    const front = 0.55 + 0.45 * Math.sin(ang);
    ctx.fillStyle = rgba(s.y < 0.3 ? "#ffffff" : t.star, (1 - s.y * 0.6) * front);
    dot(ctx, x, y, s.r * u);
  }
  // Sao băng rơi về tâm đĩa
  const ms = stars("mt-fall", Math.round(16 * density), (r) => ({ x: r(), y: r(), r: 0.8 + r() * 1.4 }));
  for (const s of ms) {
    const p = fract(s.y + cycles(c, (0.06 + s.hz * 0.05) * speed) * c.P);
    if (p > 0.55) continue;
    const q = p / 0.55;
    const sx = s.x * W * 1.2 - W * 0.1;
    const sy = -H * 0.05;
    const x = sx + (cx - sx) * q * 0.85;
    const y = sy + (cy - sy) * q * 0.85;
    const len = Math.min(W, H) * 0.12 * Math.sin(q * Math.PI);
    const ang = Math.atan2(cy - sy, cx - sx);
    const a = Math.sin(q * Math.PI);
    const g = ctx.createLinearGradient(x - Math.cos(ang) * len, y - Math.sin(ang) * len, x, y);
    g.addColorStop(0, rgba(t.star, 0));
    g.addColorStop(1, rgba("#ffffff", a));
    ctx.strokeStyle = g;
    ctx.lineWidth = s.r * u * 1.4;
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.moveTo(x - Math.cos(ang) * len, y - Math.sin(ang) * len);
    ctx.lineTo(x, y);
    ctx.stroke();
    sparkle(ctx, x, y, s.r * 1.4 * u, "#ffffff", a);
  }
}

/* ---------------- Lụa satin ---------------- */

let silkCanvas: HTMLCanvasElement | null = null;
function drawSilk(ctx: CanvasRenderingContext2D, W: number, H: number, c: BackdropClock, t: Tone, speed: number) {
  // Tính bề mặt lụa ở độ phân giải thấp rồi phóng lên (lụa mềm nên không cần chi tiết nhỏ)
  const gw = 220;
  const gh = Math.max(40, Math.round((gw * H) / W));
  if (!silkCanvas) silkCanvas = document.createElement("canvas");
  if (silkCanvas.width !== gw || silkCanvas.height !== gh) {
    silkCanvas.width = gw;
    silkCanvas.height = gh;
  }
  const g = silkCanvas.getContext("2d")!;
  const img = g.createImageData(gw, gh);
  const [d0, m0, h0] = t.silk.map(rgb);
  // Các nếp lụa: sóng dài gần cùng hướng chéo, mỗi sóng một tốc độ (số vòng nguyên)
  const waves = [
    { kx: 2.1, ky: 1.3, a: 1, hz: 0.05 },
    { kx: 3.4, ky: 1.9, a: 0.55, hz: 0.07 },
    { kx: 1.2, ky: -0.6, a: 0.7, hz: 0.04 },
    { kx: 5.3, ky: 2.6, a: 0.22, hz: 0.11 },
  ].map((w) => ({ ...w, ph: TAU * cycles(c, w.hz * speed) * c.P }));
  const aspect = W / H;
  const lx = -0.55, ly = -0.83;
  for (let j = 0; j < gh; j++) {
    const v = j / gh;
    for (let i = 0; i < gw; i++) {
      const uu = (i / gw) * aspect;
      let dx = 0, dy = 0;
      for (const w of waves) {
        const arg = w.kx * uu * 3 + w.ky * v * 3 + w.ph + Math.sin(v * 2.3 + w.ph * 0.5) * 0.6;
        const cs = Math.cos(arg) * w.a;
        dx += cs * w.kx;
        dy += cs * w.ky;
      }
      const slope = (dx * lx + dy * ly) * 0.16;
      const shade = clamp01(0.5 + 0.5 * Math.tanh(slope));
      const spec = Math.pow(shade, 9) * 0.85;
      const k = (j * gw + i) * 4;
      for (let ch = 0; ch < 3; ch++) {
        const base = d0[ch] + (m0[ch] - d0[ch]) * Math.min(1, shade * 1.35);
        img.data[k + ch] = base + (h0[ch] - base) * spec;
      }
      img.data[k + 3] = 255;
    }
  }
  g.putImageData(img, 0, 0);
  ctx.save();
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = "high";
  ctx.drawImage(silkCanvas, 0, 0, W, H);
  ctx.restore();
}

/* ---------------- Vào ---------------- */

export function drawBackdrop(ctx: CanvasRenderingContext2D, W: number, H: number, c: BackdropClock, kind: LedBackdrop, tone: Tone, density: number, speed: number) {
  const d = Math.min(2, Math.max(0.3, density));
  const s = Math.min(2.5, Math.max(0.3, speed));
  if (kind === "starfall") drawStarfall(ctx, W, H, c, tone, d, s);
  else if (kind === "galaxy") drawGalaxy(ctx, W, H, c, tone, d, s);
  else if (kind === "nightsky") drawNightsky(ctx, W, H, c, tone, d, s);
  else if (kind === "meteor") drawMeteor(ctx, W, H, c, tone, d, s);
  else if (kind === "silk") drawSilk(ctx, W, H, c, tone, s);
}
