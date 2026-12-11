"use client";

import Link from "next/link";
import QRCode from "qrcode";
import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { googleFontsUrl } from "@/lib/fonts";
import { lunarText } from "@/lib/lunar";
import { downloadBlob, pickVideoFormat, recordCanvas, slugifyVi } from "@/lib/videoRecorder";
import { LED_BACKDROPS, type LedBackdrop } from "./ledBackdrops";
import {
  drawLed,
  LED_EFFECTS,
  LED_FONTS,
  LED_FRAMES,
  LED_INTROS,
  LED_LAYOUTS,
  LED_PRESETS,
  LED_SIZES,
  LED_THEMES,
  ledLoopMs,
  ledScenes,
  loadLedFonts,
  PHOTO_LAYOUTS,
  type LedData,
  type LedEffect,
  type LedFontId,
  type LedFrame,
  type LedIntro,
  type LedLayout,
  type LedPhoto,
  type LedRatio,
  type LedThemeId,
} from "./ledScenes";
import { DEFAULT_DESIGN, EYEBROWS, loadPhoto, loadPhotoUrl, MAX_PHOTOS, normalizeDesign, SAMPLE_PHOTOS, sizeOf, thumbOf, type EditorOpts, type LedDesign } from "./ledShared";

const FONTS_HREF = googleFontsUrl(Object.values(LED_FONTS).map((f) => f.family));
const DRAFT = "tcw-led-v3";
const DURATIONS = [15, 30, 60, 120];
const keys = <T extends string>(o: Record<T, unknown>) => Object.keys(o) as T[];

type Pic = { id: string; img: HTMLCanvasElement; thumb: string; url?: string };
type Panel = "templates" | "content" | "background" | "effects" | "screen";
type Saved = { id: string; slug: string; photos: string[] };

const PANELS: { id: Panel; label: string; title: string; note: string; icon: ReactNode }[] = [
  { id: "templates", label: "Mẫu", title: "Chọn mẫu màn hình", note: "Đổi mẫu vẫn giữ nguyên tên, ngày cưới và ảnh của hai bạn.", icon: <path d="M4 4h6v6H4zM14 4h6v6h-6zM4 14h6v6H4zM14 14h6v6h-6z" /> },
  { id: "content", label: "Nội dung", title: "Câu chuyện của hai bạn", note: "Thay đổi hiện ngay trên màn hình.", icon: <path d="M5 5h14M12 5v14M9 19h6" /> },
  { id: "background", label: "Nền", title: "Nền & màu sắc", note: "Sao rơi, ngân hà, lụa hay ảnh cưới của hai bạn.", icon: <path d="M4 5h16v14H4zM4 15l5-5 4 4 3-3 4 4" /> },
  { id: "effects", label: "Hiệu ứng", title: "Chữ & hiệu ứng", note: "Font chữ, cách chữ hiện ra và hạt lấp lánh.", icon: <path d="M13 3 5 13h6l-1 8 8-10h-6l1-8Z" /> },
  { id: "screen", label: "Màn hình", title: "Khổ màn hình & trình chiếu", note: "Chọn đúng khổ màn LED, lấy link trình chiếu hoặc tải video.", icon: <path d="M3 5h18v11H3zM8 20h8M12 16v4" /> },
];

const presetName = (o: EditorOpts) => LED_PRESETS.find((p) => p.id === o.preset)?.name ?? "Tự thiết kế";

