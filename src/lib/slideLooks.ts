/**
 * Phong cách màu cho slideshow: bảng màu + cặp font + cách chỉnh màu ảnh kiểu phim.
 * Chọn lọc theo xu hướng màu cưới hiện nay (xanh xô thơm, ô liu, đất nung dịu, hồng phấn làm nền;
 * tông đá quý đi với vàng cổ; đen trắng điện ảnh) thay vì lấy thẳng màu thiệp, vốn có nhiều cặp chọi nhau.
 * Font đều có trong danh sách hỗ trợ tiếng Việt (src/lib/fonts.ts).
 */

export type SlideLook = {
  id: string;
  name: string;
  bg: string;
  text: string;
  /** Màu nhấn: đường kẻ, chữ "&", tên trên nền sáng. Đã chọn đủ tương phản với bg. */
  accent: string;
  heading: string;
  script: string;
  light: boolean;
  /** Bộ lọc màu ảnh (CSS filter, canvas cũng dùng được). */
  grade: string;
  /** Độ hạt phim 0 – 1. */
  grain: number;
  /** Màu vệt sáng lúc chuyển cảnh (không có = không dùng). */
  leak?: string;
  /** Bảng màu riêng của dòng Signature: không dùng khi tự chọn phong cách theo màu thiệp. */
  signature?: boolean;
};

const serif = (n: string) => `'${n}', serif`;
const sans = (n: string) => `'${n}', sans-serif`;
const cursive = (n: string) => `'${n}', cursive`;

export const SLIDE_LOOKS: SlideLook[] = [
  { id: "nga-co-dien", name: "Ngà cổ điển", bg: "#f3ece1", text: "#3b3027", accent: "#9c7a45", heading: serif("Cormorant Garamond"), script: cursive("Great Vibes"), light: true, grade: "sepia(.12) saturate(.9) contrast(1.03)", grain: 0.45, leak: "rgba(255,214,160,.55)" },
  { id: "ruou-vang", name: "Rượu vang", bg: "#3a1118", text: "#f1e4cf", accent: "#c9a26b", heading: serif("Playfair Display"), script: cursive("Allura"), light: false, grade: "saturate(.92) contrast(1.06)", grain: 0.5, leak: "rgba(255,170,120,.5)" },
  { id: "xanh-xo-thom", name: "Xanh xô thơm", bg: "#e8ebe2", text: "#323e2e", accent: "#6f8160", heading: serif("Cormorant Garamond"), script: cursive("Ephesis"), light: true, grade: "saturate(.84) sepia(.08) contrast(1.02)", grain: 0.4 },
  { id: "dat-nung-diu", name: "Đất nung dịu", bg: "#f0e2d6", text: "#4d2b20", accent: "#a5654a", heading: serif("Lora"), script: cursive("Alex Brush"), light: true, grade: "sepia(.18) saturate(.95) contrast(1.03)", grain: 0.45, leak: "rgba(255,190,140,.5)" },
  { id: "hong-phan", name: "Hồng phấn", bg: "#f4e8e5", text: "#5a3333", accent: "#a8706b", heading: serif("Cormorant Garamond"), script: cursive("Allura"), light: true, grade: "saturate(.9) brightness(1.03) contrast(1.02)", grain: 0.35, leak: "rgba(255,200,200,.45)" },
  { id: "den-trang", name: "Đen trắng điện ảnh", bg: "#0e0e0e", text: "#f1eee7", accent: "#bdb6a8", heading: serif("Noto Serif Display"), script: cursive("Great Vibes"), light: false, grade: "grayscale(1) contrast(1.12) brightness(1.02)", grain: 0.8 },
  { id: "ngoc-luc-bao", name: "Ngọc lục bảo", bg: "#0d372f", text: "#ede4cc", accent: "#c8a96a", heading: serif("Prata"), script: cursive("Great Vibes"), light: false, grade: "saturate(.9) contrast(1.05)", grain: 0.45 },
  { id: "dem-navy", name: "Đêm navy", bg: "#111a2e", text: "#ece7db", accent: "#c9a55e", heading: serif("Playfair Display"), script: cursive("Imperial Script"), light: false, grade: "saturate(.85) contrast(1.06) brightness(.98)", grain: 0.45 },
  { id: "den-vang-co", name: "Đen & vàng cổ", bg: "#121110", text: "#ece0c2", accent: "#b8955a", heading: serif("Noto Serif Display"), script: cursive("Alex Brush"), light: false, grade: "sepia(.2) saturate(.85) contrast(1.08)", grain: 0.55, leak: "rgba(255,200,130,.45)" },
  { id: "xanh-phan", name: "Xanh phấn", bg: "#e7ecf1", text: "#26344a", accent: "#64809f", heading: serif("EB Garamond"), script: cursive("Allura"), light: true, grade: "saturate(.86) contrast(1.02)", grain: 0.35 },
  { id: "tim-khoi", name: "Tím khói", bg: "#ece7ef", text: "#41374d", accent: "#86769a", heading: serif("Cormorant Garamond"), script: cursive("Ephesis"), light: true, grade: "saturate(.88) contrast(1.02)", grain: 0.35 },
  { id: "o-liu-kem", name: "Ô liu & kem", bg: "#2b3123", text: "#ece6d2", accent: "#b9a56e", heading: serif("Lora"), script: cursive("Great Vibes"), light: false, grade: "sepia(.12) saturate(.88) contrast(1.04)", grain: 0.5 },
  { id: "son-mai", name: "Song Hỷ sơn mài", bg: "#6e1414", text: "#f3dca0", accent: "#d9b45a", heading: serif("Playfair Display"), script: cursive("Great Vibes"), light: false, grade: "saturate(.95) contrast(1.05)", grain: 0.4, leak: "rgba(255,190,110,.5)" },
  { id: "hoang-hon-phim", name: "Hoàng hôn phim", bg: "#281b16", text: "#f4e6d6", accent: "#d9a07a", heading: serif("Lora"), script: cursive("Alex Brush"), light: false, grade: "sepia(.25) saturate(1.02) contrast(1.05)", grain: 0.6, leak: "rgba(255,160,100,.55)" },
  // Signature: màu phẳng, chữ in, không dùng vàng ánh kim
  { id: "giay-trang", name: "Giấy trắng", bg: "#f4f4f2", text: "#17181a", accent: "#b3261e", heading: serif("Noto Serif Display"), script: cursive("Allura"), light: true, grade: "contrast(1.03)", grain: 0, signature: true },
  { id: "den-phim", name: "Đen phim", bg: "#161514", text: "#f3f1ec", accent: "#e0a458", heading: sans("Bricolage Grotesque"), script: cursive("Allura"), light: false, grade: "saturate(.94) contrast(1.05)", grain: 0, signature: true },
  { id: "xanh-coban", name: "Xanh côban", bg: "#20389c", text: "#ffffff", accent: "#ffc94d", heading: sans("Bricolage Grotesque"), script: cursive("Allura"), light: false, grade: "contrast(1.03)", grain: 0, signature: true },
  { id: "xanh-reu", name: "Xanh rêu", bg: "#1f3d33", text: "#f2f4ee", accent: "#e8b7a0", heading: serif("Prata"), script: cursive("Allura"), light: false, grade: "saturate(.94) contrast(1.03)", grain: 0, signature: true },
  { id: "xam-troi", name: "Xám trời", bg: "#d5dde3", text: "#18242e", accent: "#1f5673", heading: serif("Fraunces"), script: cursive("Allura"), light: true, grade: "saturate(.95) contrast(1.02)", grain: 0, signature: true },
  { id: "hong-dao", name: "Hồng đào", bg: "#efc6bb", text: "#431a1a", accent: "#9a2b2b", heading: serif("Fraunces"), script: cursive("Allura"), light: true, grade: "contrast(1.02)", grain: 0, signature: true },
  { id: "do-man", name: "Đỏ mận", bg: "#5c1626", text: "#fbeee6", accent: "#f0b8a8", heading: serif("Noto Serif Display"), script: cursive("Allura"), light: false, grade: "contrast(1.03)", grain: 0, signature: true },
  { id: "vang-nghe", name: "Vàng nghệ", bg: "#e9b44c", text: "#2a1c0b", accent: "#8f2413", heading: sans("Bricolage Grotesque"), script: cursive("Allura"), light: true, grade: "contrast(1.03)", grain: 0, signature: true },
  { id: "ap-phich", name: "Áp phích", bg: "#101418", text: "#ffffff", accent: "#ff6b4a", heading: sans("Oswald"), script: cursive("Allura"), light: false, grade: "saturate(.92) contrast(1.08)", grain: 0, signature: true },
];

