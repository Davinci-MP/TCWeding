"use client";

/** Phần dùng chung của Signature Series (signature.tsx, signature2.tsx). */
import type { CSSProperties } from "react";
import type { InvitationData } from "@/lib/invitation";
import { lunarText } from "@/lib/lunar";
import type { TemplateDef } from "./registry";

export type SigProps = { tpl: TemplateDef; data: InvitationData; guestName?: string };

export const H = "min-h-[var(--hero-h,100svh)]";
export const d = (ms: number): CSSProperties => ({ animationDelay: `${ms}ms` });

export const names = (data: InvitationData) => [data.groom.name || "Chú rể", data.bride.name || "Cô dâu"] as const;

/** Tỉnh / thành cuối địa chỉ: "Phường Hưng Bình, TP Vinh, Nghệ An" → "Nghệ An". */
export const placeOf = (address: string) => address.split(",").map((x) => x.trim()).filter(Boolean).pop() ?? "";

/** Lễ chính: lễ trùng ngày cưới, không thì lễ đầu tiên có địa điểm. */
export function mainEvent(data: InvitationData) {
  const day = data.weddingDate.slice(0, 10);
  return data.events.find((e) => day && e.date.startsWith(day) && e.venue) ?? data.events.find((e) => e.venue) ?? data.events[0];
}

export function lunarOf(data: InvitationData) {
  const ev = mainEvent(data);
  return ev?.lunarDate || lunarText(data.weddingDate.slice(0, 10));
}

export function Cue({ light = false }: { light?: boolean }) {
  return (
    <p className={`tpl-rise text-[10px] uppercase tracking-[0.4em] ${light ? "text-white/70" : "opacity-60"}`} style={d(1600)} aria-hidden>
      Cuộn xuống
    </p>
  );
}
