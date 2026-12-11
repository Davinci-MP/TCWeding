import { NextResponse } from "next/server";
import { clientIp, rateLimit } from "@/lib/rateLimit";
import { saveUploadResponse } from "@/lib/storage";

const TYPES: Record<string, string> = { "image/jpeg": "jpg", "image/png": "png", "image/webp": "webp" };
const MAX = 4 * 1024 * 1024;

/**
 * Ảnh cưới cho màn hình LED, chỉ tải lên khi bấm Lưu (để link trình chiếu mở được trên máy nối màn LED).
 * Không cần tài khoản; trình duyệt đã thu ảnh về tối đa 2400px trước khi gửi.
 */
export async function POST(req: Request) {
  if (!rateLimit(`led-photo:${clientIp(req)}`, 60, 600_000)) return NextResponse.json({ error: "Tải ảnh quá nhiều, thử lại sau" }, { status: 429 });
  const fd = await req.formData().catch(() => null);
  const file = fd?.get("file");
  if (!(file instanceof File)) return NextResponse.json({ error: "Không có ảnh" }, { status: 400 });
  const ext = TYPES[file.type];
  if (!ext) return NextResponse.json({ error: "Chỉ nhận ảnh JPG, PNG, WEBP" }, { status: 415 });
  if (file.size > MAX) return NextResponse.json({ error: "Ảnh quá lớn (tối đa 4MB)" }, { status: 413 });
  const r = await saveUploadResponse(Buffer.from(await file.arrayBuffer()), ext, file.type);
  return "url" in r ? NextResponse.json({ url: r.url }) : NextResponse.json({ error: r.error }, { status: r.status });
}
