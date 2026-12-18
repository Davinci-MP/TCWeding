import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { LedPlayer } from "@/components/tools/LedPlayer";
import { SlidePlayer } from "@/components/tools/SlidePlayer";
import { db } from "@/lib/db";
import { getLedBySlug } from "@/lib/ledScreen";
import { getMusicLibrary } from "@/lib/settings";
import { getSlideshowBySlug } from "@/lib/slideshowStore";

export const dynamic = "force-dynamic";

/** Một link /chieu/<mã> cho cả màn hình LED và slideshow (mã không trùng giữa hai loại). */
async function find(slug: string) {
  const led = await getLedBySlug(slug);
  if (led) return { kind: "led" as const, item: led };
  const show = await getSlideshowBySlug(slug);
  return show ? { kind: "slide" as const, item: show } : null;
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const f = await find(slug);
  const label = f?.kind === "slide" ? "Slideshow cưới" : "Màn hình cưới";
  return { title: f ? `${f.item.title} · ${label}` : label, robots: { index: false, follow: false } };
}

export default async function PresentPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const f = await find(slug);
  if (!f) notFound();
  if (f.kind === "led") {
    await db.ledScreen.update({ where: { slug }, data: { views: { increment: 1 } } }).catch(() => null);
    return <LedPlayer state={f.item.state} photos={f.item.photos} slug={slug} />;
  }
  await db.slideshow.update({ where: { slug }, data: { views: { increment: 1 } } }).catch(() => null);
  const library = (await getMusicLibrary()).map(({ id, name, url }) => ({ id, name, url }));
  return <SlidePlayer state={f.item.state} photos={f.item.photos} library={library} />;
}