export function LedEditor({ initial }: { initial?: { id: string; slug: string; state: unknown; photos: string[] } }) {
  const [design, setDesign] = useState<LedDesign>(() => normalizeDesign(initial?.state as Partial<LedDesign>));
  const [panel, setPanel] = useState<Panel>("content");
  const [pics, setPics] = useState<Pic[]>([]);
  const [samples, setSamples] = useState<HTMLCanvasElement[]>([]);
  const [saved, setSaved] = useState<Saved | null>(initial ? { id: initial.id, slug: initial.slug, photos: initial.photos } : null);
  const [savedSig, setSavedSig] = useState(() => (initial ? JSON.stringify(normalizeDesign(initial.state as Partial<LedDesign>)) : ""));
  const [saving, setSaving] = useState(false);
  const [shareOpen, setShareOpen] = useState(false);
  const [playing, setPlaying] = useState(true);
  const [progress, setProgress] = useState<number | null>(null);
  const [error, setError] = useState("");
  const [fontTick, setFontTick] = useState(0);
  const [format, setFormat] = useState<string | null>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const abortRef = useRef<AbortController | null>(null);
  const restored = useRef(!!initial);

  const { data, opts } = design;
  const { w, h } = sizeOf(design);
  const photos: NonNullable<LedPhoto>[] = pics.length ? pics.map((x) => x.img) : samples;
  const needsPhoto = PHOTO_LAYOUTS.includes(opts.layout);
  const usingSample = needsPhoto && !pics.length;
  const loop = ledLoopMs(data, opts, design.seconds * 1000);
  const sceneCount = opts.mode === "scenes" ? ledScenes(data, opts).length : 0;
  const sig = JSON.stringify(design) + "|" + pics.map((p) => p.url ?? p.id).join(",");
  const savedPhotosSig = saved ? saved.photos.join(",") : "";
  const dirty = !saved || sig !== `${savedSig}|${savedPhotosSig}`;
  const busy = progress !== null;

  const live = useRef({ data, opts, loop, photos, playing });
  live.current = { data, opts, loop, photos, playing };

  const setData = (p: Partial<LedData>) => setDesign((d) => ({ ...d, data: { ...d.data, ...p } }));
  const patch = (p: Partial<EditorOpts>) => setDesign((d) => ({ ...d, opts: { ...d.opts, ...p } }));
  const patchDesign = (p: Partial<LedDesign>) => setDesign((d) => ({ ...d, ...p }));

  useEffect(() => {
    const f = pickVideoFormat();
    setFormat(f ? f.ext.toUpperCase() : null);
    if (initial) return;
    // Bản nháp trên máy (chưa lưu), hoặc mẫu chọn từ trang danh sách (?mau=…)
    const q = new URLSearchParams(location.search).get("mau");
    const pr = LED_PRESETS.find((p) => p.id === q);
    try {
      const draft = JSON.parse(localStorage.getItem(DRAFT) || "null");
      let next = draft ? normalizeDesign(draft) : DEFAULT_DESIGN;
      if (pr) next = { ...next, opts: { ...next.opts, ...pr.opts, preset: pr.id, custom: { ...next.opts.custom, on: false } } };
      setDesign(next);
    } catch {}
    restored.current = true;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Nháp tự lưu trên máy (chỉ khi chưa lưu lên server)
  useEffect(() => {
    if (!restored.current || saved) return;
    const id = setTimeout(() => localStorage.setItem(DRAFT, JSON.stringify(design)), 400);
    return () => clearTimeout(id);
  }, [design, saved]);

  // Ảnh mẫu để xem bố cục có ảnh; ảnh đã lưu của màn hình này
  useEffect(() => {
    let alive = true;
    Promise.all(SAMPLE_PHOTOS.map((u) => loadPhotoUrl(u).catch(() => null))).then((list) => alive && setSamples(list.filter((x): x is HTMLCanvasElement => !!x)));
    if (initial?.photos.length) {
      Promise.all(initial.photos.map((u) => loadPhotoUrl(u).then((img): Pic => ({ id: u, img, thumb: thumbOf(img), url: u })).catch(() => null))).then(
        (list) => alive && setPics(list.filter((x): x is Pic => !!x)),
      );
    }
    return () => {
      alive = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    let alive = true;
    const text = `${data.groom} ${data.bride} ${data.message}`;
    Promise.all(keys(LED_FONTS).map((f) => loadLedFonts(f, text))).then(() => alive && setFontTick((n) => n + 1));
    return () => {
      alive = false;
    };
  }, [data.groom, data.bride, data.message]);

  useEffect(() => setError(""), [opts.layout]);

  // Xem trước chạy liên tục; tạm dừng khi bấm dừng hoặc đang ghi video
  useEffect(() => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext("2d");
    if (!canvas || !ctx || busy) return;
    let raf = 0;
    let last = performance.now();
    let t = 0;
    const tick = (now: number) => {
      const L = live.current;
      if (L.playing) t += now - last;
      last = now;
      drawLed(ctx, canvas.width, canvas.height, t % L.loop, L.data, L.opts, L.loop, L.photos);
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [w, h, busy, fontTick]);

  async function addFiles(files: FileList | null) {
    if (!files?.length) return;
    setError("");
    const room = MAX_PHOTOS - pics.length;
    const list = [...files].filter((f) => f.type.startsWith("image/")).slice(0, room);
    const added: Pic[] = [];
    for (const f of list) {
      try {
        const img = await loadPhoto(f);
        added.push({ id: `${Date.now()}-${Math.random()}`, img, thumb: thumbOf(img) });
      } catch {
        setError(`Không đọc được ảnh “${f.name}”. Hãy thử ảnh JPG hoặc PNG khác.`);
      }
    }
    if (files.length > room) setError(`Chỉ dùng tối đa ${MAX_PHOTOS} ảnh, đã bỏ bớt ảnh thừa.`);
    setPics((x) => [...x, ...added]);
    if (added.length && !needsPhoto) patch({ layout: "arch" });
  }

  async function uploadPic(p: Pic): Promise<string> {
    if (p.url) return p.url;
    const blob = await new Promise<Blob | null>((r) => p.img.toBlob(r, "image/jpeg", 0.86));
    if (!blob) throw new Error("Không đọc được ảnh");
    const fd = new FormData();
    fd.append("file", new File([blob], "anh.jpg", { type: "image/jpeg" }));
    const res = await fetch("/api/led/photo", { method: "POST", body: fd });
    const j = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error(j.error || "Không tải được ảnh lên");
    return j.url as string;
  }

  async function save() {
    if (saving) return;
    setSaving(true);
    setError("");
    try {
      const urls: string[] = [];
      const next: Pic[] = [];
      for (const p of pics) {
        const url = await uploadPic(p);
        urls.push(url);
        next.push({ ...p, url });
      }
      const body = JSON.stringify({ state: design, photos: urls });
      const res = await fetch(saved ? `/api/led/${saved.id}` : "/api/led", { method: saved ? "PUT" : "POST", headers: { "Content-Type": "application/json" }, body });
      const j = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(j.error || "Không lưu được màn hình");
      setPics(next);
      setSaved({ id: j.id, slug: j.slug, photos: urls });
      setSavedSig(JSON.stringify(design));
      if (!saved) {
        localStorage.removeItem(DRAFT);
        // Đổi địa chỉ sang link chỉnh sửa mà không tải lại trang (giữ ảnh và hộp thoại đang mở)
        window.history.replaceState(null, "", `/man-hinh-led/thiet-ke/${j.id}`);
        setShareOpen(true);
      }
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setSaving(false);
    }
  }

  async function exportVideo() {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext("2d");
    if (!canvas || !ctx) return;
    if (usingSample) return setError("Bố cục này đang dùng ảnh mẫu. Hãy thêm ảnh cưới của hai bạn, hoặc chọn bố cục không dùng ảnh.");
    setError("");
    setProgress(0);
    const ac = new AbortController();
    abortRef.current = ac;
    try {
      await loadLedFonts(opts.nameFont, `${data.groom} ${data.bride} ${data.message}`);
      const { blob, ext } = await recordCanvas(canvas, {
        durationMs: loop,
        draw: (t) => drawLed(ctx, canvas.width, canvas.height, t, data, opts, loop, photos),
        onProgress: setProgress,
        signal: ac.signal,
      });
      downloadBlob(blob, `man-hinh-led-${slugifyVi(`${data.groom} ${data.bride}`)}.${ext}`);
    } catch (e) {
      if ((e as Error).name !== "AbortError") setError((e as Error).message || "Không tạo được video.");
    } finally {
      setProgress(null);
      abortRef.current = null;
    }
  }

  async function exportImage() {
    if (usingSample) return setError("Bố cục này đang dùng ảnh mẫu. Hãy thêm ảnh cưới của hai bạn trước khi tải.");
    setError("");
    await loadLedFonts(opts.nameFont, `${data.groom} ${data.bride}`);
    const cv = document.createElement("canvas");
    cv.width = w;
    cv.height = h;
    // Chuyển cảnh: lấy cảnh tên đôi; tĩnh: khung hình chữ đã hiện đủ
    const at = opts.mode === "scenes" ? (loop / Math.max(1, sceneCount)) * 0.5 : loop * 0.4;
    drawLed(cv.getContext("2d")!, w, h, at, data, { ...opts, intro: "none" }, loop, photos);
    cv.toBlob((b) => b && downloadBlob(b, `man-hinh-led-${slugifyVi(`${data.groom} ${data.bride}`)}.png`), "image/png");
  }

  function present() {
    if (saved && !dirty) return window.open(`/chieu/${saved.slug}`, "_blank");
    stageRef.current?.requestFullscreen?.().catch(() => {});
  }

  const status = saving ? { text: "Đang lưu…", cls: "bg-zinc-100 text-zinc-600" } : !saved ? { text: "Chưa lưu", cls: "bg-amber-50 text-amber-700" } : dirty ? { text: "Có thay đổi chưa lưu", cls: "bg-amber-50 text-amber-700" } : { text: "Đã lưu", cls: "bg-emerald-50 text-emerald-700" };
  const current = PANELS.find((p) => p.id === panel)!;

  return (
    <div className="flex h-dvh flex-col bg-[#f4f2ef] text-zinc-900">
      <link rel="stylesheet" href={FONTS_HREF} precedence="default" />

      {/* Thanh trên */}
      <header className="flex h-16 shrink-0 items-center gap-3 border-b border-zinc-200 bg-white px-3 sm:px-5">
        <Link href="/man-hinh-led" className="grid h-10 w-10 place-items-center rounded-xl border border-zinc-200 hover:bg-zinc-50" aria-label="Về trang màn hình LED">
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden>
            <path d="m15 18-6-6 6-6" />
          </svg>
        </Link>
        <div className="min-w-0 flex-1">
          <p className="truncate text-[15px] font-semibold">Màn hình nền cưới</p>
          <p className="flex items-center gap-2 truncate text-xs text-zinc-500">
            <span className="truncate">
              {presetName(opts)} · {design.ratio === "custom" ? `${w}×${h}` : design.ratio}
            </span>
            <span className={`hidden whitespace-nowrap rounded-full px-2 py-0.5 font-medium sm:inline ${status.cls}`}>{status.text}</span>
          </p>
        </div>
        <button type="button" onClick={present} className="hidden min-h-10 cursor-pointer items-center gap-2 rounded-full border border-zinc-300 px-4 text-sm font-medium hover:bg-zinc-50 sm:inline-flex">
          <FullIcon /> Trình chiếu
        </button>
        <button type="button" onClick={save} disabled={saving || busy || (!!saved && !dirty)} className="inline-flex min-h-10 cursor-pointer items-center gap-2 rounded-full bg-zinc-900 px-4 text-sm font-semibold text-white hover:bg-black disabled:cursor-default disabled:opacity-60">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden>
            <path d="M5 3h11l3 3v15H5zM8 3v5h7V3M8 21v-7h8v7" />
          </svg>
          {saving ? "Đang lưu…" : saved && !dirty ? "Đã lưu" : "Lưu màn hình"}
        </button>
      </header>

      <div className="flex min-h-0 flex-1 flex-col lg:flex-row">
        {/* Thanh chọn mục: dọc trên máy tính, ngang trên điện thoại */}
        <nav aria-label="Mục chỉnh sửa" className="order-2 flex shrink-0 border-zinc-200 bg-white lg:order-none lg:w-[84px] lg:flex-col lg:gap-1 lg:border-r lg:py-3">
          {PANELS.map((p) => (
            <button
              key={p.id}
              type="button"
              onClick={() => setPanel(p.id)}
              aria-current={panel === p.id ? "page" : undefined}
              className={`flex min-h-14 flex-1 cursor-pointer flex-col items-center justify-center gap-1 text-[11px] font-medium transition lg:mx-2 lg:flex-none lg:rounded-xl lg:py-2.5 ${panel === p.id ? "bg-zinc-100 text-zinc-900" : "text-zinc-500 hover:text-zinc-900"}`}
            >
              <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinejoin="round" strokeLinecap="round" aria-hidden>
                {p.icon}
              </svg>
              {p.label}
            </button>
          ))}
        </nav>

        {/* Bảng tuỳ chọn */}
        <aside className="order-3 min-h-0 flex-1 overflow-y-auto border-zinc-200 bg-white lg:order-none lg:w-[360px] lg:flex-none lg:border-r">
          <div className="px-5 pb-10 pt-5">
            <h2 className="text-lg font-semibold">{current.title}</h2>
            <p className="mt-1 text-sm text-zinc-500">{current.note}</p>
            <div className="mt-5 space-y-6 border-t border-zinc-100 pt-5">
              {panel === "templates" && <TemplatesPanel design={design} photos={photos} tick={fontTick} onPick={(id) => {
                const pr = LED_PRESETS.find((p) => p.id === id)!;
                setDesign((d) => ({ ...d, opts: { ...d.opts, ...pr.opts, preset: pr.id, custom: { ...d.opts.custom, on: false } } }));
              }} />}
              {panel === "content" && <ContentPanel data={data} opts={opts} setData={setData} patch={patch} />}
              {panel === "background" && (
                <BackgroundPanel opts={opts} patch={patch} pics={pics} setPics={setPics} addFiles={addFiles} usingSample={usingSample} />
              )}
              {panel === "effects" && <EffectsPanel opts={opts} patch={patch} />}
              {panel === "screen" && (
                <ScreenPanel
                  design={design}
                  patchDesign={patchDesign}
                  w={w}
                  h={h}
                  loop={loop}
                  sceneCount={sceneCount}
                  saved={saved}
                  dirty={dirty}
                  onSave={save}
                  saving={saving}
                  onShare={() => setShareOpen(true)}
                  onPng={exportImage}
                  onVideo={exportVideo}
                  busy={busy}
                  format={format}
                  progress={progress}
                  onCancel={() => abortRef.current?.abort()}
                />
              )}
            </div>
          </div>
        </aside>

        {/* Xem trước */}
        <main className="order-1 flex shrink-0 flex-col bg-[#e9e6e1] lg:order-none lg:min-w-0 lg:flex-1">
          <div className="hidden items-center justify-between px-6 pt-4 text-xs text-zinc-500 lg:flex">
            <span className="flex items-center gap-2">
              <span className={`h-1.5 w-1.5 rounded-full ${playing ? "bg-emerald-500" : "bg-zinc-400"}`} /> Xem trước trực tiếp
              <span className="rounded border border-zinc-300 bg-white px-1.5 py-0.5 text-[11px]">{design.ratio === "custom" ? `${w}×${h}` : design.ratio}</span>
            </span>
            <span>
              {LED_BACKDROPS[opts.backdrop ?? "plain"].name} / {opts.custom.on ? "Màu tự chọn" : LED_THEMES[opts.theme].name}
            </span>
          </div>
          <div className="flex items-center justify-center p-3 lg:min-h-0 lg:flex-1 lg:p-8">
            <div
              ref={stageRef}
              className="relative flex max-h-full w-full items-center justify-center bg-black shadow-[0_24px_60px_-20px_rgba(0,0,0,.45)] [&:fullscreen]:shadow-none"
              style={{ aspectRatio: `${w} / ${h}`, maxWidth: h > w ? "min(100%, 34vh)" : undefined }}
            >
              <canvas ref={canvasRef} width={w} height={h} className="block h-full w-full object-contain" aria-label="Xem trước màn hình LED" />
            </div>
          </div>
          <div className="flex items-center justify-between gap-3 px-4 pb-3 lg:px-8 lg:pb-6">
            <button type="button" onClick={() => setPlaying((p) => !p)} className="flex min-h-11 cursor-pointer items-center gap-3 text-sm text-zinc-600" aria-pressed={!playing}>
              <span className="grid h-10 w-10 place-items-center rounded-full bg-zinc-900 text-white">
                {playing ? (
                  <svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor" aria-hidden>
                    <path d="M7 5h4v14H7zM13 5h4v14h-4z" />
                  </svg>
                ) : (
                  <svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor" aria-hidden>
                    <path d="M7 4v16l13-8z" />
                  </svg>
                )}
              </span>
              {playing ? "Đang phát hiệu ứng" : "Đã dừng"}
              {sceneCount > 0 && <span className="hidden text-zinc-400 sm:inline">· {sceneCount} cảnh, mỗi cảnh {opts.sceneSec} giây</span>}
            </button>
            <button type="button" onClick={present} className="inline-flex min-h-10 cursor-pointer items-center gap-2 rounded-full bg-zinc-900 px-4 text-sm font-semibold text-white hover:bg-black">
              <FullIcon /> Trình chiếu
            </button>
          </div>
          {error && (
            <p role="alert" className="mx-4 mb-3 rounded-xl bg-red-50 px-4 py-2.5 text-sm text-red-700 lg:mx-8">
              {error}
            </p>
          )}
        </main>
      </div>

      {shareOpen && saved && <ShareDialog slug={saved.slug} id={saved.id} onClose={() => setShareOpen(false)} />}
    </div>
  );
}

/* ---------------- Các bảng ---------------- */

function TemplatesPanel({ design, photos, tick, onPick }: { design: LedDesign; photos: NonNullable<LedPhoto>[]; tick: number; onPick: (id: string) => void }) {
  return (
    <ul className="grid grid-cols-2 gap-3">
      {LED_PRESETS.map((pr) => {
        const active = design.opts.preset === pr.id;
        return (
          <li key={pr.id}>
            <button
              type="button"
              onClick={() => onPick(pr.id)}
              aria-pressed={active}
              className={`block w-full cursor-pointer overflow-hidden rounded-xl border text-left transition focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-zinc-900/20 ${active ? "border-zinc-900 ring-2 ring-zinc-900/15" : "border-zinc-200 hover:border-zinc-400"}`}
            >
              <Thumb data={design.data} opts={{ ...design.opts, ...pr.opts, custom: { ...design.opts.custom, on: false } }} photos={photos} tick={tick} />
              <span className="block px-2.5 pb-2 pt-1.5">
                <span className="block text-[13px] font-semibold leading-tight">{pr.name}</span>
                {pr.note && <span className="block truncate text-[11px] text-zinc-500">{pr.note}</span>}
              </span>
            </button>
          </li>
        );
      })}
    </ul>
  );
}

export function Thumb({ data, opts, photos, tick, width = 400 }: { data: LedData; opts: EditorOpts; photos: NonNullable<LedPhoto>[]; tick: number; width?: number }) {
  const ref = useRef<HTMLCanvasElement>(null);
  const sig = JSON.stringify([data, opts]);
  useEffect(() => {
    const cv = ref.current;
    if (!cv) return;
    const id = setTimeout(() => {
      const loop = ledLoopMs(data, opts, 15000);
      drawLed(cv.getContext("2d")!, cv.width, cv.height, opts.mode === "scenes" ? loop / ledScenes(data, opts).length / 2 : 6000, data, { ...opts, intro: "none" }, loop, photos);
    }, 120);
    return () => clearTimeout(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sig, photos, tick]);
  return <canvas ref={ref} width={width} height={Math.round((width * 9) / 16)} className="block aspect-video w-full bg-zinc-900" aria-hidden />;
}

function ContentPanel({ data, opts, setData, patch }: { data: LedData; opts: EditorOpts; setData: (p: Partial<LedData>) => void; patch: (p: Partial<EditorOpts>) => void }) {
  const set = (k: keyof LedData) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => setData({ [k]: e.target.value });
  const autoLunar = lunarText(data.date);
  const show = opts.show;
  return (
    <>
      <Group title="Cách hiển thị">
        <div className="grid grid-cols-2 gap-2">
          <Choice active={opts.mode === "static"} onClick={() => patch({ mode: "static" })} title="Tĩnh" note="Tên, ngày, lời nhắn cùng lúc" />
          <Choice active={opts.mode === "scenes"} onClick={() => patch({ mode: "scenes" })} title="Chuyển cảnh" note="Lần lượt từng thông tin" />
        </div>
        <div className="mt-3 flex flex-wrap gap-2">
          <Toggle on disabled label="Tên đôi" />
          <Toggle on={show.date} label="Ngày cưới" onClick={() => patch({ show: { ...show, date: !show.date } })} />
          <Toggle on={show.family} label="Gia đình" onClick={() => patch({ show: { ...show, family: !show.family } })} />
          <Toggle on={show.message} label="Lời nhắn" onClick={() => patch({ show: { ...show, message: !show.message } })} />
        </div>
        {opts.mode === "scenes" && (
          <div className="mt-4">
            <Slider label="Thời lượng mỗi cảnh" min={5} max={15} step={1} value={opts.sceneSec} onChange={(v) => patch({ sceneSec: v })} format={(v) => `${v} giây`} />
          </div>
        )}
      </Group>

      <Group title="Hai nhân vật chính">
        <div className="grid grid-cols-2 gap-3">
          <Field label="Chú rể">
            <input className="input" value={data.groom} onChange={set("groom")} maxLength={40} />
          </Field>
          <Field label="Cô dâu">
            <input className="input" value={data.bride} onChange={set("bride")} maxLength={40} />
          </Field>
        </div>
        <Field label="Tiêu đề">
          <input className="input" value={data.eyebrow} onChange={set("eyebrow")} maxLength={40} />
        </Field>
        <div className="flex flex-wrap gap-1.5">
          {EYEBROWS.map((e) => (
            <button key={e} type="button" onClick={() => setData({ eyebrow: e })} className={chip(data.eyebrow === e)}>
              {e}
            </button>
          ))}
        </div>
      </Group>

      <Group title="Ngày cưới">
        <Field label="Ngày dương lịch">
          <input type="date" className="input" value={data.date} onChange={set("date")} />
        </Field>
        <div className="grid grid-cols-2 gap-2">
          <Choice active={opts.dateStyle === "line"} onClick={() => patch({ dateStyle: "line" })} title="Một dòng" note="Chủ Nhật · 20.12.2026" />
          <Choice active={opts.dateStyle === "calendar"} onClick={() => patch({ dateStyle: "calendar" })} title="Dạng lịch" note="Tháng 12 · 20 · Năm 2026" />
        </div>
        <label className="flex min-h-11 cursor-pointer items-center justify-between gap-3 text-sm">
          <span>
            <span className="block font-medium">Hiện ngày âm lịch</span>
            <span className="block text-xs text-zinc-500">Tự tính theo lịch Việt Nam, kể cả tháng nhuận</span>
          </span>
          <input type="checkbox" className="h-5 w-5 accent-zinc-900" checked={opts.lunarOn} onChange={(e) => patch({ lunarOn: e.target.checked })} />
        </label>
        {opts.lunarOn && (
          <Field label="Dòng âm lịch (để trống để tự tính)">
            <input className="input" value={data.lunar} onChange={set("lunar")} maxLength={80} placeholder={autoLunar || "Tức ngày … tháng … năm …"} />
          </Field>
        )}
        <Field label="Giờ đón khách">
          <input className="input" value={data.time} onChange={set("time")} maxLength={70} />
        </Field>
        <Field label="Địa điểm">
          <input className="input" value={data.venue} onChange={set("venue")} maxLength={80} />
        </Field>
      </Group>

      <Group title="Gia đình hai bên">
        <div className="grid grid-cols-2 gap-3">
          <Field label="Bố chú rể">
            <input className="input" value={data.groomFather} onChange={set("groomFather")} maxLength={50} placeholder="Ông …" />
          </Field>
          <Field label="Mẹ chú rể">
            <input className="input" value={data.groomMother} onChange={set("groomMother")} maxLength={50} placeholder="Bà …" />
          </Field>
          <Field label="Bố cô dâu">
            <input className="input" value={data.brideFather} onChange={set("brideFather")} maxLength={50} placeholder="Ông …" />
          </Field>
          <Field label="Mẹ cô dâu">
            <input className="input" value={data.brideMother} onChange={set("brideMother")} maxLength={50} placeholder="Bà …" />
          </Field>
        </div>
      </Group>

      <Group title="Lời nhắn">
        <textarea className="input min-h-20" value={data.message} onChange={set("message")} maxLength={90} placeholder="Cảm ơn quý khách đã đến chung vui" />
      </Group>
    </>
  );
}

function BackgroundPanel({
  opts,
  patch,
  pics,
  setPics,
  addFiles,
  usingSample,
}: {
  opts: EditorOpts;
  patch: (p: Partial<EditorOpts>) => void;
  pics: Pic[];
  setPics: React.Dispatch<React.SetStateAction<Pic[]>>;
  addFiles: (f: FileList | null) => void;
  usingSample: boolean;
}) {
  const needsPhoto = PHOTO_LAYOUTS.includes(opts.layout);
  return (
    <>
      <Group title="Kiểu nền">
        <div className="grid grid-cols-2 gap-2">
          {keys(LED_BACKDROPS).map((id: LedBackdrop) => (
            <Choice key={id} active={(opts.backdrop ?? "plain") === id} onClick={() => patch({ backdrop: id })} title={LED_BACKDROPS[id].name} note={LED_BACKDROPS[id].note} />
          ))}
        </div>
      </Group>

      <Group title="Tông màu">
        <div className="grid grid-cols-2 gap-2">
          {keys(LED_THEMES).map((id: LedThemeId) => {
            const th = LED_THEMES[id];
            const active = !opts.custom.on && opts.theme === id;
            return (
              <button
                key={id}
                type="button"
                onClick={() => patch({ theme: id, custom: { ...opts.custom, on: false } })}
                aria-pressed={active}
                className={`flex min-h-11 cursor-pointer items-center gap-2 rounded-xl border px-2 py-1.5 text-left text-[13px] ${active ? "border-zinc-900 ring-2 ring-zinc-900/15" : "border-zinc-200 hover:border-zinc-400"}`}
              >
                <span className="relative h-7 w-7 shrink-0 overflow-hidden rounded-full border border-black/10" style={{ background: `linear-gradient(135deg, ${th.bg[0]}, ${th.bg[1]})` }} aria-hidden>
                  <span className="absolute bottom-1 right-1 h-2.5 w-2.5 rounded-full" style={{ background: th.accent }} />
                </span>
                <span className="leading-tight">{th.name}</span>
              </button>
            );
          })}
        </div>
        <label className="mt-3 flex min-h-11 cursor-pointer items-center justify-between text-sm font-medium">
          Tự chọn màu
          <input type="checkbox" className="h-5 w-5 accent-zinc-900" checked={opts.custom.on} onChange={(e) => patch({ custom: { ...opts.custom, on: e.target.checked } })} />
        </label>
        {opts.custom.on && (
          <div className="grid grid-cols-2 gap-3">
            {([["bg", "Nền giữa"], ["bg2", "Nền mép"], ["text", "Chữ"], ["accent", "Màu nhấn"]] as const).map(([k, label]) => (
              <label key={k} className="flex items-center gap-2 text-sm">
                <input type="color" value={opts.custom[k]} onChange={(e) => patch({ custom: { ...opts.custom, [k]: e.target.value } })} className="h-9 w-11 cursor-pointer rounded border border-zinc-200 bg-white" />
                {label}
              </label>
            ))}
          </div>
        )}
      </Group>

      <Group title="Bố cục">
        <div className="grid grid-cols-2 gap-2">
          {keys(LED_LAYOUTS).map((id: LedLayout) => (
            <Choice key={id} active={opts.layout === id} onClick={() => patch({ layout: id })} title={LED_LAYOUTS[id].name} note={LED_LAYOUTS[id].note} />
          ))}
        </div>
      </Group>

      <Group title={`Ảnh cưới · ${pics.length}/${MAX_PHOTOS}`}>
        <div className="flex flex-wrap gap-2">
          {pics.map((p, i) => (
            <div key={p.id} className="group relative h-16 w-16 overflow-hidden rounded-lg border border-zinc-200">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={p.thumb} alt={`Ảnh ${i + 1}`} className="h-full w-full object-cover" />
              <button type="button" onClick={() => setPics((x) => x.filter((y) => y.id !== p.id))} className="absolute right-0.5 top-0.5 grid h-6 w-6 cursor-pointer place-items-center rounded-full bg-black/60 text-xs text-white" aria-label={`Bỏ ảnh ${i + 1}`}>
                ✕
              </button>
              {i > 0 && (
                <button type="button" onClick={() => setPics((x) => { const y = [...x]; [y[i - 1], y[i]] = [y[i], y[i - 1]]; return y; })} className="absolute bottom-0.5 left-0.5 grid h-6 w-6 cursor-pointer place-items-center rounded-full bg-black/60 text-xs text-white" aria-label={`Đưa ảnh ${i + 1} lên trước`}>
                  ◀
                </button>
              )}
            </div>
          ))}
          {pics.length < MAX_PHOTOS && (
            <label className="grid h-16 w-16 cursor-pointer place-items-center rounded-lg border border-dashed border-zinc-300 text-center text-[11px] text-zinc-500 hover:border-zinc-500">
              <span>
                <span className="block text-lg leading-none">+</span>Thêm ảnh
              </span>
              <input type="file" accept="image/*" multiple className="sr-only" onChange={(e) => { addFiles(e.target.files); e.target.value = ""; }} />
            </label>
          )}
        </div>
        <p className="text-xs leading-relaxed text-zinc-500">
          {usingSample ? "Đang xem bằng ảnh mẫu. " : ""}Ảnh chỉ nằm trên máy bạn; khi bấm Lưu, ảnh được tải lên để link trình chiếu mở được trên máy nối màn LED.
        </p>
        {needsPhoto && (
          <div className="space-y-4">
            <Slider label="Vị trí cắt ảnh" min={0} max={1} step={0.05} value={opts.photoY} onChange={(v) => patch({ photoY: v })} format={(v) => (v < 0.3 ? "Phía trên" : v > 0.7 ? "Phía dưới" : "Giữa")} />
            {(opts.layout === "photo" || opts.layout === "album") && <Slider label="Độ tối lớp phủ" min={0.2} max={0.8} step={0.05} value={opts.photoDim} onChange={(v) => patch({ photoDim: v })} format={(v) => `${Math.round(v * 100)}%`} />}
          </div>
        )}
      </Group>
    </>
  );
}

function EffectsPanel({ opts, patch }: { opts: EditorOpts; patch: (p: Partial<EditorOpts>) => void }) {
  return (
    <>
      <Group title="Font tên đôi">
        <div className="grid grid-cols-2 gap-2">
          {keys(LED_FONTS).map((id: LedFontId) => (
            <button
              key={id}
              type="button"
              onClick={() => patch({ nameFont: id })}
              aria-pressed={opts.nameFont === id}
              className={`min-h-14 cursor-pointer truncate rounded-xl border px-2 text-center ${opts.nameFont === id ? "border-zinc-900 ring-2 ring-zinc-900/15" : "border-zinc-200 hover:border-zinc-400"}`}
              style={{ font: LED_FONTS[id].css(22) }}
            >
              Minh Anh
            </button>
          ))}
        </div>
        <div className="grid grid-cols-2 gap-2">
          <Choice active={opts.subFont === "sans"} onClick={() => patch({ subFont: "sans" })} title="Chữ phụ không chân" note="Hiện đại, dễ đọc" />
          <Choice active={opts.subFont === "serif"} onClick={() => patch({ subFont: "serif" })} title="Chữ phụ có chân" note="Cổ điển, trang trọng" />
        </div>
        <Slider label="Cỡ chữ" min={0.8} max={1.25} step={0.05} value={opts.textScale} onChange={(v) => patch({ textScale: v })} format={(v) => `${Math.round(v * 100)}%`} />
      </Group>

      <Group title="Chữ hiện ra">
        <div className="flex flex-wrap gap-1.5">
          {keys(LED_INTROS).map((id: LedIntro) => (
            <button key={id} type="button" onClick={() => patch({ intro: id })} className={chip(opts.intro === id)}>
              {LED_INTROS[id]}
            </button>
          ))}
        </div>
      </Group>

      <Group title="Hạt lấp lánh">
        <div className="flex flex-wrap gap-1.5">
          <button type="button" onClick={() => patch({ effect: "auto" })} className={chip(opts.effect === "auto")}>
            Tự động
          </button>
          {keys(LED_EFFECTS).map((id: LedEffect) => (
            <button key={id} type="button" onClick={() => patch({ effect: id })} className={chip(opts.effect === id)}>
              {LED_EFFECTS[id]}
            </button>
          ))}
        </div>
        <Slider label="Mật độ" min={0.4} max={2} step={0.1} value={opts.density} onChange={(v) => patch({ density: v })} format={(v) => (v < 0.8 ? "Thưa" : v > 1.3 ? "Dày" : "Vừa")} />
        <Slider label="Tốc độ chuyển động" min={0.4} max={2} step={0.1} value={opts.speed} onChange={(v) => patch({ speed: v })} format={(v) => (v < 0.8 ? "Chậm" : v > 1.3 ? "Nhanh" : "Vừa")} />
      </Group>

      <Group title="Khung viền">
        <div className="flex flex-wrap gap-1.5">
          {keys(LED_FRAMES).map((id: LedFrame) => (
            <button key={id} type="button" onClick={() => patch({ frame: id })} className={chip(opts.frame === id)}>
              {LED_FRAMES[id]}
            </button>
          ))}
        </div>
      </Group>
    </>
  );
}

function ScreenPanel(props: {
  design: LedDesign;
  patchDesign: (p: Partial<LedDesign>) => void;
  w: number;
  h: number;
  loop: number;
  sceneCount: number;
  saved: Saved | null;
  dirty: boolean;
  saving: boolean;
  onSave: () => void;
  onShare: () => void;
  onPng: () => void;
  onVideo: () => void;
  busy: boolean;
  format: string | null;
  progress: number | null;
  onCancel: () => void;
}) {
  const { design, patchDesign, saved } = props;
  return (
    <>
      <Group title="Link trình chiếu">
        {saved ? (
          <>
            <p className="text-sm text-zinc-600">Mở link trên máy tính nối với màn LED rồi bấm toàn màn hình. Sửa xong bấm Lưu, link tự cập nhật, không cần gửi lại.</p>
            {props.dirty && <p className="text-xs text-amber-700">Có thay đổi chưa lưu: link đang chiếu bản lưu trước.</p>}
            <button type="button" onClick={props.onShare} className="btn btn-outline min-h-11 w-full">
              Xem link & mã QR
            </button>
          </>
        ) : (
          <>
            <p className="text-sm text-zinc-600">Lưu màn hình để có link trình chiếu riêng kèm mã QR. Không cần tài khoản.</p>
            <button type="button" onClick={props.onSave} disabled={props.saving} className="btn btn-primary min-h-11 w-full">
              {props.saving ? "Đang lưu…" : "Lưu & lấy link"}
            </button>
          </>
        )}
      </Group>

      <Group title="Khổ màn hình">
        <div className="grid grid-cols-1 gap-2">
          {(Object.keys(LED_SIZES) as Exclude<LedRatio, "custom">[]).map((r) => (
            <Choice key={r} active={design.ratio === r} onClick={() => patchDesign({ ratio: r })} title={LED_SIZES[r].label} note={`${LED_SIZES[r].w}×${LED_SIZES[r].h} · ${LED_SIZES[r].hint}`} />
          ))}
          <Choice active={design.ratio === "custom"} onClick={() => patchDesign({ ratio: "custom" })} title="Tự nhập kích thước" note="Theo số điểm ảnh nhà hàng cung cấp" />
        </div>
        {design.ratio === "custom" && (
          <div className="grid grid-cols-2 gap-3">
            <Field label="Rộng (px)">
              <input type="number" className="input" value={design.customSize.w} min={320} max={3840} onChange={(e) => patchDesign({ customSize: { ...design.customSize, w: +e.target.value } })} />
            </Field>
            <Field label="Cao (px)">
              <input type="number" className="input" value={design.customSize.h} min={320} max={3840} onChange={(e) => patchDesign({ customSize: { ...design.customSize, h: +e.target.value } })} />
            </Field>
          </div>
        )}
      </Group>

      <Group title="Tải về">
        {props.sceneCount > 0 ? (
          <p className="text-sm text-zinc-600">
            Video dài {Math.round(props.loop / 1000)} giây ({props.sceneCount} cảnh), lặp liền mạch.
          </p>
        ) : (
          <div className="flex flex-wrap gap-1.5">
            {DURATIONS.map((s) => (
              <button key={s} type="button" onClick={() => patchDesign({ seconds: s })} className={chip(design.seconds === s)}>
                {s < 60 ? `${s} giây` : `${s / 60} phút`}
              </button>
            ))}
          </div>
        )}
        <div className="grid grid-cols-2 gap-2">
          <button type="button" onClick={props.onPng} disabled={props.busy} className="btn btn-outline min-h-11">
            Ảnh PNG
          </button>
          <button type="button" onClick={props.onVideo} disabled={props.busy || !props.format} className="btn btn-primary min-h-11">
            Video {props.format ?? ""}
          </button>
        </div>
        {props.progress !== null && (
          <div className="space-y-2">
            <div className="h-2 overflow-hidden rounded-full bg-zinc-100">
              <div className="h-full bg-zinc-900 transition-[width]" style={{ width: `${Math.round(props.progress * 100)}%` }} />
            </div>
            <p className="flex justify-between text-xs text-zinc-500">
              Đang ghi video {Math.round(props.progress * 100)}%… giữ tab này mở.
              <button type="button" onClick={props.onCancel} className="cursor-pointer underline">
                Huỷ
              </button>
            </p>
          </div>
        )}
        {!props.format && <p className="text-xs text-zinc-500">Trình duyệt này không ghi được video. Hãy dùng Chrome hoặc Edge trên máy tính, hoặc dùng link trình chiếu.</p>}
      </Group>
    </>
  );
}

function ShareDialog({ slug, id, onClose }: { slug: string; id: string; onClose: () => void }) {
  const origin = typeof location === "undefined" ? "" : location.origin;
  const present = `${origin}/chieu/${slug}`;
  const edit = `${origin}/man-hinh-led/thiet-ke/${id}`;
  const [qr, setQr] = useState("");
  const [copied, setCopied] = useState("");
  const dialogRef = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    QRCode.toDataURL(present, { width: 480, margin: 1, color: { dark: "#18181b", light: "#ffffff" } }).then(setQr).catch(() => setQr(""));
  }, [present]);
  useEffect(() => {
    dialogRef.current?.showModal();
  }, []);
  const copy = (text: string, which: string) => navigator.clipboard?.writeText(text).then(() => setCopied(which));
  return (
    <dialog ref={dialogRef} onClose={onClose} className="m-auto w-[min(92vw,460px)] rounded-2xl p-0 backdrop:bg-black/50">
      <div className="p-6">
        <h2 className="text-lg font-semibold">Màn hình đã lưu</h2>
        <p className="mt-1 text-sm text-zinc-500">Mở link trình chiếu trên máy nối với màn LED, hoặc quét mã QR bằng điện thoại.</p>
        <div className="mt-5 flex items-center gap-4">
          {qr ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={qr} alt="Mã QR link trình chiếu" className="h-32 w-32 shrink-0 rounded-lg border border-zinc-200" />
          ) : (
            <div className="h-32 w-32 shrink-0 rounded-lg bg-zinc-100" />
          )}
          <div className="min-w-0 space-y-2">
            <p className="text-xs font-semibold uppercase tracking-wider text-zinc-500">Link trình chiếu</p>
            <p className="break-all text-sm font-medium">{present.replace(/^https?:\/\//, "")}</p>
            <div className="flex flex-wrap gap-2">
              <button type="button" onClick={() => copy(present, "present")} className="btn btn-outline min-h-10 px-3 text-sm">
                {copied === "present" ? "Đã chép" : "Chép link"}
              </button>
              <a href={present} target="_blank" rel="noreferrer" className="btn btn-primary min-h-10 px-3 text-sm">
                Mở trình chiếu
              </a>
              {qr && (
                <a href={qr} download={`qr-man-hinh-${slug}.png`} className="btn btn-outline min-h-10 px-3 text-sm">
                  Tải QR
                </a>
              )}
            </div>
          </div>
        </div>
        <div className="mt-6 rounded-xl bg-amber-50 p-4 text-sm text-amber-900">
          <p className="font-semibold">Giữ riêng link chỉnh sửa</p>
          <p className="mt-1 text-amber-800">Ai có link này đều sửa được màn hình. Lưu lại để sửa tiếp trên máy khác.</p>
          <div className="mt-2 flex items-center gap-2">
            <code className="min-w-0 flex-1 truncate rounded bg-white/70 px-2 py-1 text-xs">{edit.replace(/^https?:\/\//, "")}</code>
            <button type="button" onClick={() => copy(edit, "edit")} className="cursor-pointer whitespace-nowrap text-xs font-semibold underline">
              {copied === "edit" ? "Đã chép" : "Chép"}
            </button>
          </div>
        </div>
        <button type="button" onClick={() => dialogRef.current?.close()} className="btn btn-outline mt-5 min-h-11 w-full">
          Xong
        </button>
      </div>
    </dialog>
  );
}

/* ---------------- Thành phần nhỏ ---------------- */

const chip = (active: boolean) =>
  `min-h-9 cursor-pointer whitespace-nowrap rounded-full border px-3 text-[13px] transition ${active ? "border-zinc-900 bg-zinc-900 text-white" : "border-zinc-200 bg-white text-zinc-700 hover:border-zinc-400"}`;

function FullIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden>
      <path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5" />
    </svg>
  );
}

function Group({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="space-y-3">
      <h3 className="text-[11px] font-semibold uppercase tracking-[0.2em] text-zinc-500">{title}</h3>
      {children}
    </section>
  );
}

function Field({ label, children }: { label: string; children: ReactNode }) {
  return (
    <label className="block">
      <span className="label">{label}</span>
      {children}
    </label>
  );
}

function Choice({ active, onClick, title, note }: { active: boolean; onClick: () => void; title: string; note: string }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={active}
      className={`min-h-11 cursor-pointer rounded-xl border p-2.5 text-left text-sm transition ${active ? "border-zinc-900 bg-zinc-50 ring-1 ring-zinc-900" : "border-zinc-200 bg-white hover:border-zinc-400"}`}
    >
      <span className="block font-semibold">{title}</span>
      <span className="block text-xs leading-tight text-zinc-500">{note}</span>
    </button>
  );
}

function Toggle({ on, label, onClick, disabled }: { on: boolean; label: string; onClick?: () => void; disabled?: boolean }) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      aria-pressed={on}
      className={`inline-flex min-h-9 items-center gap-1.5 rounded-full px-3 text-[13px] font-medium transition ${on ? "bg-zinc-900 text-white" : "border border-zinc-300 bg-white text-zinc-600"} ${disabled ? "cursor-default opacity-80" : "cursor-pointer"}`}
    >
      {on && (
        <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" aria-hidden>
          <path d="m5 12 5 5 9-10" />
        </svg>
      )}
      {label}
    </button>
  );
}

function Slider({ label, min, max, step, value, onChange, format }: { label: string; min: number; max: number; step: number; value: number; onChange: (v: number) => void; format?: (v: number) => string }) {
  return (
    <label className="block">
      <span className="mb-1 flex justify-between text-sm">
        <span className="font-medium">{label}</span>
        <span className="text-zinc-500">{format ? format(value) : value}</span>
      </span>
      <input type="range" min={min} max={max} step={step} value={value} onChange={(e) => onChange(+e.target.value)} className="h-6 w-full cursor-pointer accent-zinc-900" />
    </label>
  );
}

/** Dùng chung cho trang danh sách mẫu. */
export const useSamplePhotos = () => {
  const [samples, setSamples] = useState<HTMLCanvasElement[]>([]);
  useEffect(() => {
    let alive = true;
    Promise.all(SAMPLE_PHOTOS.map((u) => loadPhotoUrl(u).catch(() => null))).then((list) => alive && setSamples(list.filter((x): x is HTMLCanvasElement => !!x)));
    return () => {
      alive = false;
    };
  }, []);
  return useMemo(() => samples, [samples]);
};
