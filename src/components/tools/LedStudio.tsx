"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { googleFontsUrl } from "@/lib/fonts";
import { DEMO_COUPLE, DEMO_PHOTOS, unsplash } from "@/lib/invitation";
import { downloadBlob, pickVideoFormat, recordCanvas, slugifyVi } from "@/lib/videoRecorder";
import {
  DEFAULT_OPTIONS,
  drawLed,
  LED_EFFECTS,
  LED_FONTS,
  LED_FRAMES,
  LED_INTROS,
  LED_LAYOUTS,
  LED_PRESETS,
  LED_SIZES,
  LED_THEMES,
  loadLedFonts,
  PHOTO_LAYOUTS,
  type LedData,
  type LedEffect,
  type LedFontId,
  type LedFrame,
  type LedIntro,
  type LedLayout,
  type LedOptions,
  type LedPhoto,
  type LedRatio,
  type LedThemeId,
} from "./ledScenes";

const DURATIONS = [15, 30, 60, 90, 120];
const MAX_PHOTOS = 12;
const SAMPLE_PHOTOS = (["coupleClose", "coupleSunset", "coupleVeilKiss", "coupleField"] as const).map((k) => unsplash(DEMO_PHOTOS[k], 1600));
type Pic = { id: string; img: HTMLCanvasElement; thumb: string };
const STORE = "tcw-led-v2";
const EYEBROWS = ["Lễ Thành Hôn", "Lễ Vu Quy", "Tiệc Cưới", "Lễ Báo Hỷ", "Welcome to our wedding"];
const FONTS_HREF = googleFontsUrl(Object.values(LED_FONTS).map((f) => f.family));
const keys = <T extends string>(o: Record<T, unknown>) => Object.keys(o) as T[];
type Tab = "content" | "style" | "motion" | "export";

const DEFAULT_DATA: LedData = {
  eyebrow: "Lễ Thành Hôn",
  groom: DEMO_COUPLE.groom,
  bride: DEMO_COUPLE.bride,
  date: "2026-12-20",
  time: "Đón khách 17:30  ·  Khai tiệc 18:30",
  venue: "Sảnh Ngọc Trai · Nhà hàng tiệc cưới",
  message: "",
};

/** Ảnh lớn thu về tối đa 2400px để vẽ mỗi khung hình không bị giật. */
async function loadPhoto(file: Blob): Promise<HTMLCanvasElement> {
  const url = URL.createObjectURL(file);
  try {
    const img = new Image();
    img.src = url;
    await img.decode();
    const k = Math.min(1, 2400 / Math.max(img.naturalWidth, img.naturalHeight));
    const cv = document.createElement("canvas");
    cv.width = Math.round(img.naturalWidth * k);
    cv.height = Math.round(img.naturalHeight * k);
    cv.getContext("2d")!.drawImage(img, 0, 0, cv.width, cv.height);
    return cv;
  } finally {
    URL.revokeObjectURL(url);
  }
}

const even = (n: number) => Math.round(Math.min(3840, Math.max(320, n || 0)) / 2) * 2;

const SAMPLE_BLOCK = "Bố cục này đang dùng ảnh mẫu. Hãy thêm ảnh cưới của hai bạn, hoặc chọn bố cục Cổ điển / Chữ lồng nếu không dùng ảnh.";

