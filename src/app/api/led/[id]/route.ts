import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { parseSave, titleOf } from "@/lib/ledScreen";
import { clientIp, rateLimit } from "@/lib/rateLimit";

/** Cập nhật màn hình: ai có mã chỉnh sửa (id) thì sửa được; link trình chiếu giữ nguyên. */
export async function PUT(req: Request, ctx: { params: Promise<{ id: string }> }) {
  const { id } = await ctx.params;
  if (!rateLimit(`led-save:${clientIp(req)}`, 120, 600_000)) return NextResponse.json({ error: "Lưu quá nhanh, thử lại sau" }, { status: 429 });
  if (!/^[A-Za-z0-9_-]{16,40}$/.test(id)) return NextResponse.json({ error: "Không tìm thấy màn hình" }, { status: 404 });
  const parsed = parseSave(await req.json().catch(() => null));
  if (!parsed.ok) return NextResponse.json({ error: parsed.error }, { status: 400 });
  const { state, photos } = parsed.value;
  const r = await db.ledScreen.updateMany({ where: { id }, data: { title: titleOf(state), data: JSON.stringify(state), photos: JSON.stringify(photos) } });
  if (!r.count) return NextResponse.json({ error: "Không tìm thấy màn hình" }, { status: 404 });
  const row = await db.ledScreen.findUnique({ where: { id }, select: { id: true, slug: true } });
  return NextResponse.json(row);
}

export async function DELETE(req: Request, ctx: { params: Promise<{ id: string }> }) {
  const { id } = await ctx.params;
  if (!rateLimit(`led-del:${clientIp(req)}`, 30, 600_000)) return NextResponse.json({ error: "Thử lại sau" }, { status: 429 });
  await db.ledScreen.deleteMany({ where: { id } });
  return NextResponse.json({ ok: true });
}
