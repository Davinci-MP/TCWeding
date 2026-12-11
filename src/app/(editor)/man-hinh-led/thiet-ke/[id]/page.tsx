import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { LedEditor } from "@/components/tools/LedEditor";
import { getLedById } from "@/lib/ledScreen";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Sửa màn hình LED cưới",
  robots: { index: false, follow: false },
  referrer: "no-referrer",
};

export default async function LedEditSavedPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const screen = await getLedById(id);
  if (!screen) notFound();
  return <LedEditor key={screen.id} initial={{ id: screen.id, slug: screen.slug, state: screen.state, photos: screen.photos }} />;
}
