"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { DEFAULT_VIEW, frameFromPos, ZOOM_RANGE, type FrameView } from "@/lib/imageFrame";
import { draftToInvitationData, normalizeDraft, type ThiepDraft } from "@/lib/thiep";
import { InvitationView } from "@/templates/InvitationView";
import { loadDraft } from "./draftStore";

export const FRAME_MSG = "tcw-thiep-draft";

/** Cuộn tới phần thiệp dùng một vị trí ảnh (để khách thấy ngay ảnh vừa chọn nằm ở đâu). */
function scrollToPart(target: string) {
  const el =
    target === "cover"
      ? document.getElementById("dau-thiep")
      : target === "feature"
        ? document.querySelector('section[aria-label="Forever starts here"]')
        : target === "thanks"
          ? document.querySelector(".tpl-root footer")
          : document.querySelector(`[data-fk="${CSS.escape(target)}"]`) ?? document.getElementById(target);
  el?.scrollIntoView({ behavior: "smooth", block: target === "cover" || target === "feature" || target === "thanks" ? "start" : "center" });
}

/** Tên dễ hiểu của một vị trí ảnh, hiện trên thanh căn ảnh. */
function keyLabel(key: string) {
  if (key === "cover") return "Ảnh bìa";
  if (key === "feature") return "Ảnh giữa thiệp";
  if (key === "thanks") return "Ảnh lời cảm ơn";
  if (key === "groom.photo") return "Ảnh chú rể";
  if (key === "bride.photo") return "Ảnh cô dâu";
  if (key.startsWith("story.")) return "Ảnh chuyện tình";
  if (key.startsWith("gallery:")) return "Ảnh trong album";
  return "Ảnh";
}

/**
 * Ảnh dưới con trỏ, kể cả khi bị lớp trang trí (khung vòm, chữ tên, nền mờ) phủ lên: xét cả chồng phần tử tại điểm đó.
 * Lớp chặn bấm như nút, ô nhập vẫn được ưu tiên để không cản thao tác khác.
 */
function fkAt(x: number, y: number): HTMLElement | null {
  for (const el of document.elementsFromPoint(x, y)) {
    if (el.closest("[data-tcw-ui]")) return null;
    const fk = (el as HTMLElement).closest<HTMLElement>("[data-fk]");
    if (fk) return fk;
  }
  return null;
}

const fkEl = (key: string) => document.querySelector<HTMLElement>(`[data-fk="${CSS.escape(key)}"]`);
const imgOf = (el: HTMLElement) => (el.tagName === "IMG" ? (el as HTMLImageElement) : el.querySelector("img"));

/** Cách căn đang hiển thị của một ảnh: thiết lập đã lưu, không có thì lấy object-position của mẫu. */
function currentView(key: string, frames: ThiepDraft["frames"]): FrameView {
  if (frames[key]) return { ...frames[key] };
  const el = fkEl(key);
  const img = el && imgOf(el);
  const pos = img ? getComputedStyle(img).objectPosition : "";
  return frameFromPos(pos) ?? { ...DEFAULT_VIEW };
}

/** Vẽ ngay cách căn lên ảnh (không đợi React) để kéo mượt; React vẽ lại đúng như vậy khi lưu. */
function paint(key: string, v: FrameView) {
  const el = fkEl(key);
  if (!el) return;
  if (el.classList.contains("tcw-frame")) {
    el.style.setProperty("--fx", `${v.x}%`);
    el.style.setProperty("--fy", `${v.y}%`);
    el.style.setProperty("--fz", String(v.z));
  } else {
    el.style.objectPosition = `${v.x}% ${v.y}%`;
    el.style.transformOrigin = `${v.x}% ${v.y}%`;
    el.style.transform = v.z === 1 ? "" : `scale(${v.z})`;
  }
}

/**
 * Kéo bao nhiêu px thì đổi điểm căn bấy nhiêu %: ảnh "phủ kín" khung nên chỉ dời được theo chiều ảnh dư ra
 * (ảnh ngang trong khung dọc chỉ dời ngang), cộng phần dư do phóng to.
 */
