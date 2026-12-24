/**
 * Cảnh động cho Màn hình LED đám cưới. Mọi thứ là hàm của thời gian t, nên bản xem trước
 * và video tải về giống hệt nhau. Mọi chuyển động lặp đúng số vòng nguyên trong một vòng video,
 * nên khi máy chiếu phát lặp lại không có chỗ giật.
 */
import { initials } from "@/lib/invitation";
import { lunarText } from "@/lib/lunar";
import { drawStageBackdrop } from "./ledStageBackdrops";
import { drawBackdrop, LED_BACKDROPS, type LedBackdrop, type Tone } from "./ledBackdrops";
import { clamp01, easeOut, fitFont, formatViDate } from "@/lib/videoRecorder";

export type LedData = {
  eyebrow: string;
  groom: string;
  bride: string;
  date: string; // yyyy-mm-dd
  time: string;
  venue: string;
  message: string;
  /** Dòng âm lịch tự ghi; để trống thì tự tính theo ngày cưới. */
  lunar: string;
  groomFather: string;
  groomMother: string;
  brideFather: string;
  brideMother: string;
};

export { LED_BACKDROPS, type LedBackdrop };

/* ---------------- Bảng màu ---------------- */

export type LedThemeId =
  | "ruou-vang"
  | "song-hy"
  | "champagne"
  | "ngoc-luc-bao"
  | "dem-sao"
  | "art-deco"
  | "hoa-hong"
  | "xanh-sage"
  | "lavender"
  | "hoang-hon"
  | "bien-xanh"
  | "o-liu"
  | "dat-nung"
  | "bac"
  | "man-chin"
  | "reu-dam"
  | "den-san-khau"
  | "do-gach"
  | "hong-nhat";

export type LedEffect = "dust" | "stars" | "petals" | "leaves" | "bokeh" | "hearts" | "confetti" | "none";

type Theme = {
  name: string;
  note: string;
  bg: [string, string];
  text: string;
  /** Màu tên đôi (mặc định = text). */
  name2?: string;
  accent: string;
  metallic: boolean;
  light: boolean;
  effect: LedEffect;
  /** Màu hạt hiệu ứng (cánh hoa, lá…). */
  particle: string;
  motif?: "hy" | "deco";
};

/*
 * Bảng màu chọn theo xu hướng màu cưới hiện nay: tông đá quý trầm đi với vàng cổ (không dùng vàng chói),
 * xanh xô thơm, ô liu, đất nung và hồng phấn đã giảm độ rực để trông như giấy in, vải lụa trên màn LED.
 */
export const LED_THEMES: Record<LedThemeId, Theme> = {
  "ruou-vang": { name: "Rượu vang", note: "Đỏ rượu trầm, nhũ vàng cổ", bg: ["#4d1521", "#110407"], text: "#f2e3c6", accent: "#c9a66b", metallic: true, light: false, effect: "dust", particle: "#f0cf94" },
  "song-hy": { name: "Song Hỷ", note: "Đỏ sơn mài, chữ Hỷ", bg: ["#8f1c1a", "#360606"], text: "#f4dca4", accent: "#d9b462", metallic: true, light: false, effect: "dust", particle: "#f5d394", motif: "hy" },
  champagne: { name: "Champagne", note: "Ngà ấm, nhũ vàng", bg: ["#faf5ec", "#e6d7bd"], text: "#4e3f2b", name2: "#8a6631", accent: "#a8854a", metallic: true, light: true, effect: "bokeh", particle: "#d2b47c" },
  "ngoc-luc-bao": { name: "Ngọc lục bảo", note: "Xanh ngọc sâu, viền vàng", bg: ["#0f4a3c", "#02100c"], text: "#f0e4c6", accent: "#c9a86a", metallic: true, light: false, effect: "dust", particle: "#efd29a" },
  "dem-sao": { name: "Đêm sao", note: "Xanh đêm, sao vàng nhạt", bg: ["#17264b", "#04070f"], text: "#f0eee8", accent: "#d6c08e", metallic: false, light: false, effect: "stars", particle: "#fff6dc" },
  "art-deco": { name: "Art Deco", note: "Đen huyền, tia vàng", bg: ["#1d1b18", "#050505"], text: "#ecdcb0", accent: "#c4a05a", metallic: true, light: false, effect: "confetti", particle: "#ddbd78", motif: "deco" },
  "hoa-hong": { name: "Hồng phấn", note: "Hồng đất dịu, cánh hoa", bg: ["#f8ede8", "#e5c6bd"], text: "#62302c", accent: "#a5675f", metallic: false, light: true, effect: "petals", particle: "#d9959b" },
  "xanh-sage": { name: "Xanh xô thơm", note: "Xanh lá dịu, lá bay", bg: ["#f0f2ea", "#c8d3bf"], text: "#2f3f2b", accent: "#6d8562", metallic: false, light: true, effect: "leaves", particle: "#8ea57f" },
  lavender: { name: "Oải hương", note: "Tím khói, mơ màng", bg: ["#f2eff6", "#d2c8e0"], text: "#3e3354", accent: "#7d6ba2", metallic: false, light: true, effect: "petals", particle: "#ad9bcf" },
  "hoang-hon": { name: "Hoàng hôn", note: "Cam đất chuyển tím mận", bg: ["#b8785e", "#2c1828"], text: "#fbefe3", accent: "#efcfa6", metallic: false, light: false, effect: "bokeh", particle: "#ffdcb8" },
  "bien-xanh": { name: "Biển xanh", note: "Xanh biển sâu, trắng ngà", bg: ["#1f4e77", "#071524"], text: "#f2f4f6", accent: "#c4d6e6", metallic: false, light: false, effect: "bokeh", particle: "#dcebf7" },
  "o-liu": { name: "Ô liu & kem", note: "Xanh ô liu, nhũ vàng nhạt", bg: ["#3e4632", "#12150e"], text: "#efe8d2", accent: "#c3ad74", metallic: true, light: false, effect: "leaves", particle: "#cdbb84" },
  bac: { name: "Bạc đêm", note: "Đen huyền, nhũ bạc", bg: ["#1c1d22", "#050507"], text: "#f2f3f6", accent: "#c9cdd6", metallic: true, light: false, effect: "stars", particle: "#ffffff" },
  "dat-nung": { name: "Đất nung", note: "Cam đất dịu, kem sữa", bg: ["#f5e8dd", "#e0c1aa"], text: "#57301f", name2: "#95503a", accent: "#a5644a", metallic: false, light: true, effect: "petals", particle: "#d39c80" },
  // Bảng màu phẳng của LED Stage
  "man-chin": { name: "Mận chín", note: "Đỏ mận phẳng, chữ kem", bg: ["#4e1226", "#4e1226"], text: "#fbeee4", accent: "#f0b6a4", metallic: false, light: false, effect: "none", particle: "#f0b6a4" },
  "reu-dam": { name: "Rêu đậm", note: "Xanh rêu phẳng, chữ ngà", bg: ["#1d3b31", "#1d3b31"], text: "#f5f2e8", accent: "#e9c9a4", metallic: false, light: false, effect: "none", particle: "#e9c9a4" },
  "den-san-khau": { name: "Đen sân khấu", note: "Đen phẳng, ánh cam", bg: ["#121113", "#121113"], text: "#ffffff", accent: "#ff7d4d", metallic: false, light: false, effect: "none", particle: "#ff7d4d" },
  "do-gach": { name: "Đỏ gạch", note: "Đỏ gạch phẳng, vàng nghệ", bg: ["#7d2318", "#7d2318"], text: "#fff2df", accent: "#f5a742", metallic: false, light: false, effect: "none", particle: "#f5a742" },
  "hong-nhat": { name: "Hồng nhạt", note: "Hồng phẳng, chữ mận", bg: ["#f6dcd4", "#f6dcd4"], text: "#4b1a20", accent: "#c4505b", metallic: false, light: true, effect: "none", particle: "#c4505b" },
};

export const LED_EFFECTS: Record<LedEffect, string> = {
  dust: "Bụi vàng bay",
  stars: "Sao lấp lánh",
  petals: "Cánh hoa rơi",
  leaves: "Lá bay",
  bokeh: "Đốm sáng mờ",
  hearts: "Trái tim",
  confetti: "Kim tuyến",
  none: "Không",
};

/* ---------------- Bố cục, chữ, khung ---------------- */

export type LedLayout = "classic" | "monogram" | "split" | "photo" | "arch" | "album" | "collage";
export const LED_LAYOUTS: Record<LedLayout, { name: string; note: string }> = {
  classic: { name: "Cổ điển", note: "Tên lớn ở giữa" },
  monogram: { name: "Chữ lồng", note: "Vòng chữ cái đầu tên" },
  arch: { name: "Khung vòm", note: "Ảnh trong khung vòm" },
  split: { name: "Ảnh & tên", note: "Ảnh một bên, chữ một bên" },
  photo: { name: "Ảnh nền", note: "Ảnh cưới phủ kín màn" },
  album: { name: "Trình chiếu ảnh", note: "Ảnh lớn chuyển dần, tên ở dưới" },
  collage: { name: "Ghép ảnh", note: "Ba khung ảnh polaroid" },
};

/** Bố cục có dùng ảnh cưới. */
export const PHOTO_LAYOUTS: LedLayout[] = ["arch", "split", "photo", "album", "collage"];

export type LedFontId = "cormorant" | "playfair" | "great-vibes" | "allura" | "dancing" | "charm" | "alex-brush" | "noto-display" | "prata" | "fraunces" | "bricolage";
export const LED_FONTS: Record<LedFontId, { name: string; family: string; css: (s: number) => string; scale: number }> = {
  cormorant: { name: "Cormorant", family: "Cormorant Garamond", css: (s) => `italic 500 ${s}px "Cormorant Garamond", Georgia, serif`, scale: 1 },
  playfair: { name: "Playfair", family: "Playfair Display", css: (s) => `italic 400 ${s}px "Playfair Display", Georgia, serif`, scale: 0.86 },
  "great-vibes": { name: "Great Vibes", family: "Great Vibes", css: (s) => `400 ${s}px "Great Vibes", cursive`, scale: 1.08 },
  allura: { name: "Allura", family: "Allura", css: (s) => `400 ${s}px "Allura", cursive`, scale: 1.12 },
  "alex-brush": { name: "Alex Brush", family: "Alex Brush", css: (s) => `400 ${s}px "Alex Brush", cursive`, scale: 1.05 },
  dancing: { name: "Dancing Script", family: "Dancing Script", css: (s) => `600 ${s}px "Dancing Script", cursive`, scale: 0.9 },
  charm: { name: "Charm", family: "Charm", css: (s) => `700 ${s}px "Charm", cursive`, scale: 0.88 },
  "noto-display": { name: "Noto Display", family: "Noto Serif Display", css: (s) => `400 ${s}px "Noto Serif Display", Georgia, serif`, scale: 0.95 },
  prata: { name: "Prata", family: "Prata", css: (s) => `400 ${s}px "Prata", Georgia, serif`, scale: 0.86 },
  fraunces: { name: "Fraunces", family: "Fraunces", css: (s) => `500 ${s}px "Fraunces", Georgia, serif`, scale: 0.92 },
  bricolage: { name: "Bricolage", family: "Bricolage Grotesque", css: (s) => `600 ${s}px "Bricolage Grotesque", system-ui, sans-serif`, scale: 0.94 },
};

export type LedSubFont = "sans" | "serif";
export type LedFrame = "none" | "line" | "deco" | "floral";
export const LED_FRAMES: Record<LedFrame, string> = { none: "Không viền", line: "Viền kép mảnh", deco: "Góc Art Deco", floral: "Dây hoa ở góc" };

export type LedIntro = "rise" | "write" | "glow" | "none";
export const LED_INTROS: Record<LedIntro, string> = { rise: "Hiện dần", write: "Nét viết", glow: "Sáng dần", none: "Luôn hiện" };

