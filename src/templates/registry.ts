import { googleFontsUrl } from "@/lib/fonts";
import type { DemoPhotoKey, EffectKind } from "@/lib/invitation";
import type { GateKind } from "./signature";
import { familyOf, luminance, PALETTES } from "./palettes";

// Danh sách mẫu thiệp. Thêm mẫu mới: thêm 1 object vào TEMPLATES
// (chọn hero/ornament có sẵn hoặc viết thêm biến thể trong InvitationView).

export type HeroVariant =
  | "frame"
  | "songhy"
  | "editorial"
  | "floral"
  | "starry"
  | "split"
  | "postcard"
  | "lotus"
  | "wave"
  | "deco"
  | "polaroid"
  | "cinema"
  | "magazine"
  | "blossom"
  | "watercolor"
  | "marble"
  | "velvet"
  | "crest"
  | "geo"
  | "triptych"
  | "bento"
  | "typo"
  | "boarding"
  | "scrapbook"
  | "envelope"
  | "herbarium"
  | "vinyl"
  | "ink"
  | "moon"
  | "offset"
  | "pearl"
  // Signature Series (src/templates/signature.tsx)
  | "pass"
  | "reveal"
  | "gazette"
  | "desk"
  | "bloc"
  | "chat"
  | "lantern"
  | "puzzle"
  | "museum"
  | "slate";
export type Ornament = "line" | "songhy" | "none" | "leaf" | "star" | "heart" | "lotus" | "wave" | "deco" | "blossom" | "laurel" | "sprig" | "enso";

/** Hệ bố cục cho các mục bên trong thiệp — làm các mẫu khác nhau ở cả phần thân. */
export type LayoutFamily = "classic" | "editorial" | "romantic" | "heritage" | "luxe" | "modern" | "journal" | "zen";

export const LAYOUT_NAMES: Record<LayoutFamily, string> = {
  classic: "Cổ điển",
  editorial: "Tạp chí",
  romantic: "Lãng mạn",
  heritage: "Di sản",
  luxe: "Dạ tiệc",
  modern: "Bento",
  journal: "Sổ tay",
  zen: "Thiền",
};

export type FrameShape = "arch" | "circle" | "rounded" | "rect" | "octagon" | "polaroid";

type TemplateBase = {
  id: string;
  name: string;
  description: string;
  category: "Cổ điển" | "Truyền thống" | "Hiện đại" | "Thiên nhiên" | "Lãng mạn" | "Sang trọng";
  premium: boolean; // mặc định — admin có thể đổi trong trang quản trị
  hero: HeroVariant;
  ornament: Ornament;
  headingUppercase?: boolean;
  /** Dòng mẫu: "signature" = Signature Series (phá cách, có màn mở thiệp tương tác riêng). Không có = mẫu cổ điển. */
  series?: "signature";
  /** Kiểu mở thiệp riêng (Signature). Không có = hai cánh thiệp mở ra như các mẫu khác. */
  gate?: GateKind;
  /** Mô tả ngắn cách tương tác, hiện trên thẻ mẫu (vd "Xé cuống vé"). */
  interaction?: string;
  fonts: { heading: string; body: string; script: string };
  colors: {
    bg: string;
    surface: string;
    text: string;
    muted: string;
    primary: string;
    accent: string;
    onPrimary: string;
    heroBg: string; // nền khu vực đầu thiệp
    heroText: string;
  };
};

export type TemplateDef = TemplateBase & {
  /** Biến thể màu: id thiết kế gốc và tên bảng màu. Mẫu gốc không có. */
  baseId?: string;
  colorName?: string;
  effect: Exclude<EffectKind, "">; // hiệu ứng nền mặc định
  frame: FrameShape; // kiểu khung ảnh chân dung
  demoCover: DemoPhotoKey; // ảnh bìa khi xem thử
  layout: LayoutFamily;
};

/** URL Google Fonts cho 3 font của mẫu (danh sách font ở src/lib/fonts.ts). */
export function fontUrl(t: Pick<TemplateDef, "fonts">) {
  return googleFontsUrl([t.fonts.heading, t.fonts.body, t.fonts.script]);
}

