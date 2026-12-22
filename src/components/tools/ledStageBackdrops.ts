/**
 * Bốn nền sân khấu cho LED Stage, mỗi nền một khung cảnh riêng vẽ bằng code:
 * - Đầm sen: trăng rằm, núi xa, sen nở và gợn nước (lễ gia tiên).
 * - Đèn sân khấu: giàn đèn quét, quả cầu gương, khán giả giơ tay (đại nhạc hội).
 * - Phố đèn lồng: dây đèn lồng đung đưa, phố cổ bên sông, đèn trời bay lên.
 * - Lễ đường hoa: vòm hoa, tia nắng, cánh hoa tung.
 * Như các nền khác: phần tĩnh vẽ sẵn một lần, chuyển động có số vòng nguyên trong một vòng video.
 * `age` là số giây từ lúc vào cảnh hiện tại: nền "đáp lại" mỗi lần đổi cảnh (gợn nước, chớp đèn, tung hoa).
 */
import { clamp01, cycles, dot, fract, gauss, layer, mixHex, rgba, rng, sparkle, stars, TAU, type BackdropClock, type LedBackdrop, type Tone } from "./ledBackdrops";

type G = CanvasRenderingContext2D;
const wave = (c: BackdropClock, hz: number, ph = 0) => Math.sin(TAU * cycles(c, hz) * c.P + ph);
/** Xung lúc đổi cảnh: bật lên trong 0,3 giây rồi tắt dần (không chớp gắt). */
const pulse = (age: number, sec: number) => (age >= 0 && age < sec ? Math.min(1, age / 0.3) * Math.pow(1 - age / sec, 2) : 0);

function glow(g: G, x: number, y: number, r: number, color: string, a: number, squash = 1) {
  if (a <= 0.004) return;
  g.save();
  g.translate(x, y);
  g.scale(1, squash);
  const q = g.createRadialGradient(0, 0, 0, 0, 0, r);
  q.addColorStop(0, rgba(color, a));
  q.addColorStop(0.45, rgba(color, a * 0.35));
  q.addColorStop(1, rgba(color, 0));
  g.fillStyle = q;
  g.fillRect(-r, -r, r * 2, r * 2);
  g.restore();
}

/* ---------------- Đầm sen ---------------- */

const LOTUS = ["#f9dfe2", "#e79aa9", "#c9607a"] as const;

function petal(g: G, len: number, w: number) {
  g.beginPath();
  g.moveTo(0, 0);
  g.bezierCurveTo(-w, -len * 0.3, -w * 0.85, -len * 0.75, 0, -len);
  g.bezierCurveTo(w * 0.85, -len * 0.75, w, -len * 0.3, 0, 0);
}

/** Bông sen nhìn ngang: lớp cánh sau dựng đứng, lớp trước xoè thấp dần. */
function lotusFlower(g: G, x: number, y: number, s: number, open: number, sway: number) {
  g.save();
  g.translate(x, y);
  g.rotate(sway);
  const rows = [
    { n: 5, spread: 0.55, len: 1, w: 0.25, dim: 0.22 },
    { n: 6, spread: 0.95, len: 0.94, w: 0.25, dim: 0.1 },
    { n: 4, spread: 0.5, len: 0.8, w: 0.27, dim: 0 },
    { n: 2, spread: 1.32, len: 0.86, w: 0.2, dim: 0.06 },
  ];
  for (const r of rows) {
    for (let i = 0; i < r.n; i++) {
      // Vẽ từ ngoài vào giữa để cánh giữa nằm trên
      const k = i % 2 ? r.n - 1 - (i >> 1) : i >> 1;
      const a = ((k / (r.n - 1)) * 2 - 1) * r.spread * open;
      g.save();
      g.rotate(a);
      petal(g, s * r.len, s * r.w);
      const q = g.createLinearGradient(0, 0, 0, -s * r.len);
      q.addColorStop(0, mixHex(LOTUS[0], "#3a1020", r.dim));
      q.addColorStop(0.6, mixHex(LOTUS[1], "#3a1020", r.dim));
      q.addColorStop(1, mixHex(LOTUS[2], "#3a1020", r.dim));
      g.fillStyle = q;
      g.fill();
      g.strokeStyle = "rgba(255,240,240,.28)";
      g.lineWidth = Math.max(0.6, s * 0.012);
      g.stroke();
      g.restore();
    }
  }
  g.restore();
}

function lotusLeaf(g: G, x: number, y: number, rx: number, color: string, tilt: number) {
  g.save();
  g.translate(x, y);
  g.rotate(tilt);
  g.scale(1, 0.3);
  g.beginPath();
  g.moveTo(0, 0);
  g.arc(0, 0, rx, -Math.PI / 2 + 0.16, -Math.PI / 2 - 0.16 + TAU);
  g.closePath();
  const q = g.createRadialGradient(-rx * 0.2, -rx * 0.3, 0, 0, 0, rx);
  q.addColorStop(0, mixHex(color, "#ffffff", 0.16));
  q.addColorStop(1, mixHex(color, "#000000", 0.3));
  g.fillStyle = q;
  g.fill();
  g.strokeStyle = "rgba(220,240,210,.2)";
  g.lineWidth = Math.max(1, rx * 0.014);
  for (let i = 0; i < 11; i++) {
    const a = -Math.PI / 2 + ((i + 1) / 12) * TAU;
    g.beginPath();
    g.moveTo(0, 0);
    g.lineTo(Math.cos(a) * rx * 0.92, Math.sin(a) * rx * 0.92);
    g.stroke();
  }
  g.restore();
}

