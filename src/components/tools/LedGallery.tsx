"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { googleFontsUrl } from "@/lib/fonts";
import { Thumb, useSamplePhotos } from "./LedEditor";
import { LED_FONTS, LED_PRESETS, loadLedFonts } from "./ledScenes";
import { matchTag, TagFilter } from "./TagFilter";
import { DEFAULT_DESIGN } from "./ledShared";

const FONTS_HREF = googleFontsUrl(Object.values(LED_FONTS).map((f) => f.family));

/** Danh sách mẫu màn hình LED (vẽ trực tiếp bằng tên mẫu) và các màn hình đã lưu trên máy này. */
export function LedGallery() {
  const photos = useSamplePhotos();
  const [tick, setTick] = useState(0);
  const [tag, setTag] = useState("");
  const [mine, setMine] = useState<{ id: string; slug: string; title: string; updatedAt: string }[]>([]);
  useEffect(() => {
    Promise.all(Object.keys(LED_FONTS).map((f) => loadLedFonts(f as keyof typeof LED_FONTS, `${DEFAULT_DESIGN.data.groom} ${DEFAULT_DESIGN.data.bride}`))).then(() => setTick((n) => n + 1));
    fetch("/api/led")
      .then((r) => r.json())
      .then((j) => setMine(j.screens ?? []))
      .catch(() => {});
  }, []);
  return (
    <div className="space-y-12">
      <link rel="stylesheet" href={FONTS_HREF} precedence="default" />
      {mine.length > 0 && (
        <div>
          <h2 className="font-serif-display text-2xl font-semibold">Màn hình đã lưu trên máy này</h2>
          <ul className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {mine.map((m) => (
              <li key={m.id} className="flex flex-col gap-3 rounded-xl border border-zinc-200 bg-white p-4">
                <div className="min-w-0">
                  <p className="truncate font-semibold">{m.title}</p>
                  <p className="text-xs text-zinc-500">Sửa lần cuối {new Date(m.updatedAt).toLocaleDateString("vi-VN")}</p>
                </div>
                <div className="flex gap-2">
                  <Link href={`/man-hinh-led/thiet-ke/${m.id}`} className="btn btn-outline min-h-10 px-3 text-sm">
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
      <div>
        <div className="flex flex-wrap items-baseline justify-between gap-3">
          <h2 className="font-serif-display text-2xl font-semibold sm:text-3xl">Chọn một mẫu để bắt đầu</h2>
          <p className="text-sm text-zinc-500">Mỗi mẫu đều đổi được tông màu, nền, mật độ và tốc độ chuyển động</p>
        </div>
        <div className="mt-5">
          <TagFilter items={LED_PRESETS} value={tag} onChange={setTag} />
        </div>
        <ul className="mt-6 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {LED_PRESETS.filter((p) => matchTag(p, tag)).map((pr) => (
            <li key={pr.id}>
              <Link href={`/man-hinh-led/thiet-ke?mau=${pr.id}`} className="group block overflow-hidden rounded-2xl border border-zinc-200 bg-white transition hover:-translate-y-0.5 hover:shadow-xl focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-zinc-900/20">
                <Thumb data={DEFAULT_DESIGN.data} opts={{ ...DEFAULT_DESIGN.opts, ...pr.opts, preset: pr.id }} photos={photos} tick={tick} width={640} />
                <span className="flex items-center justify-between gap-3 px-4 py-3">
                  <span className="min-w-0">
                    <span className="block font-semibold">
                      {pr.name}
                      {pr.tag && <span className="ml-2 rounded-full bg-zinc-900 px-2 py-0.5 align-middle text-[10px] font-bold uppercase tracking-[0.14em] text-[#f1d58a]">{pr.tag}</span>}
                    </span>
                    <span className="block truncate text-sm text-zinc-500">{pr.note ?? "Phối sẵn màu, font và bố cục"}</span>
                  </span>
                  <span className="shrink-0 rounded-full bg-zinc-900 px-3 py-1.5 text-xs font-semibold text-white opacity-90 group-hover:opacity-100">Dùng mẫu</span>
                </span>
              </Link>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