export type LedOptions = {
  theme: LedThemeId;
  layout: LedLayout;
  nameFont: LedFontId;
  subFont: LedSubFont;
  effect: LedEffect | "auto";
  density: number; // 0.4 – 2
  textScale: number; // 0.8 – 1.25
  intro: LedIntro;
  frame: LedFrame;
  custom: { on: boolean; bg: string; bg2: string; text: string; accent: string };
  photoY: number; // 0 – 1, vị trí cắt ảnh theo chiều dọc
  photoDim: number; // 0.2 – 0.8, độ tối lớp phủ khi dùng ảnh nền
  /** Nền có chất liệu (sao rơi, ngân hà, lụa…) hoặc màu trơn. */
  backdrop: LedBackdrop;
  /** Tốc độ chuyển động của nền, 0.4 – 2. */
  speed: number;
  /** Tĩnh: mọi thông tin cùng lúc. Chuyển cảnh: tên đôi, ngày cưới, gia đình, lời nhắn lần lượt hiện ra. */
  mode: LedMode;
  /** Thời lượng mỗi cảnh (giây) khi chuyển cảnh. */
  sceneSec: number;
  show: { date: boolean; family: boolean; message: boolean };
  /** Ngày cưới một dòng, hoặc dạng lịch: THÁNG 12 · 20 · NĂM 2026. */
  dateStyle: "line" | "calendar";
  lunarOn: boolean;
  /** Sân khấu: cảnh đang chiếu (0–5), chiếu tự động lần lượt hay chọn tay từ tab điều khiển. */
  stageScene?: number;
  /** Kịch bản 6 cảnh đang dùng. */
  stageSet?: StageSetId;
  stageAuto?: boolean;
  /** Thời điểm (cùng mốc với t) bắt đầu cảnh hiện tại, để chữ hiện lại từ đầu khi đổi cảnh. */
  stageSince?: number;
  /** Vùng an toàn: lề (tỉ lệ 0 – 0.15 mỗi cạnh) chữ và ảnh không vượt qua, cho màn LED bị che / cắt mép. */
  safe?: number;
};

/** Tĩnh: mọi thông tin cùng lúc. Chuyển cảnh: lần lượt tự động. Sân khấu: 6 cảnh, điều khiển từ tab riêng. */
export type LedMode = "static" | "scenes" | "stage";

type Block = "mono" | "eyebrow" | "names" | "date" | "lunar" | "time" | "venue" | "family" | "bigMessage" | "message" | "namesSmall" | "stageTitle" | "stageMsg" | "stageSub";

export type StageScene = {
  id: string;
  name: string;
  note: string;
  blocks: Block[];
  /** Dòng chữ nhỏ mở đầu cảnh. */
  title?: string;
  /** Câu chính của cảnh. */
  msg?: string;
  /** Câu phụ in nghiêng dưới câu chính. */
  sub?: string;
  /** Câu chính cỡ lớn (câu ngắn, đọc được từ cuối sảnh). */
  big?: boolean;
};

export type StageSetId = "tiec-cuoi" | "gia-tien" | "dai-nhac-hoi" | "pho-den-long" | "le-duong-hoa";

/** Kịch bản sân khấu: mỗi bộ 6 cảnh theo trình tự của một kiểu lễ. Bộ đầu là bộ gốc, bản lưu cũ dùng bộ này. */
export const STAGE_SETS: Record<StageSetId, { name: string; note: string; scenes: StageScene[] }> = {
  "tiec-cuoi": {
    name: "Tiệc cưới",
    note: "Đón khách, nghi lễ, nâng ly",
    scenes: [
      { id: "chao-don", name: "Chào đón", note: "Tên đôi, lời chào khi khách vào", blocks: ["mono", "eyebrow", "names"] },
      { id: "lich-le", name: "Lịch lễ", note: "Ngày, âm lịch, giờ, nơi tổ chức", blocks: ["date", "lunar", "time", "venue"] },
      { id: "gia-dinh", name: "Hai gia đình", note: "Bố mẹ hai bên", blocks: ["family"] },
      { id: "nghi-le", name: "Nghi lễ", note: "Mời khách ổn định chỗ ngồi", blocks: ["stageMsg", "namesSmall"], msg: "Xin mời quý khách an toạ, nghi lễ thành hôn sắp bắt đầu" },
      { id: "nang-ly", name: "Nâng ly", note: "Mời khách cùng chúc mừng", blocks: ["stageMsg", "namesSmall"], msg: "Mời quý khách cùng nâng ly chúc mừng hạnh phúc" },
      { id: "cam-on", name: "Cảm ơn", note: "Lời nhắn khi tiễn khách", blocks: ["bigMessage", "namesSmall"] },
    ],
  },
  "gia-tien": {
    name: "Lễ gia tiên",
    note: "Hai họ, dâng hương, trao nữ trang",
    scenes: [
      { id: "ra-mat", name: "Ra mắt", note: "Tên đôi khi hai họ vào chỗ", blocks: ["eyebrow", "names"] },
      { id: "hai-ho", name: "Hai họ", note: "Giới thiệu bố mẹ hai bên", blocks: ["stageTitle", "family"], title: "Trân trọng giới thiệu" },
      { id: "ngay-lanh", name: "Ngày lành", note: "Ngày dương lịch và âm lịch", blocks: ["stageTitle", "date", "lunar"], title: "Ngày lành tháng tốt" },
      { id: "dang-huong", name: "Dâng hương", note: "Đôi trẻ thắp hương trước bàn thờ", blocks: ["stageTitle", "stageMsg", "stageSub"], title: "Lễ gia tiên", msg: "Kính cáo tổ tiên", sub: "Hai con xin nên duyên vợ chồng", big: true },
      { id: "nu-trang", name: "Trao nữ trang", note: "Hai họ trao quà và nữ trang", blocks: ["stageTitle", "stageMsg", "namesSmall"], title: "Lễ trao nữ trang", msg: "Hai họ trao quà cho cô dâu và chú rể" },
      { id: "cam-ta", name: "Cảm tạ", note: "Hai họ cảm ơn quan khách", blocks: ["stageTitle", "bigMessage", "namesSmall"], title: "Hai họ cảm tạ" },
    ],
  },
  "dai-nhac-hoi": {
    name: "Đại nhạc hội",
    note: "Check-in, khiêu vũ, lên nhạc",
    scenes: [
      { id: "check-in", name: "Check-in", note: "Tên đôi, giờ và nơi tổ chức", blocks: ["eyebrow", "names", "time", "venue"] },
      { id: "nhan-vat-chinh", name: "Nhân vật chính", note: "Cô dâu chú rể bước ra sân khấu", blocks: ["stageTitle", "names"], title: "Xin một tràng pháo tay cho" },
      { id: "dieu-nhay", name: "Điệu nhảy đầu", note: "Điệu nhảy mở màn của hai bạn", blocks: ["stageTitle", "stageMsg", "namesSmall"], title: "Mời cô dâu và chú rể", msg: "Điệu nhảy đầu tiên", big: true },
      { id: "cat-banh", name: "Cắt bánh", note: "Cắt bánh, rót tháp rượu", blocks: ["stageTitle", "stageMsg", "namesSmall"], title: "Mời quý khách cùng chứng kiến", msg: "Cắt bánh, rót rượu", big: true },
      { id: "len-nhac", name: "Lên nhạc", note: "Mời mọi người ra sàn nhảy", blocks: ["stageMsg", "namesSmall"], msg: "Mời cả nhà ra sàn nhảy", big: true },
      { id: "ha-man", name: "Hạ màn", note: "Lời nhắn cuối đêm", blocks: ["bigMessage", "namesSmall"] },
    ],
  },
  "pho-den-long": {
    name: "Phố đèn lồng",
    note: "Kể chuyện, gửi điều ước",
    scenes: [
      { id: "len-den", name: "Lên đèn", note: "Tên đôi khi phố lên đèn", blocks: ["eyebrow", "names"] },
      { id: "hen-uoc", name: "Hẹn ước", note: "Ngày, giờ, nơi tổ chức", blocks: ["stageTitle", "date", "lunar", "time", "venue"], title: "Hẹn nhau ngày" },
      { id: "chuyen-minh", name: "Chuyện mình", note: "Mở đầu phần kể chuyện tình yêu", blocks: ["stageTitle", "stageMsg", "namesSmall"], title: "Chuyện chúng mình", msg: "Hai con đường, từ nay về chung một mái nhà" },
      { id: "hai-ben", name: "Hai bên gia đình", note: "Bố mẹ hai bên", blocks: ["stageTitle", "family"], title: "Hai bên gia đình" },
      { id: "tha-den", name: "Thả đèn", note: "Khách gửi lời chúc, điều ước", blocks: ["stageTitle", "stageMsg", "stageSub"], title: "Gửi một điều ước", msg: "Mời quý khách gửi lời chúc", sub: "Viết đôi dòng cho cô dâu và chú rể", big: true },
      { id: "tien-khach", name: "Tiễn khách", note: "Lời nhắn khi tiễn khách", blocks: ["bigMessage", "namesSmall"] },
    ],
  },
  "le-duong-hoa": {
    name: "Lễ đường hoa",
    note: "Lời thề, trao nhẫn, tung hoa",
    scenes: [
      { id: "vao-le", name: "Vào lễ đường", note: "Tên đôi và ngày cưới", blocks: ["eyebrow", "names", "date"] },
      { id: "loi-the", name: "Lời thề", note: "Hai bạn đọc lời thề", blocks: ["stageTitle", "stageMsg", "namesSmall"], title: "Lời thề nguyện", msg: "Dù mưa hay nắng, mình vẫn nắm tay nhau" },
      { id: "trao-nhan", name: "Trao nhẫn", note: "Khoảnh khắc trao nhẫn", blocks: ["stageTitle", "stageMsg", "namesSmall"], title: "Lễ trao nhẫn", msg: "Cô dâu và chú rể trao nhẫn", big: true },
      { id: "nen-duyen", name: "Nên duyên", note: "Tuyên bố vợ chồng", blocks: ["stageTitle", "names"], title: "Chính thức là vợ chồng" },
      { id: "tung-hoa", name: "Tung hoa", note: "Mời khách lên bắt hoa cưới", blocks: ["stageTitle", "stageMsg", "namesSmall"], title: "Tung hoa cưới", msg: "Mời các bạn độc thân lên phía trước", big: true },
      { id: "cam-on", name: "Cảm ơn", note: "Lời nhắn cuối lễ", blocks: ["bigMessage", "namesSmall"] },
    ],
  },
};
/** Các cảnh của kịch bản đang chọn (bản lưu cũ chưa có stageSet thì dùng bộ Tiệc cưới). */
export const stageScenes = (o: Pick<LedOptions, "stageSet">) => (STAGE_SETS[o.stageSet ?? "tiec-cuoi"] ?? STAGE_SETS["tiec-cuoi"]).scenes;

/** Cảnh sân khấu tại thời điểm t: tự động thì lần lượt; chọn tay thì giữ cảnh, thời gian tính từ lúc đổi cảnh. */
function stageAt(t: number, loopMs: number, o: LedOptions) {
  const list = stageScenes(o);
  const ms = loopMs / list.length;
  const last = list.length - 1;
  const auto = o.stageAuto ?? false;
  const i = Math.max(0, Math.min(last, (auto ? Math.floor(t / ms) : Math.round(o.stageScene ?? 0)) || 0));
  return { scene: list[i], tt: auto ? t - i * ms : Math.max(0, t - (o.stageSince ?? 0)), ms: auto ? ms : 1e12 };
}

export const DEFAULT_OPTIONS: LedOptions = {
  theme: "ruou-vang",
  layout: "arch",
  nameFont: "cormorant",
  subFont: "sans",
  effect: "auto",
  density: 1,
  textScale: 1,
  intro: "rise",
  frame: "line",
  custom: { on: false, bg: "#5a1a24", bg2: "#16060a", text: "#f4e3c1", accent: "#d9b26a" },
  photoY: 0.35,
  photoDim: 0.5,
  backdrop: "plain",
  speed: 1,
  mode: "static",
  sceneSec: 8,
  show: { date: true, family: true, message: true },
  dateStyle: "line",
  lunarOn: true,
  stageScene: 0,
  stageSet: "tiec-cuoi",
  stageAuto: false,
  safe: 0,
};