function drawLotus(ctx: G, W: number, H: number, c: BackdropClock, t: Tone, density: number, speed: number, age: number) {
  const u = Math.min(W, H);
  const water = H * 0.7;
  const mx = W / 2;
  const my = H * 0.4;
  const mr = u * 0.37;
  ctx.drawImage(
    layer(`lotus|${t.bg.join()}|${t.accent}`, W, H, (g) => {
      const deep = mixHex(t.bg[1], "#000000", 0.15);
      const sky = g.createLinearGradient(0, 0, 0, water);
      sky.addColorStop(0, deep);
      sky.addColorStop(1, mixHex(t.bg[0], t.accent, 0.14));
      g.fillStyle = sky;
      g.fillRect(0, 0, W, water);
      // Trăng rằm viền vàng sau tên đôi
      glow(g, mx, my, mr * 2.1, t.accent, 0.3);
      g.beginPath();
      g.arc(mx, my, mr, 0, TAU);
      const moon = g.createLinearGradient(0, my - mr, 0, my + mr);
      moon.addColorStop(0, rgba(mixHex(t.bg[0], t.accent, 0.3), 0.75));
      moon.addColorStop(1, rgba(t.bg[0], 0.35));
      g.fillStyle = moon;
      g.fill();
      g.strokeStyle = rgba(t.accent, 0.65);
      g.lineWidth = Math.max(1.5, u * 0.0028);
      g.stroke();
      g.beginPath();
      g.arc(mx, my, mr * 1.045, 0, TAU);
      g.strokeStyle = rgba(t.accent, 0.25);
      g.stroke();
      // Núi xa: ba lớp nhạt dần
      const r = rng(618);
      for (let k = 0; k < 3; k++) {
        const top = water - H * (0.17 - k * 0.045);
        const p1 = r() * TAU;
        const p2 = r() * TAU;
        g.beginPath();
        g.moveTo(0, water);
        for (let i = 0; i <= 120; i++) {
          const x = i / 120;
          const edge = 0.35 + 0.65 * Math.pow(Math.abs(x - 0.5) * 2, 1.4);
          const y = top + H * 0.1 * (1 - edge) - (Math.sin(x * 9 + p1) * 0.03 + Math.sin(x * 21 + p2) * 0.012) * H * edge;
          g.lineTo(x * W, Math.min(water, y));
        }
        g.lineTo(W, water);
        g.closePath();
        g.fillStyle = rgba(mixHex(t.bg[0], t.bg[1], 0.35 + k * 0.28), 0.6 + k * 0.15);
        g.fill();
      }
      const pond = g.createLinearGradient(0, water, 0, H);
      pond.addColorStop(0, mixHex(t.bg[0], t.accent, 0.12));
      pond.addColorStop(1, deep);
      g.fillStyle = pond;
      g.fillRect(0, water, W, H - water);
    }),
    0,
    0,
  );

  // Sương trôi ngang chân núi
  for (let i = 0; i < 5; i++) glow(ctx, W * (0.1 + i * 0.2) + wave(c, 0.03 * speed, i * 1.9) * W * 0.06, water - H * 0.01 * (i % 3), W * 0.2, "#ffffff", 0.07 + 0.02 * wave(c, 0.05 * speed, i), 0.13);

  // Ánh trăng vỡ trên mặt nước
  for (let i = 0; i < 26; i++) {
    const k = (i + 0.5) / 26;
    const y = water + (H - water) * k;
    const half = mr * (0.25 + k * 0.6) * (0.55 + 0.45 * wave(c, 0.16 * speed, i * 2.4));
    ctx.fillStyle = rgba(t.accent, 0.26 * (1 - k * 0.7));
    ctx.fillRect(mx - half + wave(c, 0.1 * speed, i) * u * 0.02, y, half * 2, Math.max(1, u * 0.0022));
  }

  // Gợn nước: vài vòng lặp chậm, thêm vòng lớn mỗi khi đổi cảnh
  const ring = (x: number, y: number, p: number, max: number, a: number) => {
    ctx.beginPath();
    ctx.ellipse(x, y, max * p, max * p * 0.17, 0, 0, TAU);
    ctx.strokeStyle = rgba(mixHex(t.accent, "#ffffff", 0.4), a * (1 - p));
    ctx.lineWidth = Math.max(1, u * 0.002);
    ctx.stroke();
  };
  ctx.save();
  ctx.beginPath();
  ctx.rect(0, water, W, H - water);
  ctx.clip();
  for (let i = 0; i < 5; i++) ring(W * (0.18 + 0.16 * i), H * (0.8 + 0.05 * ((i * 2) % 3)), fract(i * 0.37 + cycles(c, 0.07 * speed) * c.P), u * 0.2, 0.32);
  for (let i = 0; i < 3; i++) {
    const p = (age - i * 0.45) / 4;
    if (p > 0 && p < 1) ring(mx, H * 0.87, 1 - Math.pow(1 - p, 2), W * 0.5, 0.75);
  }
  ctx.restore();

  // Lá và sen hai bên, chừa giữa cho chữ
  const green = mixHex("#2f6b4a", t.bg[0], 0.35);
  const side = Math.min(W * 0.3, u * 0.62);
  for (const s of [-1, 1]) {
    const X = (k: number) => (s < 0 ? side * k : W - side * k);
    const bob = wave(c, 0.09 * speed, s) * u * 0.004;
    lotusLeaf(ctx, X(0.95), H * 0.86 + bob, u * 0.085, green, 0.02 * s);
    lotusLeaf(ctx, X(0.18), H * 0.83 - bob, u * 0.13, green, -0.03 * s);
    lotusLeaf(ctx, X(0.58), H * 0.93 + bob, u * 0.15, green, 0.03 * s);
    const f = [
      { k: 0.2, y: 0.8, s: 0.15, o: 1 },
      { k: 0.76, y: 0.9, s: 0.1, o: 0.95 },
      { k: 0.44, y: 0.77, s: 0.085, o: 0.5 },
      { k: 0.42, y: 0.965, s: 0.16, o: 1.05 },
    ];
    f.forEach((q, i) => {
      const x = X(q.k);
      const y = H * q.y + bob * (i % 2 ? 1 : -1);
      const sway = 0.03 * wave(c, 0.07 * speed, i * 1.7 + s);
      if (q.o < 0.8) {
        // Nụ sen trên cuống
        ctx.strokeStyle = green;
        ctx.lineWidth = u * 0.006;
        ctx.beginPath();
        ctx.moveTo(x, y);
        ctx.quadraticCurveTo(x + s * u * 0.01, y + H * 0.05, x - s * u * 0.01, y + H * 0.12);
        ctx.stroke();
      }
      // Bông sen vẽ sẵn một lần; mỗi khung hình chỉ nghiêng và "thở" nhẹ
      const fs = u * q.s;
      const box = Math.ceil(fs * 2.5);
      const sprite = layer(`lotus-flower|${q.o}`, box, box, (g) => lotusFlower(g, box / 2, box * 0.62, fs, q.o, 0));
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(sway);
      ctx.scale(1 + 0.02 * wave(c, 0.05 * speed, i), 1);
      ctx.drawImage(sprite, -box / 2, -box * 0.62);
      ctx.restore();
    });
  }

  // Đom đóm
  for (const s of stars("lotus-fly", Math.round(34 * density), (r) => ({ x: r(), y: 0.45 + r() * 0.5, r: 1 + r() * 1.6 }))) {
    const a = Math.pow(0.5 + 0.5 * wave(c, s.hz * 0.6 * speed, s.ph), 2);
    sparkle(ctx, (s.x + 0.02 * wave(c, 0.06 * speed, s.ph)) * W, (s.y + 0.02 * wave(c, 0.08 * speed, s.ph * 2)) * H, Math.min(1.5, s.r) * (u / 1080), t.particle, a * 0.9);
  }
}

