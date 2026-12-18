"use client";

/**
 * Signature Series: 4 mẫu thiệp phá cách, mỗi mẫu một phần đầu thiệp và một kiểu mở thiệp riêng.
 *  - pass    (Chuyến Bay Chung Đôi): thẻ lên tàu, mở bằng cách xé cuống vé
 *  - reveal  (Dấu Sáp Hẹn Ước):      bẻ dấu sáp, cào lớp nhũ để lộ ngày cưới
 *  - gazette (Báo Tin Vui):          trang nhất báo giấy, mở tờ báo gấp đôi
 *  - desk    (Bàn Gỗ Kỷ Niệm):       polaroid trên bàn gỗ, chạm để "rửa" ảnh
 *
 * Dùng chung dữ liệu thiệp (InvitationData) với mọi mẫu khác: tên, gia đình, sự kiện, âm lịch, ảnh.
 * Máy yếu / bật giảm chuyển động / tiết kiệm dữ liệu: màn mở thu gọn thành thẻ tên + nút "Mở thiệp".
 */
import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";
import type { InvitationData } from "@/lib/invitation";
import { lunarText } from "@/lib/lunar";
import { isImmersive, useMode } from "./motion";
import { F, formatDate, Img } from "./parts";
import type { TemplateDef } from "./registry";

type Props = { tpl: TemplateDef; data: InvitationData; guestName?: string };
export type GateKind = "ticket" | "wax" | "press" | "develop";

const H = "min-h-[var(--hero-h,100svh)]";
const d = (ms: number): CSSProperties => ({ animationDelay: `${ms}ms` });

/* ---------------- Dữ liệu dùng chung ---------------- */

const names = (data: InvitationData) => [data.groom.name || "Chú rể", data.bride.name || "Cô dâu"] as const;

/** Bỏ dấu tiếng Việt (mã sân bay, mã vạch). */
const plain = (s: string) =>
  s
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/đ/g, "d")
    .replace(/Đ/g, "D");

/** "Thành Công" → "TCO": 3 chữ in hoa như mã sân bay. */
function code3(s: string) {
  const words = plain(s).toUpperCase().replace(/[^A-Z ]/g, "").split(/\s+/).filter(Boolean);
  const raw = words.length >= 2 ? words[0][0] + words[words.length - 1].slice(0, 2) : (words[0] ?? "");
  return raw.padEnd(3, "X").slice(0, 3);
}

/** Tỉnh / thành cuối địa chỉ: "Phường Hưng Bình, TP Vinh, Nghệ An" → "Nghệ An". */
const placeOf = (address: string) => address.split(",").map((x) => x.trim()).filter(Boolean).pop() ?? "";

/** Lễ chính: lễ trùng ngày cưới, không thì lễ đầu tiên có địa điểm. */
function mainEvent(data: InvitationData) {
  const day = data.weddingDate.slice(0, 10);
  return data.events.find((e) => day && e.date.startsWith(day) && e.venue) ?? data.events.find((e) => e.venue) ?? data.events[0];
}

function lunarOf(data: InvitationData) {
  const ev = mainEvent(data);
  return ev?.lunarDate || lunarText(data.weddingDate.slice(0, 10));
}

/** Máy yếu hoặc người dùng muốn ít chuyển động: dùng màn mở gọn. */
export function useLiteMotion() {
  const [lite, setLite] = useState(false);
  useEffect(() => {
    const n = navigator as Navigator & { deviceMemory?: number; connection?: { saveData?: boolean } };
    const reduce = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches ?? false;
    // ?lite=1: xem thử màn mở gọn trên máy bình thường
    const forced = new URLSearchParams(window.location.search).get("lite") === "1";
    setLite(forced || reduce || !!n.connection?.saveData || (n.hardwareConcurrency ?? 8) <= 2 || (n.deviceMemory ?? 8) <= 2);
  }, []);
  return lite;
}

function Cue({ light = false }: { light?: boolean }) {
  return (
    <p className={`tpl-rise text-[10px] uppercase tracking-[0.4em] ${light ? "text-white/70" : "opacity-60"}`} style={d(1600)} aria-hidden>
      Cuộn xuống
    </p>
  );
}

/** Mã vạch trang trí, sinh từ tên (cùng tên luôn ra cùng mã). */
function Barcode({ seed, className = "" }: { seed: string; className?: string }) {
  let h = 2166136261;
  for (const ch of seed) h = Math.imul(h ^ ch.charCodeAt(0), 16777619);
  const bars: number[] = [];
  for (let i = 0; i < 38; i++) {
    h = Math.imul(h ^ (h >>> 13), 1274126177);
    bars.push(1 + ((h >>> 3) % 3));
  }
  let x = 0;
  return (
    <svg viewBox="0 0 120 34" className={className} preserveAspectRatio="none" aria-hidden>
      {bars.map((w, i) => {
        const r = i % 2 === 0 ? <rect key={i} x={x} y={0} width={w} height={34} fill="currentColor" /> : null;
        x += w + 1;
        return r;
      })}
    </svg>
  );
}

/* =====================================================================
 * 1. Chuyến Bay Chung Đôi — thẻ lên tàu
 * ===================================================================== */