/** Kiểu gợi ý: phối sẵn màu, bố cục, font, khung và hiệu ứng. */
export const LED_PRESETS: { id: string; name: string; note?: string; tag?: string; opts: Partial<LedOptions> }[] = [
  { id: "san-khau", name: "Tiệc Cưới", tag: "Stage", note: "6 cảnh: chào đón, lịch lễ, hai gia đình, nghi lễ, nâng ly, cảm ơn", opts: { backdrop: "silk", theme: "man-chin", layout: "classic", nameFont: "noto-display", frame: "none", effect: "none", intro: "rise", mode: "stage", stageSet: "tiec-cuoi", stageAuto: false, stageScene: 0, safe: 0.04, dateStyle: "calendar", show: { date: true, family: true, message: true } } },
  { id: "san-khau-gia-tien", name: "Lễ Gia Tiên", tag: "Stage", note: "6 cảnh: ra mắt, hai họ, ngày lành, dâng hương, trao nữ trang, cảm tạ", opts: { backdrop: "lotus", theme: "reu-dam", layout: "classic", nameFont: "prata", frame: "none", effect: "none", intro: "rise", mode: "stage", stageSet: "gia-tien", stageAuto: false, stageScene: 0, safe: 0.04, dateStyle: "calendar", show: { date: true, family: true, message: true } } },
  { id: "san-khau-nhac-hoi", name: "Đại Nhạc Hội", tag: "Stage", note: "6 cảnh: check-in, đón cô dâu chú rể, khiêu vũ, cắt bánh, lên nhạc, hạ màn", opts: { backdrop: "beams", theme: "den-san-khau", layout: "classic", nameFont: "bricolage", frame: "none", effect: "none", intro: "rise", mode: "stage", stageSet: "dai-nhac-hoi", stageAuto: false, stageScene: 0, safe: 0.06, dateStyle: "calendar", show: { date: true, family: true, message: true } } },
  { id: "san-khau-den-long", name: "Phố Đèn Lồng", tag: "Stage", note: "6 cảnh: lên đèn, hẹn ước, chuyện mình, hai gia đình, thả đèn, tiễn khách", opts: { backdrop: "lanterns", theme: "do-gach", layout: "classic", nameFont: "fraunces", frame: "none", effect: "none", intro: "rise", mode: "stage", stageSet: "pho-den-long", stageAuto: false, stageScene: 0, safe: 0.06, dateStyle: "calendar", show: { date: true, family: true, message: true } } },
  { id: "san-khau-le-duong", name: "Lễ Đường Hoa", tag: "Stage", note: "6 cảnh: vào lễ, lời thề, trao nhẫn, nên duyên, tung hoa, cảm ơn", opts: { backdrop: "garden", theme: "hong-nhat", layout: "classic", nameFont: "fraunces", frame: "none", effect: "none", intro: "rise", mode: "stage", stageSet: "le-duong-hoa", stageAuto: false, stageScene: 0, safe: 0.08, dateStyle: "calendar", show: { date: true, family: true, message: true } } },
  { id: "tinh-tu", name: "Tinh Tú · sao rơi", note: "Trần và thảm sao lấp lánh", opts: { backdrop: "starfall", theme: "dem-sao", layout: "classic", nameFont: "great-vibes", frame: "none", effect: "auto", intro: "glow", mode: "scenes", dateStyle: "calendar", show: { date: true, family: true, message: true } } },
  { id: "ngan-ha", name: "Ngân Hà", note: "Dải ngân hà vắt chéo bầu trời", opts: { backdrop: "galaxy", theme: "dem-sao", layout: "classic", nameFont: "great-vibes", frame: "none", effect: "auto", intro: "rise", mode: "scenes", dateStyle: "calendar", show: { date: true, family: true, message: true } } },
  { id: "troi-sao", name: "Trời Sao", note: "Viền kim tuyến, sao băng", opts: { backdrop: "nightsky", theme: "bac", layout: "monogram", nameFont: "great-vibes", frame: "none", effect: "auto", intro: "glow", mode: "static", dateStyle: "line", show: { date: true, family: false, message: true } } },
  { id: "sao-bang", name: "Sao Băng", note: "Sao rơi xuống đĩa ngân hà", opts: { backdrop: "meteor", theme: "bac", layout: "monogram", nameFont: "allura", frame: "none", effect: "auto", intro: "write", mode: "scenes", dateStyle: "calendar", show: { date: true, family: true, message: true } } },
  { id: "lua-trang", name: "Lụa Trắng", note: "Satin trắng cho tiệc ban ngày", opts: { backdrop: "silk", theme: "champagne", layout: "classic", nameFont: "great-vibes", frame: "none", effect: "auto", intro: "rise", mode: "static", dateStyle: "line", show: { date: true, family: false, message: true } } },
  { id: "lua-do", name: "Lụa Đỏ", note: "Satin đỏ rực rỡ, ấm áp", opts: { backdrop: "silk", theme: "song-hy", layout: "classic", nameFont: "great-vibes", frame: "none", effect: "auto", intro: "glow", mode: "static", dateStyle: "line", show: { date: true, family: false, message: true } } },
  { id: "vang-co-dien", name: "Rượu vang cổ điển", opts: { backdrop: "plain", mode: "static", dateStyle: "line", show: { date: true, family: false, message: true }, theme: "ruou-vang", layout: "classic", nameFont: "cormorant", frame: "line", effect: "auto", intro: "rise" } },
  { id: "song-hy", name: "Song Hỷ truyền thống", opts: { backdrop: "plain", mode: "static", dateStyle: "line", show: { date: true, family: false, message: true }, theme: "song-hy", layout: "classic", nameFont: "playfair", frame: "deco", effect: "auto", intro: "glow" } },
  { id: "champagne", name: "Champagne chữ lồng", opts: { backdrop: "plain", mode: "static", dateStyle: "line", show: { date: true, family: false, message: true }, theme: "champagne", layout: "monogram", nameFont: "great-vibes", frame: "line", effect: "auto", intro: "write" } },
  { id: "vuon-xanh", name: "Vườn xanh khung vòm", opts: { backdrop: "plain", mode: "static", dateStyle: "line", show: { date: true, family: false, message: true }, theme: "xanh-sage", layout: "arch", nameFont: "allura", frame: "floral", effect: "auto", intro: "rise" } },
  { id: "dem-sao", name: "Đêm sao lãng mạn", opts: { backdrop: "plain", mode: "static", dateStyle: "line", show: { date: true, family: false, message: true }, theme: "dem-sao", layout: "classic", nameFont: "great-vibes", frame: "none", effect: "auto", intro: "write" } },
  { id: "art-deco", name: "Art Deco sang trọng", opts: { backdrop: "plain", mode: "static", dateStyle: "line", show: { date: true, family: false, message: true }, theme: "art-deco", layout: "monogram", nameFont: "playfair", frame: "deco", effect: "auto", intro: "glow" } },
  { id: "hoa-hong", name: "Hoa hồng & ảnh cưới", opts: { backdrop: "plain", mode: "static", dateStyle: "line", show: { date: true, family: false, message: true }, theme: "hoa-hong", layout: "split", nameFont: "alex-brush", frame: "floral", effect: "auto", intro: "rise" } },
  { id: "trinh-chieu", name: "Trình chiếu ảnh cưới", opts: { backdrop: "plain", mode: "static", dateStyle: "line", show: { date: true, family: false, message: true }, theme: "ruou-vang", layout: "album", nameFont: "great-vibes", frame: "none", effect: "dust", intro: "write" } },
  { id: "ghep-anh", name: "Ghép ảnh polaroid", opts: { backdrop: "plain", mode: "static", dateStyle: "line", show: { date: true, family: false, message: true }, theme: "champagne", layout: "collage", nameFont: "allura", frame: "line", effect: "auto", intro: "rise" } },
  { id: "dien-anh", name: "Ảnh nền điện ảnh", opts: { backdrop: "plain", mode: "static", dateStyle: "line", show: { date: true, family: false, message: true }, theme: "ngoc-luc-bao", layout: "photo", nameFont: "great-vibes", frame: "none", effect: "dust", intro: "write" } },
];

/* ---------------- Khổ màn hình ---------------- */

export type LedRatio = "16:9" | "3:1" | "9:16" | "4:3" | "21:9" | "custom";
export const LED_SIZES: Record<Exclude<LedRatio, "custom">, { w: number; h: number; label: string; hint: string }> = {
  "16:9": { w: 1920, h: 1080, label: "16:9 · Full HD", hint: "Màn LED, TV, máy chiếu thông thường" },
  "3:1": { w: 2400, h: 800, label: "3:1 · Màn dài", hint: "Màn LED ngang dài sau sân khấu" },
  "21:9": { w: 2560, h: 1080, label: "21:9 · Màn rộng", hint: "Màn LED rộng ở sảnh lớn" },
  "4:3": { w: 1440, h: 1080, label: "4:3 · Máy chiếu cũ", hint: "Máy chiếu, màn hình đời cũ" },
  "9:16": { w: 1080, h: 1920, label: "9:16 · Màn đứng", hint: "Standee điện tử, màn đứng ở cổng" },
};

/* ---------------- Tiện ích màu ---------------- */

