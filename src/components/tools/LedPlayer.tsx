"use client";

import { useEffect, useRef, useState } from "react";
import { googleFontsUrl } from "@/lib/fonts";
import { drawLed, LED_FONTS, ledLoopMs, loadLedFonts } from "./ledScenes";
import { loadPhotoUrl, normalizeDesign, sizeOf, type LedDesign } from "./ledShared";

const FONTS_HREF = googleFontsUrl(Object.values(LED_FONTS).map((f) => f.family));

/**
 * Trang trình chiếu: chạy lặp toàn màn hình trên máy nối màn LED. Vẽ đúng độ phân giải đã chọn rồi
 * co giãn vừa màn hình (viền đen nếu khác tỉ lệ). Giữ màn hình không tắt, ẩn chuột khi không dùng.
 */
export function LedPlayer({ state, photos: urls }: { state: unknown; photos: string[] }) {
  const design = normalizeDesign(state as Partial<LedDesign>);
  const { w, h } = sizeOf(design);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [photos, setPhotos] = useState<HTMLCanvasElement[]>([]);
  const [ready, setReady] = useState(false);
  const [idle, setIdle] = useState(false);
  const [full, setFull] = useState(false);

  useEffect(() => {
    let alive = true;
    Promise.all([
      loadLedFonts(design.opts.nameFont, `${design.data.groom} ${design.data.bride} ${design.data.message}`),
      Promise.all(urls.map((u) => loadPhotoUrl(u).catch(() => null))).then((l) => alive && setPhotos(l.filter((x): x is HTMLCanvasElement => !!x))),
    ]).then(() => alive && setReady(true));
    return () => {
      alive = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    const cv = canvasRef.current;
    const ctx = cv?.getContext("2d");
    if (!cv || !ctx || !ready) return;
    const loop = ledLoopMs(design.data, design.opts, design.seconds * 1000);
    const start = performance.now();
    let raf = 0;
    const tick = () => {
      drawLed(ctx, w, h, (performance.now() - start) % loop, design.data, design.opts, loop, photos);
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ready, photos, w, h]);

  // Giữ màn hình sáng suốt buổi tiệc
  useEffect(() => {
    let lock: { release: () => Promise<void> } | null = null;
    const request = () =>
      (navigator as Navigator & { wakeLock?: { request: (t: "screen") => Promise<{ release: () => Promise<void> }> } }).wakeLock
        ?.request("screen")
        .then((l) => (lock = l))
        .catch(() => {});
    request();
    const onVis = () => document.visibilityState === "visible" && request();
    document.addEventListener("visibilitychange", onVis);
    return () => {
      document.removeEventListener("visibilitychange", onVis);
      lock?.release().catch(() => {});
    };
  }, []);

  // Ẩn chuột và nút sau 2,5 giây không động tới
  useEffect(() => {
    let t = setTimeout(() => setIdle(true), 2500);
    const wake = () => {
      setIdle(false);
      clearTimeout(t);
      t = setTimeout(() => setIdle(true), 2500);
    };
    const onFs = () => setFull(!!document.fullscreenElement);
    window.addEventListener("mousemove", wake);
    window.addEventListener("touchstart", wake);
    document.addEventListener("fullscreenchange", onFs);
    return () => {
      clearTimeout(t);
      window.removeEventListener("mousemove", wake);
      window.removeEventListener("touchstart", wake);
      document.removeEventListener("fullscreenchange", onFs);
    };
  }, []);

  const toggleFull = () => (document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen()).catch(() => {});

  return (
    <div className={`fixed inset-0 flex items-center justify-center bg-black ${idle ? "cursor-none" : ""}`} onDoubleClick={toggleFull}>
      <link rel="stylesheet" href={FONTS_HREF} precedence="default" />
      <canvas ref={canvasRef} width={w} height={h} className="h-full w-full object-contain" aria-label="Màn hình cưới" />
      {!ready && <p className="absolute text-sm text-white/60">Đang tải màn hình…</p>}
      <button
        type="button"
        onClick={toggleFull}
        className={`absolute bottom-6 right-6 inline-flex min-h-11 cursor-pointer items-center gap-2 rounded-full bg-white/90 px-5 text-sm font-semibold text-zinc-900 shadow-lg transition-opacity ${idle ? "pointer-events-none opacity-0" : "opacity-100"}`}
      >
        {full ? "Thoát toàn màn hình" : "Toàn màn hình"}
      </button>
    </div>
  );
}