export function PassHero({ data, guestName }: Props) {
  const date = formatDate(data.weddingDate);
  const [g, b] = names(data);
  const ev = mainEvent(data);
  const from = placeOf(data.groom.address) || "Nhà trai";
  const to = placeOf(data.bride.address) || "Nhà gái";
  const flight = `TC ${date ? date.day + date.month : "0000"}`;
  const lunar = lunarOf(data);
  return (
    <header
      className={`relative flex ${H} flex-col items-center justify-center overflow-hidden bg-[var(--hero-bg)] px-4 py-14 text-[var(--hero-text)]`}
      style={{ backgroundImage: "repeating-linear-gradient(90deg, transparent 0 46px, rgba(255,255,255,.035) 46px 48px), radial-gradient(120% 70% at 50% 110%, rgba(255,255,255,.08), transparent 60%)" }}
    >
      <p className="tpl-rise text-[11px] font-semibold uppercase tracking-[0.4em] text-[var(--primary)]">
        <F f="headline">{data.headline || "Save the date"}</F>
      </p>
      <article
        className="tpl-rise relative mt-6 w-full max-w-[22rem] overflow-hidden rounded-[22px] bg-[var(--surface)] text-[var(--text)] shadow-[0_40px_80px_-30px_rgba(0,0,0,.6)]"
        style={d(180)}
        aria-label="Thẻ lên tàu của khách mời"
      >
        <div className="flex items-center justify-between bg-[var(--primary)] px-5 py-3 text-[10px] font-semibold uppercase tracking-[0.25em] text-[var(--on-primary)]">
          <span>TCW Air · Thẻ lên tàu</span>
          <span>{flight}</span>
        </div>
        <div className="px-5 pt-5">
          <div className="grid grid-cols-[1fr_auto_1fr] items-end gap-2">
            <div>
              <p className="text-[10px] uppercase tracking-[0.2em] text-[var(--muted)]">Khởi hành</p>
              <p className="tpl-heading text-[2.6rem] font-bold leading-none tracking-tight">{code3(g)}</p>
              <p className="mt-1 truncate text-xs text-[var(--muted)]">{from}</p>
            </div>
            <svg viewBox="0 0 64 24" className="mb-6 h-5 w-14 text-[var(--primary)]" aria-hidden>
              <path d="M2 18 Q32 -4 62 18" fill="none" stroke="currentColor" strokeWidth="1.5" strokeDasharray="3 3" />
              <path d="M30 6l6 2-6 2z" fill="currentColor" />
            </svg>
            <div className="text-right">
              <p className="text-[10px] uppercase tracking-[0.2em] text-[var(--muted)]">Đến</p>
              <p className="tpl-heading text-[2.6rem] font-bold leading-none tracking-tight">{code3(b)}</p>
              <p className="mt-1 truncate text-xs text-[var(--muted)]">{to}</p>
            </div>
          </div>
          <h1 className="tpl-script mt-5 text-center text-[2.4rem] leading-[1.05] text-[var(--primary)]">
            <F f="groom.name">{g}</F>
            <span className="mx-2 text-[0.7em] opacity-80">&amp;</span>
            <F f="bride.name">{b}</F>
          </h1>
          <dl className="mt-5 grid grid-cols-3 gap-x-3 gap-y-3 border-t border-dashed border-[var(--muted)]/40 pt-4 text-sm">
            {[
              ["Ngày bay", date ? `${date.day}.${date.month}.${date.year}` : "Sắp công bố"],
              ["Lên tàu", date?.time ?? "--:--"],
              ["Thứ", date?.weekday ?? "—"],
            ].map(([k, v]) => (
              <div key={k}>
                <dt className="text-[10px] uppercase tracking-[0.18em] text-[var(--muted)]">{k}</dt>
                <dd className="font-semibold">{v}</dd>
              </div>
            ))}
            <div className="col-span-3">
              <dt className="text-[10px] uppercase tracking-[0.18em] text-[var(--muted)]">Cổng</dt>
              <dd className="font-semibold">{ev?.venue || "Cổng hạnh phúc"}</dd>
            </div>
          </dl>
          {lunar && <p className="mt-3 text-xs italic text-[var(--muted)]">{lunar}</p>}
        </div>
        {/* Cuống vé */}
        <div className="relative mt-5 border-t-2 border-dashed border-[var(--hero-bg)]/25 px-5 pb-5 pt-4">
          <span className="absolute -left-3 -top-3 h-6 w-6 rounded-full bg-[var(--hero-bg)]" aria-hidden />
          <span className="absolute -right-3 -top-3 h-6 w-6 rounded-full bg-[var(--hero-bg)]" aria-hidden />
          <div className="flex items-end justify-between gap-4">
            <div className="min-w-0">
              <p className="text-[10px] uppercase tracking-[0.2em] text-[var(--muted)]">Hành khách · Ghế</p>
              <p className="tpl-heading truncate text-lg font-bold">{guestName || "Khách quý của chúng mình"}</p>
              <p className="text-xs text-[var(--muted)]">Ghế 1A · Hạng thương gia tình thân</p>
            </div>
            <Barcode seed={`${g}${b}`} className="h-10 w-24 shrink-0 text-[var(--text)]" />
          </div>
        </div>
      </article>
      {data.coverPhoto && (
        <div className="tpl-rise mt-6 w-full max-w-[22rem] overflow-hidden rounded-2xl ring-1 ring-white/15" style={d(420)}>
          <Img src={data.coverPhoto} alt="Ảnh cưới của cô dâu và chú rể" eager fk="cover" position={data.photoPos.cover} className="aspect-[16/10] w-full" />
        </div>
      )}
      <div className="mt-8">
        <Cue light />
      </div>
    </header>
  );
}

/* =====================================================================
 * 2. Dấu Sáp Hẹn Ước — thẻ cào lộ ngày cưới
 * ===================================================================== */