function travel(key: string, z: number) {
  const el = fkEl(key);
  const img = el && imgOf(el);
  if (!el || !img || !img.naturalWidth) return { x: 0, y: 0 };
  const r = el.getBoundingClientRect();
  const s = Math.max(r.width / img.naturalWidth, r.height / img.naturalHeight);
  const w = img.naturalWidth * s;
  const h = img.naturalHeight * s;
  return { x: (w - r.width) * z + r.width * (z - 1), y: (h - r.height) * z + r.height * (z - 1) };
}

const clamp = (n: number, a: number, b: number) => Math.min(b, Math.max(a, n));
const round1 = (n: number) => Math.round(n * 10) / 10;

/**
 * Thiệp xem trước bên trong khung điện thoại của trình chỉnh sửa (/thiep/khung-xem, mở trong iframe).
 * Đọc bản nháp trên máy khi mở, sau đó nhận bản mới từ trình chỉnh sửa qua postMessage (cùng origin)
 * nên gõ tới đâu thiệp đổi tới đó. Iframe rộng như điện thoại thật nên thiệp hiện đúng bố cục di động.
 *
 * Chế độ "căn ảnh": kéo ảnh ngay trên thiệp để dời, nút −/+ để phóng to. Mỗi lần thả tay gửi cách căn về
 * trình chỉnh sửa (lưu vào bản nháp, dùng đúng cơ chế data.frames của thiệp thật).
 */