export const getSlideLook = (id: string) => SLIDE_LOOKS.find((l) => l.id === id) ?? SLIDE_LOOKS[0];

function rgb(hex: string) {
  const n = parseInt(hex.replace("#", "").slice(0, 6), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

function hsl(hex: string) {
  const [r, g, b] = rgb(hex).map((v) => v / 255);
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  const l = (max + min) / 2;
  const d = max - min;
  const sat = d === 0 ? 0 : d / (1 - Math.abs(2 * l - 1));
  let h = 0;
  if (d) h = max === r ? ((g - b) / d) % 6 : max === g ? (b - r) / d + 2 : (r - g) / d + 4;
  return { h: (h * 60 + 360) % 360, s: sat, l };
}

/**
 * Phong cách hợp với một mẫu thiệp: cùng họ sáng/tối với nền đầu thiệp, sắc độ gần màu chủ đạo nhất.
 * Màu chủ đạo gần như xám thì dùng phong cách trung tính.
 */
export function nearestLook(heroBg: string, primary: string) {
  const dark = hsl(heroBg).l < 0.5;
  const pool = SLIDE_LOOKS.filter((x) => !x.signature && x.light === !dark);
  const p = hsl(primary);
  const bgHsl = hsl(heroBg);
  // Nền đầu thiệp đậm màu (đỏ, xanh…) thì lấy sắc độ của nền; nền gần trắng/đen thì lấy của màu chủ đạo
  const tone = dark && bgHsl.s > 0.25 && bgHsl.l > 0.08 ? bgHsl : p;
  if (tone.s < 0.12) return getSlideLook(dark ? (p.l > 0.5 ? "den-vang-co" : "den-trang") : "nga-co-dien");
  let best = pool[0];
  let bestD = Infinity;
  for (const x of pool) {
    const a = hsl(dark ? x.bg : x.accent);
    const dh = Math.min(Math.abs(a.h - tone.h), 360 - Math.abs(a.h - tone.h)) / 180;
    const d = dh + Math.abs(a.s - tone.s) * 0.25 + (a.s < 0.12 ? 0.35 : 0);
    if (d < bestD) {
      bestD = d;
      best = x;
    }
  }
  return best;
}