/** Lớp nhũ vàng phủ lên ngày cưới: cào bằng ngón tay / chuột, hoặc bấm "Hiện ngày". */
function ScratchCard({ children, label }: { children: ReactNode; label: string }) {
  const mode = useMode();
  const lite = useLiteMotion();
  const ref = useRef<HTMLCanvasElement>(null);
  const [done, setDone] = useState(false);
  const off = done || lite || mode === "thumb";
  const moves = useRef(0);

  useEffect(() => {
    const cv = ref.current;
    if (!cv || off) return;
    const paint = () => {
      const r = cv.getBoundingClientRect();
      if (!r.width) return;
      const dpr = Math.min(2, window.devicePixelRatio || 1);
      cv.width = Math.round(r.width * dpr);
      cv.height = Math.round(r.height * dpr);
      const ctx = cv.getContext("2d")!;
      ctx.scale(dpr, dpr);
      const g = ctx.createLinearGradient(0, 0, r.width, r.height);
      g.addColorStop(0, "#b8913f");
      g.addColorStop(0.45, "#f1d58a");
      g.addColorStop(0.55, "#e7c36a");
      g.addColorStop(1, "#9d7631");
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, r.width, r.height);
      // Vân nhũ
      ctx.globalAlpha = 0.18;
      for (let i = 0; i < 160; i++) {
        ctx.fillStyle = i % 2 ? "#fff" : "#6b4c1c";
        ctx.fillRect(Math.random() * r.width, Math.random() * r.height, 1.5, 1.5);
      }
      ctx.globalAlpha = 1;
      ctx.fillStyle = "rgba(60,40,12,.78)";
      ctx.font = "600 13px system-ui, sans-serif";
      ctx.textAlign = "center";
      ctx.fillText(label.toUpperCase(), r.width / 2, r.height / 2 + 4);
    };
    paint();
    const ro = new ResizeObserver(paint);
    ro.observe(cv);
    return () => ro.disconnect();
  }, [off, label]);

  const scratch = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (e.type === "pointermove" && e.buttons !== 1 && e.pointerType === "mouse") return;
    const cv = ref.current!;
    const r = cv.getBoundingClientRect();
    const ctx = cv.getContext("2d")!;
    ctx.globalCompositeOperation = "destination-out";
    ctx.beginPath();
    ctx.arc(e.clientX - r.left, e.clientY - r.top, 22, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalCompositeOperation = "source-over";
    // Cào được gần một nửa thì lộ hẳn
    if (++moves.current % 12 === 0) {
      const px = ctx.getImageData(0, 0, cv.width, cv.height).data;
      let clear = 0;
      for (let i = 3; i < px.length; i += 64) if (px[i] === 0) clear++;
      if (clear / (px.length / 64) > 0.45) setDone(true);
    }
  };

  return (
    <div className="relative">
      {children}
      {!off && (
        <>
          <canvas
            ref={ref}
            className="absolute inset-0 h-full w-full cursor-crosshair touch-none rounded-[inherit] transition-opacity duration-500"
            onPointerDown={(e) => {
              (e.target as HTMLElement).setPointerCapture?.(e.pointerId);
              scratch(e);
            }}
            onPointerMove={scratch}
            aria-hidden
          />
          <button type="button" onClick={() => setDone(true)} className="absolute -bottom-12 left-1/2 min-h-10 -translate-x-1/2 cursor-pointer rounded-full border border-[var(--primary)]/40 px-4 text-xs font-semibold text-[var(--primary)]">
            Hiện ngày cưới
          </button>
        </>
      )}
    </div>
  );
}

/** Dấu sáp: hình tròn sáp đỏ, chữ lồng tên ở giữa. */
function WaxSeal({ monogram, className = "", style }: { monogram: string; className?: string; style?: CSSProperties }) {
  return (
    <div
      className={`grid place-items-center rounded-full text-[#f3d9c4] shadow-[inset_0_-6px_12px_rgba(0,0,0,.35),inset_0_6px_10px_rgba(255,255,255,.18),0_10px_24px_-8px_rgba(60,0,0,.6)] ${className}`}
      style={{ background: "radial-gradient(circle at 35% 30%, #b13a3f, #8a1d24 55%, #5e0f16)", ...style }}
      aria-hidden
    >
      <div className="grid h-[72%] w-[72%] place-items-center rounded-full border-2 border-[#f3d9c4]/35">
        <span className="tpl-script text-[1.9em] leading-none">{monogram}</span>
      </div>
    </div>
  );
}

const monoOf = (data: InvitationData) => {
  const [g, b] = names(data);
  const first = (s: string) => (s.trim().split(/\s+/).pop() ?? s)[0] ?? "";
  return `${first(g)}${first(b)}`;
};