const BASE: TemplateBase[] = [
  {
    id: "classic-ivory",
    name: "Ivory Cổ Điển",
    description: "Tông kem – vàng ánh kim, khung viền thanh lịch, chữ thư pháp mềm mại.",
    category: "Cổ điển",
    premium: false,
    hero: "frame",
    ornament: "line",
    fonts: { heading: "'Cormorant Garamond', serif", body: "'Lora', serif", script: "'Great Vibes', cursive" },
    colors: {
      bg: "#faf6ef",
      surface: "#ffffff",
      text: "#3d3428",
      muted: "#8a7d6b",
      primary: "#b08d57",
      accent: "#e9dcc4",
      onPrimary: "#ffffff",
      heroBg: "#f3ebdd",
      heroText: "#3d3428",
    },
  },
  {
    id: "song-hy",
    name: "Song Hỷ Truyền Thống",
    description: "Đỏ – vàng rực rỡ với chữ Hỷ, mang đậm nét cưới hỏi Việt Nam.",
    category: "Truyền thống",
    premium: false,
    hero: "songhy",
    ornament: "songhy",
    fonts: { heading: "'Playfair Display', serif", body: "'Be Vietnam Pro', sans-serif", script: "'Charm', cursive" },
    colors: {
      bg: "#fff8ef",
      surface: "#ffffff",
      text: "#4a1a12",
      muted: "#8c5a4a",
      primary: "#b3121f",
      accent: "#d9a520",
      onPrimary: "#fff6dc",
      heroBg: "#9e0f1a",
      heroText: "#f8dc8a",
    },
  },
  {
    id: "minimal-mono",
    name: "Minimal Đơn Sắc",
    description: "Phong cách tạp chí hiện đại, đen – trắng, ảnh lớn, chữ in hoa giãn cách.",
    category: "Hiện đại",
    premium: false,
    hero: "editorial",
    ornament: "none",
    headingUppercase: true,
    fonts: { heading: "'Montserrat', sans-serif", body: "'Be Vietnam Pro', sans-serif", script: "'Playfair Display', serif" },
    colors: {
      bg: "#ffffff",
      surface: "#f5f5f4",
      text: "#111111",
      muted: "#6b6b6b",
      primary: "#111111",
      accent: "#d4d4d4",
      onPrimary: "#ffffff",
      heroBg: "#111111",
      heroText: "#ffffff",
    },
  },
  {
    id: "garden-sage",
    name: "Khu Vườn Xanh",
    description: "Xanh lá sage dịu mát, hoạ tiết lá cây — hợp đám cưới ngoài trời.",
    category: "Thiên nhiên",
    premium: true,
    hero: "floral",
    ornament: "leaf",
    fonts: { heading: "'Cormorant Garamond', serif", body: "'Be Vietnam Pro', sans-serif", script: "'Dancing Script', cursive" },
    colors: {
      bg: "#f4f6f0",
      surface: "#ffffff",
      text: "#2f3a2a",
      muted: "#6f7d66",
      primary: "#62775a",
      accent: "#d8c3a5",
      onPrimary: "#ffffff",
      heroBg: "#e6ecdf",
      heroText: "#2f3a2a",
    },
  },
  {
    id: "starry-night",
    name: "Đêm Đầy Sao",
    description: "Nền xanh đêm huyền ảo, ánh sao lấp lánh và chữ vàng sang trọng.",
    category: "Lãng mạn",
    premium: true,
    hero: "starry",
    ornament: "star",
    fonts: { heading: "'Playfair Display', serif", body: "'Be Vietnam Pro', sans-serif", script: "'Great Vibes', cursive" },
    colors: {
      bg: "#0f1b33",
      surface: "#17284b",
      text: "#f3ead7",
      muted: "#a9b3c9",
      primary: "#d9b56f",
      accent: "#2a3d66",
      onPrimary: "#0f1b33",
      heroBg: "#0b1428",
      heroText: "#f3ead7",
    },
  },
  {
    id: "blush-pastel",
    name: "Hồng Pastel",
    description: "Hồng phấn ngọt ngào, bố cục chia đôi ảnh – chữ, điểm xuyết trái tim.",
    category: "Lãng mạn",
    premium: false,
    hero: "split",
    ornament: "heart",
    fonts: { heading: "'Playfair Display', serif", body: "'Quicksand', sans-serif", script: "'Dancing Script', cursive" },
    colors: {
      bg: "#fff6f7",
      surface: "#ffffff",
      text: "#4b2e35",
      muted: "#9a7480",
      primary: "#d4788b",
      accent: "#f6d3da",
      onPrimary: "#ffffff",
      heroBg: "#fde8ec",
      heroText: "#4b2e35",
    },
  },
  {
    id: "vintage-postcard",
    name: "Bưu Thiếp Vintage",
    description: "Giấy kraft cổ điển, tem thư và dấu bưu điện — như một lá thư tay gửi khách mời.",
    category: "Cổ điển",
    premium: false,
    hero: "postcard",
    ornament: "line",
    fonts: { heading: "'Lora', serif", body: "'Patrick Hand', cursive", script: "'Dancing Script', cursive" },
    colors: {
      bg: "#f3ead9",
      surface: "#fbf6ec",
      text: "#4a3626",
      muted: "#8b6f55",
      primary: "#8a5a35",
      accent: "#e2cfae",
      onPrimary: "#fbf6ec",
      heroBg: "#e6d5b8",
      heroText: "#4a3626",
    },
  },
  {
    id: "lotus-hue",
    name: "Sen Tím Huế",
    description: "Tím Huế mộng mơ cùng hoa sen vàng, nét duyên dáng của áo dài cố đô.",
    category: "Truyền thống",
    premium: true,
    hero: "lotus",
    ornament: "lotus",
    fonts: { heading: "'Cormorant Garamond', serif", body: "'Be Vietnam Pro', sans-serif", script: "'Charm', cursive" },
    colors: {
      bg: "#f7f2f8",
      surface: "#ffffff",
      text: "#3b2448",
      muted: "#7d6889",
      primary: "#6b3f86",
      accent: "#d9b968",
      onPrimary: "#fff8e6",
      heroBg: "#4a2a5e",
      heroText: "#f5e6c4",
    },
  },
  {
    id: "ocean-breeze",
    name: "Gió Biển",
    description: "Xanh biển trong trẻo, sóng nước nhẹ nhàng — dành cho tiệc cưới bãi biển.",
    category: "Thiên nhiên",
    premium: false,
    hero: "wave",
    ornament: "wave",
    fonts: { heading: "'Josefin Sans', sans-serif", body: "'Quicksand', sans-serif", script: "'Pacifico', cursive" },
    colors: {
      bg: "#f3f9fb",
      surface: "#ffffff",
      text: "#1f3d4d",
      muted: "#5f7f8f",
      primary: "#2a7f9e",
      accent: "#f1e3c8",
      onPrimary: "#ffffff",
      heroBg: "#d8eef5",
      heroText: "#1f3d4d",
    },
  },
  {
    id: "emerald-deco",
    name: "Lục Bảo Art Deco",
    description: "Xanh ngọc lục bảo và vàng kim, đường nét Art Deco hình học đầy quyền quý.",
    category: "Cổ điển",
    premium: true,
    hero: "deco",
    ornament: "deco",
    headingUppercase: true,
    fonts: { heading: "'Josefin Sans', sans-serif", body: "'Be Vietnam Pro', sans-serif", script: "'Great Vibes', cursive" },
    colors: {
      bg: "#f4f1e8",
      surface: "#ffffff",
      text: "#163a33",
      muted: "#5d7069",
      primary: "#b8954a",
      accent: "#dfe8e3",
      onPrimary: "#0f2e28",
      heroBg: "#0f3b33",
      heroText: "#efe3c2",
    },
  },
  {
    id: "polaroid-fun",
    name: "Polaroid Trẻ Trung",
    description: "Ảnh polaroid xếp ngẫu hứng, màu cam san hô tươi vui cho cặp đôi năng động.",
    category: "Hiện đại",
    premium: false,
    hero: "polaroid",
    ornament: "heart",
    fonts: { heading: "'Josefin Sans', sans-serif", body: "'Quicksand', sans-serif", script: "'Pacifico', cursive" },
    colors: {
      bg: "#fffaf2",
      surface: "#ffffff",
      text: "#3a2e2a",
      muted: "#8a7a72",
      primary: "#ef6f53",
      accent: "#ffe1d6",
      onPrimary: "#ffffff",
      heroBg: "#fff1e3",
      heroText: "#3a2e2a",
    },
  },
  {
    id: "noir-gold",
    name: "Noir Gold",
    description: "Đen tuyền và vàng sâm-panh, mở đầu như một thước phim — sang trọng, điện ảnh.",
    category: "Hiện đại",
    premium: true,
    hero: "cinema",
    ornament: "deco",
    headingUppercase: true,
    fonts: { heading: "'Cormorant Garamond', serif", body: "'Be Vietnam Pro', sans-serif", script: "'Great Vibes', cursive" },
    colors: {
      bg: "#111012",
      surface: "#1b191c",
      text: "#ece6da",
      muted: "#a39c90",
      primary: "#cfae6e",
      accent: "#2a272b",
      onPrimary: "#111012",
      heroBg: "#0a090b",
      heroText: "#ece6da",
    },
  },
  {
    id: "magazine-cover",
    name: "Tạp Chí Cưới",
    description: "Cặp đôi lên trang bìa tạp chí: măng-sét lớn, tít phụ, bố cục biên tập táo bạo.",
    category: "Hiện đại",
    premium: false,
    hero: "magazine",
    ornament: "none",
    headingUppercase: true,
    fonts: { heading: "'Playfair Display', serif", body: "'Be Vietnam Pro', sans-serif", script: "'Playfair Display', serif" },
    colors: {
      bg: "#f7f5f2",
      surface: "#ffffff",
      text: "#141414",
      muted: "#6e6a66",
      primary: "#c2272d",
      accent: "#ebe6df",
      onPrimary: "#ffffff",
      heroBg: "#141414",
      heroText: "#ffffff",
    },
  },
  {
    id: "peach-blossom",
    name: "Hoa Đào Xuân",
    description: "Cành đào ngày Tết, đỏ son và hồng phấn — ấm áp, sum vầy cho đám cưới mùa xuân.",
    category: "Truyền thống",
    premium: false,
    hero: "blossom",
    ornament: "blossom",
    fonts: { heading: "'Playfair Display', serif", body: "'Be Vietnam Pro', sans-serif", script: "'Charm', cursive" },
    colors: {
      bg: "#fff7f4",
      surface: "#ffffff",
      text: "#4b1f22",
      muted: "#93645f",
      primary: "#c23b3f",
      accent: "#f6cfd0",
      onPrimary: "#fff7f4",
      heroBg: "#fdeee9",
      heroText: "#4b1f22",
    },
  },
  {
    id: "watercolor-lilac",
    name: "Lilac Màu Nước",
    description: "Những vệt màu nước tím hoa cà loang nhẹ, chữ viết tay bay bổng như tranh vẽ.",
    category: "Lãng mạn",
    premium: true,
    hero: "watercolor",
    ornament: "heart",
    fonts: { heading: "'Cormorant Garamond', serif", body: "'Quicksand', sans-serif", script: "'Great Vibes', cursive" },
    colors: {
      bg: "#faf8fc",
      surface: "#ffffff",
      text: "#3a3046",
      muted: "#857a91",
      primary: "#8a6bb0",
      accent: "#e9e0f3",
      onPrimary: "#ffffff",
      heroBg: "#f6f1fb",
      heroText: "#3a3046",
    },
  },
  {
    id: "marble-luxe",
    name: "Cẩm Thạch",
    description: "Nền đá cẩm thạch vân xám, chữ lồng ánh nhũ vàng và khung oval viền đôi — tinh tế như thiệp in nổi.",
    category: "Sang trọng",
    premium: true,
    hero: "marble",
    ornament: "line",
    fonts: { heading: "'Prata', serif", body: "'Spectral', serif", script: "'Imperial Script', cursive" },
    colors: {
      bg: "#f7f5f2",
      surface: "#ffffff",
      text: "#2b2a28",
      muted: "#85807a",
      primary: "#a8843f",
      accent: "#ebe6de",
      onPrimary: "#ffffff",
      heroBg: "#efebe5",
      heroText: "#2b2a28",
    },
  },
  {
    id: "burgundy-velvet",
    name: "Nhung Đỏ Rượu",
    description: "Màn nhung đỏ rượu vang kéo mở như sân khấu, ánh vàng ấm trên nền tối — cho tiệc cưới buổi tối.",
    category: "Sang trọng",
    premium: true,
    hero: "velvet",
    ornament: "deco",
    fonts: { heading: "'Yeseva One', serif", body: "'Lora', serif", script: "'Great Vibes', cursive" },
    colors: {
      bg: "#1d0d12",
      surface: "#2a141b",
      text: "#f2e6dc",
      muted: "#c4a9a0",
      primary: "#d4af6a",
      accent: "#3a1c25",
      onPrimary: "#1d0d12",
      heroBg: "#14080c",
      heroText: "#f6ead8",
    },
  },
  {
    id: "royal-crest",
    name: "Huy Hiệu Hoàng Gia",
    description: "Xanh hải quân và nguyệt quế vàng, chữ lồng như gia huy, ngày cưới viết bằng số La Mã.",
    category: "Sang trọng",
    premium: true,
    hero: "crest",
    ornament: "laurel",
    headingUppercase: true,
    fonts: { heading: "'EB Garamond', serif", body: "'Be Vietnam Pro', sans-serif", script: "'Allura', cursive" },
    colors: {
      bg: "#f5f3ee",
      surface: "#ffffff",
      text: "#1e2a44",
      muted: "#6b7389",
      primary: "#1e2a44",
      accent: "#e6e1d6",
      onPrimary: "#f5f3ee",
      heroBg: "#1e2a44",
      heroText: "#efe8d8",
    },
  },
  {
    id: "rose-gold",
    name: "Vàng Hồng",
    description: "Hồng phấn ánh kim, khung lục giác tự vẽ nét khi mở thiệp — hiện đại mà vẫn nữ tính.",
    category: "Sang trọng",
    premium: false,
    hero: "geo",
    ornament: "deco",
    fonts: { heading: "'Fraunces', serif", body: "'Quicksand', sans-serif", script: "'Ephesis', cursive" },
    colors: {
      bg: "#fbf5f2",
      surface: "#ffffff",
      text: "#4a3532",
      muted: "#9a817c",
      primary: "#b7826f",
      accent: "#f3e2dc",
      onPrimary: "#ffffff",
      heroBg: "#f6e9e4",
      heroText: "#4a3532",
    },
  },
  {
    id: "terracotta-arch",
    name: "Đất Nung",
    description: "Ba ô vòm ghép thành một bức ảnh, tông đất nung ấm và chữ đậm cỡ lớn.",
    category: "Hiện đại",
    premium: false,
    hero: "triptych",
    ornament: "none",
    fonts: { heading: "'Bricolage Grotesque', sans-serif", body: "'Be Vietnam Pro', sans-serif", script: "'Fraunces', serif" },
    colors: {
      bg: "#f6efe7",
      surface: "#fffaf4",
      text: "#3b2a22",
      muted: "#8c7464",
      primary: "#c0603e",
      accent: "#ecd9c6",
      onPrimary: "#ffffff",
      heroBg: "#f1e4d6",
      heroText: "#3b2a22",
    },
  },
  {
    id: "citrus-bento",
    name: "Chanh Vàng Bento",
    description: "Lưới ô bento tươi sáng: ảnh, tên, ngày và số ngày còn lại hiện cùng lúc ngay khi mở.",
    category: "Hiện đại",
    premium: false,
    hero: "bento",
    ornament: "none",
    fonts: { heading: "'Space Grotesk', sans-serif", body: "'Be Vietnam Pro', sans-serif", script: "'Pangolin', cursive" },
    colors: {
      bg: "#fbfaf3",
      surface: "#ffffff",
      text: "#1f2218",
      muted: "#6f7363",
      primary: "#e3b505",
      accent: "#eef0dc",
      onPrimary: "#1f2218",
      heroBg: "#f1f2e6",
      heroText: "#1f2218",
    },
  },
  {
    id: "cobalt-type",
    name: "Cobalt Táo Bạo",
    description: "Tên cô dâu chú rể cỡ khổng lồ, ảnh cưới in lồng trong từng nét chữ trên nền xanh cobalt.",
    category: "Hiện đại",
    premium: true,
    hero: "typo",
    ornament: "none",
    headingUppercase: true,
    fonts: { heading: "'Unbounded', sans-serif", body: "'Be Vietnam Pro', sans-serif", script: "'Allura', cursive" },
    colors: {
      bg: "#f4f6fb",
      surface: "#ffffff",
      text: "#0e1a3d",
      muted: "#5a6587",
      primary: "#2443d6",
      accent: "#dfe5fa",
      onPrimary: "#ffffff",
      heroBg: "#2443d6",
      heroText: "#ffffff",
    },
  },
  {
    id: "mint-boarding",
    name: "Chuyến Bay Hạnh Phúc",
    description: "Thiệp mời dạng thẻ lên máy bay: khởi hành từ chú rể, hạ cánh nơi cô dâu, ghi tên từng khách.",
    category: "Hiện đại",
    premium: false,
    hero: "boarding",
    ornament: "heart",
    fonts: { heading: "'Space Grotesk', sans-serif", body: "'Quicksand', sans-serif", script: "'Pacifico', cursive" },
    colors: {
      bg: "#f2f8f5",
      surface: "#ffffff",
      text: "#17332b",
      muted: "#5f7a71",
      primary: "#2f8f74",
      accent: "#d6efe5",
      onPrimary: "#ffffff",
      heroBg: "#dff1ea",
      heroText: "#17332b",
    },
  },
  {
    id: "kraft-scrapbook",
    name: "Sổ Tay Kraft",
    description: "Trang sổ giấy kraft dán ảnh bằng băng keo, chữ viết tay và sticker trái tim — vui và gần gũi.",
    category: "Lãng mạn",
    premium: false,
    hero: "scrapbook",
    ornament: "heart",
    fonts: { heading: "'Itim', cursive", body: "'Mali', cursive", script: "'Pangolin', cursive" },
    colors: {
      bg: "#efe4d2",
      surface: "#f8f1e4",
      text: "#3d2f22",
      muted: "#7f6a55",
      primary: "#c0504d",
      accent: "#f2d27a",
      onPrimary: "#ffffff",
      heroBg: "#d9c4a3",
      heroText: "#3d2f22",
    },
  },
  {
    id: "love-letter",
    name: "Thư Tay",
    description: "Phong bì gắn dấu sáp tự mở nắp, lá thư có ảnh cưới trượt lên — như nhận một lá thư tay thật.",
    category: "Cổ điển",
    premium: true,
    hero: "envelope",
    ornament: "line",
    fonts: { heading: "'EB Garamond', serif", body: "'Lora', serif", script: "'Imperial Script', cursive" },
    colors: {
      bg: "#f8f3ec",
      surface: "#fffdf9",
      text: "#2f2a3a",
      muted: "#7b7588",
      primary: "#7b2d3b",
      accent: "#ead9c8",
      onPrimary: "#ffffff",
      heroBg: "#e8ddd0",
      heroText: "#2f2a3a",
    },
  },
  {
    id: "wildflower-herbarium",
    name: "Hoa Đồng Nội",
    description: "Tiêu bản hoa ép khô, ảnh kẹp góc giấy và nhãn mẫu vật ghi ngày cưới — mộc mạc kiểu nhà vườn.",
    category: "Thiên nhiên",
    premium: false,
    hero: "herbarium",
    ornament: "sprig",
    fonts: { heading: "'Spectral', serif", body: "'Spectral', serif", script: "'Ephesis', cursive" },
    colors: {
      bg: "#f4f1e6",
      surface: "#fbf9f1",
      text: "#2e3324",
      muted: "#707461",
      primary: "#9c6b1f",
      accent: "#ece3c8",
      onPrimary: "#ffffff",
      heroBg: "#f0ecdd",
      heroText: "#2e3324",
    },
  },
  {
    id: "retro-vinyl",
    name: "Đĩa Than Retro",
    description: "Bìa album là ảnh cưới, đĩa than trượt ra và quay, các nghi lễ xếp như danh sách bài hát mặt A.",
    category: "Hiện đại",
    premium: true,
    hero: "vinyl",
    ornament: "star",
    fonts: { heading: "'Fraunces', serif", body: "'Space Grotesk', sans-serif", script: "'Pacifico', cursive" },
    colors: {
      bg: "#f5ead8",
      surface: "#fff6e8",
      text: "#2d1e17",
      muted: "#7f6553",
      primary: "#d9542b",
      accent: "#f1c96a",
      onPrimary: "#ffffff",
      heroBg: "#2d1e17",
      heroText: "#f5ead8",
    },
  },
  {
    id: "ink-wash",
    name: "Thuỷ Mặc",
    description: "Núi mực loang, cuộn tranh treo chứa ảnh cưới và triện son đỏ — thanh tịnh, đậm chất Á Đông.",
    category: "Truyền thống",
    premium: true,
    hero: "ink",
    ornament: "enso",
    fonts: { heading: "'Spectral', serif", body: "'Be Vietnam Pro', sans-serif", script: "'Charm', cursive" },
    colors: {
      bg: "#f5f3ee",
      surface: "#ffffff",
      text: "#1d1d1b",
      muted: "#74736d",
      primary: "#b3261e",
      accent: "#e6e3dc",
      onPrimary: "#ffffff",
      heroBg: "#f1eee7",
      heroText: "#1d1d1b",
    },
  },
  {
    id: "full-moon",
    name: "Trăng Rằm",
    description: "Ảnh cưới tròn như vầng trăng nhô lên giữa trời đêm tím — hợp đám cưới ngày rằm, tiệc tối.",
    category: "Lãng mạn",
    premium: false,
    hero: "moon",
    ornament: "star",
    fonts: { heading: "'Prata', serif", body: "'Quicksand', sans-serif", script: "'Allura', cursive" },
    colors: {
      bg: "#f3f2f8",
      surface: "#ffffff",
      text: "#24233b",
      muted: "#6e6d88",
      primary: "#5b57a6",
      accent: "#e3e1f1",
      onPrimary: "#ffffff",
      heroBg: "#14132b",
      heroText: "#f1ede0",
    },
  },
  {
    id: "linen-offset",
    name: "Lanh Mộc",
    description: "Nền vải lanh, ảnh lớn đặt lệch, tên viết dọc theo mép — tối giản kiểu tạp chí nội thất.",
    category: "Hiện đại",
    premium: false,
    hero: "offset",
    ornament: "enso",
    fonts: { heading: "'Fraunces', serif", body: "'Be Vietnam Pro', sans-serif", script: "'Imperial Script', cursive" },
    colors: {
      bg: "#efebe4",
      surface: "#f7f4ef",
      text: "#2b2925",
      muted: "#7b766d",
      primary: "#5d5a52",
      accent: "#dcd5ca",
      onPrimary: "#ffffff",
      heroBg: "#e9e4db",
      heroText: "#2b2925",
    },
  },
];

