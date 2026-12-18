"use client";

/**
 * Đồng bộ tab trình chiếu (/chieu/<mã>) với tab điều khiển (/chieu/<mã>/dieu-khien) của chế độ Sân khấu.
 * Dùng BroadcastChannel: hai tab cùng trình duyệt, cùng máy nói chuyện trực tiếp, không qua máy chủ, trễ gần như bằng 0.
 * Tab trình chiếu giữ trạng thái gốc, nhận lệnh "set" và phát lại "state" (kèm nhịp 2 giây để tab điều khiển biết còn kết nối).
 */
export type StageState = { scene: number; auto: boolean; blackout: boolean };
export type StageMsg = { type: "hello" } | { type: "set"; state: Partial<StageState> } | { type: "state"; state: StageState };

export function openStageChannel(slug: string, onMessage: (m: StageMsg) => void) {
  if (typeof BroadcastChannel === "undefined") return { post: () => {}, close: () => {} };
  const ch = new BroadcastChannel(`tcw-led-stage:${slug}`);
  ch.onmessage = (e) => onMessage(e.data as StageMsg);
  return { post: (m: StageMsg) => ch.postMessage(m), close: () => ch.close() };
}

/** Phím tắt dùng chung: 1–6 chọn cảnh, ← → cảnh trước/sau, A tự chạy, B tắt màn (màn đen). */
export function stageKey(e: KeyboardEvent, s: StageState, count: number): Partial<StageState> | null {
  if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return null;
  const n = Number(e.key);
  if (n >= 1 && n <= count) return { scene: n - 1, auto: false, blackout: false };
  if (e.key === "ArrowRight") return { scene: Math.min(count - 1, s.scene + 1), auto: false, blackout: false };
  if (e.key === "ArrowLeft") return { scene: Math.max(0, s.scene - 1), auto: false, blackout: false };
  if (e.key === "a" || e.key === "A") return { auto: !s.auto, blackout: false };
  if (e.key === "b" || e.key === "B") return { blackout: !s.blackout };
  return null;
}