export function RevealHero({ data, guestName }: Props) {
  const date = formatDate(data.weddingDate);
  const [g, b] = names(data);
  const ev = mainEvent(data);
  const lunar = lunarOf(data);
  return (
    <header
      className={`relative flex ${H} flex-col items-center justify-center overflow-hidden bg-[var(--hero-bg)] px-5 py-16 text-center text-[var(--hero-text)]`}
      style={{ backgroundImage: "radial-gradient(90% 60% at 50% 0%, rgba(255,255,255,.55), transparent 65%), repeating-linear-gradient(0deg, rgba(80,50,20,.03) 0 1px, transparent 1px 4px)" }}
    >
      <WaxSeal monogram={monoOf(data)} className="tpl-rise h-16 w-16 text-[15px]" />
      <p className="tpl-rise mt-6 text-[11px] uppercase tracking-[0.42em] opacity-70" style={d(150)}>
        <F f="headline">{data.headline || "Trân trọng báo tin"}</F>
      </p>
      {data.coverPhoto && (
        <div className="tpl-rise mt-6 w-[min(72%,17rem)] overflow-hidden rounded-t-full border-[6px] border-[var(--surface)] shadow-[0_24px_50px_-28px_rgba(60,30,10,.6)]" style={d(260)}>
          <Img src={data.coverPhoto} alt="Ảnh cưới của cô dâu và chú rể" eager fk="cover" position={data.photoPos.cover} className="aspect-[3/4] w-full" />
        </div>
      )}
      <h1 className="tpl-script tpl-rise mt-6 flex flex-col text-[3rem] leading-[1] text-[var(--primary)]" style={d(380)}>
        <F f="groom.name">{g}</F>
        <span className="my-1 text-[0.55em] text-[var(--hero-text)]">cùng</span>
        <F f="bride.name">{b}</F>
      </h1>
      <div className="tpl-rise mt-8 w-full max-w-[19rem] pb-12" style={d(520)}>
        <ScratchCard label="Cào để xem ngày cưới">
          <div className="rounded-2xl border border-[var(--primary)]/30 bg-[var(--surface)] px-4 py-5 shadow-sm">
            <p className="text-[10px] uppercase tracking-[0.35em] text-[var(--muted)]">{date?.weekday ?? "Ngày chung đôi"}</p>
            <p className="tpl-heading mt-1 text-4xl tabular-nums">{date ? `${date.day} · ${date.month} · ${date.year}` : "Sắp công bố"}</p>
            {lunar && <p className="mt-1 text-xs italic text-[var(--muted)]">{lunar}</p>}
            {(date?.time || ev?.venue) && (
              <p className="mt-2 text-sm">
                {date?.time}
                {date?.time && ev?.venue ? " · " : ""}
                {ev?.venue}
              </p>
            )}
          </div>
        </ScratchCard>
      </div>
      {guestName && (
        <p className="tpl-rise text-sm" style={d(800)}>
          <span className="block text-[11px] uppercase tracking-[0.35em] opacity-70">Trân trọng kính mời</span>
          <span className="tpl-heading mt-1 block text-xl">{guestName}</span>
        </p>
      )}
      <div className="mt-8">
        <Cue />
      </div>
    </header>
  );
}

/* =====================================================================
 * 3. Báo Tin Vui — trang nhất báo giấy
 * ===================================================================== */

export function GazetteHero({ data, guestName }: Props) {
  const date = formatDate(data.weddingDate);
  const [g, b] = names(data);
  const lunar = lunarOf(data);
  const events = data.events.filter((e) => e.title || e.venue).slice(0, 3);
  const issue = date ? `Số ${date.day}${date.month} · ${date.weekday}, ${date.day}.${date.month}.${date.year}` : "Số đặc biệt";
  return (
    <header
      className={`relative flex ${H} flex-col items-center justify-center bg-[var(--hero-bg)] px-4 py-12 text-[var(--hero-text)]`}
      style={{ backgroundImage: "radial-gradient(rgba(0,0,0,.035) 1px, transparent 1px)", backgroundSize: "3px 3px" }}
    >
      <article className="w-full max-w-[34rem]">
        <div className="tpl-rise flex items-center justify-between border-b border-current/60 pb-1.5 text-[10px] uppercase tracking-[0.18em]">
          <span>{issue}</span>
          <span className="hidden @md:inline">Giá: một lời chúc</span>
        </div>
        <p className="tpl-heading tpl-rise mt-2 text-center text-[clamp(2.6rem,13cqw,4.6rem)] font-black uppercase leading-[0.9] tracking-tight" style={d(80)}>
          Báo Tin Vui
        </p>
        <div className="tpl-rise mt-2 border-y-[3px] border-double border-current py-1 text-center text-[10px] uppercase tracking-[0.3em]" style={d(140)}>
          Đặc san ngày chung đôi{lunar ? ` · ${lunar}` : ""}
        </div>
        <h1 className="tpl-heading tpl-rise mt-5 text-center text-[clamp(1.7rem,8cqw,2.6rem)] font-bold leading-[1.08]" style={d(240)}>
          <F f="groom.name">{g}</F> &amp; <F f="bride.name">{b}</F> về chung một nhà
        </h1>
        <p className="tpl-rise mx-auto mt-3 max-w-[28rem] text-center text-[15px] italic leading-relaxed opacity-85" style={d(320)}>
          <F f="invitationText">{data.invitationText}</F>
        </p>
        <div className="tpl-rise mt-5 grid gap-4 border-t border-current/50 pt-4 @md:grid-cols-[1.25fr_1fr]" style={d(420)}>
          <figure>
            {data.coverPhoto ? (
              <Img src={data.coverPhoto} alt="Ảnh cưới của cô dâu và chú rể" eager fk="cover" position={data.photoPos.cover} className="aspect-[4/3] w-full [filter:grayscale(.15)_contrast(1.05)]" />
            ) : (
              <div className="aspect-[4/3] w-full bg-current/10" />
            )}
            <figcaption className="mt-1.5 text-[11px] italic opacity-70">Ảnh: Cô dâu chú rể trong ngày chụp ảnh cưới.</figcaption>
          </figure>
          <div className="space-y-3 text-sm leading-relaxed @md:border-l @md:border-current/40 @md:pl-4">
            <p className="text-[11px] font-bold uppercase tracking-[0.2em] text-[var(--primary)]">Lịch đưa tin</p>
            {events.length ? (
              events.map((e) => {
                const ed = formatDate(e.date);
                return (
                  <div key={e.id} className="border-b border-dotted border-current/40 pb-2 last:border-0">
                    <p className="font-bold">{e.title}</p>
                    <p className="opacity-80">
                      {ed ? `${ed.time} · ${ed.day}.${ed.month}` : ""}
                      {e.venue ? ` — ${e.venue}` : ""}
                    </p>
                  </div>
                );
              })
            ) : (
              <p className="opacity-70">Chi tiết sẽ đăng ở số sau.</p>
            )}
            <p className="pt-1 text-[11px] font-bold uppercase tracking-[0.2em] text-[var(--primary)]">Thời tiết tình yêu</p>
            <p className="opacity-80">Nắng đẹp cả ngày, xác suất hạnh phúc 100%.</p>
          </div>
        </div>
        <p className="tpl-rise mt-5 border-t border-current/60 pt-2 text-center text-xs uppercase tracking-[0.25em]" style={d(560)}>
          Kính mời {guestName || "quý độc giả"} đến chung vui
        </p>
      </article>
      <div className="mt-8">
        <Cue />
      </div>
    </header>
  );
}