const EXTRAS: Record<string, Pick<TemplateDef, "effect" | "frame" | "demoCover" | "layout">> = {
  "classic-ivory": { effect: "petals", frame: "arch", demoCover: "coupleVeilKiss", layout: "classic" },
  "song-hy": { effect: "gold", frame: "circle", demoCover: "coupleClose", layout: "heritage" },
  "minimal-mono": { effect: "none", frame: "rect", demoCover: "coupleBW", layout: "editorial" },
  "garden-sage": { effect: "leaves", frame: "arch", demoCover: "coupleForest", layout: "romantic" },
  "starry-night": { effect: "stars", frame: "circle", demoCover: "coupleSunset", layout: "classic" },
  "blush-pastel": { effect: "hearts", frame: "rounded", demoCover: "coupleField", layout: "romantic" },
  "vintage-postcard": { effect: "none", frame: "rect", demoCover: "coupleCanoe", layout: "heritage" },
  "lotus-hue": { effect: "gold", frame: "arch", demoCover: "brideBlossom", layout: "heritage" },
  "ocean-breeze": { effect: "none", frame: "circle", demoCover: "coupleBeach", layout: "classic" },
  "emerald-deco": { effect: "gold", frame: "octagon", demoCover: "coupleCastle", layout: "heritage" },
  "polaroid-fun": { effect: "hearts", frame: "polaroid", demoCover: "coupleLaugh", layout: "romantic" },
  "noir-gold": { effect: "gold", frame: "rect", demoCover: "coupleHallway", layout: "editorial" },
  "magazine-cover": { effect: "none", frame: "rect", demoCover: "coupleBlue", layout: "editorial" },
  "peach-blossom": { effect: "petals", frame: "circle", demoCover: "coupleForehead", layout: "heritage" },
  "watercolor-lilac": { effect: "petals", frame: "rounded", demoCover: "coupleVineyard", layout: "romantic" },
  "marble-luxe": { effect: "gold", frame: "arch", demoCover: "coupleEstate", layout: "luxe" },
  "burgundy-velvet": { effect: "gold", frame: "arch", demoCover: "coupleDance", layout: "luxe" },
  "royal-crest": { effect: "none", frame: "octagon", demoCover: "coupleWalk", layout: "luxe" },
  "rose-gold": { effect: "petals", frame: "rounded", demoCover: "brideSea", layout: "luxe" },
  "terracotta-arch": { effect: "none", frame: "arch", demoCover: "coupleHill", layout: "modern" },
  "citrus-bento": { effect: "none", frame: "rounded", demoCover: "coupleLaugh", layout: "modern" },
  "cobalt-type": { effect: "none", frame: "rect", demoCover: "coupleBW", layout: "modern" },
  "mint-boarding": { effect: "none", frame: "rounded", demoCover: "coupleBeach", layout: "modern" },
  "kraft-scrapbook": { effect: "hearts", frame: "polaroid", demoCover: "coupleField", layout: "journal" },
  "love-letter": { effect: "petals", frame: "rect", demoCover: "brideLetter", layout: "journal" },
  "wildflower-herbarium": { effect: "leaves", frame: "rect", demoCover: "coupleForest", layout: "journal" },
  "retro-vinyl": { effect: "none", frame: "circle", demoCover: "coupleSunset", layout: "journal" },
  "ink-wash": { effect: "none", frame: "rect", demoCover: "coupleClose", layout: "zen" },
  "full-moon": { effect: "stars", frame: "circle", demoCover: "coupleCanoe", layout: "zen" },
  "linen-offset": { effect: "none", frame: "rect", demoCover: "coupleVineyard", layout: "zen" },
};