/* ---------------- Đèn sân khấu ---------------- */

function crowd(g: G, W: number, H: number, u: number, seed: number, base: number, size: number, color: string) {
  const r = rng(seed);
  g.fillStyle = color;
  g.strokeStyle = color;
  g.lineCap = "round";
  const step = size * 1.5;
  for (let x = -step; x < W + step; x += step * (0.8 + r() * 0.4)) {
    const y = base + (r() - 0.5) * size * 0.9;
    const h = size * (0.42 + r() * 0.1);
    g.beginPath();
    g.arc(x, y, h, 0, TAU);
    g.fill();
    g.beginPath();
    g.ellipse(x, y + h * 2.9, h * 2.1, h * 2, 0, 0, TAU);
    g.fill();
    g.fillRect(x - h * 2.1, y + h * 2.9, h * 4.2, H);
    if (r() < 0.42) {
      const both = r() < 0.4;
      g.lineWidth = h * 0.55;
      for (const s of both ? [-1, 1] : [r() < 0.5 ? -1 : 1]) {
        const hx = x + s * h * (1.6 + r() * 1.2);
        const hy = y - h * (1.8 + r() * 1.8);
        g.beginPath();
        g.moveTo(x + s * h * 1.6, y + h * 2);
        g.quadraticCurveTo(x + s * h * 2.5, y + h * 0.4, hx, hy);
        g.stroke();
        g.beginPath();
        g.arc(hx, hy, h * 0.4, 0, TAU);
        g.fill();
      }
    }
  }
}

