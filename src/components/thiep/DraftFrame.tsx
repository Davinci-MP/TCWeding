"use client";

import { useEffect, useMemo, useState } from "react";
import { draftToInvitationData, normalizeDraft, type ThiepDraft } from "@/lib/thiep";
import { InvitationView } from "@/templates/InvitationView";
import { loadDraft } from "./draftStore";

export const FRAME_MSG = "tcw-thiep-draft";

/**
 * Thiệp xem trước bên trong khung điện thoại của trình chỉnh sửa (/thiep/khung-xem, mở trong iframe).
 * Đọc bản nháp trên máy khi mở, sau đó nhận bản mới từ trình chỉnh sửa qua postMessage (cùng origin)
 * nên gõ tới đâu thiệp đổi tới đó. Iframe rộng như điện thoại thật nên thiệp hiện đúng bố cục di động.
 */
export function DraftFrame() {
  const [draft, setDraft] = useState<ThiepDraft | null>(null);
  useEffect(() => {
    setDraft(loadDraft());
    const on = (e: MessageEvent) => {
      if (e.origin !== location.origin || e.data?.type !== FRAME_MSG) return;
      setDraft(normalizeDraft(e.data.draft));
    };
    window.addEventListener("message", on);
    window.parent?.postMessage({ type: `${FRAME_MSG}-ready` }, location.origin);
    return () => window.removeEventListener("message", on);
  }, []);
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
  return <InvitationView key={id} templateId={id} data={data} slug="preview" mode="preview" guestName="Bạn" />;
}