const ORIGINALS: TemplateDef[] = BASE.map((t) => ({
  ...t,
  ...(EXTRAS[t.id] ?? { effect: "none", frame: "rounded", demoCover: "coupleClose", layout: "classic" }),
}));

/** Thiết kế có màu vẽ cố định trong phần đầu thiệp: giữ nguyên, không tạo biến thể màu. */
const NO_VARIANTS = new Set(["song-hy", "burgundy-velvet", "ocean-breeze"]);
const VARIANTS_PER_DESIGN = 3;

/** Khoảng cách màu chủ đạo (để không tạo biến thể gần trùng màu gốc). */
const hueDistance = (a: string, b: string) => {
  const rgb = (h: string) => {
    const n = parseInt(h.replace("#", ""), 16);
    return [n >> 16, (n >> 8) & 255, n & 255];
  };
  if (!/^#[0-9a-f]{6}$/i.test(a) || !/^#[0-9a-f]{6}$/i.test(b)) return 999;
  const [x, y] = [rgb(a), rgb(b)];
  return Math.hypot(x[0] - y[0], x[1] - y[1], x[2] - y[2]);
};

/**
 * Biến thể màu: mỗi thiết kế gốc × 3 bảng màu cùng họ (đầu thiệp sáng/tối) → thêm nhiều mẫu cho khách chọn
 * mà bố cục không vỡ. Chọn bảng màu xoay vòng theo thứ tự mẫu, bỏ bảng màu quá giống màu gốc.
 * Chỉ thêm vào CUỐI danh sách để mã TC-xx của các mẫu cũ không đổi.
 */
const VARIANTS: TemplateDef[] = ORIGINALS.flatMap((t, i) => {
  if (NO_VARIANTS.has(t.id)) return [];
  const pool = PALETTES[familyOf(t.colors)].filter((p) => hueDistance(p.colors.primary, t.colors.primary) > 60);
  const picked = Array.from({ length: Math.min(VARIANTS_PER_DESIGN, pool.length) }, (_, k) => pool[(i * 2 + k * Math.max(1, Math.floor(pool.length / VARIANTS_PER_DESIGN))) % pool.length]);
  return [...new Map(picked.map((p) => [p.id, p])).values()].map((p) => ({
    ...t,
    id: `${t.id}--${p.id}`,
    baseId: t.id,
    colorName: p.name,
    name: `${t.name} · ${p.name}`,
    description: `${t.description.replace(/.$/, "")}. Phối màu ${p.name.toLowerCase()}.`,
    colors: { ...p.colors },
  }));
});

/**
 * Thiết kế thêm sau đợt biến thể màu: luôn nối vào CUỐI (sau VARIANTS) để mã TC-xx của 107 mẫu cũ không đổi.
 * Mẫu đầu tiên ở đây là TC-108.
 */
const LATE: TemplateDef[] = [
  {
    id: "pearl-fold",
    name: "Xà Cừ Gấp Nếp",
    description: "Nền ánh xà cừ, hai nếp giấy chéo và khung ảnh bo lệch — nhẹ nhàng, hiện đại.",
    category: "Hiện đại",
    premium: false,
    hero: "pearl",
    ornament: "line",
    fonts: { heading: "'Noto Serif Display', serif", body: "'Be Vietnam Pro', sans-serif", script: "'Ephesis', cursive" },
    colors: {
      bg: "#f8f4f1",
      surface: "#fffdfb",
      text: "#3a3340",
      muted: "#7d7385",
      primary: "#8d6f86",
      accent: "#d7ebe5",
      onPrimary: "#ffffff",
      heroBg: "#f4eeec",
      heroText: "#3a3340",
    },
    effect: "none",
    frame: "rounded",
    demoCover: "coupleVeilKiss",
    layout: "editorial",
  },
];

/**
 * Signature Series: 10 mẫu phá cách, mỗi mẫu một phần đầu thiệp và màn mở thiệp tương tác riêng.
 * Phần thân thiệp dùng lại các hệ bố cục có sẵn, nên mọi dữ liệu thiệp đều tương thích. Nối vào CUỐI (TC-109…).
 */
const SIGNATURE: TemplateDef[] = [
  {
    id: "sig-boarding",
    name: "Chuyến Bay Chung Đôi",
    description: "Thẻ lên tàu dọc: quê nhà trai cất cánh, quê nhà gái hạ cánh, khách là hành khách hạng thương gia. Xé cuống vé để mở thiệp.",
    category: "Hiện đại",
    premium: false,
    series: "signature",
    gate: "ticket",
    interaction: "Xé cuống vé",
    hero: "pass",
    ornament: "none",
    fonts: { heading: "'Space Grotesk', sans-serif", body: "'Be Vietnam Pro', sans-serif", script: "'Allura', cursive" },
    colors: { bg: "#f4efe4", surface: "#fffaf1", text: "#16282b", muted: "#5f6f70", primary: "#d9612f", accent: "#f2d9c4", onPrimary: "#ffffff", heroBg: "#0f2a2e", heroText: "#eef3ef" },
    effect: "none",
    frame: "rounded",
    demoCover: "coupleSunset",
    layout: "modern",
  },
  {
    id: "sig-wax",
    name: "Dấu Sáp Hẹn Ước",
    description: "Phong bì giấy da niêm sáp đỏ: chạm để bẻ dấu sáp, rồi cào lớp nhũ vàng để lộ ngày cưới.",
    category: "Sang trọng",
    premium: false,
    series: "signature",
    gate: "wax",
    interaction: "Bẻ sáp · cào ngày",
    hero: "reveal",
    ornament: "laurel",
    fonts: { heading: "'Cormorant Garamond', serif", body: "'EB Garamond', serif", script: "'Great Vibes', cursive" },
    colors: { bg: "#f6efe3", surface: "#fffaf2", text: "#2b1d16", muted: "#7a6556", primary: "#8c1c24", accent: "#e8d6bd", onPrimary: "#fff7ee", heroBg: "#efe4d2", heroText: "#2b1d16" },
    effect: "none",
    frame: "arch",
    demoCover: "coupleVeilKiss",
    layout: "heritage",
  },
  {
    id: "sig-gazette",
    name: "Báo Tin Vui",
    description: "Trang nhất báo giấy: tít lớn, cột tin lịch cưới, mục \u201cthời tiết tình yêu\u201d. Mở tờ báo gấp đôi để đọc.",
    category: "Hiện đại",
    premium: false,
    series: "signature",
    gate: "press",
    interaction: "Mở tờ báo",
    hero: "gazette",
    ornament: "line",
    fonts: { heading: "'Playfair Display', serif", body: "'Spectral', serif", script: "'Allura', cursive" },
    colors: { bg: "#f4f1e8", surface: "#fbf9f3", text: "#1b1a17", muted: "#5d5a52", primary: "#b3261e", accent: "#e6e0cf", onPrimary: "#ffffff", heroBg: "#f2eee3", heroText: "#1b1a17" },
    effect: "none",
    frame: "rect",
    demoCover: "coupleBW",
    layout: "editorial",
  },
  {
    id: "sig-desk",
    name: "Bàn Gỗ Kỷ Niệm",
    description: "Polaroid dán băng keo trên mặt bàn gỗ, giấy nhớ ghi ngày cưới. Chạm để \u201crửa\u201d tấm ảnh và mở thiệp, chạm từng tấm để xem rõ.",
    category: "Lãng mạn",
    premium: false,
    series: "signature",
    gate: "develop",
    interaction: "Rửa ảnh polaroid",
    hero: "desk",
    ornament: "heart",
    fonts: { heading: "'Fraunces', serif", body: "'Nunito', sans-serif", script: "'Dancing Script', cursive" },
    colors: { bg: "#f7f1e7", surface: "#fffdf8", text: "#3a2f26", muted: "#7c6a5a", primary: "#a0522d", accent: "#f1e2c8", onPrimary: "#ffffff", heroBg: "#7a5638", heroText: "#f6efe3" },
    effect: "none",
    frame: "polaroid",
    demoCover: "coupleField",
    layout: "journal",
  },
  {
    id: "sig-bloc",
    name: "Lịch Bloc",
    description: "Cuốn lịch bloc treo tường quen thuộc của mọi nhà: xé từng tờ đếm tới đúng ngày cưới, có đủ thứ, giờ và ngày âm.",
    category: "Truyền thống",
    premium: false,
    series: "signature",
    gate: "tear",
    interaction: "Xé lịch",
    hero: "bloc",
    ornament: "none",
    fonts: { heading: "'Yeseva One', serif", body: "'Be Vietnam Pro', sans-serif", script: "'Charm', cursive" },
    colors: { bg: "#f5efe2", surface: "#fffdf7", text: "#2a211b", muted: "#6d6054", primary: "#b8182b", accent: "#ecdcbf", onPrimary: "#ffffff", heroBg: "#2f5d56", heroText: "#f6f1e4" },
    effect: "none",
    frame: "rect",
    demoCover: "coupleLaugh",
    layout: "heritage",
  },
  {
    id: "sig-call",
    name: "Cuộc Gọi Hạnh Phúc",
    description: "Cô dâu chú rể gọi điện mời cưới: nghe máy rồi đọc đoạn tin nhắn có ảnh, ngày giờ, địa điểm và nút trả lời tham dự.",
    category: "Hiện đại",
    premium: false,
    series: "signature",
    gate: "call",
    interaction: "Nghe máy",
    hero: "chat",
    ornament: "none",
    fonts: { heading: "'Bricolage Grotesque', sans-serif", body: "'Be Vietnam Pro', sans-serif", script: "'Dancing Script', cursive" },
    colors: { bg: "#f2f5f1", surface: "#ffffff", text: "#17241f", muted: "#56665f", primary: "#1b7a55", accent: "#d5e8dc", onPrimary: "#ffffff", heroBg: "#dfe9e1", heroText: "#17241f" },
    effect: "none",
    frame: "rounded",
    demoCover: "coupleClose",
    layout: "modern",
  },
  {
    id: "sig-lantern",
    name: "Phố Đèn Lồng",
    description: "Đêm phố cổ bên sông: những chiếc đèn lồng lụa soi bóng nước. Thắp sáng từng chiếc đèn để mở thiệp.",
    category: "Truyền thống",
    premium: false,
    series: "signature",
    gate: "lights",
    interaction: "Thắp đèn",
    hero: "lantern",
    ornament: "lotus",
    fonts: { heading: "'Prata', serif", body: "'Mulish', sans-serif", script: "'Alex Brush', cursive" },
    colors: { bg: "#fbf3e6", surface: "#fffaf0", text: "#33201a", muted: "#7a6053", primary: "#b5442a", accent: "#f3d9a8", onPrimary: "#ffffff", heroBg: "#16142b", heroText: "#fdeccb" },
    effect: "none",
    frame: "arch",
    demoCover: "coupleSunset",
    layout: "romantic",
  },
  {
    id: "sig-puzzle",
    name: "Mảnh Ghép Cuối",
    description: "Tấm ảnh cưới còn thiếu đúng một mảnh. Đặt mảnh ghép cuối cùng vào chỗ để hoàn thành bức tranh hai người.",
    category: "Hiện đại",
    premium: false,
    series: "signature",
    gate: "piece",
    interaction: "Ghép mảnh cuối",
    hero: "puzzle",
    ornament: "none",
    fonts: { heading: "'Unbounded', sans-serif", body: "'Quicksand', sans-serif", script: "'Dancing Script', cursive" },
    colors: { bg: "#f4f1ff", surface: "#ffffff", text: "#251f47", muted: "#665f86", primary: "#5b46c9", accent: "#ffd36e", onPrimary: "#ffffff", heroBg: "#ffcf5c", heroText: "#251f47" },
    effect: "none",
    frame: "rounded",
    demoCover: "coupleField",
    layout: "journal",
  },
  {
    id: "sig-museum",
    name: "Phòng Tranh",
    description: "Một buổi khai mạc triển lãm chỉ có một tác phẩm: hai bạn. Kéo dây bật đèn rọi để xem tranh và biển chú thích.",
    category: "Sang trọng",
    premium: false,
    series: "signature",
    gate: "lamp",
    interaction: "Kéo dây bật đèn",
    hero: "museum",
    ornament: "line",
    fonts: { heading: "'Fraunces', serif", body: "'Mulish', sans-serif", script: "'Allura', cursive" },
    colors: { bg: "#f1f0ec", surface: "#ffffff", text: "#1f2623", muted: "#646c67", primary: "#3f5b4d", accent: "#d9d3c2", onPrimary: "#ffffff", heroBg: "#34493f", heroText: "#f3f1e9" },
    effect: "none",
    frame: "rect",
    demoCover: "coupleVeilKiss",
    layout: "zen",
  },
  {
    id: "sig-slate",
    name: "Cảnh Một",
    description: "Bảng clapper trên phim trường: cảnh 01, đúp duy nhất, đạo diễn là hai gia đình. Đập clapper để bắt đầu bộ phim.",
    category: "Hiện đại",
    premium: false,
    series: "signature",
    gate: "clap",
    interaction: "Đập clapper",
    hero: "slate",
    ornament: "none",
    fonts: { heading: "'Space Grotesk', sans-serif", body: "'Be Vietnam Pro', sans-serif", script: "'Charm', cursive" },
    colors: { bg: "#f3f2ee", surface: "#ffffff", text: "#1a1b1d", muted: "#63656a", primary: "#1a1b1d", accent: "#f2c230", onPrimary: "#ffffff", heroBg: "#1a1b1d", heroText: "#f4f3ee" },
    effect: "none",
    frame: "rect",
    demoCover: "coupleBeach",
    layout: "luxe",
  },
];

export const TEMPLATES: TemplateDef[] = [...ORIGINALS, ...VARIANTS, ...LATE, ...SIGNATURE];
/** Thiết kế gốc của một mẫu (chính nó nếu không phải biến thể màu). */
export const designOf = (t: Pick<TemplateDef, "id" | "baseId">) => t.baseId ?? t.id;
/** Đầu thiệp tối hay sáng (dùng để gợi ý chữ trên ảnh thu nhỏ). */
export const isDarkHero = (t: Pick<TemplateDef, "colors">) => luminance(t.colors.heroBg) <= 0.35;

export function getTemplateDef(id: string): TemplateDef {
  return TEMPLATES.find((t) => t.id === id) ?? TEMPLATES[0];
}
