"use client";

/**
 * Khung trình chỉnh sửa dùng chung (màn hình LED, slideshow): thanh trên, thanh chọn mục, bảng tuỳ chọn,
 * vùng xem trước; cùng các nút nhỏ và hộp thoại link trình chiếu + mã QR.
 */
import Link from "next/link";
import QRCode from "qrcode";
import { useEffect, useRef, useState, type ReactNode } from "react";

export type EditorPanel<T extends string> = { id: T; label: string; title: string; note: string; icon: ReactNode };

export type SaveStatus = { saving: boolean; saved: boolean; dirty: boolean };

export function statusOf({ saving, saved, dirty }: SaveStatus) {
  if (saving) return { text: "Đang lưu…", cls: "bg-zinc-100 text-zinc-600" };
  if (!saved) return { text: "Chưa lưu", cls: "bg-amber-50 text-amber-700" };
  if (dirty) return { text: "Có thay đổi chưa lưu", cls: "bg-amber-50 text-amber-700" };
  return { text: "Đã lưu", cls: "bg-emerald-50 text-emerald-700" };
}

export function EditorFrame<T extends string>(props: {
  backHref: string;
  backLabel: string;
  title: string;
  subtitle: string;
  status: SaveStatus;
  saveLabel: string;
  saveDisabled: boolean;
  onSave: () => void;
  onPresent: () => void;
  panels: EditorPanel<T>[];
  panel: T;
  setPanel: (p: T) => void;
  children: ReactNode;
  previewInfo: ReactNode;
  preview: ReactNode;
  controls: ReactNode;
  error: string;
  dialog?: ReactNode;
  head?: ReactNode;
  /** Thay nhãn trạng thái lưu mặc định (vd thiệp: "Đã lưu nháp trên máy"). */
  badge?: { text: string; cls: string };
  presentLabel?: string;
}) {
  const st = props.badge ?? statusOf(props.status);
  const current = props.panels.find((p) => p.id === props.panel)!;
  return (
    <div className="flex h-dvh flex-col bg-[#f4f2ef] text-zinc-900">
      {props.head}
      <header className="flex h-16 shrink-0 items-center gap-3 border-b border-zinc-200 bg-white px-3 sm:px-5">
        <Link href={props.backHref} className="grid h-10 w-10 place-items-center rounded-xl border border-zinc-200 hover:bg-zinc-50" aria-label={props.backLabel}>
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden>
            <path d="m15 18-6-6 6-6" />
          </svg>
        </Link>
        <div className="min-w-0 flex-1">
          <p className="truncate text-[15px] font-semibold">{props.title}</p>
          <p className="flex items-center gap-2 truncate text-xs text-zinc-500">
            <span className="truncate">{props.subtitle}</span>
            <span className={`hidden whitespace-nowrap rounded-full px-2 py-0.5 font-medium sm:inline ${st.cls}`}>{st.text}</span>
          </p>
        </div>
        <button type="button" onClick={props.onPresent} className="hidden min-h-10 cursor-pointer items-center gap-2 rounded-full border border-zinc-300 px-4 text-sm font-medium hover:bg-zinc-50 sm:inline-flex">
          <FullIcon /> {props.presentLabel ?? "Trình chiếu"}
        </button>
        <button type="button" onClick={props.onSave} disabled={props.saveDisabled} className="inline-flex min-h-10 cursor-pointer items-center gap-2 rounded-full bg-zinc-900 px-4 text-sm font-semibold text-white hover:bg-black disabled:cursor-default disabled:opacity-60">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden>
            <path d="M5 3h11l3 3v15H5zM8 3v5h7V3M8 21v-7h8v7" />
          </svg>
          {props.saveLabel}
        </button>
      </header>

      <div className="flex min-h-0 flex-1 flex-col lg:flex-row">
        {/* Thanh chọn mục: dọc trên máy tính, ngang trên điện thoại */}
        <nav aria-label="Mục chỉnh sửa" className="order-2 flex shrink-0 overflow-x-auto border-zinc-200 bg-white lg:order-none lg:w-[84px] lg:flex-col lg:gap-1 lg:overflow-y-auto lg:border-r lg:py-3">
          {props.panels.map((p) => (
            <button
              key={p.id}
              type="button"
              onClick={() => props.setPanel(p.id)}
              aria-current={props.panel === p.id ? "page" : undefined}
              className={`flex min-h-14 min-w-[64px] flex-1 shrink-0 cursor-pointer flex-col items-center justify-center gap-1 px-1 text-center text-[11px] font-medium leading-tight transition lg:mx-2 lg:min-w-0 lg:flex-none lg:rounded-xl lg:py-2.5 ${props.panel === p.id ? "bg-zinc-100 text-zinc-900" : "text-zinc-500 hover:text-zinc-900"}`}
            >
              <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinejoin="round" strokeLinecap="round" aria-hidden>
                {p.icon}
              </svg>
              {p.label}
            </button>
          ))}
        </nav>

        <aside className="order-3 min-h-0 flex-1 overflow-y-auto border-zinc-200 bg-white lg:order-none lg:w-[360px] lg:flex-none lg:border-r">
          <div className="px-5 pb-10 pt-5">
            <h2 className="text-lg font-semibold">{current.title}</h2>
            <p className="mt-1 text-sm text-zinc-500">{current.note}</p>
            <div className="mt-5 space-y-6 border-t border-zinc-100 pt-5">{props.children}</div>
          </div>
        </aside>

        <main className="order-1 flex shrink-0 flex-col bg-[#e9e6e1] lg:order-none lg:min-w-0 lg:flex-1">
          <div className="hidden items-center justify-between px-6 pt-4 text-xs text-zinc-500 lg:flex">{props.previewInfo}</div>
          <div className="flex items-center justify-center p-3 lg:min-h-0 lg:flex-1 lg:p-8">{props.preview}</div>
          <div className="flex items-center justify-between gap-3 px-4 pb-3 lg:px-8 lg:pb-6">{props.controls}</div>
          {props.error && (
            <p role="alert" className="mx-4 mb-3 rounded-xl bg-red-50 px-4 py-2.5 text-sm text-red-700 lg:mx-8">
              {props.error}
            </p>
          )}
        </main>
      </div>
      {props.dialog}
    </div>
  );
}

