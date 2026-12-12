import "server-only";
import { randomBytes } from "node:crypto";
import { z } from "zod";
import { db } from "@/lib/db";
import { isUploadUrl } from "@/lib/storage";

/** Trạng thái trình chỉnh sửa lưu kèm màn hình. Kiểm tra lỏng: trình vẽ tự bù giá trị thiếu bằng mặc định. */
export const ledStateSchema = z.object({
  data: z.record(z.string(), z.string().max(300)),
  opts: z.record(z.string(), z.unknown()),
  ratio: z.string().max(10),
  customSize: z.object({ w: z.number().min(320).max(7680), h: z.number().min(320).max(7680) }).optional(),
  seconds: z.number().min(5).max(600),
});
export type LedState = z.infer<typeof ledStateSchema>;

export const ledSaveSchema = z.object({
  state: ledStateSchema,
  photos: z.array(z.string().max(300)).max(12).refine((xs) => xs.every(isUploadUrl), "Ảnh không hợp lệ"),
});

const MAX_JSON = 24_000;

export function parseSave(body: unknown): { ok: true; value: z.infer<typeof ledSaveSchema> } | { ok: false; error: string } {
  const r = ledSaveSchema.safeParse(body);
  if (!r.success) return { ok: false, error: "Dữ liệu màn hình không hợp lệ" };
  if (JSON.stringify(r.data.state).length > MAX_JSON) return { ok: false, error: "Nội dung quá dài" };
  return { ok: true, value: r.data };
}

const ALPHA = "abcdefghijkmnpqrstuvwxyz23456789";
/** Mã ngắn cho link trình chiếu, bỏ các ký tự dễ nhầm (l, o, 0, 1). */
export function newSlug(len = 7) {
  const bytes = randomBytes(len);
  return Array.from(bytes, (b) => ALPHA[b % ALPHA.length]).join("");
}
/** Link /chieu/<slug> dùng chung cho màn hình LED và slideshow, nên mã phải chưa có ở cả hai bảng. */
export async function uniqueSlug() {
  for (let i = 0; i < 6; i++) {
    const slug = newSlug();
    const [a, b] = await Promise.all([db.ledScreen.findUnique({ where: { slug }, select: { id: true } }), db.slideshow.findUnique({ where: { slug }, select: { id: true } })]);
    if (!a && !b) return slug;
  }
  return newSlug(9);
}

/** Mã chỉnh sửa: 128 bit ngẫu nhiên, không đoán được. */
export const newEditId = () => randomBytes(16).toString("base64url");

export function titleOf(state: LedState) {
  const g = state.data.groom?.trim() || "Chú rể";
  const b = state.data.bride?.trim() || "Cô dâu";
  return `${g} & ${b}`.slice(0, 120);
}

export type LedScreenDTO = { id: string; slug: string; title: string; state: LedState; photos: string[]; updatedAt: string };

export function toDTO(row: { id: string; slug: string; title: string; data: string; photos: string; updatedAt: Date }): LedScreenDTO | null {
  try {
    const state = ledStateSchema.parse(JSON.parse(row.data));
    const photos = (JSON.parse(row.photos) as unknown[]).filter((x): x is string => typeof x === "string");
    return { id: row.id, slug: row.slug, title: row.title, state, photos, updatedAt: row.updatedAt.toISOString() };
  } catch {
    return null;
  }
}

export async function getLedById(id: string) {
  if (!/^[A-Za-z0-9_-]{16,40}$/.test(id)) return null;
  const row = await db.ledScreen.findUnique({ where: { id } });
  return row ? toDTO(row) : null;
}

export async function getLedBySlug(slug: string) {
  if (!/^[a-z0-9]{4,16}$/.test(slug)) return null;
  const row = await db.ledScreen.findUnique({ where: { slug } });
  return row ? toDTO(row) : null;
}
