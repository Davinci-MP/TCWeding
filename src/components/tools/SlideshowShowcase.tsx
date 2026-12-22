"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { patchDraft } from "@/components/thiep/draftStore";
import { SLIDE_LOOKS } from "@/lib/slideLooks";
import { FEATURED_SLIDES } from "@/lib/slideTemplates";
import { LOOK_FONTS_HREF, SlideThumb, useSampleSlides } from "./SlideshowEditor";
import { loadLookFonts, SLIDE_MODES } from "./slideshowScenes";
import { DEFAULT_DESIGN, SAMPLE_CAPTIONS, SLIDE_TEMPLATES } from "./slideshowShared";

/**
 * Mục "Slideshow tiệc cưới" ở trang chủ: 8 mẫu tiêu biểu, chia hai nhóm; đủ bộ ở /slideshow.
 * Mỗi mẫu tự làm miễn phí (mở trình chỉnh sửa) hoặc nhờ studio làm kèm thiệp (ghi vào bản nháp đặt thiệp).
 */
export function SlideshowShowcase() {
  const photos = useSampleSlides();
  const [tick, setTick] = useState(0);
  useEffect(() => {
    Promise.all(SLIDE_LOOKS.map(loadLookFonts)).then(() => setTick((n) => n + 1));
  }, []);

  function askStudio(id: string) {
    patchDraft({ slideshow: true, slideshowId: id });
    window.location.href = "/thiep/thiet-ke?muc=gui";
  }

  return (
    <div className="space-y-14">
      <link rel="stylesheet" href={LOOK_FONTS_HREF} precedence="default" />
      {(["story", "loop"] as const).map((g) => (
        <div key={g}>
          <div className="flex flex-wrap items-baseline justify-between gap-3">
            <h3 className="font-serif-display text-2xl sm:text-3xl">{SLIDE_MODES[g].name}</h3>
            <p className="text-sm text-white/55">{g === "story" ? "Chiếu một lần như phim ngắn: mở đầu, từng ảnh có chú thích, lời cảm ơn" : "Quay vòng suốt buổi lễ trên màn hình sảnh, không có màn đen giữa các vòng"}</p>
          </div>
          <ul className="mt-6 grid gap-x-5 gap-y-8 sm:grid-cols-2 lg:grid-cols-4">
            {SLIDE_TEMPLATES.filter((t) => t.group === g && FEATURED_SLIDES.includes(t.id)).map((t) => (
              <li key={t.id}>
                <Link href={`/slideshow/thiet-ke?mau=${t.id}`} className="block overflow-hidden rounded-xl ring-1 ring-white/10 transition hover:ring-white/40 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-white/40" aria-label={`Làm slideshow theo mẫu ${t.name}`}>
                  <SlideThumb text={DEFAULT_DESIGN.text} opts={{ ...DEFAULT_DESIGN.opts, ...t.opts }} photos={photos} captions={SAMPLE_CAPTIONS} tick={tick} width={560} />
                </Link>
                <p className="mt-3 font-semibold">
                  {t.name}
                  {t.tag && <span className="ml-2 rounded-full bg-[#f1d58a] px-2 py-0.5 align-middle text-[10px] font-bold uppercase tracking-[0.14em] text-[#1d1a17]">{t.tag}</span>}
                </p>
                <p className="text-sm text-white/60">{t.note}</p>
                <div className="mt-3 flex flex-wrap gap-2">
                  <Link href={`/slideshow/thiet-ke?mau=${t.id}`} className="inline-flex min-h-10 items-center rounded-full bg-[#efe7dc] px-4 text-sm font-semibold text-[#1d1a17] hover:bg-white">
                    Tự làm miễn phí
                  </Link>
                  <button type="button" onClick={() => askStudio(t.id)} className="inline-flex min-h-10 cursor-pointer items-center rounded-full border border-white/25 px-4 text-sm font-semibold text-white hover:border-white/60">
                    Nhờ studio làm
                  </button>
                </div>
              </li>
            ))}
          </ul>
        </div>
      ))}
      <p className="text-center">
        <Link href="/slideshow" className="inline-flex min-h-11 items-center rounded-full border border-white/30 px-6 text-sm font-semibold text-white hover:border-white/70">
          Xem đủ {SLIDE_TEMPLATES.length} mẫu slideshow
        </Link>
      </p>
    </div>
  );
}