export function DraftFrame() {
  const [draft, setDraft] = useState<ThiepDraft | null>(null);
  const [edit, setEdit] = useState(false);
  const [active, setActive] = useState<string | null>(null);
  const drag = useRef<{ key: string; x0: number; y0: number; v0: FrameView; v: FrameView; moved: boolean } | null>(null);
  const draftRef = useRef(draft);
  draftRef.current = draft;

  useEffect(() => {
    setDraft(loadDraft());
    const on = (e: MessageEvent) => {
      if (e.origin !== location.origin) return;
      const t = e.data?.type;
      if (t === `${FRAME_MSG}-scroll`) return scrollToPart(String(e.data.target));
      if (t === `${FRAME_MSG}-edit`) {
        setEdit(!!e.data.on);
        if (!e.data.on) setActive(null);
        return;
      }
      if (t !== FRAME_MSG) return;
      const next = normalizeDraft(e.data.draft);
      // Đang kéo: giữ cách căn đang kéo, không để bản nháp gửi về muộn làm ảnh giật lại
      const d = drag.current;
      if (d) next.frames = { ...next.frames, [d.key]: d.v };
      setDraft(next);
    };
    window.addEventListener("message", on);
    window.parent?.postMessage({ type: `${FRAME_MSG}-ready` }, location.origin);
    return () => window.removeEventListener("message", on);
  }, []);

  const commit = (key: string, v: FrameView | null) => {
    setDraft((d) => {
      if (!d) return d;
      const frames = { ...d.frames };
      if (v) frames[key] = v;
      else delete frames[key];
      return { ...d, frames };
    });
    window.parent?.postMessage({ type: `${FRAME_MSG}-frame`, key, frame: v }, location.origin);
  };

  // Kéo ảnh: bắt ở pha capture để nút / liên kết bọc ảnh (album, mở ảnh lớn) không nhận cú bấm
  useEffect(() => {
    if (!edit) return;
    const down = (e: PointerEvent) => {
      const el = fkAt(e.clientX, e.clientY);
      if (!el) return;
      e.preventDefault();
      e.stopPropagation();
      const key = el.dataset.fk!;
      const v0 = currentView(key, draftRef.current?.frames ?? {});
      drag.current = { key, x0: e.clientX, y0: e.clientY, v0, v: v0, moved: false };
      setActive(key);
    };
    const move = (e: PointerEvent) => {
      const d = drag.current;
      if (!d) return;
      e.preventDefault();
      const dx = e.clientX - d.x0;
      const dy = e.clientY - d.y0;
      if (Math.abs(dx) + Math.abs(dy) > 2) d.moved = true;
      const t = travel(d.key, d.v0.z);
      d.v = {
        ...d.v0,
        x: t.x > 1 ? round1(clamp(d.v0.x - (dx / t.x) * 100, 0, 100)) : d.v0.x,
        y: t.y > 1 ? round1(clamp(d.v0.y - (dy / t.y) * 100, 0, 100)) : d.v0.y,
      };
      paint(d.key, d.v);
    };
    const up = () => {
      const d = drag.current;
      drag.current = null;
      if (d?.moved) commit(d.key, d.v);
    };
    const block = (e: Event) => {
      const me = e as MouseEvent;
      if (typeof me.clientX === "number" && fkAt(me.clientX, me.clientY)) {
        e.preventDefault();
        e.stopPropagation();
      }
    };
    document.addEventListener("pointerdown", down, true);
    document.addEventListener("pointermove", move, { capture: true, passive: false });
    document.addEventListener("pointerup", up, true);
    document.addEventListener("pointercancel", up, true);
    document.addEventListener("click", block, true);
    document.addEventListener("dragstart", block, true);
    return () => {
      document.removeEventListener("pointerdown", down, true);
      document.removeEventListener("pointermove", move, true);
      document.removeEventListener("pointerup", up, true);
      document.removeEventListener("pointercancel", up, true);
      document.removeEventListener("click", block, true);
      document.removeEventListener("dragstart", block, true);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [edit]);

  const id = draft?.templateId ?? "";
  // Đổi mẫu thì về đầu thiệp
  useEffect(() => {
    window.scrollTo({ top: 0 });
  }, [id]);
  const data = useMemo(() => (draft ? draftToInvitationData(draft, { demoPhotos: true }) : null), [draft]);

  if (!draft || !data) return <div className="min-h-svh bg-[#f6f2ec]" />;
  if (!id)
    return (
      <div className="flex min-h-svh flex-col items-center justify-center gap-2 bg-[#f6f2ec] px-8 text-center">
        <p className="font-serif-display text-2xl text-[#1d1a17]">Chọn một mẫu thiệp</p>
        <p className="text-sm text-zinc-500">Thiệp mang tên hai bạn sẽ hiện ở đây.</p>
      </div>
    );

  const zoom = (dz: number) => {
    if (!active) return;
    const v = currentView(active, draft.frames);
    commit(active, { ...v, z: Math.round(clamp(v.z + dz, ZOOM_RANGE.min, ZOOM_RANGE.max) * 100) / 100 });
  };
  const view = active ? currentView(active, draft.frames) : null;

  return (
    <>
      {edit && (
        <style>{`
          [data-fk]{cursor:grab;touch-action:none;outline:2px dashed rgba(255,255,255,.9);outline-offset:-6px;box-shadow:inset 0 0 0 2px rgba(0,0,0,.35)}
          [data-fk]:active{cursor:grabbing}
          [data-fk="${active ? CSS.escape(active) : "_"}"]{outline:3px solid #fff;box-shadow:inset 0 0 0 3px #18181b}
          .tpl-kenburns{animation:none!important;transform:none!important}
        `}</style>
      )}
      <InvitationView key={id} templateId={id} data={data} slug="preview" mode="preview" guestName="Bạn" />
      {edit && (
        <div data-tcw-ui className="fixed inset-x-2 bottom-2 z-[200] rounded-2xl bg-zinc-900/95 p-2.5 text-white shadow-2xl backdrop-blur" style={{ fontFamily: "system-ui, sans-serif" }}>
          {active && view ? (
            <div className="flex items-center gap-1.5">
              <span className="min-w-0 flex-1 truncate pl-1 text-[13px] font-semibold">{keyLabel(active)}</span>
              <button type="button" onClick={() => zoom(-0.15)} disabled={view.z <= ZOOM_RANGE.min} className="grid h-9 w-9 place-items-center rounded-full bg-white/10 text-lg leading-none disabled:opacity-30" aria-label="Thu nhỏ ảnh">
                −
              </button>
              <span className="w-10 text-center text-xs tabular-nums text-white/70">{Math.round(view.z * 100)}%</span>
              <button type="button" onClick={() => zoom(0.15)} disabled={view.z >= ZOOM_RANGE.max} className="grid h-9 w-9 place-items-center rounded-full bg-white/10 text-lg leading-none disabled:opacity-30" aria-label="Phóng to ảnh">
                +
              </button>
              <button type="button" onClick={() => commit(active, null)} className="h-9 rounded-full bg-white/10 px-3 text-xs">
                Đặt lại
              </button>
            </div>
          ) : (
            <p className="px-1 py-1 text-center text-[13px] leading-snug">Kéo một ảnh bất kỳ trên thiệp để căn lại. Bấm vào ảnh để phóng to, thu nhỏ.</p>
          )}
        </div>
      )}
    </>
  );
}