function drawBeams(ctx: G, W: number, H: number, c: BackdropClock, t: Tone, density: number, speed: number, age: number) {
  const u = Math.min(W, H);
  const colors = [t.accent, "#ff5d9e", "#58b9ff", "#b58cff"];
  ctx.drawImage(
    layer(`beams|${t.bg.join()}`, W, H, (g) => {
      const bg = g.createLinearGradient(0, 0, 0, H);
      bg.addColorStop(0, "#030306");
      bg.addColorStop(0.65, mixHex(t.bg[0], "#0a0818", 0.5));
      bg.addColorStop(1, "#050409");
      g.fillStyle = bg;
      g.fillRect(0, 0, W, H);
    }),
    0,
    0,
  );
  const hit = pulse(age, 1.6);
  ctx.save();
  ctx.globalCompositeOperation = "lighter";
  // Đốm sáng quả cầu gương lướt trên phông
  const rows = 9;
  for (let j = 0; j < rows; j++) {
    const v = (j + 0.5) / rows;
    const n = Math.round(16 * density);
    const dir = j % 2 ? 1 : -1;
    for (let i = 0; i < n; i++) {
      const x = fract(i / n + j * 0.137 + dir * cycles(c, 0.018 * speed) * c.P);
      const bend = Math.pow(x * 2 - 1, 2) * 0.06;
      ctx.fillStyle = rgba(colors[(i + j) % 4], 0.13 + 0.1 * Math.sin(x * Math.PI) + hit * 0.25);
      ctx.beginPath();
      ctx.ellipse(x * W, (v * 0.86 + bend) * H, u * 0.009, u * 0.006, (x - 0.5) * 0.9, 0, TAU);
      ctx.fill();
    }
  }
  // Chùm đèn quét từ giàn trên và hai góc sàn
  const beam = (x: number, y: number, ang: number, len: number, spread: number, color: string, a: number) => {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(ang);
    const q = ctx.createLinearGradient(0, 0, 0, len);
    q.addColorStop(0, rgba(color, a));
    q.addColorStop(0.5, rgba(color, a * 0.28));
    q.addColorStop(1, rgba(color, 0));
    ctx.fillStyle = q;
    for (const w of [1, 0.45]) {
      ctx.beginPath();
      ctx.moveTo(-u * 0.007, 0);
      ctx.lineTo(u * 0.007, 0);
      ctx.lineTo(len * spread * w, len);
      ctx.lineTo(-len * spread * w, len);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();
  };
  const lamps = 8;
  const ly = H * 0.062;
  for (let i = 0; i < lamps; i++) {
    const x = ((i + 0.5) / lamps) * W;
    const sweep = 0.42 * wave(c, 0.09 * speed, i * 0.8) + (0.5 - (i + 0.5) / lamps) * 0.5;
    const a = 0.27 + 0.09 * wave(c, 0.3 * speed, i * 2.1) + hit * 0.4;
    beam(x, ly, sweep, H * 1.05, 0.085, colors[i % 4], a);
    glow(ctx, x, ly, u * 0.05, "#ffffff", 0.75);
  }
  for (const s of [-1, 1])
    for (let k = 0; k < 2; k++) beam(s < 0 ? W * 0.02 : W * 0.98, H * 0.97, Math.PI + s * (-0.55 - k * 0.32 + 0.16 * wave(c, 0.11 * speed, k * 2 + s)), H * 1.15, 0.05, colors[(k + 1) % 4], 0.2 + hit * 0.35);
  // Khói sàn
  for (let i = 0; i < 4; i++) glow(ctx, W * (0.12 + i * 0.25) + wave(c, 0.04 * speed, i) * W * 0.05, H * 0.93, W * 0.24, colors[i], 0.2 + hit * 0.25, 0.3);
  ctx.restore();

  // Giàn đèn và quả cầu gương
  ctx.drawImage(
    layer(`truss|${t.accent}`, W, H, (g) => {
      const y0 = H * 0.012;
      const h = H * 0.036;
      g.strokeStyle = "#3b3b47";
      g.lineWidth = Math.max(1.5, u * 0.004);
      g.beginPath();
      g.moveTo(0, y0);
      g.lineTo(W, y0);
      g.moveTo(0, y0 + h);
      g.lineTo(W, y0 + h);
      for (let x = 0, k = 0; x < W + h; x += h * 1.1, k++) {
        g.moveTo(x, k % 2 ? y0 : y0 + h);
        g.lineTo(x + h * 1.1, k % 2 ? y0 + h : y0);
      }
      g.stroke();
      g.fillStyle = "#15151c";
      for (let i = 0; i < lamps; i++) {
        const x = ((i + 0.5) / lamps) * W;
        g.fillRect(x - u * 0.012, y0 + h * 0.7, u * 0.024, ly - y0 - h * 0.7);
      }
    }),
    0,
    0,
  );
  const bx = W / 2;
  const br = u * 0.05;
  const by = H * 0.052 + br * 1.35;
  ctx.fillStyle = "#77788a";
  ctx.fillRect(bx - 1, H * 0.045, 2, by - br - H * 0.045);
  ctx.save();
  ctx.beginPath();
  ctx.arc(bx, by, br, 0, TAU);
  ctx.clip();
  ctx.fillStyle = "#24242e";
  ctx.fillRect(bx - br, by - br, br * 2, br * 2);
  // Mảnh gương trên mặt cầu, quay đúng số ô nguyên mỗi vòng
  const around = 24;
  const turn = (cycles(c, 0.6 * speed) * c.P) / around;
  for (let j = 0; j < 10; j++) {
    const la = ((j + 0.5) / 10 - 0.5) * Math.PI;
    for (let i = 0; i < around; i++) {
      const lo = (i / around + turn) * TAU;
      const z = Math.cos(lo) * Math.cos(la);
      if (z <= 0.05) continue;
      // Độ sáng theo vị trí trên cầu (không theo số thứ tự ô) nên quay lặp không giật
      const x = Math.sin(lo) * Math.cos(la);
      const lum = clamp01(0.3 + 0.5 * z + 0.45 * Math.sin(x * 9 + j * 2.3));
      ctx.fillStyle = mixHex("#3a3a4a", "#ffffff", lum);
      const w = ((br * TAU) / around) * z * 0.86;
      const h = (br * Math.PI) / 10 / 1.25;
      ctx.fillRect(bx + x * br - w / 2, by + Math.sin(la) * br - h / 2, w, h);
    }
  }
  ctx.restore();
  sparkle(ctx, bx - br * 0.35, by - br * 0.35, u * 0.0045, "#ffffff", 0.6 + 0.35 * wave(c, 0.5 * speed));

  // Khán giả: hai hàng nhún theo nhịp
  const jump = (ph: number) => -Math.abs(wave(c, 0.45 * speed, ph)) * u * 0.009;
  ctx.drawImage(layer("crowd-back", W, H, (g) => crowd(g, W, H, u, 88, H * 0.9, u * 0.05, "#17121f")), 0, jump(0));
  ctx.drawImage(layer("crowd-front", W, H, (g) => crowd(g, W, H, u, 17, H * 0.955, u * 0.07, "#050408")), 0, jump(1.3));
  if (hit > 0.01) {
    ctx.fillStyle = `rgba(255,255,255,${hit * 0.1})`;
    ctx.fillRect(0, 0, W, H);
  }
}

/* ---------------- Phố đèn lồng ---------------- */

const LANTERN = ["#d63a2a", "#ee9b34", "#d4537a", "#e2662c", "#3f9a90"];

/** Một chiếc đèn lồng treo tại (x, y): thân tròn, bầu hoặc quả trám, có nan, nắp và tua. */
function lantern(g: G, x: number, y: number, r: number, color: string, kind: number, sway: number, lit: number) {
  g.save();
  g.translate(x, y);
  g.rotate(sway);
  const w = r * (kind === 1 ? 0.72 : 1);
  const h = r * (kind === 0 ? 0.8 : 1.08);
  const cy = r * 0.35 + h;
  glow(g, 0, cy, r * 3.4, color, 0.42 * lit);
  g.strokeStyle = "rgba(30,14,10,.9)";
  g.lineWidth = Math.max(1, r * 0.05);
  g.beginPath();
  g.moveTo(0, 0);
  g.lineTo(0, cy - h);
  g.stroke();
  const body = (k: number) => {
    g.beginPath();
    if (kind === 2) {
      g.moveTo(0, cy - h);
      g.quadraticCurveTo(w * k * 1.15, cy - h * 0.25, w * k * 0.35, cy + h);
      g.lineTo(-w * k * 0.35, cy + h);
      g.quadraticCurveTo(-w * k * 1.15, cy - h * 0.25, 0, cy - h);
    } else g.ellipse(0, cy, Math.max(0.01, w * k), h, 0, 0, TAU);
  };
  body(1);
  const q = g.createRadialGradient(0, cy + h * 0.15, 0, 0, cy, r * 1.15);
  q.addColorStop(0, mixHex(color, "#fff3c4", 0.35 + 0.45 * lit));
  q.addColorStop(0.55, mixHex(color, "#ffd27a", 0.2 * lit));
  q.addColorStop(1, mixHex(color, "#2a0606", 0.4));
  g.fillStyle = q;
  g.fill();
  g.strokeStyle = "rgba(60,10,6,.32)";
  g.lineWidth = Math.max(0.7, r * 0.03);
  for (const k of [0.33, 0.7]) {
    body(k);
    g.stroke();
  }
  g.fillStyle = "#c99a4a";
  g.fillRect(-w * 0.34, cy - h - r * 0.05, w * 0.68, r * 0.13);
  g.fillRect(-w * 0.34, cy + h - r * 0.08, w * 0.68, r * 0.13);
  g.strokeStyle = mixHex(color, "#ffcf70", 0.35);
  g.lineWidth = Math.max(0.8, r * 0.05);
  g.beginPath();
  for (let i = -2; i <= 2; i++) {
    g.moveTo(i * r * 0.06, cy + h);
    g.lineTo(i * r * 0.09 - sway * r * 0.6, cy + h + r * 0.72);
  }
  g.stroke();
  g.restore();
}

function drawLanterns(ctx: G, W: number, H: number, c: BackdropClock, t: Tone, density: number, speed: number, age: number) {
  const u = Math.min(W, H);
  const bank = H * 0.89;
  const hit = pulse(age, 2.4);
  ctx.drawImage(
    layer(`oldtown|${t.bg.join()}|${t.accent}`, W, H, (g) => {
      const sky = g.createLinearGradient(0, 0, 0, bank);
      sky.addColorStop(0, mixHex(t.bg[1], "#05040c", 0.55));
      sky.addColorStop(0.6, t.bg[1]);
      sky.addColorStop(1, mixHex(t.bg[1], t.bg[0], 0.75));
      g.fillStyle = sky;
      g.fillRect(0, 0, W, H);
      const r = rng(1999);
      g.fillStyle = "#ffffff";
      for (let i = 0; i < 260; i++) {
        g.globalAlpha = 0.1 + r() * 0.45;
        dot(g, r() * W, r() * H * 0.6, (0.4 + r() * 0.8) * (u / 1080));
      }
      g.globalAlpha = 1;
      // Dãy nhà phố cổ: mái ngói cong, cửa sáng đèn
      for (let row = 0; row < 2; row++) {
        const wall = mixHex(t.bg[1], row ? "#080409" : t.bg[0], row ? 0.55 : 0.25);
        let x = -u * 0.1 * r();
        while (x < W) {
          const w = u * (0.17 + r() * 0.13);
          const mid = Math.abs((x + w / 2) / W - 0.5) * 2;
          const h = u * ((row ? 0.075 : 0.12) + r() * 0.05 + 0.05 * mid);
          const y = bank - h;
          g.fillStyle = wall;
          g.fillRect(x, y, w + 1, h);
          const rh = u * (0.035 + r() * 0.015);
          g.beginPath();
          g.moveTo(x - u * 0.018, y + u * 0.004);
          g.quadraticCurveTo(x + w * 0.14, y - rh * 0.35, x + w * 0.2, y - rh);
          g.lineTo(x + w * 0.8, y - rh);
          g.quadraticCurveTo(x + w * 0.86, y - rh * 0.35, x + w + u * 0.018, y + u * 0.004);
          g.closePath();
          g.fillStyle = mixHex(wall, "#000000", 0.35);
          g.fill();
          const n = Math.max(2, Math.floor(w / (u * 0.05)));
          for (let i = 0; i < n; i++) {
            if (r() < 0.25) continue;
            const cw = u * 0.02;
            const cx = x + ((i + 0.5) / n) * w - cw / 2;
            const ch = h * (row ? 0.5 : 0.3);
            const cyy = row ? bank - ch - u * 0.006 : y + h * 0.16;
            glow(g, cx + cw / 2, cyy + ch / 2, u * 0.045, "#ffb65c", 0.22);
            g.fillStyle = mixHex("#ffb65c", "#fff0c8", r() * 0.5);
            g.fillRect(cx, cyy, cw, ch);
            g.fillStyle = "rgba(40,18,8,.65)";
            g.fillRect(cx + cw / 2 - 1, cyy, 2, ch);
          }
          x += w;
        }
      }
      const river = g.createLinearGradient(0, bank, 0, H);
      river.addColorStop(0, mixHex(t.bg[0], "#120812", 0.45));
      river.addColorStop(1, mixHex(t.bg[1], "#000000", 0.4));
      g.fillStyle = river;
      g.fillRect(0, bank, W, H - bank);
    }),
    0,
    0,
  );

  // Bóng đèn lung linh trên sông
  for (let i = 0; i < 30; i++) {
    const x = fract(i * 0.618 + 0.09 * Math.sin(i * 5.1)) * W;
    const col = LANTERN[i % 5];
    for (let k = 0; k < 5; k++) {
      const half = u * (0.005 + (i % 4) * 0.003 + 0.006 * (0.5 + 0.5 * wave(c, 0.2 * speed, i + k * 1.6)));
      ctx.fillStyle = rgba(mixHex(col, "#ffd58a", 0.4), 0.34 * (1 - k / 6));
      ctx.fillRect(x - half + wave(c, 0.13 * speed, i * 2 + k) * u * 0.004, bank + (H - bank) * ((k + 0.15 + 0.8 * fract(i * 0.377)) / 5), half * 2, Math.max(1.5, u * 0.003));
    }
  }

  // Đèn trời bay lên; vừa đổi cảnh thì sáng bừng
  for (const s of stars("sky-lantern", Math.round(20 * density), (r) => ({ x: r(), y: r(), r: r() }))) {
    const p = fract(s.y + cycles(c, (0.018 + s.hz * 0.012) * speed) * c.P);
    const size = u * (0.007 + s.r * 0.012);
    const x = (s.x + 0.025 * wave(c, 0.05 * speed, s.ph)) * W;
    const y = bank - p * bank * 1.05;
    const a = clamp01(p * 7) * clamp01((1 - p) * 4) * (0.55 + 0.4 * s.r);
    glow(ctx, x, y, size * 5, "#ffab4a", a * (0.42 + hit * 0.5));
    ctx.globalAlpha = a;
    const q = ctx.createLinearGradient(0, y - size * 1.3, 0, y + size);
    q.addColorStop(0, "#d9762c");
    q.addColorStop(1, "#ffe9a8");
    ctx.fillStyle = q;
    ctx.beginPath();
    ctx.moveTo(x - size * 0.62, y + size);
    ctx.quadraticCurveTo(x - size * 1.15, y - size * 1.2, x, y - size * 1.3);
    ctx.quadraticCurveTo(x + size * 1.15, y - size * 1.2, x + size * 0.62, y + size);
    ctx.closePath();
    ctx.fill();
    ctx.globalAlpha = 1;
  }

  // Dây đèn lồng: cao ở giữa, thấp dần về hai bên để chừa chỗ cho chữ
  const rope = (x: number, k: number) => H * (0.004 + (0.13 + k * 0.1) * Math.pow(Math.abs(x * 2 - 1), 1.7) + 0.02 * k);
  const count = Math.max(6, Math.round((W / u) * 6));
  for (let k = 1; k >= 0; k--) {
    ctx.strokeStyle = "rgba(20,10,8,.85)";
    ctx.lineWidth = Math.max(1, u * 0.002);
    ctx.beginPath();
    for (let i = 0; i <= 60; i++) ctx.lineTo((i / 60) * W, rope(i / 60, k));
    ctx.stroke();
    for (let i = 0; i < count; i++) {
      const x = (i + (k ? 0.5 : 0.06)) / (count - (k ? 0 : 0.88));
      const far = Math.abs(x * 2 - 1);
      // Dây sau không treo ở giữa, tránh đè lên tên
      if (k && far < 0.45) continue;
      const lit = 0.72 + 0.16 * wave(c, 0.22 * speed, i * 2.3 + k) + hit * 0.4;
      lantern(ctx, x * W, rope(x, k), u * (0.022 + 0.026 * far) * (k ? 0.85 : 1), LANTERN[(i * 2 + k) % 5], (i + k) % 3, 0.07 * wave(c, 0.13 * speed, i * 0.9 + k * 2), Math.min(1.2, lit));
    }
  }
}

/* ---------------- Lễ đường hoa ---------------- */

/** Bông hồng nhìn thẳng: các lớp cánh tròn thu nhỏ và xoay dần vào nhuỵ. */
function rose(g: G, x: number, y: number, r: number, color: string, rot: number) {
  g.save();
  g.translate(x, y);
  g.rotate(rot);
  for (let k = 0; k < 4; k++) {
    const rr = r * (1 - k * 0.24);
    const n = 6 - k;
    for (let i = 0; i < n; i++) {
      const a = (i / n) * TAU + k * 0.55;
      g.beginPath();
      g.arc(Math.cos(a) * rr * 0.48, Math.sin(a) * rr * 0.48, rr * 0.54, 0, TAU);
      g.fillStyle = mixHex(mixHex(color, "#ffffff", 0.34 - k * 0.1), "#7a3038", k * 0.07 + (i % 2) * 0.03);
      g.fill();
      g.strokeStyle = "rgba(110,50,60,.13)";
      g.lineWidth = Math.max(0.5, r * 0.03);
      g.stroke();
    }
  }
  g.restore();
}

function leaf(g: G, x: number, y: number, len: number, rot: number, color: string) {
  g.save();
  g.translate(x, y);
  g.rotate(rot);
  petal(g, len, len * 0.26);
  g.fillStyle = color;
  g.fill();
  g.strokeStyle = "rgba(255,255,255,.2)";
  g.lineWidth = Math.max(0.5, len * 0.02);
  g.beginPath();
  g.moveTo(0, -len * 0.05);
  g.lineTo(0, -len * 0.9);
  g.stroke();
  g.restore();
}

function drawGarden(ctx: G, W: number, H: number, c: BackdropClock, t: Tone, density: number, speed: number, age: number) {
  const u = Math.min(W, H);
  ctx.drawImage(
    layer(`garden-sky|${t.bg.join()}`, W, H, (g) => {
      const q = g.createRadialGradient(W / 2, H * 0.3, 0, W / 2, H * 0.3, Math.hypot(W, H) * 0.62);
      q.addColorStop(0, mixHex(t.bg[0], "#ffffff", t.light ? 0.65 : 0.12));
      q.addColorStop(0.6, t.bg[0]);
      q.addColorStop(1, t.bg[1]);
      g.fillStyle = q;
      g.fillRect(0, 0, W, H);
    }),
    0,
    0,
  );
  // Tia nắng xuyên vòm
  ctx.save();
  ctx.translate(W / 2, -H * 0.25);
  for (let i = 0; i < 9; i++) {
    const a = (i - 4) * 0.17 + 0.03 * wave(c, 0.04 * speed, i * 1.3);
    const al = (t.light ? 0.3 : 0.08) * (0.6 + 0.4 * wave(c, 0.08 * speed, i * 2.2));
    ctx.save();
    ctx.rotate(a);
    const q = ctx.createLinearGradient(0, 0, 0, H * 1.3);
    q.addColorStop(0, `rgba(255,252,240,${al})`);
    q.addColorStop(1, "rgba(255,252,240,0)");
    ctx.fillStyle = q;
    ctx.beginPath();
    ctx.moveTo(-u * 0.01, 0);
    ctx.lineTo(u * 0.01, 0);
    ctx.lineTo(u * 0.075, H * 1.3);
    ctx.lineTo(-u * 0.075, H * 1.3);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }
  ctx.restore();

  // Vòm hoa: lá trước, hoa sau, dày ở hai chân vòm
  const tones = [t.particle, mixHex(t.particle, "#ffffff", 0.55), mixHex(t.accent, "#ffffff", 0.25), "#fff6ee"];
  const arch = layer(`garden-arch|${tones.join()}|${density}`, W, H, (g) => {
    const r = rng(5150);
    const at = (s: number) => {
      // 0–0.22 chân trái, 0.22–0.78 vòm, 0.78–1 chân phải
      if (s < 0.22) return { x: W * 0.025, y: H * (1.02 - (s / 0.22) * 0.5), n: 0 };
      if (s > 0.78) return { x: W * 0.975, y: H * (0.52 + ((s - 0.78) / 0.22) * 0.5), n: Math.PI };
      const a = Math.PI - ((s - 0.22) / 0.56) * Math.PI;
      return { x: W / 2 + Math.cos(a) * W * 0.475, y: H * 0.52 - Math.sin(a) * H * 0.51, n: a };
    };
    const len = (W + H * 2) / u;
    const thick = (s: number) => u * (0.03 + 0.055 * Math.pow(Math.abs(s * 2 - 1), 1.5));
    for (let i = 0; i < 150 * len; i++) {
      const s = r();
      const p = at(s);
      const d = thick(s) * 1.25;
      leaf(g, p.x + gauss(r) * d, p.y + gauss(r) * d, u * (0.03 + r() * 0.035), r() * TAU, mixHex(r() < 0.5 ? "#7d9a72" : "#5d7d5a", t.bg[1], 0.12 + r() * 0.3));
    }
    const n = Math.round(62 * len * Math.min(1.4, density));
    for (let i = 0; i < n; i++) {
      const s = r();
      const p = at(s);
      const d = thick(s) * 0.95;
      // Hoa lớn vẽ sau cùng để nổi lên trên
      const big = i / n;
      rose(g, p.x + gauss(r) * d, p.y + gauss(r) * d, u * (0.01 + 0.027 * big * (0.6 + r() * 0.5)), tones[Math.floor(r() * 4)], r() * TAU);
    }
  });
  ctx.drawImage(arch, 0, 0);

  // Cánh hoa rơi đều, và một đợt tung hoa mỗi khi đổi cảnh
  const flake = (x: number, y: number, r: number, rot: number, flip: number, color: string, a: number) => {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(rot);
    ctx.scale(0.3 + 0.7 * Math.abs(flip), 1);
    ctx.globalAlpha = a;
    petal(ctx, r * 2, r * 0.9);
    ctx.fillStyle = color;
    ctx.fill();
    ctx.restore();
  };
  for (const s of stars("garden-petal", Math.round(30 * density), (r) => ({ x: r(), y: r(), r: r() }))) {
    const p = fract(s.y + cycles(c, (0.03 + s.hz * 0.03) * speed) * c.P);
    flake((s.x + 0.05 * wave(c, 0.08 * speed, s.ph)) * W, (p * 1.12 - 0.06) * H, u * (0.007 + s.r * 0.008), s.ph + TAU * cycles(c, 0.05) * c.P, wave(c, 0.2 * speed, s.ph), tones[Math.floor(s.r * 3)], 0.8);
  }
  if (age >= 0 && age < 6) {
    for (const s of stars("garden-toss", Math.round(70 * density), (r) => ({ x: r(), y: r(), r: r() }))) {
      // Bung lên từ hai chân vòm rồi rơi chậm
      const left = s.x < 0.5;
      const k = age - s.y * 0.5;
      if (k <= 0) continue;
      const out = 1 - Math.exp(-k * 1.6);
      const x = (left ? 0.02 : 0.98) + (left ? 1 : -1) * out * (0.1 + 0.42 * fract(s.x * 7.3));
      const y = 0.95 - out * (0.45 + 0.55 * s.r) + 0.05 * k * k;
      flake(x * W, y * H, u * (0.008 + s.r * 0.009), s.ph + k * (1 + s.hz * 2), Math.sin(k * 4 + s.ph), tones[Math.floor(s.r * 3)], clamp01((6 - age) / 1.5) * 0.9);
    }
  }
}

/** Trả về true nếu đây là một trong bốn nền sân khấu (đã vẽ xong). */
export function drawStageBackdrop(ctx: G, W: number, H: number, c: BackdropClock, kind: LedBackdrop, tone: Tone, density: number, speed: number, age: number): boolean {
  const draw = kind === "lotus" ? drawLotus : kind === "beams" ? drawBeams : kind === "lanterns" ? drawLanterns : kind === "garden" ? drawGarden : null;
  if (!draw) return false;
  ctx.save();
  draw(ctx, W, H, c, tone, Math.min(2, Math.max(0.3, density)), Math.min(2.5, Math.max(0.3, speed)), age);
  ctx.restore();
  return true;
}
