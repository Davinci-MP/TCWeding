import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { LedStageControl } from "@/components/tools/LedStageControl";
import { getLedBySlug } from "@/lib/ledScreen";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Điều khiển màn hình sân khấu",
  robots: { index: false, follow: false },
};

/** Tab điều khiển chế độ Sân khấu: chọn cảnh cho tab trình chiếu đang mở trên cùng trình duyệt. */
export default async function StageControlPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const screen = await getLedBySlug(slug);
  if (!screen) notFound();
  return <LedStageControl slug={slug} state={screen.state} photos={screen.photos} title={screen.title} />;
}