/* =====================================================================
 * 4. Bàn Gỗ Kỷ Niệm — polaroid trên bàn gỗ
 * ===================================================================== */

const WOOD: CSSProperties = {
  backgroundColor: "#7a5638",
  backgroundImage:
    "repeating-linear-gradient(92deg, rgba(0,0,0,.06) 0 2px, transparent 2px 9px), repeating-linear-gradient(88deg, rgba(255,255,255,.04) 0 1px, transparent 1px 23px), radial-gradient(140% 90% at 50% 10%, rgba(255,230,190,.25), transparent 60%)",
};

function Polaroid({ src, caption, className = "", style, fk, onClick, raised }: { src: string; caption?: ReactNode; className?: string; style?: CSSProperties; fk?: string; onClick?: () => void; raised?: boolean }) {
  return (
    <figure
      onClick={onClick}
      className={`absolute bg-[#fbf9f4] p-2.5 pb-10 shadow-[0_18px_30px_-12px_rgba(40,20,5,.55)] transition-transform duration-300 ${onClick ? "cursor-pointer" : ""} ${raised ? "z-20 scale-[1.04]" : ""} ${className}`}
      style={style}
    >
      <span className="absolute -top-3 left-1/2 h-6 w-16 -translate-x-1/2 rotate-[-4deg] bg-[#f3e6c4]/80 shadow-sm" aria-hidden />
      {src ? <Img src={src} alt="Ảnh cưới" fk={fk} className="aspect-square w-full" /> : <div className="aspect-square w-full bg-zinc-300" />}
      {caption && <figcaption className="tpl-script absolute inset-x-2 bottom-2 truncate text-center text-lg leading-tight text-[#3a2f26]">{caption}</figcaption>}
    </figure>
  );
}

export function DeskHero({ data, guestName }: Props) {
  const date = formatDate(data.weddingDate);
  const [g, b] = names(data);
  const lunar = lunarOf(data);
  const pics = [data.coverPhoto, data.gallery[1] ?? data.gallery[0] ?? "", data.gallery[2] ?? data.gallery[0] ?? ""];
  const [top, setTop] = useState(0);
  return (
    <header className={`relative flex ${H} flex-col items-center justify-center overflow-hidden px-4 py-14 text-[#f6efe3]`} style={WOOD}>
      <div className="relative mx-auto aspect-[4/5] w-full max-w-[24rem]">
        {/* Vòng cà phê */}
        <span className="absolute right-[4%] top-[2%] h-24 w-24 rounded-full border-[5px] border-[#4a2f1c]/25" aria-hidden />
        <Polaroid src={pics[1]} className="tpl-rise left-[2%] top-[6%] w-[44%]" style={{ ...d(200), rotate: "-9deg" }} raised={top === 1} onClick={() => setTop(1)} caption="Ngày đầu" />
        <Polaroid src={pics[2]} className="tpl-rise right-[2%] top-[16%] w-[42%]" style={{ ...d(320), rotate: "8deg" }} raised={top === 2} onClick={() => setTop(2)} caption="Mãi sau" />
        <Polaroid
          src={pics[0]}
          fk="cover"
          className="tpl-rise left-[16%] top-[30%] z-10 w-[64%]"
          style={{ ...d(80), rotate: "-2deg" }}
          raised={top === 0}
          onClick={() => setTop(0)}
          caption={
            <>
              <F f="groom.name">{g}</F> &amp; <F f="bride.name">{b}</F>
            </>
          }
        />
        {/* Giấy nhớ */}
        <div className="tpl-rise absolute -bottom-[17%] right-[0%] z-30 w-[46%] rotate-[4deg] bg-[#f6e27a] p-3 text-[#3a2f26] shadow-[0_12px_24px_-10px_rgba(40,20,5,.6)]" style={d(520)}>
          <p className="text-[10px] font-bold uppercase tracking-[0.2em] opacity-70">Nhớ nhé!</p>
          <p className="tpl-heading mt-1 text-2xl font-bold leading-none tabular-nums">{date ? `${date.day}.${date.month}` : "--.--"}</p>
          <p className="text-xs">{date ? `${date.weekday}, ${date.time}` : "Sắp công bố"}</p>
          {lunar && <p className="mt-1 text-[11px] italic leading-snug opacity-80">{lunar}</p>}
        </div>
      </div>
      <p className="tpl-rise mt-24 text-center text-[11px] uppercase tracking-[0.38em] text-[#f6efe3]/80" style={d(700)}>
        <F f="headline">{data.headline || "Save the date"}</F>
      </p>
      {guestName && (
        <p className="tpl-rise mt-3 text-center" style={d(820)}>
          <span className="text-xs opacity-80">Gửi </span>
          <span className="tpl-script text-2xl">{guestName}</span>
        </p>
      )}
      <div className="mt-8">
        <Cue light />
      </div>
    </header>
  );
}

