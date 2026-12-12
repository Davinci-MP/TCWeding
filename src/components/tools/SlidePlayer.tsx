"use client";

import { useEffect, useRef, useState } from "react";
import { getSlideLook } from "@/lib/slideLooks";
import { toggleFullscreen, useIdle, useWakeLock } from "./editorUi";
import { LOOK_FONTS_HREF, musicUrl, type LibraryTrack } from "./SlideshowEditor";
import { drawSlideshow, loadLookFonts, preparePhotoUrl, SLIDE_H, SLIDE_W, slideTotal, type SlidePhoto } from "./slideshowScenes";
import { normalizeSlide, type Music } from "./slideshowShared";

/**
 * Trang trình chiếu slideshow: chạy toàn màn hình trên máy chiếu ở tiệc, lặp lại khi hết.
 * Trình duyệt chặn tự phát tiếng, nên lần đầu cần bấm "Bắt đầu chiếu" để bật nhạc.
 */
export function SlidePlayer({ state, photos: urls, library }: { state: unknown; photos: string[]; library: LibraryTrack[] }) {
  const raw = state as { captions?: string[]; music?: Music } & Parameters<typeof normalizeSlide>[0];
  const design = normalizeSlide(raw);
  const captions = raw?.captions ?? [];
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const [photos, setPhotos] = useState<SlidePhoto[]>([]);
  const [ready, setReady] = useState(false);
  const [started, setStarted] = useState(false);
  const { idle, full } = useIdle();
  useWakeLock();

  useEffect(() => {
    let alive = true;
    Promise.all([
      loadLookFonts(getSlideLook(design.opts.look)),
      Promise.all(urls.map((u) => preparePhotoUrl(u).catch(() => null))).then((l) => alive && setPhotos(l.filter((x): x is SlidePhoto => !!x))),
    ]).then(() => alive && setReady(true));
    // Dựng sẵn nhạc trong lúc chờ, để bấm bắt đầu là phát ngay
    musicUrl(design.music, library).then((url) => {
      if (!alive || !url) return;
      const a = new Audio(url);
      a.loop = true;
      a.preload = "auto";
      audioRef.current = a;
    });
    return () => {
      alive = false;
      audioRef.current?.pause();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    const ctx = canvasRef.current?.getContext("2d");
    if (!ctx || !ready) return;
    const total = slideTotal(photos.length, design.opts);
    // Phim kể chuyện: chiếu hết thì nghỉ 3 giây trên màn đen rồi chiếu lại
    const cycle = design.opts.mode === "loop" ? total : total + 3000;
    const start = performance.now();
    let raf = 0;
    const tick = () => {
      const t = started ? (performance.now() - start) % cycle : 2600;
      drawSlideshow(ctx, t, photos, captions, design.text, design.opts);
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ready, photos, started]);

  function begin() {
    setStarted(true);
    audioRef.current?.play().catch(() => null);
    if (!document.fullscreenElement) toggleFullscreen();
  }

  return (
    <div className={`fixed inset-0 flex items-center justify-center bg-black ${idle && started ? "cursor-none" : ""}`} onDoubleClick={toggleFullscreen}>
      <link rel="stylesheet" href={LOOK_FONTS_HREF} precedence="default" />
      <canvas ref={canvasRef} width={SLIDE_W} height={SLIDE_H} className="h-full w-full object-contain" aria-label="Slideshow ảnh cưới" />
      {!started && (
        <div className="absolute inset-0 flex flex-col items-center justify-end gap-3 bg-gradient-to-t from-black/70 via-black/10 to-transparent pb-[8vh]">
          <button type="button" onClick={begin} disabled={!ready} className="inline-flex min-h-14 cursor-pointer items-center gap-3 rounded-full bg-white px-8 text-lg font-semibold text-zinc-900 shadow-2xl disabled:cursor-wait disabled:opacity-70">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor" aria-hidden>
              <path d="M7 4v16l13-8z" />
            </svg>
            {ready ? "Bắt đầu chiếu" : "Đang tải ảnh…"}
          </button>
          <p className="text-sm text-white/70">Bấm để bật nhạc và chiếu toàn màn hình. Nhấp đúp để thoát.</p>
        </div>
      )}
      {started && (
        <button
          type="button"
          onClick={toggleFullscreen}
          className={`absolute bottom-6 right-6 inline-flex min-h-11 cursor-pointer items-center gap-2 rounded-full bg-white/90 px-5 text-sm font-semibold text-zinc-900 shadow-lg transition-opacity ${idle ? "pointer-events-none opacity-0" : "opacity-100"}`}
        >
          {full ? "Thoát toàn màn hình" : "Toàn màn hình"}
        </button>
      )}
    </div>
  );
}