function rgb(hex: string): [number, number, number] {
  const h = hex.replace("#", "");
  const n = parseInt(h.length === 3 ? h.replace(/./g, "$&$&") : h.slice(0, 6), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}
const rgba = (hex: string, a: number) => `rgba(${rgb(hex).join(",")},${a})`;
function mix(a: string, b: string, t: number) {
  const x = rgb(a);
  const y = rgb(b);
  return `#${x.map((v, i) => Math.round(v + (y[i] - v) * t).toString(16).padStart(2, "0")).join("")}`;
}
function luminance(hex: string) {
  const [r, g, b] = rgb(hex).map((v) => {
    const c = v / 255;
    return c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4);
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

/** Bảng màu cuối cùng sau khi áp màu tự chọn. */
type Palette = Theme & { soft: string; nameColor: string };
function palette(o: LedOptions): Palette {
  const base = LED_THEMES[o.theme];
  const t: Theme = o.custom.on
    ? {
        ...base,
        bg: [o.custom.bg, o.custom.bg2],
        text: o.custom.text,
        name2: undefined,
        accent: o.custom.accent,
        light: luminance(mix(o.custom.bg, o.custom.bg2, 0.5)) > 0.45,
        particle: mix(o.custom.accent, "#ffffff", 0.25),
      }
    : base;
  return { ...t, soft: rgba(t.text, 0.74), nameColor: t.name2 ?? t.text };
}

/* ---------------- Thời gian lặp liền mạch ---------------- */

type Clock = { P: number; L: number; t: number; loop: number };
const TAU = Math.PI * 2;
const fract = (x: number) => x - Math.floor(x);
/** Số vòng nguyên gần với tần số mong muốn trong một vòng video. */
const cycles = (c: Clock, hz: number) => Math.max(1, Math.round(hz * c.L));
const wave = (c: Clock, hz: number, ph = 0) => Math.sin(TAU * cycles(c, hz) * c.P + ph);
const travel = (c: Clock, rate: number, offset: number) => fract(offset + cycles(c, rate) * c.P);

type Particle = { x: number; y: number; r: number; speed: number; phase: number; spin: number };
function rng(seed: number) {
  return () => {
    seed = (seed * 1664525 + 1013904223) % 4294967296;
    return seed / 4294967296;
  };
}
const cache = new Map<string, Particle[]>();
function particles(kind: string, count: number) {
  const key = `${kind}-${count}`;
  let list = cache.get(key);
  if (!list) {
    const r = rng(kind.length * 7919 + count * 31);
    list = Array.from({ length: count }, () => ({ x: r(), y: r(), r: r(), speed: 0.5 + r() * 0.8, phase: r() * TAU, spin: r() - 0.5 }));
    cache.set(key, list);
  }
  return list;
}

/* ---------------- Ảnh ---------------- */

export type LedPhoto = (CanvasImageSource & { width: number; height: number }) | null;

/** Vẽ ảnh phủ kín khung (như object-fit: cover) với độ phóng và độ lia cho trước. */
function drawCover(ctx: CanvasRenderingContext2D, img: NonNullable<LedPhoto>, x: number, y: number, w: number, h: number, focusY: number, zoom: number, pan: number) {
  const s = Math.max(w / img.width, h / img.height) * zoom;
  const dw = img.width * s;
  const dh = img.height * s;
  ctx.drawImage(img, x + (w - dw) / 2 + pan * w, y + (h - dh) * focusY, dw, dh);
}

/**
 * Chuỗi ảnh trong một khung: mỗi ảnh chiếm một phần bằng nhau của vòng video, phóng chậm
 * (ảnh chẵn phóng vào, ảnh lẻ lùi ra) rồi hoà dần sang ảnh sau. Ảnh cuối hoà về ảnh đầu nên lặp liền mạch.
 * offset: khung thứ mấy (các khung ghép ảnh lệch nhau để không trùng ảnh).
 */
function drawPhotos(ctx: CanvasRenderingContext2D, photos: NonNullable<LedPhoto>[], x: number, y: number, w: number, h: number, focusY: number, c: Clock, offset = 0) {
  const n = photos.length;
  if (!n) return false;
  if (n === 1) {
    drawCover(ctx, photos[0], x, y, w, h, focusY, 1.04 + 0.07 * (0.5 - 0.5 * Math.cos(TAU * c.P)), 0.015 * Math.sin(TAU * c.P));
    return true;
  }
  const kb = (j: number, local: number) => ({ zoom: j % 2 ? 1.13 - 0.09 * local : 1.04 + 0.09 * local, pan: ((j % 3) - 1) * 0.016 * (local - 0.5) });
  const seg = c.P * n;
  const i = Math.floor(seg);
  const local = seg - i;
  const j = (i + offset) % n;
  const jn = (i + 1 + offset) % n;
  const a = kb(j, local);
  drawCover(ctx, photos[j], x, y, w, h, focusY, a.zoom, a.pan);
  const fade = clamp01((local - 0.8) / 0.2);
  if (fade > 0) {
    const b = kb(jn, 0);
    ctx.save();
    ctx.globalAlpha *= fade * fade * (3 - 2 * fade);
    drawCover(ctx, photos[jn], x, y, w, h, focusY, b.zoom, b.pan);
    ctx.restore();
  }
  return true;
}

/* ---------------- Nền & họa tiết ---------------- */

function drawBackground(ctx: CanvasRenderingContext2D, W: number, H: number, c: Clock, p: Palette) {
  const g = ctx.createRadialGradient(W / 2, H * 0.45, 0, W / 2, H * 0.45, Math.hypot(W, H) * 0.62);
  g.addColorStop(0, p.bg[0]);
  g.addColorStop(1, p.bg[1]);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, W, H);
  // Quầng sáng trôi chậm qua lại
  const gx = W * (0.5 + 0.28 * Math.sin(TAU * c.P));
  const glow = ctx.createRadialGradient(gx, H * 0.35, 0, gx, H * 0.35, Math.max(W, H) * 0.45);
  glow.addColorStop(0, p.light ? "rgba(255,255,255,.5)" : rgba(p.accent, 0.13));
  glow.addColorStop(1, "rgba(0,0,0,0)");
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, W, H);
  // Ánh đèn sân khấu rọi từ trên xuống
  const spot = ctx.createRadialGradient(W / 2, -H * 0.15, 0, W / 2, -H * 0.15, H * 1.05);
  spot.addColorStop(0, p.light ? "rgba(255,255,255,.35)" : rgba(mix(p.accent, "#ffffff", 0.4), 0.1));
  spot.addColorStop(1, "rgba(0,0,0,0)");
  ctx.fillStyle = spot;
  ctx.fillRect(0, 0, W, H);
}

/** Tấm nhiễu nhỏ dùng làm hạt phim / vân giấy; còn giúp nền chuyển màu không bị sọc trên màn LED. */
let noiseTile: HTMLCanvasElement | null = null;
function noise() {
  if (noiseTile || typeof document === "undefined") return noiseTile;
  noiseTile = document.createElement("canvas");
  noiseTile.width = noiseTile.height = 256;
  const g = noiseTile.getContext("2d")!;
  const img = g.createImageData(256, 256);
  const r = rng(20261210);
  for (let k = 0; k < img.data.length; k += 4) {
    const v = 128 + (r() - 0.5) * 255;
    img.data[k] = img.data[k + 1] = img.data[k + 2] = v;
    img.data[k + 3] = 255;
  }
  g.putImageData(img, 0, 0);
  return noiseTile;
}

/** Lớp hoàn thiện: viền tối nhẹ ở mép và hạt mịn, cho cảm giác in trên giấy / phim thay vì màu phẳng. */
function drawFinish(ctx: CanvasRenderingContext2D, W: number, H: number, c: Clock, p: Palette, onPhoto: boolean) {
  const v = ctx.createRadialGradient(W / 2, H / 2, Math.min(W, H) * 0.42, W / 2, H / 2, Math.hypot(W, H) * 0.55);
  v.addColorStop(0, "rgba(0,0,0,0)");
  v.addColorStop(1, p.light && !onPhoto ? rgba(mix(p.bg[1], "#3a2a1a", 0.5), 0.22) : "rgba(0,0,0,.42)");
  ctx.fillStyle = v;
  ctx.fillRect(0, 0, W, H);
  const tile = noise();
  if (!tile) return;
  const f = Math.floor(c.t / 60);
  const scale = Math.max(1, Math.min(W, H) / 1080);
  ctx.save();
  ctx.globalCompositeOperation = "overlay";
  ctx.globalAlpha = onPhoto ? 0.07 : p.light ? 0.06 : 0.08;
  ctx.fillStyle = ctx.createPattern(tile, "repeat")!;
  ctx.scale(scale, scale);
  ctx.translate(-((f * 97) % 256), -((f * 61) % 256));
  ctx.fillRect(0, 0, W / scale + 256, H / scale + 256);
  ctx.restore();
}

function drawMotif(ctx: CanvasRenderingContext2D, W: number, H: number, c: Clock, p: Palette) {
  if (p.motif === "hy") {
    const size = Math.min(W, H) * 0.95;
    ctx.save();
    ctx.globalAlpha = 0.085 + 0.02 * wave(c, 0.18);
    ctx.fillStyle = p.accent;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.font = `${size}px "Noto Serif CJK SC", "Microsoft YaHei", "PingFang SC", serif`;
    ctx.fillText("囍", W / 2, H / 2 + size * 0.04);
    ctx.restore();
  } else if (p.motif === "deco") {
    // Tia nắng Art Deco xoay rất chậm; mẫu lặp mỗi 2π/n nên quay đúng số nấc nguyên là liền mạch
    const n = 36;
    const R = Math.hypot(W, H);
    ctx.save();
    ctx.translate(W / 2, H * 1.05);
    ctx.rotate((TAU / n) * c.P * 2);
    ctx.fillStyle = rgba(p.accent, 0.05);
    for (let i = 0; i < n; i++) {
      ctx.rotate(TAU / n);
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(-R * 0.03, -R);
      ctx.lineTo(R * 0.03, -R);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();
  }
}

function petalPath(ctx: CanvasRenderingContext2D, r: number) {
  ctx.beginPath();
  ctx.moveTo(0, -r);
  ctx.bezierCurveTo(r * 0.95, -r * 0.55, r * 0.7, r * 0.75, 0, r);
  ctx.bezierCurveTo(-r * 0.7, r * 0.75, -r * 0.95, -r * 0.55, 0, -r);
}
function heartPath(ctx: CanvasRenderingContext2D, r: number) {
  ctx.beginPath();
  ctx.moveTo(0, r * 0.35);
  ctx.bezierCurveTo(-r * 1.1, -r * 0.35, -r * 0.45, -r * 1.05, 0, -r * 0.45);
  ctx.bezierCurveTo(r * 0.45, -r * 1.05, r * 1.1, -r * 0.35, 0, r * 0.35);
}

function drawEffect(ctx: CanvasRenderingContext2D, W: number, H: number, c: Clock, p: Palette, effect: LedEffect, density: number) {
  const unit = Math.min(W, H);
  const n = (base: number) => Math.max(1, Math.round(base * density));
  ctx.save();
  if (effect === "dust") {
    for (const q of particles("dust", n(90))) {
      const y = 1 - travel(c, 0.035 * q.speed, q.y);
      const x = q.x + 0.015 * wave(c, 0.13 * q.speed, q.phase);
      const a = 0.25 + 0.55 * (0.5 + 0.5 * wave(c, 0.3 * q.speed, q.phase));
      ctx.beginPath();
      ctx.fillStyle = rgba(p.particle, a * Math.sin(y * Math.PI));
      ctx.arc(x * W, y * H, unit * (0.0015 + q.r * 0.004), 0, TAU);
      ctx.fill();
    }
  } else if (effect === "stars") {
    for (const q of particles("stars", n(140))) {
      const a = Math.pow(0.5 + 0.5 * wave(c, 0.26 * q.speed, q.phase), 3);
      const r = unit * (0.0008 + q.r * 0.0026);
      ctx.beginPath();
      ctx.fillStyle = rgba(p.particle, 0.15 + a * 0.85);
      ctx.arc(q.x * W, q.y * H, r, 0, TAU);
      ctx.fill();
      if (q.r > 0.86) {
        ctx.strokeStyle = rgba(p.particle, a * 0.6);
        ctx.lineWidth = r * 0.5;
        ctx.beginPath();
        ctx.moveTo(q.x * W - r * 5, q.y * H);
        ctx.lineTo(q.x * W + r * 5, q.y * H);
        ctx.moveTo(q.x * W, q.y * H - r * 5);
        ctx.lineTo(q.x * W, q.y * H + r * 5);
        ctx.stroke();
      }
    }
    // Sao băng khoảng 7 giây một lần
    const shots = cycles(c, 1 / 7);
    const k = (fract(c.P * shots) * c.L) / shots / 1.2;
    if (k < 1) {
      const x0 = W * 0.75 - k * W * 0.4;
      const y0 = H * 0.12 + k * H * 0.22;
      const tail = ctx.createLinearGradient(x0, y0, x0 + W * 0.12, y0 - H * 0.066);
      tail.addColorStop(0, `rgba(255,255,255,${0.9 * (1 - k)})`);
      tail.addColorStop(1, "rgba(255,255,255,0)");
      ctx.strokeStyle = tail;
      ctx.lineWidth = unit * 0.003;
      ctx.beginPath();
      ctx.moveTo(x0, y0);
      ctx.lineTo(x0 + W * 0.12, y0 - H * 0.066);
      ctx.stroke();
    }
  } else if (effect === "petals" || effect === "leaves" || effect === "hearts") {
    const list = particles(effect, n(effect === "hearts" ? 26 : 34));
    for (const q of list) {
      const rising = effect === "hearts";
      const prog = travel(c, (rising ? 0.04 : 0.05) * q.speed, q.y);
      const y = (rising ? 1.08 - prog * 1.16 : prog * 1.16 - 0.08) * H;
      const x = (q.x + 0.05 * wave(c, 0.11 * q.speed, q.phase)) * W;
      const r = unit * (effect === "hearts" ? 0.008 + q.r * 0.01 : 0.009 + q.r * 0.013);
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(rising ? 0.25 * wave(c, 0.2, q.phase) : q.phase + TAU * Math.round(q.spin * c.L * 0.25) * c.P);
      if (!rising) ctx.scale(0.35 + 0.65 * Math.abs(wave(c, 0.18 * q.speed, q.phase)), 1);
      const col = mix(p.particle, "#ffffff", q.r * 0.35);
      if (effect === "hearts") {
        heartPath(ctx, r);
        ctx.fillStyle = rgba(col, 0.55);
        ctx.fill();
      } else {
        petalPath(ctx, r);
        const g = ctx.createLinearGradient(0, -r, 0, r);
        g.addColorStop(0, rgba(mix(col, "#ffffff", 0.35), 0.85));
        g.addColorStop(1, rgba(col, 0.75));
        ctx.fillStyle = g;
        ctx.fill();
        if (effect === "leaves") {
          ctx.strokeStyle = rgba(mix(col, "#000000", 0.3), 0.5);
          ctx.lineWidth = Math.max(1, r * 0.08);
          ctx.beginPath();
          ctx.moveTo(0, -r * 0.85);
          ctx.lineTo(0, r * 0.9);
          ctx.stroke();
        }
      }
      ctx.restore();
    }
  } else if (effect === "bokeh") {
    for (const q of particles("bokeh", n(22))) {
      const y = 1.15 - travel(c, 0.018 * q.speed, q.y) * 1.3;
      const x = q.x + 0.03 * wave(c, 0.05, q.phase);
      const r = unit * (0.03 + q.r * 0.07);
      const a = (0.1 + 0.12 * (0.5 + 0.5 * wave(c, 0.12 * q.speed, q.phase))) * (p.light ? 1.4 : 1);
      const g = ctx.createRadialGradient(x * W, y * H, 0, x * W, y * H, r);
      g.addColorStop(0, rgba(p.particle, a));
      g.addColorStop(0.7, rgba(p.particle, a * 0.6));
      g.addColorStop(1, rgba(p.particle, 0));
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(x * W, y * H, r, 0, TAU);
      ctx.fill();
    }
  } else if (effect === "confetti") {
    for (const q of particles("confetti", n(60))) {
      const y = travel(c, 0.045 * q.speed, q.y) * 1.1 - 0.05;
      const x = q.x + 0.03 * wave(c, 0.15 * q.speed, q.phase);
      const s = unit * (0.004 + q.r * 0.006);
      ctx.save();
      ctx.translate(x * W, y * H);
      ctx.rotate(q.phase + TAU * Math.round(q.spin * c.L * 0.3) * c.P);
      const flip = wave(c, 0.4 * q.speed, q.phase);
      ctx.scale(1, flip);
      ctx.fillStyle = rgba(mix(p.particle, "#ffffff", 0.35 * (0.5 + 0.5 * flip)), 0.8);
      ctx.fillRect(-s, -s * 0.4, s * 2, s * 0.8);
      ctx.restore();
    }
  }
  ctx.restore();
}

/* ---------------- Khung viền ---------------- */

const CORNERS: [number, number][] = [
  [1, 1],
  [-1, 1],
  [1, -1],
  [-1, -1],
];

function drawFrame(ctx: CanvasRenderingContext2D, W: number, H: number, c: Clock, p: Palette, frame: LedFrame, accent: string) {
  if (frame === "none") return;
  const unit = Math.min(W, H);
  const m = unit * 0.04;
  ctx.save();
  ctx.strokeStyle = accent;
  ctx.lineWidth = Math.max(1.5, unit * 0.0022);
  if (frame === "line") {
    ctx.globalAlpha = 0.55;
    ctx.strokeRect(m, m, W - m * 2, H - m * 2);
    ctx.globalAlpha = 0.28;
    const m2 = m + unit * 0.013;
    ctx.strokeRect(m2, m2, W - m2 * 2, H - m2 * 2);
  } else if (frame === "deco") {
    ctx.globalAlpha = 0.35;
    ctx.strokeRect(m, m, W - m * 2, H - m * 2);
    ctx.globalAlpha = 0.85;
    const L = unit * 0.11;
    const step = unit * 0.016;
    for (const [sx, sy] of CORNERS) {
      ctx.save();
      ctx.translate(sx > 0 ? m : W - m, sy > 0 ? m : H - m);
      ctx.scale(sx, sy);
      for (let k = 0; k < 3; k++) {
        const o = step * (k + 1);
        ctx.beginPath();
        ctx.moveTo(o, L - o * 1.5);
        ctx.lineTo(o, o);
        ctx.lineTo(L - o * 1.5, o);
        ctx.stroke();
      }
      diamond(ctx, step * 4.6, step * 4.6, step * 0.9, accent);
      ctx.restore();
    }
  } else if (frame === "floral") {
    const len = unit * 0.3;
    const breathe = 0.7 + 0.15 * wave(c, 0.1);
    for (const [sx, sy] of CORNERS) {
      ctx.save();
      ctx.translate(sx > 0 ? m * 0.6 : W - m * 0.6, sy > 0 ? m * 0.6 : H - m * 0.6);
      ctx.scale(sx, sy);
      ctx.globalAlpha = breathe;
      ctx.lineWidth = Math.max(1.5, unit * 0.0028);
      // Hai cành cong men theo hai cạnh
      for (const flip of [false, true]) {
        ctx.save();
        if (flip) {
          ctx.rotate(Math.PI / 2);
          ctx.scale(1, -1);
        }
        ctx.beginPath();
        ctx.moveTo(unit * 0.02, unit * 0.02);
        ctx.bezierCurveTo(len * 0.3, len * 0.02, len * 0.6, len * 0.12, len, len * 0.04);
        ctx.stroke();
        for (let k = 1; k <= 5; k++) {
          const u = k / 6;
          const lx = len * u;
          const ly = len * (0.02 + 0.1 * Math.sin(u * Math.PI)) * (1 - u * 0.4);
          const r = unit * (0.016 - u * 0.007);
          ctx.save();
          ctx.translate(lx, ly);
          ctx.rotate((k % 2 ? -0.9 : 0.9) + 0.4);
          ctx.translate(0, k % 2 ? -r : r);
          petalPath(ctx, r);
          ctx.fillStyle = rgba(accent, 0.75);
          ctx.fill();
          ctx.restore();
        }
        ctx.restore();
      }
      // Bông hoa nhỏ ở góc
      const fr = unit * 0.014;
      ctx.translate(unit * 0.035, unit * 0.035);
      for (let k = 0; k < 5; k++) {
        ctx.rotate(TAU / 5);
        ctx.save();
        ctx.translate(0, -fr);
        petalPath(ctx, fr);
        ctx.fillStyle = rgba(accent, 0.85);
        ctx.fill();
        ctx.restore();
      }
      ctx.beginPath();
      ctx.fillStyle = p.light ? "#ffffff" : p.bg[1];
      ctx.arc(0, 0, fr * 0.45, 0, TAU);
      ctx.fill();
      ctx.restore();
    }
  }
  ctx.restore();
}

/* ---------------- Chữ ---------------- */

/** Ngắt câu thành tối đa 3 dòng vừa bề ngang. */
function wrap(ctx: CanvasRenderingContext2D, text: string, maxW: number, max = 3) {
  const words = text.split(/\s+/);
  const lines: string[] = [];
  let cur = "";
  for (const w of words) {
    const next = cur ? `${cur} ${w}` : w;
    if (ctx.measureText(next).width > maxW && cur) {
      lines.push(cur);
      cur = w;
    } else cur = next;
  }
  if (cur) lines.push(cur);
  return lines.slice(0, max);
}

/** Chia dòng cho đều: thu dần bề ngang chừng nào số dòng chưa tăng, để không còn một chữ lẻ ở dòng cuối. */
function wrapEven(ctx: CanvasRenderingContext2D, text: string, maxW: number) {
  let lines = wrap(ctx, text, maxW, 99);
  if (lines.length < 2) return lines;
  for (let w = maxW * 0.95; w > maxW * 0.45; w *= 0.95) {
    const next = wrap(ctx, text, w, 99);
    if (next.length > lines.length) break;
    lines = next;
  }
  return lines;
}

function setSpacing(ctx: CanvasRenderingContext2D, px: number) {
  if ("letterSpacing" in ctx) (ctx as CanvasRenderingContext2D & { letterSpacing: string }).letterSpacing = `${px}px`;
}

/** Tên đôi: màu nhũ có vệt sáng quét qua (bảng màu ánh kim) hoặc màu trơn. */
function fillName(ctx: CanvasRenderingContext2D, text: string, x: number, y: number, unit: number, c: Clock, p: Palette, color: string, metallic: boolean) {
  if (!metallic) {
    ctx.fillStyle = color;
    ctx.fillText(text, x, y);
    return;
  }
  const width = ctx.measureText(text).width;
  const left = x - width / 2;
  const sweeps = cycles(c, 1 / 5.5);
  const sweep = fract(c.P * sweeps) * 1.6 - 0.3;
  // Nhũ kiểu giấy ép kim: các dải sáng tối xen kẽ cố định, cộng một vệt sáng quét qua
  const dark = mix(color, "#000000", p.light ? 0.3 : 0.34);
  const lite = p.light ? mix(color, "#ffffff", 0.3) : mix(color, "#fff6e0", 0.5);
  const hi = p.light ? mix(color, "#ffffff", 0.6) : "#fffaf0";
  const foil: [number, string][] = [[0, dark], [0.16, color], [0.3, lite], [0.44, color], [0.58, dark], [0.72, color], [0.86, lite], [1, dark]];
  const g = ctx.createLinearGradient(left, 0, left + width, 0);
  for (const [at, col] of foil) {
    if (Math.abs(at - sweep) > 0.13) g.addColorStop(at, col);
  }
  if (sweep > -0.13 && sweep < 1.13) {
    g.addColorStop(clamp01(sweep - 0.12), color);
    g.addColorStop(clamp01(sweep), hi);
    g.addColorStop(clamp01(sweep + 0.12), color);
  }
  ctx.fillStyle = g;
  const prevBlur = ctx.shadowBlur;
  const prevColor = ctx.shadowColor;
  ctx.shadowColor = p.light ? "rgba(120,90,40,.18)" : rgba(p.accent, 0.35);
  ctx.shadowBlur = unit * 0.018;
  ctx.fillText(text, x, y);
  ctx.shadowBlur = prevBlur;
  ctx.shadowColor = prevColor;
}

function ornament(ctx: CanvasRenderingContext2D, cx: number, y: number, half: number, gap: number, color: string, lw: number) {
  ctx.strokeStyle = color;
  ctx.lineWidth = lw;
  ctx.beginPath();
  ctx.moveTo(cx - gap - half, y);
  ctx.lineTo(cx - gap, y);
  ctx.moveTo(cx + gap, y);
  ctx.lineTo(cx + gap + half, y);
  ctx.stroke();
}

function diamond(ctx: CanvasRenderingContext2D, cx: number, cy: number, r: number, color: string) {
  ctx.beginPath();
  ctx.moveTo(cx, cy - r);
  ctx.lineTo(cx + r, cy);
  ctx.lineTo(cx, cy + r);
  ctx.lineTo(cx - r, cy);
  ctx.closePath();
  ctx.fillStyle = color;
  ctx.fill();
}

type Ink = { text: string; soft: string; name: string; accent: string; metallic: boolean };

/** Vòng chữ lồng: chữ cái đầu tên hai bạn trong vòng tròn kép, chuỗi chấm quay chậm. */
function drawMonogram(ctx: CanvasRenderingContext2D, cx: number, cy: number, R: number, mono: string, c: Clock, p: Palette, o: LedOptions, ink: Ink) {
  ctx.save();
  ctx.strokeStyle = ink.accent;
  ctx.lineWidth = Math.max(1.5, R * 0.018);
  ctx.beginPath();
  ctx.arc(cx, cy, R, 0, TAU);
  ctx.stroke();
  ctx.lineWidth = Math.max(1, R * 0.008);
  ctx.beginPath();
  ctx.arc(cx, cy, R * 0.9, 0, TAU);
  ctx.stroke();
  const dots = 60;
  ctx.fillStyle = ink.accent;
  for (let i = 0; i < dots; i++) {
    const a = (i / dots) * TAU + c.P * TAU;
    ctx.beginPath();
    ctx.arc(cx + Math.cos(a) * R * 1.07, cy + Math.sin(a) * R * 1.07, R * (i % 5 === 0 ? 0.014 : 0.007), 0, TAU);
    ctx.fill();
  }
  diamond(ctx, cx, cy - R, R * 0.045, ink.accent);
  diamond(ctx, cx, cy + R, R * 0.045, ink.accent);
  const f = LED_FONTS[o.nameFont];
  fitFont(ctx, mono, f.css, R * 0.9 * f.scale, R * 1.2);
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  // Hai chữ cái lệch nhẹ để lồng vào nhau
  const w0 = ctx.measureText(mono[0]).width;
  const w1 = ctx.measureText(mono[1]).width;
  fillName(ctx, mono[0], cx - w1 * 0.36, cy - R * 0.08, R, c, p, ink.name, ink.metallic);
  fillName(ctx, mono[1], cx + w0 * 0.36, cy + R * 0.12, R, c, p, ink.name, ink.metallic);
  ctx.restore();
}

/* ---------------- Dựng cảnh ---------------- */

type Box = { x: number; y: number; w: number; h: number };
type Row = { h: number; draw: (y: number) => void };

function arch(ctx: CanvasRenderingContext2D, b: Box) {
  const r = b.w / 2;
  ctx.beginPath();
  ctx.moveTo(b.x, b.y + b.h);
  ctx.lineTo(b.x, b.y + r);
  ctx.arc(b.x + r, b.y + r, r, Math.PI, 0);
  ctx.lineTo(b.x + b.w, b.y + b.h);
  ctx.closePath();
}

/** Ghép ảnh: ba khung polaroid xếp chồng, đung đưa nhẹ, mỗi khung tự chuyển ảnh. */
function drawCollage(ctx: CanvasRenderingContext2D, r: Box, photos: NonNullable<LedPhoto>[], c: Clock, p: Palette, o: LedOptions, ink: Ink, mono: string, unitAll: number) {
  const n = photos.length;
  const slots =
    n === 1
      ? [{ dx: 0, dy: 0, s: 0.86, rot: -0.025 }]
      : n === 2
        ? [
            { dx: -0.2, dy: -0.03, s: 0.74, rot: -0.07 },
            { dx: 0.2, dy: 0.04, s: 0.74, rot: 0.055 },
          ]
        : [
            { dx: -0.27, dy: -0.06, s: 0.64, rot: -0.1 },
            { dx: 0.27, dy: 0.05, s: 0.64, rot: 0.085 },
            { dx: 0, dy: 0.02, s: 0.76, rot: -0.02 },
          ];
  const paper = p.light ? "#fffdf9" : "#f7f2ea";
  slots.forEach((sl, k) => {
    const ch = r.h * sl.s;
    const cw = Math.min(ch * 0.82, r.w * 0.62);
    const b = cw * 0.055;
    ctx.save();
    ctx.translate(r.x + r.w / 2 + sl.dx * r.w, r.y + r.h / 2 + sl.dy * r.h);
    ctx.rotate(sl.rot + 0.012 * wave(c, 0.07, k * 2.1));
    ctx.shadowColor = "rgba(0,0,0,.32)";
    ctx.shadowBlur = unitAll * 0.035;
    ctx.shadowOffsetY = unitAll * 0.012;
    ctx.fillStyle = paper;
    ctx.fillRect(-cw / 2, -ch / 2, cw, ch);
    ctx.shadowColor = "transparent";
    const px = -cw / 2 + b;
    const py = -ch / 2 + b;
    const pw = cw - b * 2;
    const ph = ch - b * 4.2;
    ctx.save();
    ctx.beginPath();
    ctx.rect(px, py, pw, ph);
    ctx.clip();
    if (!drawPhotos(ctx, photos, px, py, pw, ph, o.photoY, c, k)) {
      ctx.fillStyle = mix(p.bg[0], p.light ? "#ffffff" : "#000000", 0.25);
      ctx.fillRect(px, py, pw, ph);
      drawMonogram(ctx, 0, py + ph / 2, Math.min(pw, ph) * 0.3, mono, c, p, o, ink);
    }
    ctx.restore();
    // Dòng viết tay ở chân khung (chỉ khung trước nhất)
    if (k === slots.length - 1) {
      ctx.fillStyle = mix(p.accent, "#000000", p.light ? 0.15 : 0.35);
      fitFont(ctx, "Forever & Always", LED_FONTS[o.nameFont].css, b * 1.9, pw * 0.9);
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText("Forever & Always", 0, py + ph + b * 1.6);
    }
    ctx.restore();
  });
}

/** Tông của nền có chất liệu, lấy từ bảng màu đang chọn. */
function backdropTone(p: Palette): Tone {
  return {
    bg: p.bg,
    accent: p.accent,
    particle: p.particle,
    light: p.light,
    sky: p.light ? mix(p.accent, "#04050a", 0.86) : mix(p.bg[0], "#02030a", 0.5),
    star: p.light ? "#ffffff" : mix(p.particle, "#ffffff", 0.6),
    glow: mix(p.light ? p.accent : p.bg[0], "#d6e0ff", 0.55),
    silk: p.light ? [mix(p.bg[1], "#3a2c1c", 0.18), p.bg[0], "#ffffff"] : [mix(p.bg[1], "#000000", 0.3), p.bg[0], mix(p.bg[0], "#ffffff", 0.55)],
  };
}

/** Danh sách cảnh khi chuyển cảnh (bỏ cảnh không có nội dung hoặc đã tắt). */
export function ledScenes(data: LedData, opts: LedOptions): Block[][] {
  const show = opts.show ?? DEFAULT_OPTIONS.show;
  const scenes: Block[][] = [["mono", "eyebrow", "names"]];
  if (show.date && data.date) scenes.push(["date", "lunar", "time", "venue"]);
  if (show.family && [data.groomFather, data.groomMother, data.brideFather, data.brideMother].some((x) => x?.trim())) scenes.push(["family"]);
  if (show.message) scenes.push(["bigMessage", "namesSmall"]);
  return scenes;
}

/** Độ dài một vòng video: chuyển cảnh thì bằng số cảnh × thời lượng mỗi cảnh. */
export function ledLoopMs(data: LedData, opts: LedOptions, staticMs: number) {
  if (opts.mode === "stage") return stageScenes(opts).length * (opts.sceneSec || 8) * 1000;
  return opts.mode === "scenes" ? ledScenes(data, opts).length * (opts.sceneSec || 8) * 1000 : staticMs;
}

/** Khung chỉ dẫn vùng an toàn (chỉ vẽ trong trình chỉnh sửa, không có trên màn chiếu / video). */
export function drawSafeGuide(ctx: CanvasRenderingContext2D, W: number, H: number, safe: number) {
  if (!(safe > 0)) return;
  const u = Math.min(W, H);
  ctx.save();
  ctx.fillStyle = "rgba(255,64,64,.12)";
  ctx.fillRect(0, 0, W, H * safe);
  ctx.fillRect(0, H * (1 - safe), W, H * safe);
  ctx.fillRect(0, H * safe, W * safe, H * (1 - 2 * safe));
  ctx.fillRect(W * (1 - safe), H * safe, W * safe, H * (1 - 2 * safe));
  ctx.setLineDash([u * 0.02, u * 0.012]);
  ctx.lineWidth = Math.max(2, u * 0.003);
  ctx.strokeStyle = "rgba(255,90,90,.95)";
  ctx.strokeRect(W * safe, H * safe, W * (1 - 2 * safe), H * (1 - 2 * safe));
  ctx.setLineDash([]);
  ctx.font = `600 ${Math.round(u * 0.026)}px system-ui, sans-serif`;
  ctx.textAlign = "left";
  ctx.textBaseline = "top";
  ctx.fillStyle = "rgba(255,120,120,.95)";
  ctx.fillText(`Vùng an toàn ${Math.round(safe * 100)}%`, W * safe + u * 0.012, H * safe + u * 0.012);
  ctx.restore();
}

export function drawLed(ctx: CanvasRenderingContext2D, W: number, H: number, t: number, data: LedData, opts: LedOptions, loopMs: number, photos: NonNullable<LedPhoto>[] = []) {
  if (!(loopMs > 0)) loopMs = 15000;
  if (!Number.isFinite(t)) t = 0;
  const c: Clock = { t, loop: loopMs, P: loopMs > 0 ? fract(t / loopMs) : 0, L: loopMs / 1000 };
  const p = palette(opts);
  const unitAll = Math.min(W, H);
  const bd: LedBackdrop = opts.backdrop ?? "plain";
  const stage = opts.mode === "stage" ? stageAt(t, loopMs, opts) : null;
  const darkBd = LED_BACKDROPS[bd].dark;
  // Nền có chất liệu đã lấp lánh sẵn: "tự động" thì không thêm hạt
  const effect = opts.effect === "auto" ? (bd === "plain" ? p.effect : "none") : opts.effect;
  if (stage) p.metallic = false;
  ctx.save();
  ctx.textAlign = "center";
  ctx.textBaseline = "alphabetic";
  setSpacing(ctx, 0);

  const wideScreen = W / H > 2.2;
  const tallScreen = H > W * 1.15;
  const mono = initials(data.groom, data.bride);

  // Màu chữ: trên ảnh nền luôn dùng chữ sáng
  const hasPhoto = photos.length > 0;
  const album = opts.layout === "album" && hasPhoto;
  const onPhoto = (opts.layout === "photo" || opts.layout === "album") && hasPhoto;
  const ink: Ink = onPhoto
    ? { text: "#fffaf3", soft: "rgba(255,250,243,.84)", name: p.light ? "#fff6e6" : p.nameColor, accent: p.light ? mix(p.accent, "#ffffff", 0.45) : p.accent, metallic: p.metallic }
    : darkBd && p.light
      ? // Bảng màu sáng trên nền trời đêm: đổi sang chữ sáng
        { text: "#f6f3ee", soft: "rgba(246,243,238,.8)", name: "#fbf6ec", accent: mix(p.accent, "#ffffff", 0.45), metallic: p.metallic }
      : { text: p.text, soft: p.soft, name: p.nameColor, accent: p.accent, metallic: p.metallic };

  // 1. Nền
  if (onPhoto) {
    ctx.fillStyle = "#000";
    ctx.fillRect(0, 0, W, H);
    drawPhotos(ctx, photos, 0, 0, W, H, opts.photoY, c);
    const shade = ctx.createLinearGradient(0, 0, 0, H);
    if (album) {
      // Ảnh là chính: chỉ làm tối phần dưới để đặt tên
      shade.addColorStop(0, `rgba(0,0,0,${opts.photoDim * 0.15})`);
      shade.addColorStop(0.45, "rgba(0,0,0,0)");
      shade.addColorStop(0.72, `rgba(0,0,0,${opts.photoDim * 0.9})`);
      shade.addColorStop(1, `rgba(0,0,0,${Math.min(0.92, opts.photoDim * 1.5)})`);
    } else {
      shade.addColorStop(0, `rgba(0,0,0,${opts.photoDim * 0.55})`);
      shade.addColorStop(0.5, `rgba(0,0,0,${opts.photoDim})`);
      shade.addColorStop(1, `rgba(0,0,0,${Math.min(0.92, opts.photoDim * 1.25)})`);
    }
    ctx.fillStyle = shade;
    ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = rgba(p.bg[1], album ? 0.12 : 0.22);
    ctx.fillRect(0, 0, W, H);
  } else if (bd !== "plain") {
    const tone = backdropTone(p);
    // Nền sân khấu đáp lại lúc đổi cảnh; ngoài chế độ Sân khấu thì chỉ chạy nền
    if (!drawStageBackdrop(ctx, W, H, c, bd, tone, opts.density, opts.speed ?? 1, stage ? stage.tt / 1000 : -1)) drawBackdrop(ctx, W, H, c, bd, tone, opts.density, opts.speed ?? 1);
  } else {
    drawBackground(ctx, W, H, c, p);
    drawMotif(ctx, W, H, c, p);
  }
  drawEffect(ctx, W, H, c, p, effect, opts.density);

  // Vùng an toàn: nền phủ kín màn, còn ảnh, chữ và khung viền thu vào trong lề
  const safe = Math.min(0.15, Math.max(0, opts.safe ?? 0));
  if (safe > 0) {
    ctx.save();
    ctx.translate(W * safe, H * safe);
    ctx.scale(1 - 2 * safe, 1 - 2 * safe);
  }

  // 2. Vùng ảnh / khung vòm và vùng chữ
  let box: Box = { x: 0, y: 0, w: W, h: H };
  const pad = unitAll * 0.08;
  const floor = onPhoto ? 0 : LED_BACKDROPS[bd].floor ?? 0;
  if (floor && !["split", "arch", "collage"].includes(opts.layout)) box = { x: 0, y: 0, w: W, h: H * (1 - floor) };
  if (opts.layout === "split" || opts.layout === "arch") {
    let pic: Box;
    if (tallScreen) {
      const ph = H * 0.44;
      pic = opts.layout === "arch" ? { x: W * 0.2, y: H * 0.07, w: W * 0.6, h: ph } : { x: W * 0.1, y: H * 0.07, w: W * 0.8, h: ph };
      box = { x: 0, y: pic.y + pic.h, w: W, h: H - pic.y - pic.h };
    } else {
      const ph = H * (wideScreen ? 0.8 : 0.76);
      const pw = opts.layout === "arch" ? ph * 0.68 : Math.min(W * 0.42, ph * (wideScreen ? 1.25 : 0.82));
      pic = { x: W * (wideScreen ? 0.07 : 0.08), y: (H - ph) / 2, w: pw, h: ph };
      box = { x: pic.x + pic.w, y: 0, w: W - pic.x - pic.w, h: H };
    }
    ctx.save();
    // Viền lệch phía sau ảnh
    const off = unitAll * 0.018;
    ctx.strokeStyle = rgba(ink.accent, 0.7);
    ctx.lineWidth = Math.max(1.5, unitAll * 0.0022);
    const shift = { x: pic.x + off, y: pic.y + off, w: pic.w, h: pic.h };
    if (opts.layout === "arch") arch(ctx, shift);
    else {
      ctx.beginPath();
      ctx.rect(shift.x, shift.y, shift.w, shift.h);
    }
    ctx.stroke();
    // Ảnh, hoặc chữ lồng khi chưa có ảnh
    const shape = () => {
      if (opts.layout === "arch") arch(ctx, pic);
      else {
        ctx.beginPath();
        ctx.rect(pic.x, pic.y, pic.w, pic.h);
      }
    };
    ctx.save();
    shape();
    ctx.clip();
    if (!drawPhotos(ctx, photos, pic.x, pic.y, pic.w, pic.h, opts.photoY, c)) {
      const g = ctx.createLinearGradient(0, pic.y, 0, pic.y + pic.h);
      g.addColorStop(0, p.light ? mix(p.bg[0], "#ffffff", 0.5) : mix(p.bg[0], "#ffffff", 0.08));
      g.addColorStop(1, p.light ? p.bg[1] : mix(p.bg[1], "#000000", 0.2));
      ctx.fillStyle = g;
      ctx.fillRect(pic.x, pic.y, pic.w, pic.h);
      const R = Math.min(pic.w, pic.h) * 0.3;
      drawMonogram(ctx, pic.x + pic.w / 2, pic.y + pic.h * (opts.layout === "arch" ? 0.56 : 0.5), R, mono, c, p, opts, ink);
    }
    ctx.restore();
    shape();
    ctx.strokeStyle = ink.accent;
    ctx.stroke();
    ctx.restore();
  }

  if (album) {
    box = tallScreen ? { x: 0, y: H * 0.62, w: W, h: H * 0.38 } : { x: 0, y: H * (wideScreen ? 0.5 : 0.6), w: W, h: H * (wideScreen ? 0.5 : 0.4) };
  }
  if (opts.layout === "collage") {
    const region: Box = tallScreen
      ? { x: W * 0.04, y: H * 0.05, w: W * 0.92, h: H * 0.48 }
      : { x: W * 0.04, y: H * 0.08, w: Math.min(W * 0.52, H * 1.25), h: H * 0.84 };
    box = tallScreen ? { x: 0, y: region.y + region.h, w: W, h: H - region.y - region.h } : { x: region.x + region.w, y: 0, w: W - region.x - region.w, h: H };
    drawCollage(ctx, region, photos, c, p, opts, ink, mono, unitAll);
  }

  // 3. Chữ
  const bw = box.w - pad * (box.w < W ? 1.2 : 2);
  const bh = box.h - pad * (box.h < H ? 1.2 : 2);
  const bcx = box.x + box.w / 2 - (box.x > 0 ? pad * 0.3 : 0);
  const unit = Math.min(bw, bh);
  const wideBox = bw / bh > 2.2;
  const tallBox = bh > bw * 1.15;
  // Tĩnh: mọi khối cùng lúc. Chuyển cảnh: chỉ khối của cảnh hiện tại, thời gian tính lại từ đầu cảnh.
  const scenesMode = opts.mode === "scenes" || !!stage;
  const show = opts.show ?? DEFAULT_OPTIONS.show;
  let blocks: Block[];
  let tt = t;
  let LL = loopMs;
  const hasFamily = [data.groomFather, data.groomMother, data.brideFather, data.brideMother].some((x) => x?.trim());
  if (stage) {
    // Cảnh chỉ có gia đình mà chưa nhập tên bố mẹ thì hiện tên đôi
    blocks = stage.scene.blocks.includes("family") && !hasFamily ? ["eyebrow", "names"] : stage.scene.blocks;
    tt = stage.tt;
    LL = stage.ms;
  } else if (scenesMode) {
    const list = ledScenes(data, opts);
    const sceneMs = loopMs / list.length;
    const i = Math.max(0, Math.min(list.length - 1, Math.floor(t / sceneMs) || 0));
    blocks = list[i] ?? list[0];
    tt = t - i * sceneMs;
    LL = sceneMs;
  } else {
    blocks = ["mono", "eyebrow", "names"];
    if (show.date) blocks.push("date", "lunar");
    blocks.push("time", "venue");
    if (show.family) blocks.push("family");
    if (show.message) blocks.push("message");
  }
  const monoLayout = opts.layout === "monogram";
  // Chữ lồng đặt bên trái chữ khi khung rộng; cảnh không có chữ lồng thì chữ về giữa
  const monoSide = monoLayout && blocks.includes("mono") && (wideBox || (!tallBox && bw / bh > 1.45));
  const monoR = monoSide ? Math.min(bh * 0.3, bw * 0.15) : 0;
  const maxW = (bw - monoR * 2.6) * 0.94;
  const textCx = bcx + monoR * 1.3;
  const groom = data.groom.trim() || "Chú rể";
  const bride = data.bride.trim() || "Cô dâu";
  const { weekday, dots } = formatViDate(data.date);
  const dateLine = [weekday, dots].filter(Boolean).join("  ·  ");
  const dm = /^(\d{4})-(\d{2})-(\d{2})$/.exec(data.date);
  const dp = dm ? { y: dm[1], m: String(+dm[2]), d: String(+dm[3]) } : null;
  const lunar = (data.lunar ?? "").trim() || lunarText(data.date);
  const nf = LED_FONTS[opts.nameFont];
  const sub = (s: number, w = 500) => (opts.subFont === "serif" ? `${w + 100} ${s * 1.12}px "Cormorant Garamond", Georgia, serif` : `${w} ${s}px "Be Vietnam Pro", system-ui, sans-serif`);
  const subItalic = (s: number) => `italic 500 ${s * 1.15}px "Cormorant Garamond", Georgia, serif`;

  const build = (k: number, blocks: Block[]): Row[] => {
    const has = (b: Block) => blocks.includes(b);
    const s = (v: number) => v * k;
    const plain = !!stage;
    const eyebrowSize = s(unit * (wideBox ? 0.07 : 0.042) * (plain ? 1.45 : 1));
    const nameSize = s(unit * (wideBox ? 0.3 : tallBox ? 0.19 : 0.17) * opts.textScale * nf.scale * (monoLayout ? 0.82 : 1) * (plain && !wideBox ? 1.28 : 1));
    const dateSize = s(unit * (wideBox ? 0.07 : 0.045));
    const smallSize = s(unit * (wideBox ? 0.055 : 0.034) * (plain ? 1.7 : 1));
    const rows: Row[] = [];
    const lw = Math.max(1, unit * 0.0022);
    if (has("mono") && monoLayout && !monoSide) {
      const R = s(unit * (tallBox ? 0.2 : 0.15));
      rows.push({ h: R * 2.55, draw: (y) => drawMonogram(ctx, textCx, y - R * 1.15, R, mono, c, p, opts, ink) });
    }
    const kicker = has("stageTitle") ? stage?.scene.title ?? "" : has("eyebrow") ? data.eyebrow.trim() : "";
    if (kicker) {
      rows.push({
        // Tiêu đề phía trên bảng hai họ cần cách xa hơn
        h: eyebrowSize * 2.4,
        draw: (yy) => {
          const y = yy - (has("family") ? eyebrowSize * 0.9 : 0);
          if (plain) {
            fitFont(ctx, kicker, (z) => sub(z), eyebrowSize, maxW);
            ctx.fillStyle = ink.text;
            ctx.fillText(kicker, textCx, y);
            return;
          }
          setSpacing(ctx, eyebrowSize * 0.42);
          const text = kicker.toUpperCase();
          fitFont(ctx, text, (z) => sub(z), eyebrowSize, maxW * 0.72);
          ctx.fillStyle = ink.soft;
          ctx.fillText(text, textCx, y);
          const w = ctx.measureText(text).width;
          setSpacing(ctx, 0);
          ornament(ctx, textCx, y - eyebrowSize * 0.36, unit * 0.06, w / 2 + unit * 0.03, rgba(ink.accent, 0.8), lw);
        },
      });
    }
    const nameRow = (text: string) => ({
      h: nameSize * 1.08,
      draw: (y: number) => {
        fitFont(ctx, text, nf.css, nameSize, maxW);
        fillName(ctx, text, textCx, y, unit, c, p, ink.name, ink.metallic);
      },
    });
    if (!has("names")) {
      // không có tên đôi trong cảnh này
    } else if (wideBox || (monoLayout && !tallBox)) {
      rows.push(nameRow(`${groom}  &  ${bride}`));
    } else {
      rows.push(nameRow(groom));
      rows.push({
        h: nameSize * 0.6,
        draw: (y) => {
          ctx.font = nf.css(nameSize * 0.5);
          ctx.fillStyle = ink.accent;
          ctx.fillText("&", textCx, y);
        },
      });
      rows.push(nameRow(bride));
    }
    if (plain && has("date") && dp) {
      const big = nameSize * (has("names") ? 0.42 : 0.9);
      if (!has("names")) rows.push({
        h: eyebrowSize * 1.6,
        draw: (y) => {
          ctx.font = sub(eyebrowSize);
          ctx.fillStyle = ink.text;
          ctx.fillText(weekday, textCx, y);
        },
      });
      rows.push({
        h: big * 1.45,
        draw: (y) => {
          const text = `${dp.d}.${dp.m}.${dp.y}`;
          fitFont(ctx, text, nf.css, big, maxW);
          ctx.fillStyle = ink.name;
          ctx.fillText(text, textCx, y);
        },
      });
    } else if (has("date") && dateLine && opts.dateStyle === "calendar" && dp) {
      // Màn đứng hẹp: thu cả hàng "THÁNG · ngày · NĂM" cho vừa bề ngang
      const row = dateSize * ((wideBox ? 3.2 : 4.4) * 1.1 + 1.15 * 20);
      const fit = Math.min(1, maxW / row);
      const big = dateSize * (wideBox ? 3.2 : 4.4) * fit;
      const side = dateSize * 1.15 * fit;
      rows.push({
        h: dateSize * 2.4,
        draw: (y) => {
          setSpacing(ctx, dateSize * 0.5);
          ctx.font = sub(dateSize * 0.95, 600);
          const wd = weekday.toUpperCase();
          ctx.fillStyle = ink.soft;
          ctx.fillText(wd, textCx, y);
          const w = ctx.measureText(wd).width;
          setSpacing(ctx, 0);
          ornament(ctx, textCx, y - dateSize * 0.33, unit * 0.05, w / 2 + unit * 0.025, rgba(ink.accent, 0.8), lw);
        },
      });
      rows.push({
        h: big * 1.12,
        draw: (y) => {
          // Số kiểu cao đều (Cormorant dùng số kiểu cũ, thấp như chữ thường)
          ctx.font = `400 ${big}px "Playfair Display", Georgia, serif`;
          const dayW = ctx.measureText(dp.d).width;
          fillName(ctx, dp.d, textCx, y, unit, c, p, ink.name, ink.metallic);
          setSpacing(ctx, side * 0.45);
          ctx.font = sub(side, 500);
          ctx.fillStyle = ink.text;
          const gap = dayW / 2 + side * 1.4;
          const yy = y - big * 0.3;
          ctx.textAlign = "right";
          ctx.fillText(`THÁNG ${dp.m}`, textCx - gap, yy);
          ctx.textAlign = "left";
          ctx.fillText(`NĂM ${dp.y}`, textCx + gap, yy);
          ctx.textAlign = "center";
          setSpacing(ctx, 0);
          ctx.fillStyle = rgba(ink.accent, 0.7);
          ctx.fillRect(textCx - gap - side * 0.2 - side * 6.2, yy + side * 0.45, side * 6.2, lw);
          ctx.fillRect(textCx + gap + side * 0.2, yy + side * 0.45, side * 6.2, lw);
        },
      });
    } else if (has("date") && dateLine) {
      rows.push({
        h: dateSize * 2.7,
        draw: (y) => {
          setSpacing(ctx, dateSize * 0.2);
          fitFont(ctx, dateLine, (z) => sub(z), dateSize, maxW * 0.86);
          ctx.fillStyle = ink.text;
          ctx.fillText(dateLine, textCx, y);
          const w = ctx.measureText(dateLine).width;
          const fs = parseFloat(ctx.font.match(/([\d.]+)px/)?.[1] ?? String(dateSize));
          setSpacing(ctx, 0);
          diamond(ctx, textCx - w / 2 - fs * 0.9, y - fs * 0.36, fs * 0.16, ink.accent);
          diamond(ctx, textCx + w / 2 + fs * 0.9, y - fs * 0.36, fs * 0.16, ink.accent);
        },
      });
    }
    if (has("lunar") && opts.lunarOn !== false && lunar) {
      rows.push({
        h: smallSize * 2.3,
        draw: (y) => {
          fitFont(ctx, lunar, plain ? sub : subItalic, smallSize * (plain ? 1 : 1.25), maxW);
          ctx.fillStyle = ink.soft;
          ctx.fillText(lunar, textCx, y);
        },
      });
    }
    if (has("time") && data.time.trim() && !album) {
      rows.push({
        h: smallSize * 1.9,
        draw: (y) => {
          setSpacing(ctx, plain ? 0 : smallSize * 0.12);
          fitFont(ctx, data.time.trim(), (z) => sub(z), smallSize, maxW);
          ctx.fillStyle = ink.soft;
          ctx.fillText(data.time.trim(), textCx, y);
          setSpacing(ctx, 0);
        },
      });
    }
    if (has("venue") && data.venue.trim() && !album) {
      rows.push({
        h: smallSize * 1.9,
        draw: (y) => {
          fitFont(ctx, data.venue.trim(), (z) => sub(z, 400), smallSize, maxW);
          ctx.fillStyle = ink.soft;
          ctx.fillText(data.venue.trim(), textCx, y);
        },
      });
    }
    if (has("family")) {
      const sides = [
        { title: plain ? "Nhà trai" : "NHÀ TRAI", lines: [data.groomFather, data.groomMother].map((x) => x?.trim()).filter(Boolean) as string[] },
        { title: plain ? "Nhà gái" : "NHÀ GÁI", lines: [data.brideFather, data.brideMother].map((x) => x?.trim()).filter(Boolean) as string[] },
      ].filter((x) => x.lines.length);
      const fs = smallSize * (blocks.length <= 2 ? 1.75 : 1);
      const n = Math.max(1, ...sides.map((x) => x.lines.length));
      if (sides.length && plain && tallBox) {
        // Màn đứng: hai họ xếp trên dưới, tên cỡ lớn
        const z = smallSize * 1.5;
        for (const sd of sides)
          [sd.title, ...sd.lines].forEach((ln, j) =>
            rows.push({
              h: z * (j ? 1.6 : 2.6),
              draw: (y) => {
                fitFont(ctx, ln, (q) => sub(q, j ? 500 : 600), j ? z : z * 0.85, maxW);
                ctx.fillStyle = j ? ink.text : ink.accent;
                ctx.fillText(ln, textCx, y);
              },
            }),
          );
      } else if (sides.length) {
        rows.push({
          h: fs * (2.6 + n * 1.75),
          draw: (y) => {
            const top = y - fs * (1.6 + n * 1.75);
            const colW = sides.length === 2 ? maxW * 0.46 : maxW;
            sides.forEach((sd, i) => {
              const cx = sides.length === 2 ? textCx + (i ? 1 : -1) * maxW * 0.25 : textCx;
              setSpacing(ctx, plain ? 0 : fs * 0.4);
              ctx.font = sub(fs * 0.85, 600);
              ctx.fillStyle = ink.accent;
              ctx.fillText(sd.title, cx, top + fs);
              setSpacing(ctx, 0);
              sd.lines.forEach((ln, j) => {
                fitFont(ctx, ln, (z) => sub(z, 500), fs * 1.05, colW);
                ctx.fillStyle = ink.text;
                ctx.fillText(ln, cx, top + fs * (2.9 + j * 1.75));
              });
            });
            if (sides.length === 2) {
              ctx.fillStyle = rgba(ink.accent, 0.5);
              ctx.fillRect(textCx - lw / 2, top + fs * 0.2, lw, fs * (1.6 + n * 1.75));
            }
          },
        });
      }
    }
    if (has("bigMessage") || has("stageMsg")) {
      const text = has("stageMsg") ? stage?.scene.msg ?? "" : data.message.trim() || "Cảm ơn quý khách đã đến chung vui cùng gia đình";
      let msgSize = nameSize * (has("stageMsg") && stage?.scene.big ? 0.92 : plain ? 0.74 : 0.48);
      ctx.font = nf.css(msgSize);
      // Câu dài trên màn hẹp: thu chữ cho đủ câu trong 4 dòng, không cắt mất chữ
      // Dòng cuối chỉ còn một chữ thì cũng thu bớt (tối đa 25%).
      if (plain) {
        const full = msgSize;
        for (;;) {
          const l = wrap(ctx, text, maxW * 0.94, 99);
          const lone = l.length > 2 && !l[l.length - 1].includes(" ") && msgSize > full * 0.75;
          if (msgSize <= 20 || (l.length <= 4 && !lone)) break;
          ctx.font = nf.css((msgSize *= 0.95));
        }
      }
      const lines = plain ? wrapEven(ctx, text, maxW * 0.94) : wrap(ctx, text, maxW * 0.9);
      const h = msgSize * 1.25 * lines.length + msgSize * 0.4;
      rows.push({
        h,
        draw: (yy) => {
          // Khối nhiều dòng: bù phần nhấc lên theo chiều cao hàng để dòng đầu không chạm tiêu đề
          const y = plain ? yy + h * 0.22 - msgSize * 0.36 : yy;
          ctx.font = nf.css(msgSize);
          ctx.fillStyle = ink.name;
          lines.forEach((ln, j) => ctx.fillText(ln, textCx, y - msgSize * 1.25 * (lines.length - 1 - j)));
        },
      });
    }
    if (has("stageSub") && stage?.scene.sub) {
      const text = stage.scene.sub;
      rows.push({
        h: smallSize * 3,
        draw: (y) => {
          fitFont(ctx, text, sub, smallSize * 1.1, maxW);
          ctx.fillStyle = ink.soft;
          ctx.fillText(text, textCx, y);
        },
      });
    }
    if (has("namesSmall")) {
      rows.push({
        h: smallSize * 3,
        draw: (y) => {
          if (plain) {
            fitFont(ctx, `${groom} & ${bride}`, (z) => sub(z), smallSize * 1.1, maxW);
            ctx.fillStyle = ink.text;
            ctx.fillText(`${groom} & ${bride}`, textCx, y);
            return;
          }
          const text = `${groom}  &  ${bride}`.toUpperCase();
          setSpacing(ctx, smallSize * 0.35);
          fitFont(ctx, text, (z) => sub(z, 500), smallSize, maxW * 0.8);
          ctx.fillStyle = ink.soft;
          ctx.fillText(text, textCx, y);
          const w = ctx.measureText(text).width;
          setSpacing(ctx, 0);
          ornament(ctx, textCx, y - smallSize * 0.36, unit * 0.05, w / 2 + unit * 0.03, rgba(ink.accent, 0.8), lw);
        },
      });
    }
    if (has("message") && data.message.trim() && !album) {
      rows.push({
        h: smallSize * 2.6,
        draw: (y) => {
          fitFont(ctx, data.message.trim(), subItalic, smallSize * 1.15, maxW);
          ctx.fillStyle = ink.soft;
          ctx.fillText(data.message.trim(), textCx, y);
        },
      });
    }
    return rows;
  };

  let rows = build(1, blocks);
  const total0 = rows.reduce((n, r) => n + r.h, 0);
  if (total0 > bh) rows = build(bh / total0, blocks);
  const total = rows.reduce((n, r) => n + r.h, 0);

  if (monoSide) {
    ctx.save();
    if (scenesMode && opts.intro !== "none") ctx.globalAlpha = reveal(tt, 0, LL);
    drawMonogram(ctx, bcx - bw / 2 + monoR * 1.2, box.y + box.h / 2, monoR, mono, c, p, opts, ink);
    ctx.restore();
  }

  if (onPhoto) {
    ctx.shadowColor = "rgba(0,0,0,.45)";
    ctx.shadowBlur = unitAll * 0.02;
  }
  let y = box.y + (box.h - total) / 2;
  rows.forEach((r, i) => {
    y += r.h;
    const a = opts.intro === "none" ? (scenesMode ? reveal(tt, 0, LL, true) : 1) : reveal(tt, i, LL);
    if (a <= 0.001) return;
    ctx.save();
    ctx.globalAlpha = opts.intro === "write" ? Math.min(1, a * 2) : a;
    const yy = y - r.h * 0.22;
    if (opts.intro === "rise") ctx.translate(0, (1 - a) * unit * 0.035);
    if (opts.intro === "glow" && a < 1 && "filter" in ctx) ctx.filter = `blur(${((1 - a) * unit * 0.012).toFixed(1)}px)`;
    if (opts.intro === "write" && a < 1) {
      ctx.beginPath();
      const left = textCx - maxW / 2 - unit * 0.1;
      ctx.rect(left, yy - r.h * 1.2, (maxW + unit * 0.2) * a, r.h * 1.6);
      ctx.clip();
    }
    r.draw(yy);
    ctx.restore();
  });
  ctx.shadowBlur = 0;

  drawFrame(ctx, W, H, c, p, opts.frame, ink.accent);
  if (safe > 0) ctx.restore();
  if (!stage) drawFinish(ctx, W, H, c, p, onPhoto);
  ctx.restore();
}

/** Độ hiện của dòng thứ i: hiện dần lúc mở đầu, mờ đi ở 1,2 giây cuối vòng lặp. */
function reveal(t: number, i: number, loopMs: number, fadeOnly = false) {
  const inA = fadeOnly ? easeOut(t / 700) : easeOut((t - 500 - i * 380) / 1400);
  const out = 1 - clamp01((t - (loopMs - 1200)) / 1000);
  return Math.min(inA, out);
}

/** Font tên đôi phải tải xong mới vẽ được lên canvas (canvas không tự vẽ lại khi font về). */
export async function loadLedFonts(nameFont: LedFontId, text: string) {
  if (typeof document === "undefined" || !document.fonts) return;
  const f = LED_FONTS[nameFont];
  await Promise.all([
    document.fonts.load(f.css(64), `${text} ĐđƯưƠơ& 0123456789.`).catch(() => null),
    document.fonts.load('600 64px "Cormorant Garamond"', text).catch(() => null),
    document.fonts.load('italic 500 64px "Cormorant Garamond"', text).catch(() => null),
    document.fonts.load('500 32px "Be Vietnam Pro"', text).catch(() => null),
    document.fonts.load('400 64px "Playfair Display"', "0123456789").catch(() => null),
  ]);
}