export function PlayButton({ playing, onClick, label }: { playing: boolean; onClick: () => void; label: ReactNode }) {
  return (
    <button type="button" onClick={onClick} className="flex min-h-11 min-w-0 cursor-pointer items-center gap-3 text-sm text-zinc-600" aria-pressed={!playing} aria-label={playing ? "Tạm dừng" : "Phát"}>
      <span className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-zinc-900 text-white">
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
      {label}
    </button>
  );
}

export function ShareDialog({ slug, editPath, title, onClose }: { slug: string; editPath: string; title: string; onClose: () => void }) {
  const origin = typeof location === "undefined" ? "" : location.origin;
  const present = `${origin}/chieu/${slug}`;
  const edit = `${origin}${editPath}`;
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
        <h2 className="text-lg font-semibold">{title}</h2>
        <p className="mt-1 text-sm text-zinc-500">Mở link trình chiếu trên máy nối với màn hình ở tiệc, hoặc quét mã QR bằng điện thoại.</p>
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
                <a href={qr} download={`qr-trinh-chieu-${slug}.png`} className="btn btn-outline min-h-10 px-3 text-sm">
                  Tải QR
                </a>
              )}
            </div>
          </div>
        </div>
        <div className="mt-6 rounded-xl bg-amber-50 p-4 text-sm text-amber-900">
          <p className="font-semibold">Giữ riêng link chỉnh sửa</p>
          <p className="mt-1 text-amber-800">Ai có link này đều sửa được. Lưu lại để sửa tiếp trên máy khác.</p>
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

/** Nhóm "Link trình chiếu" trong bảng xuất: lưu để lấy link, hoặc mở lại hộp thoại link. */
export function PresentLinkGroup({ saved, dirty, saving, onSave, onShare, what }: { saved: boolean; dirty: boolean; saving: boolean; onSave: () => void; onShare: () => void; what: string }) {
  return (
    <Group title="Link trình chiếu">
      {saved ? (
        <>
          <p className="text-sm text-zinc-600">Mở link trên máy nối với màn hình ở tiệc rồi bấm toàn màn hình. Sửa xong bấm Lưu, link tự cập nhật, không cần gửi lại.</p>
          {dirty && <p className="text-xs text-amber-700">Có thay đổi chưa lưu: link đang chiếu bản lưu trước.</p>}
          <button type="button" onClick={onShare} className="btn btn-outline min-h-11 w-full">
            Xem link & mã QR
          </button>
        </>
      ) : (
        <>
          <p className="text-sm text-zinc-600">Lưu {what} để có link trình chiếu riêng kèm mã QR. Không cần tài khoản.</p>
          <button type="button" onClick={onSave} disabled={saving} className="btn btn-primary min-h-11 w-full">
            {saving ? "Đang lưu…" : "Lưu & lấy link"}
          </button>
        </>
      )}
    </Group>
  );
}

export function ProgressBar({ progress, onCancel }: { progress: number; onCancel: () => void }) {
  return (
    <div className="space-y-2">
      <div className="h-2 overflow-hidden rounded-full bg-zinc-100" role="progressbar" aria-valuenow={Math.round(progress * 100)} aria-valuemin={0} aria-valuemax={100}>
        <div className="h-full bg-zinc-900 transition-[width]" style={{ width: `${Math.round(progress * 100)}%` }} />
      </div>
      <p className="flex justify-between text-xs text-zinc-500" aria-live="polite">
        Đang ghi video {Math.round(progress * 100)}%… giữ tab này mở.
        <button type="button" onClick={onCancel} className="cursor-pointer underline">
          Huỷ
        </button>
      </p>
    </div>
  );
}

export const chip = (active: boolean) =>
  `min-h-9 cursor-pointer whitespace-nowrap rounded-full border px-3 text-[13px] transition ${active ? "border-zinc-900 bg-zinc-900 text-white" : "border-zinc-200 bg-white text-zinc-700 hover:border-zinc-400"}`;

export function FullIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden>
      <path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5" />
    </svg>
  );
}

export function Group({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="space-y-3">
      <h3 className="text-[11px] font-semibold uppercase tracking-[0.2em] text-zinc-500">{title}</h3>
      {children}
    </section>
  );
}

export function Field({ label, children }: { label: string; children: ReactNode }) {
  return (
    <label className="block">
      <span className="label">{label}</span>
      {children}
    </label>
  );
}

export function Choice({ active, onClick, title, note }: { active: boolean; onClick: () => void; title: string; note: string }) {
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

export function Toggle({ on, label, onClick, disabled }: { on: boolean; label: string; onClick?: () => void; disabled?: boolean }) {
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

export function Slider({ label, min, max, step, value, onChange, format }: { label: string; min: number; max: number; step: number; value: number; onChange: (v: number) => void; format?: (v: number) => string }) {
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

/** Giữ màn hình sáng suốt buổi tiệc (trang trình chiếu). */
export function useWakeLock() {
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
}

/** Ẩn chuột và nút sau 2,5 giây không động tới; theo dõi chế độ toàn màn hình. */
export function useIdle() {
  const [idle, setIdle] = useState(false);
  const [full, setFull] = useState(false);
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
  return { idle, full };
}

export const toggleFullscreen = () => (document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen()).catch(() => {});
