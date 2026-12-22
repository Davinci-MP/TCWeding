"use client";

import { useEffect, useRef, useState } from "react";
import { googleFontsUrl } from "@/lib/fonts";
import { toggleFullscreen, useIdle, useWakeLock } from "./editorUi";
import { drawLed, LED_FONTS, ledLoopMs, loadLedFonts, stageScenes } from "./ledScenes";
import { loadPhotoUrl, normalizeDesign, sizeOf, type LedDesign } from "./ledShared";
import { openStageChannel, stageKey, type StageState } from "./ledStage";

const FONTS_HREF = googleFontsUrl(Object.values(LED_FONTS).map((f) => f.family));

/**
 * Trang trình chiếu: chạy lặp toàn màn hình trên máy nối màn LED. Vẽ đúng độ phân giải đã chọn rồi
 * co giãn vừa màn hình (viền đen nếu khác tỉ lệ). Giữ màn hình không tắt, ẩn chuột khi không dùng.
 *
 * Chế độ Sân khấu: giữ trạng thái cảnh (cảnh nào, tự chạy hay không, tắt màn), nhận lệnh từ tab điều khiển
 * qua BroadcastChannel, hoặc phím 1–6 / ← → / A / B ngay trên tab này.
 */
export function LedPlayer({ state, photos: urls, slug }: { state: unknown; photos: string[]; slug: string }) {
  const design = normalizeDesign(state as Partial<LedDesign>);
  const { w, h } = sizeOf(design);
  const stage = design.opts.mode === "stage";
  const scenes = stageScenes(design.opts);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [photos, setPhotos] = useState<HTMLCanvasElement[]>([]);
  const [ready, setReady] = useState(false);
  const { idle, full } = useIdle();
  useWakeLock();

  // Trạng thái sân khấu: đọc trong vòng vẽ qua ref để đổi cảnh không phải dựng lại vòng vẽ
  const [st, setSt] = useState<StageState>({ scene: design.opts.stageScene ?? 0, auto: !!design.opts.stageAuto, blackout: false });
  const stRef = useRef({ ...st, since: 0 });
  const clock = useRef(0);

  useEffect(() => {
    let alive = true;
    Promise.all([
      loadLedFonts(design.opts.nameFont, `${design.data.groom} ${design.data.bride} ${design.data.message} ${scenes.map((x) => `${x.title ?? ""} ${x.msg ?? ""} ${x.sub ?? ""}`).join(" ")}`),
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
      const t = performance.now() - start;
      clock.current = t;
      const S = stRef.current;
      if (stage && S.blackout) {
        ctx.fillStyle = "#000";
        ctx.fillRect(0, 0, w, h);
      } else if (stage) {
        drawLed(ctx, w, h, S.auto ? t % loop : t, design.data, { ...design.opts, stageScene: S.scene, stageAuto: S.auto, stageSince: S.since }, loop, photos);
      } else {
        drawLed(ctx, w, h, t % loop, design.data, design.opts, loop, photos);
      }
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ready, photos, w, h]);

  // Kênh đồng bộ với tab điều khiển + phím tắt
  useEffect(() => {
    if (!stage) return;
    const apply = (p: Partial<StageState>) => {
      const cur = stRef.current;
      const next = { ...cur, ...p };
      if (next.scene !== cur.scene || (p.blackout === false && cur.blackout)) next.since = clock.current;
      stRef.current = next;
      setSt({ scene: next.scene, auto: next.auto, blackout: next.blackout });
      ch.post({ type: "state", state: { scene: next.scene, auto: next.auto, blackout: next.blackout } });
    };
    const ch = openStageChannel(slug, (m) => {
      if (m.type === "set") apply(m.state);
      else if (m.type === "hello") ch.post({ type: "state", state: { scene: stRef.current.scene, auto: stRef.current.auto, blackout: stRef.current.blackout } });
    });
    // Nhịp 2 giây: tab điều khiển biết màn chiếu vẫn đang mở
    const beat = setInterval(() => ch.post({ type: "state", state: { scene: stRef.current.scene, auto: stRef.current.auto, blackout: stRef.current.blackout } }), 2000);
    const onKey = (e: KeyboardEvent) => {
      const p = stageKey(e, stRef.current, scenes.length);
      if (p) {
        e.preventDefault();
        apply(p);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => {
      clearInterval(beat);
      window.removeEventListener("keydown", onKey);
      ch.close();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [stage, slug]);

  return (
    <div className={`fixed inset-0 flex items-center justify-center bg-black ${idle ? "cursor-none" : ""}`} onDoubleClick={toggleFullscreen}>
      <link rel="stylesheet" href={FONTS_HREF} precedence="default" />
      <canvas ref={canvasRef} width={w} height={h} className="h-full w-full object-contain" aria-label="Màn hình cưới" />
      {!ready && <p className="absolute text-sm text-white/60">Đang tải màn hình…</p>}
      <div className={`absolute bottom-6 right-6 flex items-center gap-2 transition-opacity ${idle ? "pointer-events-none opacity-0" : "opacity-100"}`}>
        {stage && (
          <>
            <span className="rounded-full bg-black/60 px-3 py-2 text-xs text-white/80" aria-live="polite">
              {st.blackout ? "Đang tắt màn" : st.auto ? "Tự chạy" : `Cảnh ${st.scene + 1}: ${scenes[st.scene]?.name}`} · phím 1–6
            </span>
            <a href={`/chieu/${slug}/dieu-khien`} target="_blank" rel="noopener" className="inline-flex min-h-11 items-center rounded-full bg-white/15 px-5 text-sm font-semibold text-white backdrop-blur hover:bg-white/25">
              Tab điều khiển
            </a>
          </>
        )}
        <button type="button" onClick={toggleFullscreen} className="inline-flex min-h-11 cursor-pointer items-center gap-2 rounded-full bg-white/90 px-5 text-sm font-semibold text-zinc-900 shadow-lg">
          {full ? "Thoát toàn màn hình" : "Toàn màn hình"}
        </button>
      </div>
    </div>
  );
}
