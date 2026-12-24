"use client";

/** Phần dùng chung của Signature Series (signature.tsx, signature2.tsx). */
import type { CSSProperties } from "react";
import type { InvitationData, Person } from "@/lib/invitation";
import { lunarText } from "@/lib/lunar";
import type { TemplateDef } from "./registry";

export type SigProps = { tpl: TemplateDef; data: InvitationData; guestName?: string };

export const H = "min-h-[var(--hero-h,100svh)]";
export const d = (ms: number): CSSProperties => ({ animationDelay: `${ms}ms` });

export const names = (data: InvitationData) => [data.groom.name || "Chú rể", data.bride.name || "Cô dâu"] as const;

/** Lễ chính: lễ trùng cả ngày giờ cưới, rồi lễ trùng ngày, không thì lễ đầu tiên có địa điểm. */
export function mainEvent(data: InvitationData) {
  const day = data.weddingDate.slice(0, 10);
  return data.events.find((e) => e.venue && e.date && e.date === data.weddingDate) ?? data.events.find((e) => day && e.date.startsWith(day) && e.venue) ?? data.events.find((e) => e.venue) ?? data.events[0];
}

export function lunarOf(data: InvitationData) {
  const ev = mainEvent(data);
  return ev?.lunarDate || lunarText(data.weddingDate.slice(0, 10));
}

/** Tên bố mẹ đã điền của một bên. */
export const parentsOf = (p: Person) => [p.father, p.mother].map((x) => x.trim()).filter(Boolean);
