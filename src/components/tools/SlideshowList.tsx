"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { SLIDE_LOOKS } from "@/lib/slideLooks";
import { LOOK_FONTS_HREF, SlideThumb, useSampleSlides } from "./SlideshowEditor";
import { loadLookFonts, SLIDE_MODES } from "./slideshowScenes";
import { DEFAULT_DESIGN, SAMPLE_CAPTIONS, SLIDE_TEMPLATES } from "./slideshowShared";
import { matchTag, TagFilter } from "./TagFilter";

/** Trang /slideshow: slideshow đã lưu trên máy này và các mẫu chia hai nhóm. */
export function SlideshowList() {
  const photos = useSampleSlides();
  const [tick, setTick] = useState(0);
  const [tag, setTag] = useState("");
  const [mine, setMine] = useState<{ id: string; slug: string; title: string; updatedAt: string }[]>([]);
  useEffect(() => {
    Promise.all(SLIDE_LOOKS.map(loadLookFonts)).then(() => setTick((n) => n + 1));
    fetch("/api/slideshow")
      .then((r) => r.json())
      .then((j) => setMine(j.shows ?? []))
      .catch(() => {});
  }, []);
  return (
    <div className="space-y-14">
      <link rel="stylesheet" href={LOOK_FONTS_HREF} precedence="default" />
      {mine.length > 0 && (
        <div>
          <h2 className="font-serif-display text-2xl font-semibold">Slideshow đã lưu trên máy này</h2>
          <ul className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {mine.map((m) => (
              <li key={m.id} className="flex flex-col gap-3 rounded-xl border border-zinc-200 bg-white p-4">
                <div className="min-w-0">
                  <p className="truncate font-semibold">{m.title}</p>
                  <p className="text-xs text-zinc-500">Sửa lần cuối {new Date(m.updatedAt).toLocaleDateString("vi-VN")}</p>
                </div>
                <div className="flex gap-2">
                  <Link href={`/slideshow/thiet-ke/${m.id}`} className="btn btn-outline min-h-10 px-3 text-sm">
                    Sửa
                  </Link>
                  <a href={`/chieu/${m.slug}`} target="_blank" rel="noreferrer" className="btn btn-primary min-h-10 px-3 text-sm">
                    Trình chiếu
                  </a>
                </div>
              </li>
            ))}
          </ul>
        </div>
      )}
      <TagFilter items={SLIDE_TEMPLATES} value={tag} onChange={setTag} />
      {(["story", "loop"] as const).filter((g) => SLIDE_TEMPLATES.some((x) => x.group === g && matchTag(x, tag))).map((g) => (
        <div key={g}>
          <div className="flex flex-wrap items-baseline justify-between gap-3">
            <h2 className="font-serif-display text-2xl font-semibold sm:text-3xl">{SLIDE_MODES[g].name}</h2>
            <p className="text-sm text-zinc-500">{g === "story" ? "Chiếu một lần như phim ngắn: mở đầu, từng ảnh có chú thích, lời cảm ơn" : "Quay vòng suốt buổi lễ trên màn hình sảnh, không có màn đen giữa các vòng"}</p>
          </div>
          <ul className="mt-6 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {SLIDE_TEMPLATES.filter((x) => x.group === g && matchTag(x, tag)).map((tpl) => (
              <li key={tpl.id}>
                <Link href={`/slideshow/thiet-ke?mau=${tpl.id}`} className="group block overflow-hidden rounded-2xl border border-zinc-200 bg-white transition hover:-translate-y-0.5 hover:shadow-xl focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-zinc-900/20">
                  <SlideThumb text={DEFAULT_DESIGN.text} opts={{ ...DEFAULT_DESIGN.opts, ...tpl.opts }} photos={photos} captions={SAMPLE_CAPTIONS} tick={tick} width={560} />
                  <span className="block px-4 py-3">
                    <span className="block font-semibold">
                      {tpl.name}
                      {tpl.tag && <span className="ml-2 rounded-full bg-[#1d1a17] px-2 py-0.5 align-middle text-[10px] font-bold uppercase tracking-[0.14em] text-[#f1d58a]">{tpl.tag}</span>}
                    </span>
                    <span className="block truncate text-sm text-zinc-500">{tpl.note}</span>
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </div>
      ))}
    </div>
  );
}