/* =====================================================================
 * Màn mở thiệp riêng của từng mẫu
 * ===================================================================== */

export function SignatureGate({ kind, data, guestName, onOpen }: { kind: GateKind; data: InvitationData; guestName?: string; onOpen: () => void }) {
  const mode = useMode();
  const lite = useLiteMotion();
  const [phase, setPhase] = useState<"closed" | "opening" | "gone">("closed");
  const openRef = useRef(onOpen);
  openRef.current = onOpen;
  // Khách quay lại từ app ngân hàng: bỏ qua màn mở (giống màn mở cổ điển)
  useEffect(() => {
    const skip = () => {
      setPhase("gone");
      openRef.current();
    };
    window.addEventListener("tcw:skip-gate", skip);
    return () => window.removeEventListener("tcw:skip-gate", skip);
  }, []);
  if (phase === "gone" || !isImmersive(mode)) return null;

  const open = (after = 1100) => {
    if (phase !== "closed") return;
    setPhase("opening");
    openRef.current();
    setTimeout(() => setPhase("gone"), lite ? 320 : after);
  };
  const [g, b] = names(data);
  const date = formatDate(data.weddingDate);
  const opening = phase === "opening";
  // Màn mở mờ đi sau khi hiệu ứng riêng của từng mẫu chạy gần xong
  const fadeDelay = lite ? 0 : { ticket: 600, wax: 850, press: 800, develop: 1800 }[kind];

  return (
    <div
      className={`fixed inset-0 z-[60] overflow-hidden transition-opacity ease-out ${opening ? "opacity-0" : "opacity-100"} ${lite ? "duration-300" : "duration-500"}`}
      style={{ transitionDelay: opening ? `${fadeDelay}ms` : "0ms" }}
      role="dialog"
      aria-label={`Thiệp mời cưới ${g} và ${b}`}
    >
      {lite ? (
        <LiteGate g={g} b={b} date={date?.short ?? ""} guestName={guestName} onOpen={() => open()} />
      ) : kind === "ticket" ? (
        <TicketGate g={g} b={b} date={date} guestName={guestName} opening={opening} onOpen={() => open(1100)} />
      ) : kind === "wax" ? (
        <WaxGate data={data} opening={opening} guestName={guestName} onOpen={() => open(1300)} />
      ) : kind === "press" ? (
        <PressGate g={g} b={b} date={date} opening={opening} onOpen={() => open(1200)} />
      ) : (
        <DevelopGate data={data} g={g} b={b} opening={opening} onOpen={() => open(2400)} />
      )}
      {!lite && !opening && (
        <button type="button" onClick={() => open(300)} className="absolute bottom-5 right-4 z-10 min-h-10 cursor-pointer rounded-full bg-black/35 px-4 text-xs font-semibold text-white backdrop-blur hover:bg-black/50" style={{ marginBottom: "env(safe-area-inset-bottom)" }}>
          Bỏ qua
        </button>
      )}
    </div>
  );
}

/** Màn mở gọn cho máy yếu / giảm chuyển động: thẻ tên + nút mở. */
function LiteGate({ g, b, date, guestName, onOpen }: { g: string; b: string; date: string; guestName?: string; onOpen: () => void }) {
  return (
    <div className="flex h-full flex-col items-center justify-center gap-4 bg-[var(--hero-bg)] px-8 text-center text-[var(--hero-text)]">
      <p className="text-[11px] uppercase tracking-[0.4em] opacity-70">Thiệp mời cưới</p>
      <p className="tpl-heading text-4xl leading-tight">
        {g}
        <span className="tpl-script mx-2 text-[var(--primary)]">&amp;</span>
        {b}
      </p>
      {date && <p className="tabular-nums tracking-[0.2em]">{date}</p>}
      {guestName && <p className="text-sm opacity-80">Kính mời {guestName}</p>}
      <button type="button" onClick={onOpen} className="mt-2 min-h-12 cursor-pointer rounded-full bg-[var(--primary)] px-7 font-semibold text-[var(--on-primary)]">
        Mở thiệp
      </button>
    </div>
  );
}

type Dt = ReturnType<typeof formatDate>;

