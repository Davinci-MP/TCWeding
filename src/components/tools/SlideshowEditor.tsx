"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { googleFontsUrl } from "@/lib/fonts";
import { lunarText } from "@/lib/lunar";
import { getSlideLook, SLIDE_LOOKS } from "@/lib/slideLooks";
import { downloadBlob, pickVideoFormat, recordCanvas, slugifyVi } from "@/lib/videoRecorder";
import { getTrackUrl } from "@/templates/music/synth";
import { TRACKS } from "@/templates/music/tracks";
import { Choice, chip, EditorFrame, Field, FullIcon, Group, PlayButton, PresentLinkGroup, ProgressBar, ShareDialog, Slider, type EditorPanel } from "./editorUi";
import { EYEBROWS } from "./ledShared";
import {
  drawSlideshow,
  loadLookFonts,
  preparePhoto,
  photoTime,
  preparePhotoUrl,
  sampleTime,
  hasOwnText,
  SLIDE_FRAMES,
  SLIDE_H,
  SLIDE_MODES,
  SLIDE_OVERLAYS,
  SLIDE_TRANSITIONS,
  SLIDE_W,
  slideTotal,
  type SlideFrame,
  type SlideMode,
  type SlideOpts,
  type SlideOverlay,
  type SlidePhoto,
  type SlideText,
  type SlideTransition,
} from "./slideshowScenes";
import { isSpecialFrame } from "./slideshowFrames";
import { matchTag, TagFilter } from "./TagFilter";
import { DEFAULT_DESIGN, MAX_SLIDE_PHOTOS, normalizeSlide, SAMPLE_CAPTIONS, SAMPLE_PHOTOS, SLIDE_TEMPLATES, type Music, type SavedMusic, type SlideDesign } from "./slideshowShared";

export const LOOK_FONTS_HREF = googleFontsUrl([...new Set(SLIDE_LOOKS.flatMap((l) => [l.heading, l.script]))]);
const DRAFT = "tcw-slide-v1";
const REST_MS = 2800;
const keys = <T extends string>(o: Record<T, unknown>) => Object.keys(o) as T[];

export type LibraryTrack = { id: string; name: string; url: string };
type Pic = { id: string; photo: SlidePhoto; caption: string; url?: string };
type Panel = "templates" | "photos" | "content" | "style" | "export";
type Saved = { id: string; slug: string; photos: string[] };

const PANELS: EditorPanel<Panel>[] = [
  { id: "templates", label: "Mẫu", title: "Chọn mẫu slideshow", note: "Đổi mẫu vẫn giữ nguyên ảnh, chú thích và tên của hai bạn.", icon: <path d="M4 4h6v6H4zM14 4h6v6h-6zM4 14h6v6H4zM14 14h6v6h-6z" /> },
  { id: "photos", label: "Ảnh", title: "Ảnh & chú thích", note: "Sắp xếp thứ tự chiếu, thêm một dòng kể chuyện cho từng ảnh.", icon: <path d="M4 5h16v14H4zM4 15l5-5 4 4 3-3 4 4M15 9h.01" /> },
  { id: "content", label: "Chữ", title: "Tên & lời nhắn", note: "Thẻ mở đầu, thẻ tên và lời cảm ơn.", icon: <path d="M5 5h14M12 5v14M9 19h6" /> },
  { id: "style", label: "Phong cách", title: "Màu, khung ảnh & chuyển cảnh", note: "Phối lại từng phần của mẫu theo ý hai bạn.", icon: <path d="M12 3a9 9 0 1 0 0 18c1 0 1.5-.7 1.5-1.5 0-.4-.2-.8-.4-1.1-.3-.3-.4-.7-.4-1.1 0-.8.7-1.5 1.5-1.5H16a5 5 0 0 0 5-5c0-4.4-4-7.8-9-7.8ZM7.5 11h.01M10 7.5h.01M15 7.5h.01" /> },
  { id: "export", label: "Nhạc & xuất", title: "Nhạc nền & trình chiếu", note: "Chọn nhạc, lấy link trình chiếu hoặc tải video Full HD.", icon: <path d="M9 18V5l11-2v13M9 18a3 3 0 1 1-6 0 3 3 0 0 1 6 0ZM20 16a3 3 0 1 1-6 0 3 3 0 0 1 6 0Z" /> },
];

function fmt(ms: number) {
  const s = Math.round(ms / 1000);
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
}

/** Nhạc lưu kèm link: file trên máy không tải lên được nên bỏ. */
const toSaved = (m: Music): SavedMusic => (m.kind === "file" ? { kind: "none" } : m);

