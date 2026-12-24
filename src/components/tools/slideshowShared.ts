"use client";

import { DEMO_COUPLE } from "@/lib/invitation";
import { SLIDE_DEMO_PHOTOS } from "@/lib/thiep";
import { SLIDE_FRAMES, type SlideFrame, type SlideOpts, type SlideText } from "./slideshowScenes";

export const MAX_SLIDE_PHOTOS = 40;

export { SLIDE_TEMPLATES, type SlideTemplate } from "@/lib/slideTemplates";
import { SLIDE_TEMPLATES } from "@/lib/slideTemplates";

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
      frame: pick(o.frame, Object.keys(SLIDE_FRAMES) as SlideFrame[], DEFAULT_OPTS.frame),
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
export const SAMPLE_CAPTIONS = ["Ngày đầu gặp gỡ", "Mùa hoa năm ấy", "Buổi chụp nhiều tiếng cười", "Lời hứa bên cửa sổ", "Ngày anh ngỏ lời", "Và hôm nay"];
