import "server-only";
import { z } from "zod";
import { db } from "@/lib/db";
import { isUploadUrl } from "@/lib/storage";

export const MAX_SLIDE_PHOTOS = 40;

/** Trạng thái trình chỉnh sửa slideshow. Kiểm tra lỏng: trình vẽ tự bù giá trị thiếu bằng mặc định. */
export const slideStateSchema = z.object({
  text: z.record(z.string(), z.string().max(120)),
  opts: z.record(z.string(), z.unknown()),
  captions: z.array(z.string().max(80)).max(MAX_SLIDE_PHOTOS),
  music: z.object({ kind: z.enum(["none", "builtin", "library"]), id: z.string().max(60).optional() }),
});
export type SlideState = z.infer<typeof slideStateSchema>;

const saveSchema = z.object({
  state: slideStateSchema,
  photos: z.array(z.string().max(300)).max(MAX_SLIDE_PHOTOS).refine((xs) => xs.every(isUploadUrl), "Ảnh không hợp lệ"),
});

const MAX_JSON = 24_000;

export function parseSlideSave(body: unknown): { ok: true; value: z.infer<typeof saveSchema> } | { ok: false; error: string } {
  const r = saveSchema.safeParse(body);
  if (!r.success) return { ok: false, error: "Dữ liệu slideshow không hợp lệ" };
  if (JSON.stringify(r.data.state).length > MAX_JSON) return { ok: false, error: "Nội dung quá dài" };
  return { ok: true, value: r.data };
}

export function slideTitle(state: SlideState) {
  const g = state.text.groom?.trim() || "Chú rể";
  const b = state.text.bride?.trim() || "Cô dâu";
  return `${g} & ${b}`.slice(0, 120);
}

export type SlideshowDTO = { id: string; slug: string; title: string; state: SlideState; photos: string[]; updatedAt: string };

function toDTO(row: { id: string; slug: string; title: string; data: string; photos: string; updatedAt: Date }): SlideshowDTO | null {
  try {
    const state = slideStateSchema.parse(JSON.parse(row.data));
    const photos = (JSON.parse(row.photos) as unknown[]).filter((x): x is string => typeof x === "string");
    return { id: row.id, slug: row.slug, title: row.title, state, photos, updatedAt: row.updatedAt.toISOString() };
  } catch {
    return null;
  }
}

export async function getSlideshowById(id: string) {
  if (!/^[A-Za-z0-9_-]{16,40}$/.test(id)) return null;
  const row = await db.slideshow.findUnique({ where: { id } });
  return row ? toDTO(row) : null;
}

export async function getSlideshowBySlug(slug: string) {
  if (!/^[a-z0-9]{4,16}$/.test(slug)) return null;
  const row = await db.slideshow.findUnique({ where: { slug } });
  return row ? toDTO(row) : null;
}
