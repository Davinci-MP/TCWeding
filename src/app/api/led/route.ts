import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { newEditId, parseSave, titleOf, uniqueSlug } from "@/lib/ledScreen";
import { clientIp, rateLimit } from "@/lib/rateLimit";
import { ensureVisitorId, readVisitorId } from "@/lib/visitor";

const MAX_PER_VISITOR = 30;

/** Màn hình đã lưu trên máy này (theo cookie ẩn danh). */
export async function GET() {
  const vid = await readVisitorId();
  if (!vid) return NextResponse.json({ screens: [] });
  const rows = await db.ledScreen.findMany({
    where: { visitorId: vid },
    orderBy: { updatedAt: "desc" },
    take: MAX_PER_VISITOR,
    select: { id: true, slug: true, title: true, updatedAt: true },
  });
  return NextResponse.json({ screens: rows }, { headers: { "Cache-Control": "no-store" } });
}

/** Lưu màn hình mới, trả về mã chỉnh sửa (id) và mã trình chiếu (slug). */
export async function POST(req: Request) {
  if (!rateLimit(`led-new:${clientIp(req)}`, 20, 3_600_000)) return NextResponse.json({ error: "Bạn lưu quá nhiều màn hình, thử lại sau" }, { status: 429 });
  const parsed = parseSave(await req.json().catch(() => null));
  if (!parsed.ok) return NextResponse.json({ error: parsed.error }, { status: 400 });
  const vid = await ensureVisitorId();
  const count = await db.ledScreen.count({ where: { visitorId: vid } });
  if (count >= MAX_PER_VISITOR) return NextResponse.json({ error: `Mỗi máy lưu tối đa ${MAX_PER_VISITOR} màn hình` }, { status: 409 });
  const user = await getCurrentUser();
  const { state, photos } = parsed.value;
  for (let attempt = 0; attempt < 4; attempt++) {
    try {
      const row = await db.ledScreen.create({
        data: { id: newEditId(), slug: await uniqueSlug(), visitorId: vid, userId: user?.id ?? null, title: titleOf(state), data: JSON.stringify(state), photos: JSON.stringify(photos) },
        select: { id: true, slug: true },
      });
      return NextResponse.json(row);
    } catch (e) {
      // Trùng slug (rất hiếm): thử mã khác
      if (!String((e as Error).message).includes("Unique")) throw e;
    }
  }
  return NextResponse.json({ error: "Không tạo được mã, thử lại" }, { status: 500 });
}