export async function musicUrl(m: Music, library: LibraryTrack[]): Promise<string | null> {
  if (m.kind === "none") return null;
  if (m.kind === "builtin") return getTrackUrl(m.id).catch(() => null);
  if (m.kind === "library") return library.find((x) => x.id === m.id)?.url ?? null;
  return m.url;
}

export function SlideshowEditor({ library, initial }: { library: LibraryTrack[]; initial?: { id: string; slug: string; state: unknown; photos: string[] } }) {
  const init = initial?.state as { text?: SlideText; opts?: SlideOpts; music?: Music; captions?: string[] } | undefined;
  const [design, setDesign] = useState<SlideDesign>(() => normalizeSlide(init));
  const [panel, setPanel] = useState<Panel>("templates");
  const [pics, setPics] = useState<Pic[]>([]);
  const [loadingPics, setLoadingPics] = useState(initial?.photos.length ?? 0);
  const [samples, setSamples] = useState<SlidePhoto[]>([]);
  const [saved, setSaved] = useState<Saved | null>(initial ? { id: initial.id, slug: initial.slug, photos: initial.photos } : null);
  const [savedSig, setSavedSig] = useState("");
  const [saving, setSaving] = useState(false);
  const [shareOpen, setShareOpen] = useState(false);
  const [playing, setPlaying] = useState(false);
  const [time, setTime] = useState(REST_MS);
  const [progress, setProgress] = useState<number | null>(null);
  const [error, setError] = useState("");
  const [fontTick, setFontTick] = useState(0);
  const [format, setFormat] = useState<string | null>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const abortRef = useRef<AbortController | null>(null);
  // Dừng ở thẻ mở đầu khi chưa phát (t = 0 là màn đen của phim)
  const timeRef = useRef(REST_MS);
  const restored = useRef(!!initial);

  const { text, opts } = design;
  const look = getSlideLook(opts.look);
  const usingSample = !pics.length;
  const photos = usingSample ? samples : pics.map((p) => p.photo);
  const captions = usingSample ? SAMPLE_CAPTIONS : pics.map((p) => p.caption);
  const total = slideTotal(photos.length, opts);
  const busy = progress !== null;
  const stateOf = (d: SlideDesign, list: Pic[]) => ({ text: d.text, opts: d.opts, music: toSaved(d.music), captions: list.map((p) => p.caption) });
  const sig = JSON.stringify(stateOf(design, pics)) + "|" + pics.map((p) => p.url ?? p.id).join(",");
  const dirty = !saved || sig !== savedSig;

  const live = useRef({ photos, captions, text, opts, total, playing });
  live.current = { photos, captions, text, opts, total, playing };

  const setText = (p: Partial<SlideText>) => setDesign((d) => ({ ...d, text: { ...d.text, ...p } }));
  const patch = (p: Partial<SlideDesign["opts"]>) => setDesign((d) => ({ ...d, opts: { ...d.opts, ...p } }));

  useEffect(() => {
    const f = pickVideoFormat();
    setFormat(f ? f.ext.toUpperCase() : null);
    let alive = true;
    Promise.all(SAMPLE_PHOTOS.map((u) => preparePhotoUrl(u).catch(() => null))).then((l) => alive && setSamples(l.filter((x): x is SlidePhoto => !!x)));
    if (initial) {
      // Ảnh đã lưu: nạp theo thứ tự, giữ chú thích tương ứng
      const caps = init?.captions ?? [];
      Promise.all(initial.photos.map((u, i) => preparePhotoUrl(u).then((photo): Pic => ({ id: u, photo, caption: caps[i] ?? "", url: u })).catch(() => null))).then((l) => {
        if (!alive) return;
        const list = l.filter((x): x is Pic => !!x);
        setPics(list);
        setLoadingPics(0);
        setSavedSig(JSON.stringify(stateOf(normalizeSlide(init), list)) + "|" + list.map((p) => p.url).join(","));
      });
    } else {
      const q = new URLSearchParams(location.search).get("mau");
      const tpl = SLIDE_TEMPLATES.find((x) => x.id === q);
      try {
        const draft = JSON.parse(localStorage.getItem(DRAFT) || "null");
        let next = draft ? normalizeSlide(draft) : DEFAULT_DESIGN;
        if (tpl) next = { ...next, opts: { ...next.opts, ...tpl.opts, preset: tpl.id } };
        setDesign(next);
      } catch {}
      restored.current = true;
    }
    return () => {
      alive = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Nháp tự lưu trên máy (chỉ khi chưa lưu lên server). Ảnh không nằm trong nháp.
  useEffect(() => {
    if (!restored.current || saved) return;
    const id = setTimeout(() => localStorage.setItem(DRAFT, JSON.stringify({ ...design, music: toSaved(design.music) })), 400);
    return () => clearTimeout(id);
  }, [design, saved]);

  // Font của mọi phong cách (ảnh thu nhỏ của các mẫu dùng nhiều font khác nhau)
  useEffect(() => {
    let alive = true;
    loadLookFonts(look).then(() => alive && setFontTick((n) => n + 1));
    Promise.all(SLIDE_LOOKS.map(loadLookFonts)).then(() => alive && setFontTick((n) => n + 1));
    return () => {
      alive = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [look.id]);

  // Xem trước: vẽ liên tục, chỉ tiến thời gian khi đang phát
  useEffect(() => {
    const ctx = canvasRef.current?.getContext("2d");
    if (!ctx || busy) return;
    let raf = 0;
    let last = performance.now();
    let shown = -1;
    const tick = (now: number) => {
      const L = live.current;
      if (L.playing) {
        timeRef.current += now - last;
        if (timeRef.current >= L.total) timeRef.current = L.opts.mode === "loop" ? timeRef.current % L.total : 0;
      }
      last = now;
      drawSlideshow(ctx, timeRef.current, L.photos, L.captions, L.text, L.opts);
      const sec = Math.floor(timeRef.current / 250);
      if (sec !== shown) {
        shown = sec;
        setTime(timeRef.current);
      }
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [busy, fontTick]);

  // Nhạc khi xem trước
  useEffect(() => {
    if (!playing) return;
    let audio: HTMLAudioElement | null = null;
    let cancelled = false;
    musicUrl(design.music, library).then((url) => {
      if (cancelled || !url) return;
      audio = new Audio(url);
      audio.loop = true;
      audio.currentTime = timeRef.current / 1000;
      audio.play().catch(() => null);
    });
    return () => {
      cancelled = true;
      audio?.pause();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [playing, design.music]);

  async function addFiles(files: FileList | File[] | null) {
    if (!files) return;
    setError("");
    const list = [...files].filter((f) => f.type.startsWith("image/") || /\.(jpe?g|png|webp|heic)$/i.test(f.name));
    const room = MAX_SLIDE_PHOTOS - pics.length;
    const take = list.slice(0, room);
    const bad: string[] = [];
    setLoadingPics(take.length);
    const ready: Pic[] = [];
    for (const f of take) {
      try {
        const photo = await preparePhoto(f);
        ready.push({ id: photo.id, photo, caption: "" });
      } catch {
        bad.push(f.name);
      }
      setLoadingPics((n) => n - 1);
    }
    setPics((p) => [...p, ...ready]);
    const msgs = [];
    if (list.length > room) msgs.push(`Chỉ dùng tối đa ${MAX_SLIDE_PHOTOS} ảnh, đã bỏ bớt ảnh thừa.`);
    if (bad.length) msgs.push(`Không đọc được: ${bad.join(", ")} (hãy đổi sang JPG).`);
    if (msgs.length) setError(msgs.join(" "));
  }

  async function uploadPic(p: Pic): Promise<string> {
    if (p.url) return p.url;
    const blob = await new Promise<Blob | null>((r) => p.photo.image.toBlob(r, "image/jpeg", 0.85));
    if (!blob) throw new Error("Không đọc được ảnh");
    const fd = new FormData();
    fd.append("file", new File([blob], "anh.jpg", { type: "image/jpeg" }));
    const res = await fetch("/api/slideshow/photo", { method: "POST", body: fd });
    const j = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error(j.error || "Không tải được ảnh lên");
    return j.url as string;
  }

  async function save() {
    if (saving) return;
    if (!pics.length) return setError("Thêm ảnh cưới của hai bạn trước khi lưu (đang xem bằng ảnh mẫu).");
    setSaving(true);
    setError("");
    try {
      const next: Pic[] = [];
      for (const p of pics) next.push({ ...p, url: await uploadPic(p) });
      const urls = next.map((p) => p.url!);
      const body = JSON.stringify({ state: stateOf(design, next), photos: urls });
      const res = await fetch(saved ? `/api/slideshow/${saved.id}` : "/api/slideshow", { method: saved ? "PUT" : "POST", headers: { "Content-Type": "application/json" }, body });
      const j = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(j.error || "Không lưu được slideshow");
      setPics(next);
      setSaved({ id: j.id, slug: j.slug, photos: urls });
      setSavedSig(JSON.stringify(stateOf(design, next)) + "|" + urls.join(","));
      if (!saved) {
        localStorage.removeItem(DRAFT);
        window.history.replaceState(null, "", `/slideshow/thiet-ke/${j.id}`);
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
    if (usingSample) return setError("Đang xem bằng ảnh mẫu. Hãy thêm ảnh cưới của hai bạn trước khi tải video.");
    setPlaying(false);
    setError("");
    setProgress(0);
    const ac = new AbortController();
    abortRef.current = ac;
    try {
      await loadLookFonts(look);
      const url = await musicUrl(design.music, library);
      let audio: HTMLAudioElement | null = null;
      if (url) {
        audio = new Audio(url);
        audio.loop = true;
        audio.preload = "auto";
      }
      const { blob, ext } = await recordCanvas(canvas, {
        durationMs: total,
        draw: (t) => drawSlideshow(ctx, t, photos, captions, text, opts),
        audio,
        bitrate: 12_000_000,
        onProgress: setProgress,
        signal: ac.signal,
      });
      downloadBlob(blob, `slideshow-${slugifyVi(`${text.groom} ${text.bride}`)}.${ext}`);
    } catch (e) {
      if ((e as Error).name !== "AbortError") setError((e as Error).message || "Không tạo được video.");
    } finally {
      setProgress(null);
      abortRef.current = null;
    }
  }

  function present() {
    if (saved && !dirty) return window.open(`/chieu/${saved.slug}`, "_blank");
    setPlaying(true);
    stageRef.current?.requestFullscreen?.().catch(() => {});
  }

  const tplName = SLIDE_TEMPLATES.find((x) => x.id === opts.preset)?.name ?? "Tự phối";

  return (
    <EditorFrame
      head={<link rel="stylesheet" href={LOOK_FONTS_HREF} precedence="default" />}
      backHref="/slideshow"
      backLabel="Về trang slideshow"
      title="Slideshow ảnh cưới"
      subtitle={`${tplName} · ${SLIDE_MODES[opts.mode].name} · ${pics.length || "chưa có"} ảnh`}
      status={{ saving, saved: !!saved, dirty }}
      saveLabel={saving ? "Đang lưu…" : saved && !dirty ? "Đã lưu" : "Lưu slideshow"}
      saveDisabled={saving || busy || (!!saved && !dirty)}
      onSave={save}
      onPresent={present}
      panels={PANELS}
      panel={panel}
      setPanel={setPanel}
      error={error}
      dialog={shareOpen && saved && <ShareDialog slug={saved.slug} editPath={`/slideshow/thiet-ke/${saved.id}`} title="Slideshow đã lưu" onClose={() => setShareOpen(false)} />}
      previewInfo={
        <>
          <span className="flex items-center gap-2">
            <span className={`h-1.5 w-1.5 rounded-full ${playing ? "bg-emerald-500" : "bg-zinc-400"}`} /> Xem trước
            <span className="rounded border border-zinc-300 bg-white px-1.5 py-0.5 text-[11px]">1920×1080</span>
            {usingSample && <span className="rounded bg-amber-100 px-1.5 py-0.5 text-[11px] text-amber-800">Ảnh mẫu</span>}
          </span>
          <span>
            {look.name} / {SLIDE_FRAMES[opts.frame].name} / {SLIDE_TRANSITIONS[opts.transition]}
          </span>
        </>
      }
      preview={
        <div ref={stageRef} className="relative flex max-h-full w-full items-center justify-center bg-black shadow-[0_24px_60px_-20px_rgba(0,0,0,.45)] [&:fullscreen]:shadow-none" style={{ aspectRatio: "16 / 9" }}>
          <canvas ref={canvasRef} width={SLIDE_W} height={SLIDE_H} className="block h-full w-full object-contain" aria-label="Xem trước slideshow" />
        </div>
      }
      controls={
        <>
          <PlayButton playing={playing} onClick={() => setPlaying((p) => !p)} label={<span className="hidden sm:inline">{playing ? "Đang phát" : "Đã dừng"}</span>} />
          <input
            type="range"
            min={0}
            max={total}
            step={100}
            value={Math.min(time, total)}
            onChange={(e) => {
              timeRef.current = Number(e.target.value);
              setTime(timeRef.current);
            }}
            className="h-6 min-w-0 flex-1 cursor-pointer accent-zinc-900"
            aria-label="Tua đến thời điểm"
          />
          <span className="w-20 shrink-0 text-right text-xs tabular-nums text-zinc-500">
            {fmt(time)} / {fmt(total)}
          </span>
          <button type="button" onClick={present} className="hidden min-h-10 cursor-pointer items-center gap-2 rounded-full bg-zinc-900 px-4 text-sm font-semibold text-white hover:bg-black sm:inline-flex">
            <FullIcon /> Trình chiếu
          </button>
        </>
      }
    >
      {panel === "templates" && <TemplatesPanel design={design} photos={photos} captions={captions} tick={fontTick} onPick={(id) => {
        const tpl = SLIDE_TEMPLATES.find((x) => x.id === id)!;
        timeRef.current = REST_MS;
        patch({ ...tpl.opts, preset: tpl.id });
      }} />}
      {panel === "photos" && <PhotosPanel pics={pics} setPics={setPics} addFiles={addFiles} loading={loadingPics} mode={opts.mode} frame={opts.frame} onJump={(i) => (timeRef.current = photoTime(i, pics.length, opts))} />}
      {panel === "content" && <ContentPanel text={text} opts={opts} setText={setText} patch={patch} />}
      {panel === "style" && <StylePanel opts={opts} patch={patch} />}
      {panel === "export" && (
        <ExportPanel
          music={design.music}
          setMusic={(m) => setDesign((d) => ({ ...d, music: m }))}
          library={library}
          saved={!!saved}
          dirty={dirty}
          saving={saving}
          onSave={save}
          onShare={() => setShareOpen(true)}
          onVideo={exportVideo}
          total={total}
          busy={busy}
          format={format}
          progress={progress}
          onCancel={() => abortRef.current?.abort()}
          usingSample={usingSample}
        />
      )}
    </EditorFrame>
  );
}

/* ---------------- Ảnh thu nhỏ của mẫu ---------------- */

export function SlideThumb({ text, opts, photos, captions, tick, width = 480 }: { text: SlideText; opts: SlideOpts; photos: SlidePhoto[]; captions: string[]; tick: number; width?: number }) {
  const ref = useRef<HTMLCanvasElement>(null);
  const sig = JSON.stringify([text, opts, captions]);
  useEffect(() => {
    const cv = ref.current;
    if (!cv) return;
    const id = setTimeout(() => {
      const ctx = cv.getContext("2d")!;
      ctx.save();
      ctx.scale(cv.width / SLIDE_W, cv.height / SLIDE_H);
      drawSlideshow(ctx, sampleTime(photos.length, opts), photos, captions, text, opts);
      ctx.restore();
    }, 100);
    return () => clearTimeout(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sig, photos, tick]);
  return <canvas ref={ref} width={width} height={Math.round((width * 9) / 16)} className="block aspect-video w-full bg-zinc-900" aria-hidden />;
}

/* ---------------- Các bảng ---------------- */

function TemplatesPanel({ design, photos, captions, tick, onPick }: { design: SlideDesign; photos: SlidePhoto[]; captions: string[]; tick: number; onPick: (id: string) => void }) {
  const [tag, setTag] = useState("");
  return (
    <>
      <TagFilter compact items={SLIDE_TEMPLATES} value={tag} onChange={setTag} />
      {(["story", "loop"] as const).filter((g) => SLIDE_TEMPLATES.some((x) => x.group === g && matchTag(x, tag))).map((g) => (
        <Group key={g} title={SLIDE_MODES[g].name}>
          <p className="-mt-1 text-xs text-zinc-500">{g === "story" ? "Chiếu một lần như phim ngắn, hợp lúc khai tiệc hoặc tải video." : "Quay vòng liên tục suốt buổi lễ, hợp màn hình sảnh và bàn ký tên."}</p>
          <ul className="grid grid-cols-2 gap-3">
            {SLIDE_TEMPLATES.filter((x) => x.group === g && matchTag(x, tag)).map((tpl) => {
              const active = design.opts.preset === tpl.id;
              return (
                <li key={tpl.id}>
                  <button
                    type="button"
                    onClick={() => onPick(tpl.id)}
                    aria-pressed={active}
                    className={`block w-full cursor-pointer overflow-hidden rounded-xl border text-left transition focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-zinc-900/20 ${active ? "border-zinc-900 ring-2 ring-zinc-900/15" : "border-zinc-200 hover:border-zinc-400"}`}
                  >
                    <SlideThumb text={design.text} opts={{ ...design.opts, ...tpl.opts }} photos={photos} captions={captions} tick={tick} width={360} />
                    <span className="block px-2.5 pb-2 pt-1.5">
                      <span className="block text-[13px] font-semibold leading-tight">
                        {tpl.name}
                        {tpl.tag && <span className="my-1 block w-fit rounded-full bg-[#1d1a17] px-1.5 py-0.5 text-[9px] font-bold uppercase tracking-[0.12em] text-[#f1d58a]">{tpl.tag}</span>}
                      </span>
                      <span className="block truncate text-[11px] text-zinc-500">{tpl.note}</span>
                    </span>
                  </button>
                </li>
              );
            })}
          </ul>
        </Group>
      ))}
    </>
  );
}

function PhotosPanel({
  pics,
  setPics,
  addFiles,
  loading,
  mode,
  frame,
  onJump,
}: {
  pics: Pic[];
  setPics: React.Dispatch<React.SetStateAction<Pic[]>>;
  addFiles: (f: FileList | File[] | null) => void;
  loading: number;
  mode: SlideMode;
  frame: SlideFrame;
  onJump: (i: number) => void;
}) {
  const move = (i: number, d: number) =>
    setPics((p) => {
      const j = i + d;
      if (j < 0 || j >= p.length) return p;
      const next = [...p];
      [next[i], next[j]] = [next[j], next[i]];
      return next;
    });
  return (
    <>
      <label
        onDragOver={(e) => e.preventDefault()}
        onDrop={(e) => {
          e.preventDefault();
          addFiles(e.dataTransfer.files);
        }}
        className="flex min-h-24 cursor-pointer flex-col items-center justify-center rounded-xl border-2 border-dashed border-zinc-300 bg-zinc-50 px-4 py-5 text-center transition hover:border-zinc-500"
      >
        <input type="file" accept="image/*" multiple className="sr-only" disabled={pics.length >= MAX_SLIDE_PHOTOS} onChange={(e) => { addFiles(e.target.files); e.target.value = ""; }} />
        <span className="text-sm font-semibold">{loading ? `Đang đọc ${loading} ảnh…` : "Chọn ảnh hoặc kéo thả vào đây"}</span>
        <span className="mt-1 text-xs text-zinc-500">
          {pics.length}/{MAX_SLIDE_PHOTOS} ảnh · 12–20 ảnh là vừa đẹp
        </span>
      </label>
      {pics.length > 0 ? (
        <>
          <ol className="space-y-2">
            {pics.map((p, i) => (
              <li key={p.id} className="flex items-start gap-2 rounded-xl border border-zinc-200 p-2">
                <button type="button" onClick={() => onJump(i)} className="relative shrink-0 cursor-pointer overflow-hidden rounded-lg" aria-label={`Xem ảnh ${i + 1}`}>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={p.photo.thumb} alt="" className="h-14 w-20 object-cover" />
                  <span className="absolute left-1 top-1 rounded-full bg-black/60 px-1.5 text-[10px] font-semibold text-white">{i + 1}</span>
                </button>
                <div className="min-w-0 flex-1">
                  <input
                    className="input py-1.5 text-sm"
                    value={p.caption}
                    maxLength={60}
                    placeholder={SAMPLE_CAPTIONS[i % SAMPLE_CAPTIONS.length]}
                    onChange={(e) => setPics((x) => x.map((y) => (y.id === p.id ? { ...y, caption: e.target.value } : y)))}
                    aria-label={`Chú thích ảnh ${i + 1}`}
                  />
                  <div className="mt-1 flex gap-1">
                    <button type="button" disabled={i === 0} onClick={() => move(i, -1)} className="h-8 w-8 cursor-pointer rounded-lg border border-zinc-200 text-xs disabled:opacity-30" aria-label={`Đưa ảnh ${i + 1} lên trước`}>
                      ↑
                    </button>
                    <button type="button" disabled={i === pics.length - 1} onClick={() => move(i, 1)} className="h-8 w-8 cursor-pointer rounded-lg border border-zinc-200 text-xs disabled:opacity-30" aria-label={`Đưa ảnh ${i + 1} ra sau`}>
                      ↓
                    </button>
                    <button type="button" onClick={() => setPics((x) => x.filter((y) => y.id !== p.id))} className="ml-auto h-8 cursor-pointer rounded-lg px-2 text-xs text-zinc-500 hover:bg-red-50 hover:text-red-700" aria-label={`Bỏ ảnh ${i + 1}`}>
                      Bỏ
                    </button>
                  </div>
                </div>
              </li>
            ))}
          </ol>
          <button type="button" onClick={() => setPics([])} className="cursor-pointer text-sm text-zinc-500 underline-offset-4 hover:text-red-700 hover:underline">
            Xoá hết ảnh
          </button>
        </>
      ) : (
        <p className="text-sm text-zinc-500">Chưa có ảnh nào, khung xem trước đang dùng ảnh mẫu.</p>
      )}
      <p className="text-xs leading-relaxed text-zinc-500">
        {mode === "loop" && !hasOwnText(frame) && frame !== "polaroid" ? "Ở chế độ chiếu lặp, chú thích chỉ hiện khi không bật dải tên dưới. " : "Chú thích hiện cùng mỗi ảnh, để trống nếu không cần. "}Ảnh chỉ nằm trên máy bạn; khi bấm Lưu, ảnh được tải lên để link trình chiếu mở được trên máy chiếu ở tiệc.
      </p>
    </>
  );
}

function ContentPanel({ text, opts, setText, patch }: { text: SlideText; opts: SlideOpts; setText: (p: Partial<SlideText>) => void; patch: (p: Partial<SlideOpts>) => void }) {
  const set = (k: keyof SlideText) => (e: React.ChangeEvent<HTMLInputElement>) => setText({ [k]: e.target.value });
  return (
    <>
      <Group title="Cách chiếu">
        <div className="grid grid-cols-2 gap-2">
          {keys(SLIDE_MODES).map((m: SlideMode) => (
            <Choice key={m} active={opts.mode === m} onClick={() => patch({ mode: m })} title={SLIDE_MODES[m].name} note={SLIDE_MODES[m].note} />
          ))}
        </div>
      </Group>
      <Group title="Hai nhân vật chính">
        <div className="grid grid-cols-2 gap-3">
          <Field label="Chú rể">
            <input className="input" value={text.groom} onChange={set("groom")} maxLength={40} />
          </Field>
          <Field label="Cô dâu">
            <input className="input" value={text.bride} onChange={set("bride")} maxLength={40} />
          </Field>
        </div>
        <Field label="Tiêu đề">
          <input className="input" value={text.eyebrow} onChange={set("eyebrow")} maxLength={40} />
        </Field>
        <div className="flex flex-wrap gap-1.5">
          {EYEBROWS.map((e) => (
            <button key={e} type="button" onClick={() => setText({ eyebrow: e })} className={chip(text.eyebrow === e)}>
              {e}
            </button>
          ))}
        </div>
      </Group>
      <Group title="Ngày cưới">
        <Field label="Ngày dương lịch">
          <input type="date" className="input" value={text.date} onChange={set("date")} />
        </Field>
        <label className="flex min-h-11 cursor-pointer items-center justify-between gap-3 text-sm">
          <span>
            <span className="block font-medium">Hiện ngày âm lịch</span>
            <span className="block text-xs text-zinc-500">Trên thẻ mở đầu, tự tính theo lịch Việt Nam</span>
          </span>
          <input type="checkbox" className="h-5 w-5 accent-zinc-900" checked={opts.lunarOn} onChange={(e) => patch({ lunarOn: e.target.checked })} />
        </label>
        {opts.lunarOn && (
          <Field label="Dòng âm lịch (để trống để tự tính)">
            <input className="input" value={text.lunar} onChange={set("lunar")} maxLength={80} placeholder={lunarText(text.date) || "Tức ngày … tháng … năm …"} />
          </Field>
        )}
      </Group>
      {opts.mode === "story" && (
        <Group title="Thẻ kết thúc">
          <Field label="Lời cảm ơn">
            <input className="input" value={text.thanks} onChange={set("thanks")} maxLength={60} />
          </Field>
        </Group>
      )}
    </>
  );
}

function StylePanel({ opts, patch }: { opts: SlideOpts; patch: (p: Partial<SlideOpts>) => void }) {
  return (
    <>
      <Group title="Bảng màu & font">
        <div className="grid grid-cols-2 gap-2">
          {SLIDE_LOOKS.map((l) => (
            <button
              key={l.id}
              type="button"
              onClick={() => patch({ look: l.id })}
              aria-pressed={opts.look === l.id}
              className={`flex min-h-11 cursor-pointer items-center gap-2 rounded-xl border px-2 py-1.5 text-left text-[13px] ${opts.look === l.id ? "border-zinc-900 ring-2 ring-zinc-900/15" : "border-zinc-200 hover:border-zinc-400"}`}
            >
              <span className="relative h-7 w-7 shrink-0 overflow-hidden rounded-full border border-black/10" style={{ background: l.bg }} aria-hidden>
                <span className="absolute inset-x-0 bottom-0 h-1/2" style={{ background: l.accent }} />
              </span>
              <span className="leading-tight">{l.name}</span>
            </button>
          ))}
        </div>
      </Group>
      <Group title="Khung ảnh">
        <div className="grid grid-cols-2 gap-2">
          {keys(SLIDE_FRAMES).map((f: SlideFrame) => (
            <Choice key={f} active={opts.frame === f} onClick={() => patch({ frame: f, ...(f !== "polaroid" && opts.transition === "drop" ? { transition: "fade" as const } : {}) })} title={SLIDE_FRAMES[f].name} note={SLIDE_FRAMES[f].note} />
          ))}
        </div>
      </Group>
      {!isSpecialFrame(opts.frame) && <Group title="Chuyển cảnh">
        <div className="flex flex-wrap gap-1.5">
          {keys(SLIDE_TRANSITIONS)
            .filter((t: SlideTransition) => t !== "drop" || opts.frame === "polaroid")
            .map((t: SlideTransition) => (
              <button key={t} type="button" onClick={() => patch({ transition: t })} className={chip(opts.transition === t)}>
                {SLIDE_TRANSITIONS[t]}
              </button>
            ))}
        </div>
      </Group>}
      {!hasOwnText(opts.frame) && (
        <Group title="Tên đôi trên ảnh">
          <div className="grid grid-cols-3 gap-2">
            {keys(SLIDE_OVERLAYS).map((o: SlideOverlay) => (
              <Choice key={o} active={opts.overlay === o} onClick={() => patch({ overlay: o })} title={SLIDE_OVERLAYS[o].name} note={SLIDE_OVERLAYS[o].note} />
            ))}
          </div>
        </Group>
      )}
      <Group title="Nhịp chiếu">
        <Slider label="Mỗi ảnh" min={3000} max={12000} step={500} value={opts.pace} onChange={(v) => patch({ pace: v })} format={(v) => `${(v / 1000).toLocaleString("vi-VN")} giây`} />
        <Slider label="Ảnh trôi & phóng" min={0} max={1.6} step={0.1} value={opts.motion} onChange={(v) => patch({ motion: v })} format={(v) => (v === 0 ? "Đứng yên" : v < 0.7 ? "Nhẹ" : v > 1.2 ? "Rõ" : "Vừa")} />
      </Group>
    </>
  );
}

function ExportPanel(props: {
  music: Music;
  setMusic: (m: Music) => void;
  library: LibraryTrack[];
  saved: boolean;
  dirty: boolean;
  saving: boolean;
  onSave: () => void;
  onShare: () => void;
  onVideo: () => void;
  total: number;
  busy: boolean;
  format: string | null;
  progress: number | null;
  onCancel: () => void;
  usingSample: boolean;
}) {
  const { music, setMusic, library } = props;
  const value = music.kind === "none" ? "none" : music.kind === "file" ? "file" : `${music.kind}:${music.id}`;
  return (
    <>
      <Group title="Nhạc nền">
        <select
          className="input min-h-11"
          value={value}
          onChange={(e) => {
            const v = e.target.value;
            if (v === "none") setMusic({ kind: "none" });
            else if (v === "file") document.getElementById("slide-music-file")?.click();
            else {
              const [kind, id] = v.split(":");
              setMusic({ kind: kind as "builtin" | "library", id });
            }
          }}
          aria-label="Chọn nhạc nền"
        >
          <optgroup label="Nhạc dựng sẵn">
            {TRACKS.map((t) => (
              <option key={t.id} value={`builtin:${t.id}`}>
                {t.name} — {t.by}
              </option>
            ))}
          </optgroup>
          {library.length > 0 && (
            <optgroup label="Thư viện TCWedding">
              {library.map((t) => (
                <option key={t.id} value={`library:${t.id}`}>
                  {t.name}
                </option>
              ))}
            </optgroup>
          )}
          <optgroup label="Khác">
            <option value="file">{music.kind === "file" ? `File của bạn: ${music.name}` : "Chọn file nhạc trên máy…"}</option>
            <option value="none">Không có nhạc</option>
          </optgroup>
        </select>
        <input
          id="slide-music-file"
          type="file"
          accept="audio/*"
          className="sr-only"
          onChange={(e) => {
            const f = e.target.files?.[0];
            if (f) setMusic({ kind: "file", name: f.name, url: URL.createObjectURL(f) });
            e.target.value = "";
          }}
        />
        <p className="text-xs text-zinc-500">
          Nhạc tự lặp nếu ngắn hơn slideshow.{music.kind === "file" ? " Nhạc từ máy chỉ dùng khi tải video; link trình chiếu sẽ không có nhạc này." : ""}
        </p>
      </Group>

      <PresentLinkGroup saved={props.saved} dirty={props.dirty} saving={props.saving} onSave={props.onSave} onShare={props.onShare} what="slideshow" />

      <Group title="Tải video">
        <p className="text-sm text-zinc-600">Video Full HD 1920×1080 dài {fmt(props.total)}, tạo ngay trên máy bạn và mất đúng bằng độ dài video.</p>
        <button type="button" onClick={props.onVideo} disabled={props.busy || !props.format || props.usingSample} className="btn btn-primary min-h-11 w-full">
          {props.usingSample ? "Thêm ảnh để tải video" : `Tải video ${props.format ?? ""}`}
        </button>
        {props.progress !== null && <ProgressBar progress={props.progress} onCancel={props.onCancel} />}
        {!props.format && <p className="text-xs text-zinc-500">Trình duyệt này không ghi được video. Hãy dùng Chrome hoặc Edge trên máy tính, hoặc dùng link trình chiếu.</p>}
      </Group>
    </>
  );
}

/** Ảnh mẫu dùng cho trang danh sách mẫu. */
export function useSampleSlides() {
  const [samples, setSamples] = useState<SlidePhoto[]>([]);
  useEffect(() => {
    let alive = true;
    Promise.all(SAMPLE_PHOTOS.map((u) => preparePhotoUrl(u).catch(() => null))).then((l) => alive && setSamples(l.filter((x): x is SlidePhoto => !!x)));
    return () => {
      alive = false;
    };
  }, []);
  return useMemo(() => samples, [samples]);
}
