import type { Metadata } from "next";
import { SlideshowEditor } from "@/components/tools/SlideshowEditor";
import { getMusicLibrary } from "@/lib/settings";

/** Thư viện nhạc đổi trong trang quản trị: làm mới mỗi 5 phút. */
export const revalidate = 300;

export const metadata: Metadata = {
  title: "Thiết kế slideshow ảnh cưới",
  robots: { index: false },
};

export default async function SlideshowEditorPage() {
  const library = (await getMusicLibrary()).map(({ id, name, url }) => ({ id, name, url }));
  return <SlideshowEditor library={library} />;
}
