"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { googleFontsUrl } from "@/lib/fonts";
import { drawLed, drawSafeGuide, LED_FONTS, ledLoopMs, loadLedFonts, stageScenes, STAGE_SETS } from "./ledScenes";
import { loadPhotoUrl, normalizeDesign, sizeOf, type LedDesign } from "./ledShared";
import { openStageChannel, stageKey, type StageMsg, type StageState } from "./ledStage";

const FONTS_HREF = googleFontsUrl(Object.values(LED_FONTS).map((f) => f.family));

/**
 * Tab điều khiển sân khấu: 6 nút cảnh lớn, tự chạy, tắt màn; xem trước đúng cảnh đang chiếu.
 * Gửi lệnh tới tab trình chiếu đang mở trên cùng trình duyệt (BroadcastChannel); trạng thái gốc nằm ở tab trình chiếu.
 */
export function LedStageControl({ slug, state, photos: urls, title }: { slug: string; state: unknown; photos: string[]; title: string }) {
  const design = normalizeDesign(state as Partial<LedDesign>);
  const { w, h } = sizeOf(design);
  const scenes = stageScenes(design.opts);
  const isStage = design.opts.mode === "stage";
  const [st, setSt] = useState<StageState>({ scene: design.opts.stageScene ?? 0, auto: !!design.opts.stageAuto, blackout: false });
  const [lastSeen, setLastSeen] = useState(0);
  const [now, setNow] = useState(0);
  const [photos, setPhotos] = useState<HTMLCanvasElement[]>([]);
  const [fonts, setFonts] = useState(false);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const chRef = useRef<{ post: (m: StageMsg) => void; close: () => void } | null>(null);
  const stRef = useRef({ ...st, since: 0 });
  const clock = useRef(0);

  // Kênh tới tab trình chiếu: hỏi trạng thái khi mở, nhận trạng thái + nhịp 2 giây
  useEffect(() => {
    const ch = openStageChannel(slug, (m) => {
      if (m.type !== "state") return;
      setLastSeen(Date.now());
      const cur = stRef.current;
      if (m.state.scene !== cur.scene) stRef.current = { ...m.state, since: clock.current };
      else stRef.current = { ...cur, ...m.state };
      setSt(m.state);
    });
    chRef.current = ch;
    ch.post({ type: "hello" });
    const tick = setInterval(() => setNow(Date.now()), 1000);
    return () => {
      clearInterval(tick);
      ch.close();
    };
  }, [slug]);

  const send = (p: Partial<StageState>) => {
    // Cập nhật ngay trên tab này, tab trình chiếu xác nhận lại bằng "state"
    const next = { ...stRef.current, ...p };
    if (next.scene !== stRef.current.scene) next.since = clock.current;
    stRef.current = next;
    setSt({ scene: next.scene, auto: next.auto, blackout: next.blackout });
    chRef.current?.post({ type: "set", state: p });
  };

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const p = stageKey(e, stRef.current, scenes.length);
      if (p) {
        e.preventDefault();
        send(p);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Xem trước nhỏ đúng cảnh đang chiếu
  useEffect(() => {
    let alive = true;
    loadLedFonts(design.opts.nameFont, `${design.data.groom} ${design.data.bride}`).then(() => alive && setFonts(true));
    Promise.all(urls.map((u) => loadPhotoUrl(u).catch(() => null))).then((l) => alive && setPhotos(l.filter((x): x is HTMLCanvasElement => !!x)));
    return () => {
      alive = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  useEffect(() => {
    const cv = canvasRef.current;
    const ctx = cv?.getContext("2d");
    if (!cv || !ctx) return;
    const loop = ledLoopMs(design.data, design.opts, design.seconds * 1000);
    const start = performance.now();
    let raf = 0;
    const draw = () => {
      const t = performance.now() - start;
      clock.current = t;
      const S = stRef.current;
      if (S.blackout) {
        ctx.fillStyle = "#000";
        ctx.fillRect(0, 0, w, h);
      } else {
        drawLed(ctx, w, h, S.auto ? t % loop : t, design.data, { ...design.opts, stageScene: S.scene, stageAuto: S.auto, stageSince: S.since }, loop, photos);
        drawSafeGuide(ctx, w, h, design.opts.safe ?? 0);
      }
      raf = requestAnimationFrame(draw);
    };
    raf = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(raf);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [photos, fonts, w, h]);

  const connected = lastSeen > 0 && now - lastSeen < 5000;

  if (!isStage)
    return (
      <div className="flex min-h-dvh flex-col items-center justify-center gap-4 bg-zinc-950 px-6 text-center text-white">
        <p className="text-lg font-semibold">Màn hình này không ở chế độ Sân khấu</p>
        <p className="max-w-sm text-sm text-white/60">Mở trình chỉnh sửa màn hình LED, chọn “Sân khấu (LED Stage)” trong mục Nội dung rồi bấm Lưu.</p>
        <Link href={`/chieu/${slug}`} className="btn btn-outline min-h-11 border-white/30 text-white">
          Mở màn trình chiếu
        </Link>
      </div>
    );

  return (
    <div className="min-h-dvh bg-zinc-950 px-4 pb-10 pt-5 text-white">
      <link rel="stylesheet" href={FONTS_HREF} precedence="default" />
      <div className="mx-auto max-w-3xl">
        <header className="flex flex-wrap items-center justify-between gap-3">
          <div className="min-w-0">
            <p className="text-[11px] font-semibold uppercase tracking-[0.3em] text-[#f1d58a]">LED Stage · {STAGE_SETS[design.opts.stageSet ?? "tiec-cuoi"]?.name ?? "Tiệc cưới"}</p>
            <h1 className="truncate text-xl font-semibold">{title}</h1>
          </div>
          <span className={`inline-flex items-center gap-2 rounded-full px-3 py-1.5 text-xs font-semibold ${connected ? "bg-emerald-500/15 text-emerald-300" : "bg-amber-500/15 text-amber-200"}`} aria-live="polite">
            <span className={`h-2 w-2 rounded-full ${connected ? "bg-emerald-400" : "bg-amber-300"}`} aria-hidden />
            {connected ? "Đã kết nối màn chiếu" : "Chưa thấy màn chiếu"}
          </span>
        </header>
        {!connected && (
          <p className="mt-3 rounded-xl bg-white/5 px-4 py-3 text-sm text-white/70">
            Mở{" "}
            <a href={`/chieu/${slug}`} target="_blank" rel="noopener" className="font-semibold text-white underline underline-offset-4">
              màn trình chiếu
            </a>{" "}
            trên cùng trình duyệt, cùng máy (kéo sang màn LED rồi bấm toàn màn hình). Tab này sẽ tự kết nối.
          </p>
        )}

        <div className="mt-4 overflow-hidden rounded-xl bg-black ring-1 ring-white/10" style={{ aspectRatio: `${w} / ${h}` }}>
          <canvas ref={canvasRef} width={w} height={h} className="block h-full w-full" aria-label="Xem trước cảnh đang chiếu" />
        </div>

        <ol className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-3">
          {scenes.map((sc, i) => {
            const on = !st.auto && !st.blackout && st.scene === i;
            return (
              <li key={sc.id}>
                <button
                  type="button"
                  onClick={() => send({ scene: i, auto: false, blackout: false })}
                  aria-pressed={on}
                  className={`flex min-h-24 w-full cursor-pointer flex-col items-start justify-between rounded-2xl border p-4 text-left transition active:scale-[0.98] ${on ? "border-[#f1d58a] bg-[#f1d58a] text-zinc-950" : "border-white/15 bg-white/5 hover:border-white/40"}`}
                >
                  <span className={`text-xs font-bold ${on ? "text-zinc-950/60" : "text-white/50"}`}>Phím {i + 1}</span>
                  <span className="text-lg font-semibold leading-tight">{sc.name}</span>
                  <span className={`text-xs leading-snug ${on ? "text-zinc-950/70" : "text-white/55"}`}>{sc.note}</span>
                </button>
              </li>
            );
          })}
        </ol>

        <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
          <button type="button" onClick={() => send({ scene: Math.max(0, st.scene - 1), auto: false, blackout: false })} className="min-h-12 cursor-pointer rounded-xl border border-white/15 text-sm font-semibold hover:border-white/40">
            ← Cảnh trước
          </button>
          <button type="button" onClick={() => send({ scene: Math.min(scenes.length - 1, st.scene + 1), auto: false, blackout: false })} className="min-h-12 cursor-pointer rounded-xl border border-white/15 text-sm font-semibold hover:border-white/40">
            Cảnh sau →
          </button>
          <button type="button" onClick={() => send({ auto: !st.auto, blackout: false })} aria-pressed={st.auto} className={`min-h-12 cursor-pointer rounded-xl border text-sm font-semibold ${st.auto ? "border-emerald-300 bg-emerald-300 text-zinc-950" : "border-white/15 hover:border-white/40"}`}>
            {st.auto ? "Đang tự chạy" : "Tự chạy (A)"}
          </button>
          <button type="button" onClick={() => send({ blackout: !st.blackout })} aria-pressed={st.blackout} className={`min-h-12 cursor-pointer rounded-xl border text-sm font-semibold ${st.blackout ? "border-red-300 bg-red-300 text-zinc-950" : "border-white/15 hover:border-white/40"}`}>
            {st.blackout ? "Bật lại màn" : "Tắt màn (B)"}
          </button>
        </div>
        <p className="mt-4 text-xs text-white/45">Phím tắt: 1–6 chọn cảnh · ← → cảnh trước/sau · A tự chạy · B tắt màn. Dùng được cả trên tab trình chiếu.</p>
      </div>
    </div>
  );
}