export function LedStudio() {
  const [data, setData] = useState<LedData>(DEFAULT_DATA);
  const [opts, setOpts] = useState<LedOptions>(DEFAULT_OPTIONS);
  const [ratio, setRatio] = useState<LedRatio>("16:9");
  const [customSize, setCustomSize] = useState({ w: 3840, h: 1080 });
  const [seconds, setSeconds] = useState(15);
  const [pics, setPics] = useState<Pic[]>([]);
  const [samples, setSamples] = useState<HTMLCanvasElement[]>([]);
  const [tab, setTab] = useState<Tab>("content");
  const [progress, setProgress] = useState<number | null>(null);
  const [error, setError] = useState("");
  const [format, setFormat] = useState<string | null>(null);
  const [fontTick, setFontTick] = useState(0);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const abortRef = useRef<AbortController | null>(null);
  const restored = useRef(false);
  // Chưa có ảnh của hai bạn thì xem trước bằng ảnh mẫu, để thấy ngay bố cục có ảnh trông thế nào
  const photos: NonNullable<LedPhoto>[] = pics.length ? pics.map((x) => x.img) : samples;
  const needsPhoto = PHOTO_LAYOUTS.includes(opts.layout);
  const usingSample = needsPhoto && !pics.length;
  const live = useRef({ data, opts, seconds, photos });
  live.current = { data, opts, seconds, photos };

  const { w, h } = ratio === "custom" ? { w: even(customSize.w), h: even(customSize.h) } : LED_SIZES[ratio];
  const patch = (p: Partial<LedOptions>) => setOpts((o) => ({ ...o, ...p }));

  useEffect(() => {
    const f = pickVideoFormat();
    setFormat(f ? f.ext.toUpperCase() : null);
    // Khôi phục cài đặt lần trước (trừ ảnh)
    try {
      const saved = JSON.parse(localStorage.getItem(STORE) || "null");
      if (saved) {
        if (saved.data) setData({ ...DEFAULT_DATA, ...saved.data });
        if (saved.opts) setOpts({ ...DEFAULT_OPTIONS, ...saved.opts, custom: { ...DEFAULT_OPTIONS.custom, ...saved.opts.custom } });
        if (saved.ratio) setRatio(saved.ratio);
        if (saved.customSize) setCustomSize(saved.customSize);
        if (saved.seconds) setSeconds(saved.seconds);
      }
    } catch {}
    restored.current = true;
  }, []);

  useEffect(() => {
    if (!restored.current) return;
    const id = setTimeout(() => localStorage.setItem(STORE, JSON.stringify({ data, opts, ratio, customSize, seconds })), 400);
    return () => clearTimeout(id);
  }, [data, opts, ratio, customSize, seconds]);

  useEffect(() => {
    let alive = true;
    Promise.all(
      SAMPLE_PHOTOS.map((u) =>
        fetch(u)
          .then((r) => r.blob())
          .then(loadPhoto)
          .catch(() => null),
      ),
    ).then((list) => alive && setSamples(list.filter((x): x is HTMLCanvasElement => !!x)));
    return () => {
      alive = false;
    };
  }, []);

  // Đổi bố cục thì thông báo cũ (ví dụ đang dùng ảnh mẫu) không còn đúng nữa
  useEffect(() => setError(""), [opts.layout]);

  async function addFiles(files: FileList | null) {
    if (!files?.length) return;
    setError("");
    const room = MAX_PHOTOS - pics.length;
    const list = [...files].filter((f) => f.type.startsWith("image/")).slice(0, room);
    const added: Pic[] = [];
    for (const f of list) {
      try {
        const img = await loadPhoto(f);
        const th = document.createElement("canvas");
        const k = 200 / Math.max(img.width, img.height);
        th.width = Math.round(img.width * k);
        th.height = Math.round(img.height * k);
        th.getContext("2d")!.drawImage(img, 0, 0, th.width, th.height);
        added.push({ id: `${Date.now()}-${Math.random()}`, img, thumb: th.toDataURL("image/jpeg", 0.8) });
      } catch {
        setError(`Không đọc được ảnh “${f.name}”. Hãy thử ảnh JPG hoặc PNG khác.`);
      }
    }
    if (files.length > room) setError(`Chỉ dùng tối đa ${MAX_PHOTOS} ảnh, đã bỏ bớt ảnh thừa.`);
    setPics((x) => [...x, ...added]);
    if (added.length && !needsPhoto) patch({ layout: "arch" });
  }

  // Font tên đôi tải xong thì vẽ lại ảnh mẫu
  useEffect(() => {
    let alive = true;
    Promise.all(keys(LED_FONTS).map((f) => loadLedFonts(f, `${data.groom} ${data.bride}`))).then(() => alive && setFontTick((n) => n + 1));
    return () => {
      alive = false;
    };
  }, [data.groom, data.bride]);

  // Bản xem trước chạy lặp liên tục; tạm dừng khi đang ghi video (lúc đó recorder tự vẽ)
  useEffect(() => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext("2d");
    if (!canvas || !ctx || progress !== null) return;
    let raf = 0;
    const start = performance.now();
    const tick = () => {
      const L = live.current;
      const loop = L.seconds * 1000;
      drawLed(ctx, canvas.width, canvas.height, (performance.now() - start) % loop, L.data, L.opts, loop, L.photos);
      raf = requestAnimationFrame(tick);
    };
    tick();
    return () => cancelAnimationFrame(raf);
  }, [w, h, progress]);

  async function exportVideo() {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext("2d");
    if (!canvas || !ctx) return;
    if (usingSample) return setError(SAMPLE_BLOCK);
    setError("");
    setProgress(0);
    const ac = new AbortController();
    abortRef.current = ac;
    try {
      await loadLedFonts(opts.nameFont, `${data.groom} ${data.bride} ${data.eyebrow} ${data.venue} ${data.time} ${data.message}`);
      const loop = seconds * 1000;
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
    if (usingSample) return setError(SAMPLE_BLOCK);
    setError("");
    await loadLedFonts(opts.nameFont, `${data.groom} ${data.bride}`);
    // Vẽ trên canvas riêng ở khung hình chữ đã hiện đủ
    const cv = document.createElement("canvas");
    cv.width = w;
    cv.height = h;
    const loop = seconds * 1000;
    drawLed(cv.getContext("2d")!, w, h, loop * 0.4, data, { ...opts, intro: "none" }, loop, photos);
    cv.toBlob((b) => b && downloadBlob(b, `man-hinh-led-${slugifyVi(`${data.groom} ${data.bride}`)}.png`), "image/png");
  }

  const set = (k: keyof LedData) => (e: React.ChangeEvent<HTMLInputElement>) => setData({ ...data, [k]: e.target.value });
  const busy = progress !== null;
  const tall = h > w;
  const perPhoto = Math.round((seconds / Math.max(1, photos.length)) * 10) / 10;

  return (
    <div className="space-y-10">
      <link rel="stylesheet" href={FONTS_HREF} precedence="default" />

      {/* Kiểu gợi ý: ảnh mẫu vẽ bằng chính tên của hai bạn */}
      <div>
        <div className="flex items-baseline justify-between gap-4">
          <h2 className="font-serif-display text-2xl font-semibold">Chọn nhanh một phong cách</h2>
          <p className="hidden text-sm text-zinc-500 sm:block">Chọn xong vẫn chỉnh được từng chi tiết bên dưới</p>
        </div>
        <ul className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
          {LED_PRESETS.map((pr) => {
            const active = !opts.custom.on && (Object.keys(pr.opts) as (keyof LedOptions)[]).every((k) => k === "effect" || opts[k] === pr.opts[k]);
            return (
              <li key={pr.id}>
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => setOpts((o) => ({ ...o, ...pr.opts, custom: { ...o.custom, on: false } }))}
                  aria-pressed={active}
                  className={`group block w-full cursor-pointer overflow-hidden rounded-xl border bg-white text-left transition focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-brand/30 ${active ? "border-brand ring-2 ring-brand/25" : "border-zinc-200 hover:border-zinc-400"}`}
                >
                  <PresetThumb data={data} opts={{ ...opts, ...pr.opts, custom: { ...opts.custom, on: false } }} photos={photos} tick={fontTick} />
                  <span className="block px-3 py-2 text-sm font-semibold">{pr.name}</span>
                </button>
              </li>
            );
          })}
        </ul>
      </div>

      <div className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_400px]">
        <div className="min-w-0 lg:sticky lg:top-24 lg:self-start">
          <div className="flex items-center justify-center rounded-2xl bg-[#0d0b0a] p-3 shadow-2xl ring-1 ring-black/10 sm:p-5">
            <canvas
              ref={canvasRef}
              width={w}
              height={h}
              className={`block h-auto max-w-full rounded-md ${tall ? "max-h-[70vh] w-auto" : "w-full"}`}
              style={{ aspectRatio: `${w}/${h}` }}
              aria-label={`Xem trước màn hình LED: ${data.groom} và ${data.bride}`}
            />
          </div>
          <p className="mt-3 text-center text-xs text-zinc-500">
            Bản xem trước chạy lặp giống hệt video tải về · {w}×{h} px · {seconds} giây · lặp liền mạch, không giật
          </p>
        </div>

        <div>
          <div className="mb-6 rounded-2xl border border-zinc-200 bg-white p-4">
            <div className="flex items-baseline justify-between gap-3">
              <p className="font-semibold">
                Ảnh cưới <span className="font-normal text-zinc-500">· {pics.length}/{MAX_PHOTOS}</span>
              </p>
              {pics.length > 0 && (
                <button type="button" disabled={busy} className="text-sm text-zinc-600 underline underline-offset-4 hover:text-zinc-900" onClick={() => setPics([])}>
                  Bỏ hết
                </button>
              )}
            </div>
            <ul className="mt-3 grid grid-cols-4 gap-2 sm:grid-cols-6 lg:grid-cols-4">
              {pics.map((x, i) => (
                <li key={x.id} className="group relative aspect-square overflow-hidden rounded-lg bg-zinc-100 ring-1 ring-black/5">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={x.thumb} alt={`Ảnh ${i + 1}`} className="h-full w-full object-cover" />
                  <span className="absolute left-1 top-1 rounded bg-black/55 px-1 text-[10px] tabular-nums text-white">{i + 1}</span>
                  <span className="absolute inset-x-0 bottom-0 flex justify-between bg-gradient-to-t from-black/60 to-transparent p-1">
                    <button
                      type="button"
                      disabled={busy || i === 0}
                      aria-label={`Đưa ảnh ${i + 1} lên trước`}
                      onClick={() => setPics((l) => l.map((y, k) => (k === i - 1 ? l[i] : k === i ? l[i - 1] : y)))}
                      className="flex h-7 w-7 items-center justify-center rounded-full bg-white/90 text-xs text-zinc-800 disabled:opacity-0"
                    >
                      ◀
                    </button>
                    <button
                      type="button"
                      disabled={busy}
                      aria-label={`Bỏ ảnh ${i + 1}`}
                      onClick={() => setPics((l) => l.filter((y) => y.id !== x.id))}
                      className="flex h-7 w-7 items-center justify-center rounded-full bg-white/90 text-xs text-zinc-800"
                    >
                      ✕
                    </button>
                  </span>
                </li>
              ))}
              {pics.length < MAX_PHOTOS && (
                <li>
                  <label className={`flex aspect-square cursor-pointer flex-col items-center justify-center rounded-lg border-2 border-dashed border-zinc-300 text-center text-xs text-zinc-600 hover:border-brand hover:text-brand ${busy ? "pointer-events-none opacity-50" : ""}`}>
                    <span className="text-2xl leading-none">+</span>
                    <span className="mt-1">Thêm ảnh</span>
                    <input type="file" accept="image/*" multiple className="sr-only" onChange={(e) => addFiles(e.target.files).finally(() => (e.target.value = ""))} />
                  </label>
                </li>
              )}
            </ul>
            <p className="mt-3 text-xs leading-relaxed text-zinc-500">
              {pics.length
                ? `Ảnh chuyển lần lượt, mỗi ảnh khoảng ${perPhoto} giây (đổi độ dài vòng ở thẻ Hiệu ứng). Dùng nút ◀ để sắp xếp.`
                : needsPhoto
                  ? "Đang xem bằng ảnh mẫu. Thêm ảnh cưới của hai bạn (chọn nhiều ảnh một lúc) để tải video về."
                  : "Thêm ảnh để dùng các bố cục có ảnh: Khung vòm, Ảnh & tên, Ảnh nền, Trình chiếu ảnh, Ghép ảnh."}{" "}
              Ảnh chỉ nằm trên máy bạn, không tải lên đâu cả.
            </p>
          </div>

          <div role="tablist" aria-label="Tuỳ chỉnh" className="grid grid-cols-4 gap-1 rounded-xl bg-zinc-200/70 p-1 text-sm">
            {(
              [
                ["content", "Nội dung"],
                ["style", "Kiểu dáng"],
                ["motion", "Hiệu ứng"],
                ["export", "Khổ & tải"],
              ] as [Tab, string][]
            ).map(([id, label]) => (
              <button
                key={id}
                type="button"
                role="tab"
                aria-selected={tab === id}
                onClick={() => setTab(id)}
                className={`min-h-10 cursor-pointer rounded-lg font-semibold transition ${tab === id ? "bg-white text-zinc-900 shadow-sm" : "text-zinc-600 hover:text-zinc-900"}`}
              >
                {label}
              </button>
            ))}
          </div>

          <fieldset disabled={busy} className="mt-6 space-y-6">
            {tab === "content" && (
              <>
                <div className="grid grid-cols-2 gap-3">
                  <Field label="Chú rể">
                    <input className="input" value={data.groom} onChange={set("groom")} maxLength={40} />
                  </Field>
                  <Field label="Cô dâu">
                    <input className="input" value={data.bride} onChange={set("bride")} maxLength={40} />
                  </Field>
                </div>
                <Field label="Dòng chữ phía trên">
                  <input className="input" value={data.eyebrow} onChange={set("eyebrow")} maxLength={40} placeholder="Để trống nếu không cần" />
                  <span className="mt-2 flex flex-wrap gap-1.5">
                    {EYEBROWS.map((x) => (
                      <button key={x} type="button" onClick={() => setData({ ...data, eyebrow: x })} className={chip(data.eyebrow === x)}>
                        {x}
                      </button>
                    ))}
                  </span>
                </Field>
                <div className="grid grid-cols-2 gap-3">
                  <Field label="Ngày cưới">
                    <input type="date" className="input" value={data.date} onChange={set("date")} />
                  </Field>
                  <Field label="Giờ (không bắt buộc)">
                    <input className="input" value={data.time} onChange={set("time")} maxLength={60} placeholder="Đón khách 17:30" />
                  </Field>
                </div>
                <Field label="Địa điểm (không bắt buộc)">
                  <input className="input" value={data.venue} onChange={set("venue")} maxLength={80} />
                </Field>
                <Field label="Lời nhắn cuối (không bắt buộc)">
                  <input className="input" value={data.message} onChange={set("message")} maxLength={80} placeholder="Cảm ơn quý khách đã đến chung vui" />
                </Field>
              </>
            )}

            {tab === "style" && (
              <>
                <div>
                  <Legend>Bố cục</Legend>
                  <div className="grid grid-cols-2 gap-2">
                    {keys(LED_LAYOUTS).map((id) => (
                      <Choice key={id} active={opts.layout === id} onClick={() => patch({ layout: id })} title={LED_LAYOUTS[id].name} note={LED_LAYOUTS[id].note} />
                    ))}
                  </div>
                  {usingSample && <p className="mt-2 text-xs text-amber-700">Đang xem bằng ảnh mẫu. Thêm ảnh của hai bạn ở khung Ảnh cưới phía trên để tải về.</p>}
                  {needsPhoto && photos.length > 0 && (
                    <div className="mt-3 space-y-3">
                      <Slider label="Vị trí ảnh (trên ↔ dưới)" min={0} max={1} step={0.05} value={opts.photoY} onChange={(v) => patch({ photoY: v })} />
                      {(opts.layout === "photo" || opts.layout === "album") && <Slider label="Độ tối lớp phủ" min={0.2} max={0.8} step={0.05} value={opts.photoDim} onChange={(v) => patch({ photoDim: v })} />}
                    </div>
                  )}
                </div>

                <div>
                  <Legend>Bảng màu</Legend>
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
                          className={`flex min-h-11 cursor-pointer items-center gap-2.5 rounded-xl border p-2 text-left text-sm transition ${active ? "border-brand bg-brand/5 ring-2 ring-brand/20" : "border-zinc-200 bg-white hover:border-zinc-400"}`}
                        >
                          <span className="relative h-8 w-8 shrink-0 overflow-hidden rounded-full ring-1 ring-black/10" style={{ background: `radial-gradient(circle at 40% 35%, ${th.bg[0]}, ${th.bg[1]})` }} aria-hidden>
                            <span className="absolute inset-[30%] rounded-full" style={{ background: th.accent }} />
                          </span>
                          <span className="min-w-0">
                            <span className="block font-semibold">{th.name}</span>
                            <span className="block truncate text-xs text-zinc-500">{th.note}</span>
                          </span>
                        </button>
                      );
                    })}
                  </div>
                  <label className="mt-3 flex min-h-11 cursor-pointer items-center gap-3 rounded-xl border border-zinc-200 bg-white px-3 text-sm">
                    <input
                      type="checkbox"
                      className="h-4 w-4 accent-[#7b2d26]"
                      checked={opts.custom.on}
                      onChange={(e) => {
                        const th = LED_THEMES[opts.theme];
                        patch({ custom: e.target.checked ? { on: true, bg: th.bg[0], bg2: th.bg[1], text: th.text, accent: th.accent } : { ...opts.custom, on: false } });
                      }}
                    />
                    <span className="font-semibold">Tự chọn màu</span>
                    <span className="text-xs text-zinc-500">theo màu trang trí tiệc cưới</span>
                  </label>
                  {opts.custom.on && (
                    <div className="mt-3 grid grid-cols-4 gap-2">
                      {(
                        [
                          ["bg", "Nền giữa"],
                          ["bg2", "Nền viền"],
                          ["text", "Chữ"],
                          ["accent", "Điểm nhấn"],
                        ] as const
                      ).map(([k, label]) => (
                        <label key={k} className="block text-center text-xs text-zinc-600">
                          <input
                            type="color"
                            value={opts.custom[k]}
                            onChange={(e) => patch({ custom: { ...opts.custom, [k]: e.target.value } })}
                            className="h-11 w-full cursor-pointer rounded-lg border border-zinc-200 bg-white p-1"
                            aria-label={label}
                          />
                          <span className="mt-1 block">{label}</span>
                        </label>
                      ))}
                    </div>
                  )}
                </div>

                <div>
                  <Legend>Font tên cô dâu chú rể</Legend>
                  <div className="grid grid-cols-2 gap-2">
                    {keys(LED_FONTS).map((id: LedFontId) => (
                      <button
                        key={id}
                        type="button"
                        onClick={() => patch({ nameFont: id })}
                        aria-pressed={opts.nameFont === id}
                        className={`min-h-14 cursor-pointer truncate rounded-xl border px-3 text-left transition ${opts.nameFont === id ? "border-brand bg-brand/5 ring-2 ring-brand/20" : "border-zinc-200 bg-white hover:border-zinc-400"}`}
                      >
                        <span className="block truncate text-2xl leading-tight" style={{ font: LED_FONTS[id].css(22) }}>
                          {data.groom.split(" ").pop() || "Tên"} & {data.bride.split(" ").pop() || "Tên"}
                        </span>
                        <span className="block text-[11px] text-zinc-500">{LED_FONTS[id].name}</span>
                      </button>
                    ))}
                  </div>
                </div>

                <div className="grid gap-4 sm:grid-cols-2">
                  <div>
                    <Legend>Chữ phụ</Legend>
                    <div className="flex gap-1.5">
                      <button type="button" className={chip(opts.subFont === "sans")} onClick={() => patch({ subFont: "sans" })}>
                        Hiện đại
                      </button>
                      <button type="button" className={chip(opts.subFont === "serif")} onClick={() => patch({ subFont: "serif" })}>
                        Cổ điển
                      </button>
                    </div>
                  </div>
                  <Slider label="Cỡ tên" min={0.8} max={1.25} step={0.05} value={opts.textScale} onChange={(v) => patch({ textScale: v })} format={(v) => `${Math.round(v * 100)}%`} />
                </div>

                <div>
                  <Legend>Khung viền</Legend>
                  <div className="flex flex-wrap gap-1.5">
                    {keys(LED_FRAMES).map((id: LedFrame) => (
                      <button key={id} type="button" className={chip(opts.frame === id)} onClick={() => patch({ frame: id })}>
                        {LED_FRAMES[id]}
                      </button>
                    ))}
                  </div>
                </div>
              </>
            )}

            {tab === "motion" && (
              <>
                <div>
                  <Legend>Hiệu ứng nền</Legend>
                  <div className="flex flex-wrap gap-1.5">
                    <button type="button" className={chip(opts.effect === "auto")} onClick={() => patch({ effect: "auto" })}>
                      Theo bảng màu ({LED_EFFECTS[LED_THEMES[opts.theme].effect]})
                    </button>
                    {keys(LED_EFFECTS).map((id: LedEffect) => (
                      <button key={id} type="button" className={chip(opts.effect === id)} onClick={() => patch({ effect: id })}>
                        {LED_EFFECTS[id]}
                      </button>
                    ))}
                  </div>
                </div>
                <Slider label="Mật độ hiệu ứng" min={0.4} max={2} step={0.1} value={opts.density} onChange={(v) => patch({ density: v })} format={(v) => (v < 0.8 ? "Thưa" : v > 1.4 ? "Dày" : "Vừa")} />
                <div>
                  <Legend>Chữ xuất hiện</Legend>
                  <div className="grid grid-cols-2 gap-2">
                    {keys(LED_INTROS).map((id: LedIntro) => (
                      <Choice
                        key={id}
                        active={opts.intro === id}
                        onClick={() => patch({ intro: id })}
                        title={LED_INTROS[id]}
                        note={{ rise: "Từng dòng nổi lên", write: "Chữ hiện như đang viết", glow: "Từ mờ nhoè đến rõ nét", none: "Chữ đứng yên suốt video" }[id]}
                      />
                    ))}
                  </div>
                  <p className="mt-2 text-xs text-zinc-500">Chữ hiện lại ở đầu mỗi vòng lặp. Chọn “Luôn hiện” nếu muốn chữ không bao giờ mờ đi.</p>
                </div>
                <div>
                  <Legend>Độ dài một vòng</Legend>
                  <div className="flex gap-2">
                    {DURATIONS.map((d) => (
                      <button
                        key={d}
                        type="button"
                        onClick={() => setSeconds(d)}
                        aria-pressed={seconds === d}
                        className={`min-h-11 flex-1 cursor-pointer whitespace-nowrap rounded-xl border text-xs font-semibold sm:text-sm ${seconds === d ? "border-brand bg-brand text-white" : "border-zinc-200 bg-white hover:border-zinc-400"}`}
                      >
                        {d} giây
                      </button>
                    ))}
                  </div>
                  <p className="mt-2 text-xs text-zinc-500">Vòng dài thì chuyển động chậm, êm hơn{needsPhoto ? ` (mỗi ảnh khoảng ${perPhoto} giây)` : ""}. Đặt máy chiếu ở chế độ lặp lại, video chạy suốt buổi tiệc.</p>
                </div>
              </>
            )}

            {tab === "export" && (
              <div>
                <Legend>Khổ màn hình</Legend>
                <div className="space-y-2">
                  {[...keys(LED_SIZES), "custom" as const].map((r: LedRatio) => (
                    <label key={r} className={`flex min-h-11 cursor-pointer items-center gap-3 rounded-xl border px-3 py-2 text-sm ${ratio === r ? "border-brand bg-brand/5" : "border-zinc-200 bg-white"}`}>
                      <input type="radio" name="ratio" checked={ratio === r} onChange={() => setRatio(r)} className="accent-[#7b2d26]" />
                      <span>
                        <span className="font-semibold">{r === "custom" ? "Tự nhập kích thước" : LED_SIZES[r].label}</span>
                        <span className="block text-xs text-zinc-500">{r === "custom" ? "Đúng số điểm ảnh của màn LED nhà hàng" : LED_SIZES[r].hint}</span>
                      </span>
                    </label>
                  ))}
                </div>
                {ratio === "custom" && (
                  <div className="mt-3 grid grid-cols-2 gap-3">
                    <Field label="Rộng (px)">
                      <input type="number" className="input" min={320} max={3840} step={2} value={customSize.w} onChange={(e) => setCustomSize({ ...customSize, w: Number(e.target.value) })} />
                    </Field>
                    <Field label="Cao (px)">
                      <input type="number" className="input" min={320} max={3840} step={2} value={customSize.h} onChange={(e) => setCustomSize({ ...customSize, h: Number(e.target.value) })} />
                    </Field>
                    <p className="col-span-2 text-xs text-zinc-500">Từ 320 đến 3840 px. Hỏi kỹ thuật nhà hàng độ phân giải của màn LED (ví dụ 3840×1080).</p>
                  </div>
                )}
              </div>
            )}
          </fieldset>

          <div className="mt-8 space-y-2 border-t border-zinc-200 pt-6">
            {busy ? (
              <>
                <div className="h-2 overflow-hidden rounded-full bg-zinc-200" role="progressbar" aria-valuenow={Math.round((progress ?? 0) * 100)} aria-valuemin={0} aria-valuemax={100}>
                  <div className="h-full bg-brand transition-[width]" style={{ width: `${(progress ?? 0) * 100}%` }} />
                </div>
                <p className="text-sm text-zinc-600" aria-live="polite">
                  Đang tạo video… {Math.round((progress ?? 0) * 100)}%. Giữ nguyên tab này đến khi xong.
                </p>
                <button type="button" className="btn btn-outline w-full" onClick={() => abortRef.current?.abort()}>
                  Huỷ
                </button>
              </>
            ) : (
              <div className="grid grid-cols-[1fr_auto] gap-2">
                <button type="button" className="btn btn-primary min-h-12 text-base" onClick={exportVideo} disabled={!format}>
                  Tải video {format ?? ""}
                </button>
                <button type="button" className="btn btn-outline min-h-12" onClick={exportImage}>
                  Tải ảnh PNG
                </button>
              </div>
            )}
            {!format && <p className="text-sm text-red-700">Trình duyệt này không tạo được video, vẫn tải được ảnh PNG. Muốn có video hãy mở trang bằng Chrome hoặc Edge trên máy tính.</p>}
            {error && (
              <p role="alert" className="text-sm text-red-700">
                {error}
              </p>
            )}
            <p className="text-xs text-zinc-500">
              Video tạo ngay trên máy bạn, mất khoảng {seconds} giây · {w}×{h} px. Ảnh PNG dùng cho màn LED chỉ chiếu ảnh tĩnh. Cài đặt được tự lưu trên trình duyệt này.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}