/** Vé máy bay: kéo (hoặc chạm) cuống vé để xé theo đường đục lỗ. */
function TicketGate({ g, b, date, guestName, opening, onOpen }: { g: string; b: string; date: Dt; guestName?: string; opening: boolean; onOpen: () => void }) {
  const [dx, setDx] = useState(0);
  const drag = useRef<{ x: number } | null>(null);
  const torn = opening;
  const tear = () => !torn && onOpen();
  return (
    <div
      className="flex h-full items-center justify-center bg-[var(--hero-bg)] px-6"
      style={{ backgroundImage: "repeating-linear-gradient(90deg, transparent 0 46px, rgba(255,255,255,.035) 46px 48px)" }}
    >
      <div className={`w-full max-w-[20rem] transition duration-700 ease-[cubic-bezier(.6,0,.3,1)] ${torn ? "-translate-y-[12%] scale-95" : ""}`}>
        <div className="rounded-t-[20px] bg-[var(--surface)] px-6 pb-6 pt-5 text-[var(--text)] shadow-[0_30px_60px_-30px_rgba(0,0,0,.6)]">
          <p className="text-[10px] font-semibold uppercase tracking-[0.3em] text-[var(--primary)]">Thẻ lên tàu · TCW Air</p>
          <div className="mt-4 flex items-end justify-between">
            <p className="tpl-heading text-5xl font-bold leading-none">{code3(g)}</p>
            <svg viewBox="0 0 24 24" className="mb-2 h-6 w-6 text-[var(--primary)]" fill="currentColor" aria-hidden>
              <path d="M21 16v-2l-8-5V3.5a1.5 1.5 0 0 0-3 0V9l-8 5v2l8-2.5V19l-2 1.5V22l3.5-1 3.5 1v-1.5L13 19v-5.5z" transform="rotate(90 12 12)" />
            </svg>
            <p className="tpl-heading text-5xl font-bold leading-none">{code3(b)}</p>
          </div>
          <p className="tpl-script mt-4 text-center text-3xl text-[var(--primary)]">
            {g} &amp; {b}
          </p>
          <p className="mt-3 text-center text-xs uppercase tracking-[0.25em] text-[var(--muted)]">{date ? `${date.day}.${date.month}.${date.year} · ${date.time}` : "Chuyến bay đặc biệt"}</p>
        </div>
        {/* Đường đục lỗ + cuống vé xé được */}
        <div className="relative h-0 border-t-2 border-dashed border-[var(--hero-bg)]/40">
          <span className="absolute -left-3 -top-3 h-6 w-6 rounded-full bg-[var(--hero-bg)]" aria-hidden />
          <span className="absolute -right-3 -top-3 h-6 w-6 rounded-full bg-[var(--hero-bg)]" aria-hidden />
        </div>
        <button
          type="button"
          onClick={tear}
          onPointerDown={(e) => {
            drag.current = { x: e.clientX };
            (e.target as HTMLElement).setPointerCapture?.(e.pointerId);
          }}
          onPointerMove={(e) => drag.current && setDx(Math.max(0, e.clientX - drag.current.x))}
          onPointerUp={() => {
            if (dx > 70) tear();
            drag.current = null;
            setDx(0);
          }}
          className="block w-full cursor-grab touch-pan-y rounded-b-[20px] bg-[var(--surface)] px-6 py-4 text-left text-[var(--text)] shadow-[0_30px_60px_-30px_rgba(0,0,0,.6)] transition-transform duration-[650ms] ease-[cubic-bezier(.5,0,.3,1)] active:cursor-grabbing"
          style={{ transform: torn ? "translate(120%, 40px) rotate(18deg)" : dx ? `translateX(${dx}px) rotate(${dx / 14}deg)` : undefined, transitionDuration: dx && !torn ? "0ms" : undefined }}
          aria-label="Xé cuống vé để mở thiệp"
        >
          <span className="flex items-center justify-between gap-3">
            <span className="min-w-0">
              <span className="block text-[10px] uppercase tracking-[0.2em] text-[var(--muted)]">Hành khách</span>
              <span className="tpl-heading block truncate text-lg font-bold">{guestName || "Khách quý"}</span>
            </span>
            <span className="shrink-0 rounded-full bg-[var(--primary)] px-3 py-1.5 text-xs font-semibold text-[var(--on-primary)]">Xé vé →</span>
          </span>
        </button>
        <p className={`mt-5 text-center text-xs text-[var(--hero-text)] opacity-70 transition-opacity ${torn ? "opacity-0" : ""}`}>Kéo cuống vé sang phải (hoặc chạm) để lên tàu</p>
      </div>
    </div>
  );
}

/** Phong bì: chạm dấu sáp để bẻ, nắp phong bì mở ra. */
function WaxGate({ data, guestName, opening, onOpen }: { data: InvitationData; guestName?: string; opening: boolean; onOpen: () => void }) {
  const [pressing, setPressing] = useState(false);
  const press = () => {
    if (pressing || opening) return;
    setPressing(true);
    setTimeout(onOpen, 520);
  };
  const [g, b] = names(data);
  return (
    <div className="relative flex h-full items-center justify-center bg-[var(--hero-bg)] [perspective:1600px]" style={{ backgroundImage: "repeating-linear-gradient(0deg, rgba(80,50,20,.035) 0 1px, transparent 1px 4px)" }}>
      {/* Nắp phong bì */}
      <div
        className="absolute inset-x-0 top-0 z-[1] h-[55%] origin-top bg-[var(--accent)] shadow-[0_16px_30px_-16px_rgba(60,30,10,.45)] transition-transform duration-[900ms] ease-[cubic-bezier(.6,0,.3,1)] [backface-visibility:hidden]"
        style={{ clipPath: "polygon(0 0, 100% 0, 50% 100%)", transform: opening ? "rotateX(178deg)" : undefined }}
        aria-hidden
      />
      <div className="absolute inset-x-0 bottom-0 h-[52%] bg-[var(--surface)]" style={{ clipPath: "polygon(0 100%, 50% 0, 100% 100%)" }} aria-hidden />
      {/* Mép gấp của phong bì */}
      <svg className="pointer-events-none absolute inset-0 h-full w-full text-[var(--primary)]/25" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden>
        <path d="M0 0 L50 55 L100 0 M0 100 L50 48 L100 100" fill="none" stroke="currentColor" strokeWidth=".35" vectorEffect="non-scaling-stroke" />
      </svg>
      <div className={`relative z-10 flex flex-col items-center text-center text-[var(--hero-text)] transition duration-500 ${opening ? "opacity-0" : ""}`}>
        <p className="mb-6 text-[11px] uppercase tracking-[0.4em] opacity-70">{guestName ? `Gửi ${guestName}` : "Thiệp mời cưới"}</p>
        <button type="button" onClick={press} aria-label="Bẻ dấu sáp để mở thiệp" className="relative cursor-pointer rounded-full focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[var(--primary)]/40">
          <WaxSeal monogram={monoOf(data)} className={`h-28 w-28 text-[22px] ${pressing ? "opacity-0" : "tpl-seal"}`} />
          {/* Hai nửa sáp tách ra khi bẻ */}
          {pressing && (
            <>
              <span className="tpl-sig-crack-l pointer-events-none absolute inset-0" aria-hidden>
                <WaxSeal monogram={monoOf(data)} className="h-28 w-28 text-[22px]" style={{ clipPath: "polygon(0 0, 52% 0, 44% 50%, 56% 100%, 0 100%)" }} />
              </span>
              <span className="tpl-sig-crack-r pointer-events-none absolute inset-0" aria-hidden>
                <WaxSeal monogram={monoOf(data)} className="h-28 w-28 text-[22px]" style={{ clipPath: "polygon(52% 0, 100% 0, 100% 100%, 56% 100%, 44% 50%)" }} />
              </span>
            </>
          )}
        </button>
        <p className="tpl-heading mt-6 text-2xl">
          {g} <span className="tpl-script text-[var(--primary)]">&amp;</span> {b}
        </p>
        <p className="mt-2 text-xs opacity-70">Chạm vào dấu sáp để mở phong bì</p>
      </div>
    </div>
  );
}

