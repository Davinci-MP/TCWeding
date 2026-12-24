/**
 * Bốn nền sân khấu cho LED Stage. Mỗi nền là một hình khối lớn, phẳng, cùng tông với màu nền,
 * chuyển động chậm để chữ luôn là thứ được nhìn thấy trước:
 * - Trăng rằm: vầng trăng lớn nhô lên từ chân màn (lễ gia tiên).
 * - Đèn sân khấu: ba luồng sáng rộng quét chậm (đại nhạc hội).
 * - Đèn lồng: những chiếc đèn lồng lớn đung đưa hai bên (phố đèn lồng).
 * - Hoa giấy: hoa cắt giấy cỡ lớn ở các góc màn (lễ đường hoa).
 * Chuyển động có số vòng nguyên trong một vòng video nên lặp liền mạch.
 * `age` là số giây từ lúc vào cảnh hiện tại: nền "đáp lại" mỗi lần đổi cảnh.
 */
import { cycles, mixHex, rgba, TAU, type BackdropClock, type LedBackdrop, type Tone } from "./ledBackdrops";

type G = CanvasRenderingContext2D;
type Draw = (ctx: G, W: number, H: number, c: BackdropClock, t: Tone, speed: number, age: number) => void;

const wave = (c: BackdropClock, hz: number, ph = 0) => Math.sin(TAU * cycles(c, hz) * c.P + ph);
/** Bật lên trong 0,4 giây lúc đổi cảnh rồi dịu dần. */
const pulse = (age: number, sec: number) => (age >= 0 && age < sec ? Math.min(1, age / 0.4) * Math.pow(1 - age / sec, 2) : 0);

const drawMoon: Draw = (ctx, W, H, c, t, speed, age) => {
  const x = W / 2;
  const R = Math.max(W * 0.36, H * 0.42);
  const y = H * 0.62 + R * 0.55 + wave(c, 0.03 * speed) * H * 0.012;
  // Vòng sáng lan ra mỗi khi đổi cảnh
  for (let i = 0; i < 2; i++) {
    const p = (age - i * 0.7) / 4;
    if (p <= 0 || p >= 1) continue;
    ctx.beginPath();
    ctx.arc(x, y, R * (1 + p * 0.7), 0, TAU);
    ctx.fillStyle = rgba(t.accent, 0.12 * (1 - p));
    ctx.fill();
  }
  ctx.beginPath();
  ctx.arc(x, y, R, 0, TAU);
  ctx.fillStyle = mixHex(t.bg[0], t.accent, 0.17);
  ctx.fill();
};

const drawLights: Draw = (ctx, W, H, c, t, speed, age) => {
  const hit = pulse(age, 1.8);
  const len = H * 1.5;
  [0.18, 0.5, 0.82].forEach((k, i) => {
    ctx.save();
    ctx.translate(W * k, -H * 0.12);
    ctx.rotate(0.3 * wave(c, 0.05 * speed, i * 2.1));
    const q = ctx.createLinearGradient(0, 0, 0, len);
    q.addColorStop(0, rgba(t.accent, 0.42 + hit * 0.35));
    q.addColorStop(1, rgba(t.accent, 0));
    ctx.fillStyle = q;
    ctx.beginPath();
    ctx.moveTo(-H * 0.02, 0);
    ctx.lineTo(H * 0.02, 0);
    ctx.lineTo(H * 0.36, len);
    ctx.lineTo(-H * 0.36, len);
    ctx.fill();
    ctx.restore();
  });
};

/** x theo nửa màn (0 = mép, 1 = giữa), y = chiều dài dây, r = cỡ đèn. */
const LAMPS = [
  { x: 0.13, y: 0.34, r: 0.17 },
  { x: 0.4, y: 0.06, r: 0.1 },
  { x: 0.05, y: 0.82, r: 0.1 },
];