/** Ảnh mẫu của một phong cách gợi ý: vẽ một khung hình tĩnh, chữ đã hiện đủ. */
function PresetThumb({ data, opts, photos, tick }: { data: LedData; opts: LedOptions; photos: NonNullable<LedPhoto>[]; tick: number }) {
  const ref = useRef<HTMLCanvasElement>(null);
  const sig = JSON.stringify([data, opts]);
  useEffect(() => {
    const cv = ref.current;
    if (!cv) return;
    const id = setTimeout(() => drawLed(cv.getContext("2d")!, cv.width, cv.height, 6000, data, { ...opts, intro: "none" }, 15000, photos), 150);
    return () => clearTimeout(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sig, photos, tick]);
  return <canvas ref={ref} width={480} height={270} className="block aspect-video w-full bg-zinc-900" aria-hidden />;
}

const chip = (active: boolean) =>
  `min-h-9 cursor-pointer whitespace-nowrap rounded-full border px-3 text-sm transition ${active ? "border-brand bg-brand text-white" : "border-zinc-200 bg-white text-zinc-700 hover:border-zinc-400"}`;

function Legend({ children }: { children: ReactNode }) {
  return <p className="mb-2 text-xs font-semibold uppercase tracking-[0.25em] text-zinc-500">{children}</p>;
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
      className={`min-h-11 cursor-pointer rounded-xl border p-2.5 text-left text-sm transition ${active ? "border-brand bg-brand/5 ring-2 ring-brand/20" : "border-zinc-200 bg-white hover:border-zinc-400"}`}
    >
      <span className="block font-semibold">{title}</span>
      <span className="block text-xs leading-tight text-zinc-500">{note}</span>
    </button>
  );
}

function Slider({ label, min, max, step, value, onChange, format }: { label: string; min: number; max: number; step: number; value: number; onChange: (v: number) => void; format?: (v: number) => string }) {
  return (
    <label className="block">
      <span className="mb-1 flex justify-between text-xs font-semibold uppercase tracking-[0.2em] text-zinc-500">
        {label}
        {format && <span className="normal-case tracking-normal text-zinc-700">{format(value)}</span>}
      </span>
      <input type="range" min={min} max={max} step={step} value={value} onChange={(e) => onChange(Number(e.target.value))} className="w-full accent-[#7b2d26]" />
    </label>
  );
}
