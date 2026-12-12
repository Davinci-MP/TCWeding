"use client";

import { DEMO_COUPLE } from "@/lib/invitation";
import { SLIDE_DEMO_PHOTOS } from "@/lib/thiep";
import type { SlideOpts, SlideText } from "./slideshowScenes";

export const MAX_SLIDE_PHOTOS = 40;

export type SlideTemplate = { id: string; group: "story" | "loop"; name: string; note: string; opts: Partial<SlideOpts> };

/**
 * Ít mẫu nhưng mỗi mẫu một cá tính rõ: kiểu đặt ảnh, chuyển cảnh và bảng màu phối sẵn.
 * Nhóm "story" chiếu một lần như phim ngắn; nhóm "loop" quay vòng suốt buổi lễ.
 */
export const SLIDE_TEMPLATES: SlideTemplate[] = [
  { id: "hoang-hon", group: "story", name: "Hoàng hôn trên phim", note: "Ảnh tràn màn hình, lộ sáng phim nhựa", opts: { look: "hoang-hon-phim", mode: "story", frame: "full", transition: "flash", overlay: "none" } },
  { id: "dien-anh", group: "story", name: "Điện ảnh đen trắng", note: "Khung phim rạp, phụ đề dưới ảnh", opts: { look: "den-trang", mode: "story", frame: "cinema", transition: "fade", overlay: "none" } },
  { id: "polaroid", group: "story", name: "Album polaroid", note: "Ảnh in rơi xuống bàn, chú thích viết tay", opts: { look: "dat-nung-diu", mode: "story", frame: "polaroid", transition: "drop", overlay: "none" } },
  { id: "thu-tay", group: "story", name: "Thư tay ngà", note: "Ảnh lồng khung trên nền giấy ngà", opts: { look: "nga-co-dien", mode: "story", frame: "mat", transition: "push", overlay: "none" } },
  { id: "le-duong", group: "loop", name: "Lễ đường ngọc bích", note: "Ảnh tràn màn, dải tên đôi phía dưới", opts: { look: "ngoc-luc-bao", mode: "loop", frame: "full", transition: "fade", overlay: "lower" } },
  { id: "song-hy", group: "loop", name: "Song Hỷ sơn mài", note: "Nền đỏ son, ảnh lồng khung vàng", opts: { look: "son-mai", mode: "loop", frame: "mat", transition: "zoom", overlay: "lower" } },
  { id: "dem-navy", group: "loop", name: "Đêm navy", note: "Ảnh một bên, tên đôi một bên", opts: { look: "dem-navy", mode: "loop", frame: "split", transition: "wipe", overlay: "none" } },
  { id: "hong-phan", group: "loop", name: "Hồng phấn", note: "Ảnh tràn màn, chữ lồng tên ở góc", opts: { look: "hong-phan", mode: "loop", frame: "full", transition: "zoom", overlay: "corner" } },
];

export const DEFAULT_TEXT: SlideText = {
  eyebrow: "Lễ Thành Hôn",
  groom: DEMO_COUPLE.groom,
  bride: DEMO_COUPLE.bride,
  date: "2026-12-20",
  thanks: "Cảm ơn quý khách đã đến chung vui",
  lunar: "",
};

export const DEFAULT_OPTS: SlideOpts & { preset?: string } = {
  look: "hoang-hon-phim",
  mode: "story",
  frame: "full",
  transition: "flash",
  overlay: "none",
  pace: 6000,
  motion: 1,
  lunarOn: true,
  ...SLIDE_TEMPLATES[0].opts,
  preset: SLIDE_TEMPLATES[0].id,
};

export type SavedMusic = { kind: "none" } | { kind: "builtin"; id: string } | { kind: "library"; id: string };
export type Music = SavedMusic | { kind: "file"; name: string; url: string };

export type SlideDesign = { text: SlideText; opts: SlideOpts & { preset?: string }; music: Music };

export const DEFAULT_DESIGN: SlideDesign = { text: DEFAULT_TEXT, opts: DEFAULT_OPTS, music: { kind: "builtin", id: "canon" } };

const pick = <T extends string>(v: unknown, ok: readonly T[], d: T): T => (ok.includes(v as T) ? (v as T) : d);
const num = (v: unknown, lo: number, hi: number, d: number) => (typeof v === "number" && Number.isFinite(v) ? Math.min(hi, Math.max(lo, v)) : d);

/** Bù giá trị thiếu/sai (bản nháp cũ, dữ liệu đã lưu). */
export function normalizeSlide(raw: { text?: Partial<SlideText>; opts?: Partial<SlideDesign["opts"]>; music?: Partial<Music> } | null | undefined): SlideDesign {
  const o = raw?.opts ?? {};
  const t = raw?.text ?? {};
  const text = { ...DEFAULT_TEXT };
  for (const k of Object.keys(DEFAULT_TEXT) as (keyof SlideText)[]) if (typeof t[k] === "string") text[k] = t[k] as string;
  const m = raw?.music as Music | undefined;
  const music: Music = m?.kind === "none" ? m : (m?.kind === "builtin" || m?.kind === "library") && typeof m.id === "string" ? m : m?.kind === "file" && m.url ? m : DEFAULT_DESIGN.music;
  return {
    text,
    music,
    opts: {
      look: typeof o.look === "string" ? o.look : DEFAULT_OPTS.look,
      mode: pick(o.mode, ["story", "loop"], DEFAULT_OPTS.mode),
      frame: pick(o.frame, ["full", "cinema", "mat", "polaroid", "split"], DEFAULT_OPTS.frame),
      transition: pick(o.transition, ["fade", "flash", "zoom", "push", "wipe", "drop"], DEFAULT_OPTS.transition),
      overlay: pick(o.overlay, ["none", "lower", "corner"], DEFAULT_OPTS.overlay),
      pace: num(o.pace, 3000, 12000, DEFAULT_OPTS.pace),
      motion: num(o.motion, 0, 1.6, DEFAULT_OPTS.motion),
      lunarOn: typeof o.lunarOn === "boolean" ? o.lunarOn : DEFAULT_OPTS.lunarOn,
      preset: typeof o.preset === "string" ? o.preset : undefined,
    },
  };
}

/** Ảnh mẫu (khi chưa có ảnh của hai bạn) và chú thích mẫu đi kèm. */
export const SAMPLE_PHOTOS = SLIDE_DEMO_PHOTOS.slice(0, 6);
export const SAMPLE_CAPTIONS = ["Ngày đầu gặp gỡ", "Mùa thu năm ấy", "Lời hứa bên hồ", "Chuyến đi đầu tiên", "Ngày anh ngỏ lời", "Và hôm nay"];
