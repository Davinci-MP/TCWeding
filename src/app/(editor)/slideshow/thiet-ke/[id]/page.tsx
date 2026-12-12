import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { SlideshowEditor } from "@/components/tools/SlideshowEditor";
import { getMusicLibrary } from "@/lib/settings";
import { getSlideshowById } from "@/lib/slideshowStore";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Sửa slideshow ảnh cưới",
  robots: { index: false, follow: false },
  referrer: "no-referrer",
};

export default async function SlideshowEditSavedPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const [show, lib] = await Promise.all([getSlideshowById(id), getMusicLibrary()]);
  if (!show) notFound();
  const library = lib.map(({ id, name, url }) => ({ id, name, url }));
  return <SlideshowEditor key={show.id} library={library} initial={{ id: show.id, slug: show.slug, state: show.state, photos: show.photos }} />;
}