/** Tờ báo gấp đôi: chạm để mở trang nhất. */
function PressGate({ g, b, date, opening, onOpen }: { g: string; b: string; date: Dt; opening: boolean; onOpen: () => void }) {
  return (
    <div className="flex h-full items-center justify-center bg-[#2b2925] px-5 [perspective:1800px]">
      <button type="button" onClick={onOpen} className="group relative w-full max-w-[22rem] cursor-pointer text-left text-[#1b1a17]" aria-label="Mở tờ báo để xem thiệp">
        {/* Nửa dưới (lộ ra khi mở) */}
        <div className="h-[12rem] bg-[#f2eee3] px-5 pt-4 shadow-[0_30px_60px_-30px_rgba(0,0,0,.7)]" style={{ backgroundImage: "radial-gradient(rgba(0,0,0,.05) 1px, transparent 1px)", backgroundSize: "3px 3px" }}>
          <p className="tpl-heading text-2xl font-bold leading-tight">
            {g} &amp; {b} về chung một nhà
          </p>
          <div className="mt-3 columns-2 gap-4 text-[11px] leading-snug opacity-70">
            Hai gia đình vui mừng báo tin lễ thành hôn của hai con. Thời gian, địa điểm và lời mời chi tiết in ở trang trong. Kính mời quý độc giả đón đọc và đến chung vui.
          </div>
        </div>
        {/* Nửa trên: gập xuống che nửa dưới, lật lên khi mở */}
        <div
          className="absolute inset-x-0 top-0 h-[12rem] origin-bottom bg-[#f2eee3] px-5 pt-4 shadow-[0_-1px_0_rgba(0,0,0,.15)] transition-transform duration-[1000ms] ease-[cubic-bezier(.6,0,.3,1)] [backface-visibility:hidden]"
          style={{ transform: opening ? "rotateX(-178deg)" : "rotateX(-2deg)", backgroundImage: "radial-gradient(rgba(0,0,0,.05) 1px, transparent 1px)", backgroundSize: "3px 3px" }}
        >
          <div className="flex justify-between border-b border-current/60 pb-1 text-[9px] uppercase tracking-[0.18em]">
            <span>{date ? `Số ${date.day}${date.month}` : "Số đặc biệt"}</span>
            <span>{date?.year}</span>
          </div>
          <p className="tpl-heading mt-2 text-center text-5xl font-black uppercase leading-none tracking-tight">Báo Tin Vui</p>
          <div className="mt-2 border-y-[3px] border-double border-current py-0.5 text-center text-[9px] uppercase tracking-[0.3em]">Đặc san ngày chung đôi</div>
          <p className="mt-6 text-center text-sm font-semibold text-[#b3261e]">Chạm để mở báo ↓</p>
        </div>
      </button>
    </div>
  );
}

/** Polaroid chưa rửa: chạm để ảnh hiện dần. */
function DevelopGate({ data, g, b, opening, onOpen }: { data: InvitationData; g: string; b: string; opening: boolean; onOpen: () => void }) {
  const src = data.coverPhoto || data.gallery[0] || "";
  return (
    <div className="flex h-full flex-col items-center justify-center px-6" style={WOOD}>
      <button type="button" onClick={onOpen} className={`w-full max-w-[17rem] cursor-pointer bg-[#fbf9f4] p-3 pb-14 shadow-[0_24px_40px_-14px_rgba(40,20,5,.6)] transition duration-700 ${opening ? "rotate-0 scale-105" : "-rotate-3"}`} aria-label="Chạm để rửa tấm ảnh và mở thiệp">
        <div className="relative aspect-square w-full overflow-hidden bg-[#3b3631]">
          {src && (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={src}
              alt=""
              className="h-full w-full object-cover transition-[filter,opacity] duration-[1800ms] ease-out"
              style={{ filter: opening ? "none" : "sepia(1) saturate(0) brightness(1.9) contrast(.35) blur(4px)", opacity: opening ? 1 : 0.55 }}
            />
          )}
          <span className={`absolute inset-0 bg-[#4a4540] mix-blend-multiply transition-opacity duration-[1800ms] ${opening ? "opacity-0" : "opacity-80"}`} aria-hidden />
        </div>
        <p className={`tpl-script mt-3 text-center text-2xl text-[#3a2f26] transition-opacity duration-700 ${opening ? "opacity-100 delay-1000" : "opacity-0"}`}>
          {g} &amp; {b}
        </p>
      </button>
      <p className={`mt-6 text-center text-sm text-[#f6efe3] transition-opacity ${opening ? "opacity-0" : "opacity-85"}`}>Chạm vào tấm ảnh để rửa ảnh</p>
    </div>
  );
}
