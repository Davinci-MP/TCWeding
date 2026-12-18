"use client";

import { DEMO_COUPLE, DEMO_PHOTOS, unsplash } from "@/lib/invitation";
import { DEFAULT_OPTIONS, LED_PRESETS, LED_SIZES, type LedData, type LedOptions, type LedRatio } from "./ledScenes";

export const MAX_PHOTOS = 12;
export const SAMPLE_PHOTOS = (["coupleClose", "coupleSunset", "coupleVeilKiss", "coupleField"] as const).map((k) => unsplash(DEMO_PHOTOS[k], 1600));
export const EYEBROWS = ["Lễ Thành Hôn", "Lễ Vu Quy", "Tiệc Cưới", "Lễ Báo Hỷ", "Welcome to our wedding"];

export const DEFAULT_DATA: LedData = {
  eyebrow: "Lễ Thành Hôn",
  groom: DEMO_COUPLE.groom,
  bride: DEMO_COUPLE.bride,
  date: "2026-12-20",
  time: "Đón khách 17:30  ·  Khai tiệc 18:30",
  venue: "Sảnh Ngọc Trai · Nhà hàng tiệc cưới",
  message: "Từ khoảnh khắc này, mình có nhau.",
  lunar: "",
  groomFather: "Ông Nguyễn Văn An",
  groomMother: "Bà Trần Thị Bình",
  brideFather: "Ông Võ Minh Châu",
  brideMother: "Bà Lê Thị Dung",
};

export type EditorOpts = LedOptions & { preset?: string };

/** Toàn bộ thiết kế (trừ ảnh): lưu nháp trên máy và lưu lên server cùng một dạng. */
export type LedDesign = { data: LedData; opts: EditorOpts; ratio: LedRatio; customSize: { w: number; h: number }; seconds: number };

/** Mẫu mở sẵn khi vào trình chỉnh sửa (không phụ thuộc thứ tự danh sách mẫu). */
const START_PRESET = LED_PRESETS.find((p) => p.id === "tinh-tu") ?? LED_PRESETS[0];

export const DEFAULT_DESIGN: LedDesign = {
  data: DEFAULT_DATA,
  opts: { ...DEFAULT_OPTIONS, ...START_PRESET.opts, preset: START_PRESET.id },
  ratio: "16:9",
  customSize: { w: 3840, h: 1080 },
  seconds: 30,
};

/** Bù giá trị thiếu (bản lưu cũ, hoặc dữ liệu lưu trước khi có tuỳ chọn mới). */
export function normalizeDesign(raw: Partial<LedDesign> | null | undefined): LedDesign {
  const o = (raw?.opts ?? {}) as Partial<EditorOpts>;
  const ratio = raw?.ratio && (raw.ratio === "custom" || raw.ratio in LED_SIZES) ? raw.ratio : DEFAULT_DESIGN.ratio;
  return {
    data: { ...DEFAULT_DATA, ...(raw?.data ?? {}) },
    opts: { ...DEFAULT_DESIGN.opts, ...o, custom: { ...DEFAULT_OPTIONS.custom, ...(o.custom ?? {}) }, show: { ...DEFAULT_OPTIONS.show, ...(o.show ?? {}) } },
    ratio,
    customSize: raw?.customSize ?? DEFAULT_DESIGN.customSize,
    seconds: raw?.seconds ?? DEFAULT_DESIGN.seconds,
  };
}

export const even = (n: number) => Math.round(Math.min(3840, Math.max(320, n || 0)) / 2) * 2;
export const sizeOf = (d: LedDesign) => (d.ratio === "custom" ? { w: even(d.customSize.w), h: even(d.customSize.h) } : LED_SIZES[d.ratio]);

/** Ảnh lớn thu về tối đa 2400px để vẽ mỗi khung hình không bị giật. */
export async function loadPhoto(file: Blob): Promise<HTMLCanvasElement> {
  const url = URL.createObjectURL(file);
  try {
    const img = new Image();
    img.src = url;
    await img.decode();
    const k = Math.min(1, 2400 / Math.max(img.naturalWidth, img.naturalHeight));
    const cv = document.createElement("canvas");
    cv.width = Math.round(img.naturalWidth * k);
    cv.height = Math.round(img.naturalHeight * k);
    cv.getContext("2d")!.drawImage(img, 0, 0, cv.width, cv.height);
    return cv;
  } finally {
    URL.revokeObjectURL(url);
  }
}

export async function loadPhotoUrl(url: string) {
  const r = await fetch(url);
  if (!r.ok) throw new Error("Không tải được ảnh");
  return loadPhoto(await r.blob());
}

export function thumbOf(img: HTMLCanvasElement) {
  const th = document.createElement("canvas");
  const k = 200 / Math.max(img.width, img.height);
  th.width = Math.round(img.width * k);
  th.height = Math.round(img.height * k);
  th.getContext("2d")!.drawImage(img, 0, 0, th.width, th.height);
  return th.toDataURL("image/jpeg", 0.8);
}
