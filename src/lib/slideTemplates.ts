// Mẫu slideshow (trình chỉnh sửa /slideshow): dùng được cả client lẫn server (đơn đặt thiệp ghi tên mẫu video).
import type { SlideOpts } from "@/components/tools/slideshowScenes";

/** tag: dòng mẫu đặc biệt, hiện thành nhãn trên danh sách mẫu (Signature = phá cách, Ambient = chiếu nền liên tục). */
export type SlideTemplate = { id: string; group: "story" | "loop"; name: string; note: string; tag?: "Signature" | "Ambient"; opts: Partial<SlideOpts> };

/**
 * Ít mẫu nhưng mỗi mẫu một cá tính rõ: kiểu đặt ảnh, chuyển cảnh và bảng màu phối sẵn.
 * Nhóm "story" chiếu một lần như phim ngắn; nhóm "loop" quay vòng suốt buổi lễ.
 */
export const SLIDE_TEMPLATES: SlideTemplate[] = [
  { id: "hoang-hon", group: "story", name: "Hoàng hôn trên phim", note: "Ảnh tràn màn hình, lộ sáng phim nhựa", opts: { look: "hoang-hon-phim", mode: "story", frame: "full", transition: "flash", overlay: "none" } },
  { id: "dien-anh", group: "story", name: "Điện ảnh đen trắng", note: "Khung phim rạp, phụ đề dưới ảnh", opts: { look: "den-trang", mode: "story", frame: "cinema", transition: "fade", overlay: "none" } },
  { id: "polaroid", group: "story", name: "Album polaroid", note: "Ảnh in rơi xuống bàn, chú thích viết tay", opts: { look: "dat-nung-diu", mode: "story", frame: "polaroid", transition: "drop", overlay: "none" } },
  { id: "thu-tay", group: "story", name: "Thư tay ngà", note: "Ảnh lồng khung trên nền giấy ngà", opts: { look: "nga-co-dien", mode: "story", frame: "mat", transition: "push", overlay: "none" } },
  { id: "mat-a-mat-b", group: "story", tag: "Signature", name: "Mặt A · Mặt B", note: "Đĩa than trượt khỏi bìa, mỗi ảnh một bài, nửa sau lật mặt B", opts: { look: "den-vang-co", mode: "story", frame: "outtakes", transition: "fade", overlay: "none" } },
  { id: "hanh-trinh", group: "story", tag: "Signature", name: "Hành Trình", note: "Đường đi trên bản đồ, mỗi ảnh một điểm dừng", opts: { look: "nga-co-dien", mode: "story", frame: "route", transition: "fade", overlay: "none" } },
  { id: "le-duong", group: "loop", name: "Lễ đường ngọc bích", note: "Ảnh tràn màn, dải tên đôi phía dưới", opts: { look: "ngoc-luc-bao", mode: "loop", frame: "full", transition: "fade", overlay: "lower" } },
  { id: "song-hy", group: "loop", name: "Song Hỷ sơn mài", note: "Nền đỏ son, ảnh lồng khung vàng", opts: { look: "son-mai", mode: "loop", frame: "mat", transition: "zoom", overlay: "lower" } },
  { id: "dem-navy", group: "loop", name: "Đêm navy", note: "Ảnh một bên, tên đôi một bên", opts: { look: "dem-navy", mode: "loop", frame: "split", transition: "wipe", overlay: "none" } },
  { id: "ambient-bento", group: "loop", tag: "Ambient", name: "Ambient Bento", note: "Lưới nhiều ảnh đổi từng ô, nền đổi màu chậm", opts: { look: "xanh-xo-thom", mode: "loop", frame: "ambient", transition: "fade", overlay: "none" } },
  { id: "hong-phan", group: "loop", name: "Hồng phấn", note: "Ảnh tràn màn, chữ lồng tên ở góc", opts: { look: "hong-phan", mode: "loop", frame: "full", transition: "zoom", overlay: "corner" } },
];

export const getSlideTemplate = (id: string) => SLIDE_TEMPLATES.find((t) => t.id === id);
