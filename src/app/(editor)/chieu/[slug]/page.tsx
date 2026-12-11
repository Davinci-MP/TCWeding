import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { LedPlayer } from "@/components/tools/LedPlayer";
import { db } from "@/lib/db";
import { getLedBySlug } from "@/lib/ledScreen";

export const dynamic = "force-dynamic";

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const s = await getLedBySlug(slug);
  return { title: s ? `${s.title} · Màn hình cưới` : "Màn hình cưới", robots: { index: false, follow: false } };
}

export default async function PresentPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const screen = await getLedBySlug(slug);
  if (!screen) notFound();
  await db.ledScreen.update({ where: { slug }, data: { views: { increment: 1 } } }).catch(() => null);
  return <LedPlayer state={screen.state} photos={screen.photos} />;
}