const drawLamps: Draw = (ctx, W, H, c, t, speed, age) => {
  const u = Math.min(W, H) * (H > W ? 0.6 : 1); // màn đứng hẹp: thu nhỏ để không đè lên chữ
  const hit = pulse(age, 2.6);
  for (const s of [0, 1])
    LAMPS.forEach((l, i) => {
      const r = u * l.r;
      const drop = H * (l.y + (s ? 0.07 * (i % 2 ? -0.5 : 1) : 0));
      ctx.save();
      ctx.translate(s ? W - (W / 2) * l.x : (W / 2) * l.x, 0);
      ctx.rotate(0.022 * wave(c, 0.07 * speed, i * 1.9 + s));
      const lit = Math.min(1, 0.36 + 0.05 * wave(c, 0.06 * speed, i + s * 2) + hit * 0.5);
      const color = mixHex(t.bg[0], t.accent, lit);
      const dark = mixHex(t.bg[0], "#000000", 0.35);
      ctx.fillStyle = dark;
      ctx.fillRect(-u * 0.0015, -H * 0.1, u * 0.003, drop + H * 0.1);
      const cy = drop + r * 0.86;
      ctx.fillRect(-r * 0.36, cy - r * 0.92, r * 0.72, r * 0.14);
      ctx.fillRect(-r * 0.36, cy + r * 0.78, r * 0.72, r * 0.14);
      ctx.fillRect(-r * 0.03, cy + r * 0.9, r * 0.06, r * 0.6);
      ctx.beginPath();
      ctx.ellipse(0, cy, r, r * 0.8, 0, 0, TAU);
      ctx.fillStyle = color;
      ctx.fill();
      // Nan đèn
      ctx.strokeStyle = rgba(dark, 0.35);
      ctx.lineWidth = Math.max(1, u * 0.002);
      for (const k of [0.36, 0.72]) {
        ctx.beginPath();
        ctx.ellipse(0, cy, r * k, r * 0.8, 0, 0, TAU);
        ctx.stroke();
      }
      ctx.restore();
    });
};

const BLOOMS = [
  { x: 0.02, y: 0.95, r: 0.36, k: 0.3, n: 6 },
  { x: 0.99, y: 0.05, r: 0.33, k: 0.3, n: 6 },
  { x: 0.2, y: 1.05, r: 0.21, k: 0.6, n: 5 },
  { x: 0.83, y: -0.06, r: 0.19, k: 0.6, n: 5 },
  { x: 0.0, y: 0.52, r: 0.13, k: 0.8, n: 5 },
  { x: 1.0, y: 0.5, r: 0.13, k: 0.8, n: 5 },
];

const drawPaperFlowers: Draw = (ctx, W, H, c, t, speed, age) => {
  const u = Math.min(W, H) * (H > W ? 0.6 : 1); // màn đứng hẹp: thu nhỏ để không đè lên chữ
  const hit = pulse(age, 3);
  BLOOMS.forEach((b, i) => {
    const r = u * b.r * (1 + hit * 0.1);
    ctx.save();
    ctx.translate(W * b.x, H * b.y);
    ctx.rotate(i + 0.12 * wave(c, 0.03 * speed, i * 1.3) + hit * 0.12);
    ctx.fillStyle = mixHex(t.bg[0], t.accent, b.k);
    for (let j = 0; j < b.n; j++) {
      ctx.rotate(TAU / b.n);
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.bezierCurveTo(-r * 0.62, -r * 0.35, -r * 0.5, -r * 1.05, 0, -r);
      ctx.bezierCurveTo(r * 0.5, -r * 1.05, r * 0.62, -r * 0.35, 0, 0);
      ctx.fill();
    }
    ctx.beginPath();
    ctx.arc(0, 0, r * 0.17, 0, TAU);
    ctx.fillStyle = t.bg[0];
    ctx.fill();
    ctx.restore();
  });
};

const STAGE: Partial<Record<LedBackdrop, Draw>> = { lotus: drawMoon, beams: drawLights, lanterns: drawLamps, garden: drawPaperFlowers };

/** Trả về true nếu đây là một trong bốn nền sân khấu (đã vẽ xong). */
export function drawStageBackdrop(ctx: G, W: number, H: number, c: BackdropClock, kind: LedBackdrop, tone: Tone, _density: number, speed: number, age: number): boolean {
  const draw = STAGE[kind];
  if (!draw) return false;
  ctx.save();
  ctx.fillStyle = tone.bg[0];
  ctx.fillRect(0, 0, W, H);
  draw(ctx, W, H, c, tone, Math.min(2.5, Math.max(0.3, speed)), age);
  ctx.restore();
  return true;
}
