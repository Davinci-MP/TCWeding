"use client";

/**
 * Signature Series, 6 mẫu tiếp theo. Mỗi mẫu một đồ vật, một bố cục, một cách mở:
 *  - bloc    (Lịch Bloc):            xé từng tờ lịch tới ngày cưới
 *  - chat    (Cuộc Gọi Hạnh Phúc):   nghe cuộc gọi mời cưới, thiệp là đoạn tin nhắn
 *  - lantern (Phố Đèn Lồng):         thắp từng chiếc đèn lồng
 *  - puzzle  (Mảnh Ghép Cuối):       đặt mảnh ghép còn thiếu vào ảnh cưới
 *  - museum  (Phòng Tranh):          bật đèn phòng tranh
 *  - slate   (Cảnh Một):             áp phích phim, đập bảng quay để mở
 * Mọi màn mở đều chạm / bấm phím được, thao tác kéo chỉ là cách làm thêm.
 */
import { useEffect, useId, useRef, useState, type CSSProperties, type ReactNode } from "react";
import type { InvitationData } from "@/lib/invitation";
import { canChiYear, MONTH_NAMES as LUNAR_MONTHS, solarToLunar } from "@/lib/lunar";
import { Icon } from "./icons";
import { useMode } from "./motion";
import { F, formatDate, Img } from "./parts";
import { d, H, lunarOf, mainEvent, names, parentsOf, type SigProps } from "./signatureShared";

type GateProps = { data: InvitationData; guestName?: string; opening: boolean; onOpen: () => void };

const coverOf = (data: InvitationData) => data.coverPhoto || data.gallery[0] || "";
const FOCUS = "focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[var(--primary)]/50";
const goTo = (id: string) => document.getElementById(id)?.scrollIntoView({ behavior: "smooth" });

/* =====================================================================
 * Lịch Bloc: cuốn lịch treo trên tường vàng, ảnh cưới là tấm bìa lịch
 * ===================================================================== */

const INK = "#1d2420";
const inkOf = (date: Date) => (date.getDay() === 0 ? "#c0202e" : "#14563a");

/** Một tờ lịch bloc: tháng năm, số ngày lớn, thứ; dưới là cột ngày âm như lịch thật. */
function BlocPage({ date, children, big = "9.5rem" }: { date: Date; children?: ReactNode; big?: string }) {
  const ink = inkOf(date);
  const lunar = solarToLunar(date.getDate(), date.getMonth() + 1, date.getFullYear());
  return (
    <div className="flex h-full flex-col bg-white px-5 pb-4 pt-3 text-center" style={{ color: INK }}>
      <div className="flex items-baseline justify-between text-[17px] font-semibold" style={{ color: ink }}>
        <span>Tháng {date.getMonth() + 1}</span>
        <span className="tabular-nums">{date.getFullYear()}</span>
      </div>
      <p className="tpl-heading mt-1 leading-[0.95] tabular-nums tracking-[-0.03em]" style={{ color: ink, fontSize: big }}>
        {date.getDate()}
      </p>
      <p className="mt-1 text-[1.35rem] font-semibold" style={{ color: ink }}>
        {WEEKDAY[date.getDay()]}
      </p>
      <div className="mt-3 grid grid-cols-[1fr_auto_1fr] items-center gap-3 border-t pt-3 text-[15px] leading-snug" style={{ borderColor: `${INK}40` }}>
        <span className="text-right">Tháng {LUNAR_MONTHS[lunar.month]}</span>
        <span className="tpl-heading text-[2.1rem] leading-none tabular-nums">{lunar.day}</span>
        <span className="text-left">Năm {canChiYear(lunar.year)}</span>
      </div>
      {children}
    </div>
  );
}

const WEEKDAY = ["Chủ Nhật", "Thứ Hai", "Thứ Ba", "Thứ Tư", "Thứ Năm", "Thứ Sáu", "Thứ Bảy"];
const PAPER_SHADOW = "shadow-[8px_14px_22px_-8px_rgba(74,46,6,.5)]";

/** Gáy lịch: dải bìa đỏ dập ghim. */
function BlocClip() {
  return (
    <div className="relative z-10 flex h-6 items-center justify-around bg-[#c0202e] px-10" aria-hidden>
      <span className="h-[3px] w-7 rounded-full bg-[#e9e4dc]" />
      <span className="h-[3px] w-7 rounded-full bg-[#e9e4dc]" />
    </div>
  );
}

export function BlocHero({ data, guestName }: SigProps) {
  const date = formatDate(data.weddingDate);
  const [g, b] = names(data);
  const ev = mainEvent(data);
  return (
    <header className={`relative flex ${H} flex-col items-center justify-center bg-[var(--hero-bg)] px-6 pb-12 pt-10 text-[var(--hero-text)]`}>
      <article className={`tpl-rise relative w-full max-w-[23rem] ${PAPER_SHADOW}`}>
        <span className="absolute -top-2 left-1/2 z-10 h-4 w-4 -translate-x-1/2 rounded-full bg-[#4a4a46]" aria-hidden />
        <div className="bg-white">
          <Img src={data.coverPhoto} alt="Ảnh cưới của cô dâu và chú rể" eager fk="cover" position={data.photoPos.cover} className="aspect-square w-full" />
          <h1 className="tpl-heading px-4 pb-4 pt-3 text-center text-[2rem] leading-[1.1] text-[#c0202e]">
            <F f="groom.name">{g}</F> &amp; <F f="bride.name">{b}</F>
          </h1>
        </div>
        <BlocClip />
        {date ? <BlocPage date={date.date} /> : <div className="bg-white px-5 py-12 text-center text-[17px]" style={{ color: INK }}>Ngày cưới sẽ báo sau</div>}
        {/* Mép các tờ còn lại */}
        <span className="block h-[3px] border-t border-[#1d2420]/25 bg-[#f1f1ee]" aria-hidden />
        <span className="block h-[3px] border-t border-[#1d2420]/25 bg-[#e4e4e0]" aria-hidden />
      </article>
      <div className="tpl-rise mt-9 w-full max-w-[23rem] text-center text-[17px] leading-relaxed" style={d(240)}>
        <p>
          <F f="headline">{data.headline}</F>
        </p>
        {(date || ev?.venue) && <p className="font-semibold">{[date?.time, ev?.venue].filter(Boolean).join(", ")}</p>}
        {guestName && <p className="mt-2">Kính mời {guestName}</p>}
      </div>
    </header>
  );
}

export function BlocGate({ data, opening, onOpen }: GateProps) {
  const [torn, setTorn] = useState(0);
  const [g, b] = names(data);
  const target = formatDate(data.weddingDate)?.date ?? null;
  const LEFT = 3;
  const pages = target ? Array.from({ length: LEFT }, (_, i) => new Date(target.getFullYear(), target.getMonth(), target.getDate() - LEFT + i)) : [];
  const total = pages.length || 1;
  const tear = () => {
    if (opening || torn >= total) return;
    setTorn(torn + 1);
    if (torn + 1 >= total) setTimeout(onOpen, 650);
  };
  const left = total - torn;
  return (
    <div className="flex h-full flex-col items-center justify-center bg-[var(--hero-bg)] px-6 text-[var(--hero-text)]">
      <button type="button" onClick={tear} aria-label={left > 0 ? `Xé tờ lịch, còn ${left} ngày tới ngày cưới` : "Đã tới ngày cưới"} className={`relative w-full max-w-[19rem] cursor-pointer ${FOCUS}`}>
        <BlocClip />
        <div className={`relative h-[19.5rem] ${PAPER_SHADOW}`}>
          <div className="absolute inset-0">{target ? <BlocPage date={target} /> : <div className="h-full bg-white" />}</div>
          {pages.map((p, i) => (
            <div
              key={i}
              className="absolute inset-0 origin-top-left border-t border-[#1d2420]/15 transition-[transform,opacity] duration-[620ms] ease-[cubic-bezier(.4,0,.7,.4)]"
              style={{ zIndex: total - i, transform: i < torn ? `translate(${i % 2 ? "-" : ""}70%, 110%) rotate(${i % 2 ? -38 : 42}deg)` : undefined, opacity: i < torn ? 0 : 1 }}
            >
              <BlocPage date={p} />
            </div>
          ))}
        </div>
      </button>
      <p className="tpl-heading mt-9 text-center text-[1.9rem] leading-tight">
        {g} &amp; {b}
      </p>
      <p className="mt-2 text-center text-[17px]" aria-live="polite">
        {left > 0 ? `Còn ${left} ngày. Chạm để xé lịch` : "Hôm nay là ngày cưới"}
      </p>
    </div>
  );
}

/* =====================================================================
 * Cuộc Gọi Hạnh Phúc: ảnh cưới tràn màn, lời mời là đoạn tin nhắn
 * ===================================================================== */

function Bubble({ children, delay = 0 }: { children: ReactNode; delay?: number }) {
  return (
    <div className="tpl-rise w-fit max-w-[88%] rounded-[18px] rounded-bl-[5px] bg-[var(--surface)] px-4 py-3 text-[17px] leading-[1.5] text-[var(--text)]" style={d(delay)}>
      {children}
    </div>
  );
}

export function ChatHero({ data, guestName }: SigProps) {
  // Ảnh thu nhỏ nằm trong nút của thẻ mẫu: không đặt nút bên trong
  const thumb = useMode() === "thumb";
  const date = formatDate(data.weddingDate);
  const [g, b] = names(data);
  const ev = mainEvent(data);
  const lunar = lunarOf(data);
  return (
    <header className={`relative flex ${H} flex-col items-center bg-[var(--hero-bg)] text-[var(--hero-text)]`}>
      <div className="relative w-full">
        <Img src={data.coverPhoto} alt="Ảnh cưới của cô dâu và chú rể" eager fk="cover" position={data.photoPos.cover} className="h-[62svh] min-h-[24rem] w-full" />
        <div className="pointer-events-none absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/75 to-transparent px-5 pb-5 pt-28">
          <h1 className="tpl-heading mx-auto max-w-[30rem] text-[2.9rem] font-semibold leading-[1.02] tracking-[-0.03em] text-white">
            <span className="block">
              <F f="groom.name">{g}</F> &amp;
            </span>
            <F f="bride.name">{b}</F>
          </h1>
        </div>
      </div>
      <div className="flex w-full max-w-[32rem] flex-1 flex-col gap-2 px-4 pb-10 pt-5">
        <Bubble delay={150}>{guestName ? `${guestName} ơi, ` : ""}chúng mình cưới!</Bubble>
        <Bubble delay={280}>
          <F f="invitationText">{data.invitationText}</F>
        </Bubble>
        <Bubble delay={410}>
          <p className="text-[1.35rem] font-semibold leading-snug tabular-nums text-[var(--primary)]">{date ? `${date.time}, ${date.weekday} ${date.day}.${date.month}.${date.year}` : "Ngày cưới sẽ báo sau"}</p>
          {lunar && <p>{lunar}</p>}
          {ev?.venue && <p className="mt-2 font-semibold">{ev.venue}</p>}
          {ev?.address && <p>{ev.address}</p>}
        </Bubble>
        {/* Câu trả lời gợi ý: cuộn tới phần tương ứng của thiệp */}
        {!thumb && (
          <div className="tpl-rise mt-3 flex flex-wrap justify-end gap-2" style={d(540)}>
            {data.sections.events && (
              <button type="button" onClick={() => goTo("su-kien")} className={`min-h-11 cursor-pointer rounded-full border border-[var(--primary)] px-5 text-base font-medium text-[var(--primary)] ${FOCUS}`}>
                Xem đường đi
              </button>
            )}
            {data.sections.rsvp && (
              <button type="button" onClick={() => goTo("xac-nhan")} className={`min-h-11 cursor-pointer rounded-full bg-[var(--primary)] px-5 text-base font-medium text-[var(--on-primary)] ${FOCUS}`}>
                Mình sẽ đến
              </button>
            )}
          </div>
        )}
      </div>
    </header>
  );
}

export function CallGate({ data, guestName, opening, onOpen }: GateProps) {
  const [g, b] = names(data);
  const src = coverOf(data);
  return (
    <div className="relative flex h-full flex-col items-center justify-between overflow-hidden bg-[#1b2430] px-6 pb-24 pt-16 text-center text-white">
      {src && (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={src} alt="" className="absolute inset-0 h-full w-full object-cover" />
      )}
      <span className="absolute inset-0 bg-[linear-gradient(180deg,rgba(10,16,24,.78),rgba(10,16,24,.12)_38%,rgba(10,16,24,.12)_58%,rgba(10,16,24,.82))]" aria-hidden />
      <div className={`relative transition duration-500 ${opening ? "-translate-y-6 opacity-0" : ""}`}>
        <p className="tpl-heading text-[2.4rem] font-semibold leading-[1.08] tracking-[-0.02em]">
          {g} &amp; {b}
        </p>
        <p className="mt-2 text-[17px]">đang gọi{guestName ? ` ${guestName}` : ""}…</p>
      </div>
      <button type="button" onClick={onOpen} className={`relative flex cursor-pointer flex-col items-center gap-3 rounded-3xl px-6 py-2 transition-opacity duration-300 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-white/60 ${opening ? "opacity-0" : ""}`}>
        <span className="relative grid h-[76px] w-[76px] place-items-center">
          <span className="tpl-sig-ring absolute inset-0 rounded-full border-2 border-white/70" aria-hidden />
          <span className="relative grid h-full w-full place-items-center rounded-full bg-[#2aa35a]">
            <Icon name="phone" size={30} />
          </span>
        </span>
        <span className="text-[17px] font-medium">Nghe máy</span>
      </button>
    </div>
  );
}

/* =====================================================================
 * Phố Đèn Lồng: một chiếc đèn lụa lớn, ảnh cưới in trên thân đèn
 * ===================================================================== */

const RIBS = [-1, -0.8, -0.55, -0.28, 0, 0.28, 0.55, 0.8, 1];

/** Đèn lồng tròn, nan tre đều. lit = đang sáng. */
function Lantern({ lit, className = "", style }: { lit: boolean; className?: string; style?: CSSProperties }) {
  const id = useId();
  return (
    <svg viewBox="0 0 100 150" className={`overflow-visible ${className}`} style={style} aria-hidden>
      <defs>
        <radialGradient id={id} cx=".5" cy=".5" r=".56">
          <stop offset="0" stopColor="#ffdf9a" />
          <stop offset=".5" stopColor="#f0803a" />
          <stop offset="1" stopColor="#b3251f" />
        </radialGradient>
      </defs>
      <path d="M50 -400V12" stroke="#8d6a50" strokeWidth=".8" />
      <ellipse cx="50" cy="60" rx="46" ry="42" fill="#5a1a1a" />
      <ellipse cx="50" cy="60" rx="46" ry="42" fill={`url(#${id})`} className="transition-opacity duration-700" opacity={lit ? 1 : 0} />
      {RIBS.map((r) => (
        <path key={r} d={`M50 18A${Math.abs(r) * 46} 42 0 0 ${r < 0 ? 0 : 1} 50 102`} fill="none" stroke="#2b0b0b" strokeOpacity=".5" strokeWidth=".7" />
      ))}
      <rect x="36" y="13" width="28" height="7" fill="#2b1512" />
      <rect x="38" y="100" width="24" height="6" fill="#2b1512" />
      <path d="M50 106v9" stroke="#c8963f" strokeWidth="1.2" />
      <path d="M46.5 115h7l1.6 28h-10.2z" fill="#c8963f" />
    </svg>
  );
}

export function LanternHero({ data, guestName }: SigProps) {
  const date = formatDate(data.weddingDate);
  const [g, b] = names(data);
  const ev = mainEvent(data);
  const lunar = lunarOf(data);
  return (
    <header className={`relative flex ${H} flex-col items-center overflow-hidden bg-[var(--hero-bg)] pb-14 text-center text-[var(--hero-text)]`}>
      {/* Đèn lớn hơn khung nhìn một chút: ảnh là nhân vật chính, nan đèn chỉ là lớp mảnh phủ lên */}
      <div className="tpl-rise relative w-[94%] max-w-[30rem] pt-12">
        <span className="absolute left-1/2 top-0 h-10 w-px bg-[#8d6a50]" aria-hidden />
        <span className="relative z-10 mx-auto block h-5 w-[30%] bg-[#1b0a0a]" aria-hidden />
        <div className="relative -my-1 aspect-[100/94] w-full overflow-hidden rounded-[50%/50%]">
          <Img src={data.coverPhoto} alt="Ảnh cưới của cô dâu và chú rể" eager fk="cover" position={data.photoPos.cover} className="h-full w-full" />
          <span className="pointer-events-none absolute inset-0 mix-blend-multiply" style={{ background: "radial-gradient(closest-side, #ffe9c4 45%, #f2a25c 78%, #a3231c)" }} aria-hidden />
          <svg viewBox="0 0 100 94" preserveAspectRatio="none" className="pointer-events-none absolute inset-0 h-full w-full" aria-hidden>
            {RIBS.map((r) => (
              <path key={r} d={`M50 0A${Math.abs(r) * 50} 47 0 0 ${r < 0 ? 0 : 1} 50 94`} fill="none" stroke="#3a0d0b" strokeOpacity={Math.abs(r) < 0.5 ? 0.16 : 0.34} strokeWidth=".35" />
            ))}
          </svg>
        </div>
        <span className="relative z-10 mx-auto block h-4 w-[26%] bg-[#1b0a0a]" aria-hidden />
        <span className="mx-auto block h-4 w-[2px] bg-[#c8963f]" aria-hidden />
        <span className="mx-auto block h-14 w-5 bg-[repeating-linear-gradient(90deg,#c8963f_0_2px,#9c6f26_2px_3px)] [clip-path:polygon(22%_0,78%_0,100%_100%,0_100%)]" aria-hidden />
      </div>
      <div className="w-full max-w-[30rem] px-6 pt-7">
        <h1 className="tpl-heading tpl-rise text-[2.75rem] leading-[1.1]" style={d(160)}>
          <span className="block">
            <F f="groom.name">{g}</F> &amp;
          </span>
          <F f="bride.name">{b}</F>
        </h1>
        <div className="tpl-rise mt-5 text-[17px] leading-relaxed" style={d(280)}>
          <p>
            <F f="headline">{data.headline}</F>
          </p>
          <p className="font-semibold text-[#f3bd6d]">{date ? `${date.time}, ${date.weekday} ${date.day}.${date.month}.${date.year}` : "Ngày cưới sẽ báo sau"}</p>
          {lunar && <p>{lunar}</p>}
          {ev?.venue && <p>{ev.venue}</p>}
          {guestName && <p className="mt-4">Kính mời {guestName}</p>}
        </div>
      </div>
    </header>
  );
}

export function LightsGate({ data, opening, onOpen }: GateProps) {
  const [lit, setLit] = useState<boolean[]>([false, false, false]);
  const [g, b] = names(data);
  const fired = useRef(false);
  const count = lit.filter(Boolean).length;
  useEffect(() => {
    if (count < 3 || fired.current) return;
    fired.current = true;
    const t = setTimeout(onOpen, 450);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [count]);
  return (
    <div className="relative flex h-full flex-col items-center overflow-hidden bg-[var(--hero-bg)] px-3 text-center text-[var(--hero-text)]">
      <div className="flex w-full max-w-[27rem] items-start justify-center pt-[12svh]">
        {["mt-0", "mt-28", "mt-10"].map((mt, i) => (
          <button key={i} type="button" aria-pressed={lit[i]} aria-label={`Thắp đèn thứ ${i + 1}`} onClick={() => setLit((x) => x.map((v, j) => (j === i ? true : v)))} className={`min-w-0 flex-1 cursor-pointer px-1.5 ${mt} ${FOCUS}`}>
            <Lantern lit={lit[i]} className="tpl-sig-sway w-full" style={{ animationDuration: `${6.2 + i * 0.9}s`, animationDirection: i === 1 ? "alternate-reverse" : undefined }} />
          </button>
        ))}
      </div>
      <p className="tpl-heading mt-[7svh] text-[2.5rem] leading-[1.12]">
        {g} &amp;
        <span className="block">{b}</span>
      </p>
      <p className="mt-3 text-[17px]" aria-live="polite">
        {opening || count === 3 ? "Đèn đã sáng" : count ? `Còn ${3 - count} chiếc nữa` : "Chạm vào từng chiếc đèn để thắp"}
      </p>
      {count < 3 && (
        <button type="button" onClick={() => setLit([true, true, true])} className={`mt-1 min-h-11 cursor-pointer px-4 text-[15px] underline underline-offset-4 ${FOCUS}`}>
          Thắp cả ba
        </button>
      )}
    </div>
  );
}

/* =====================================================================
 * Mảnh Ghép Cuối
 * ===================================================================== */

type P = [number, number];
/** Một cạnh mảnh ghép từ a tới b; s = 1 / -1 hướng của núm, 0 = cạnh thẳng. */
function edge(a: P, b: P, s: number) {
  if (!s) return `L${b[0]} ${b[1]}`;
  const [dx, dy] = [b[0] - a[0], b[1] - a[1]];
  const at = (t: number, k: number) => `${(a[0] + dx * t - dy * k * s).toFixed(1)} ${(a[1] + dy * t + dx * k * s).toFixed(1)}`;
  return `C${at(0.35, 0)} ${at(0.42, 0.02)} ${at(0.38, 0.1)}C${at(0.32, 0.24)} ${at(0.68, 0.24)} ${at(0.62, 0.1)}C${at(0.58, 0.02)} ${at(0.65, 0)} ${at(1, 0)}`;
}
const S = 100;
const COLS = 3;
const ROWS = 4;
const sign = (r: number, c: number) => ((r * 2 + c) % 2 ? 1 : -1);
/** Đường viền kín của mảnh (r, c) trong lưới 3 × 4. */
function piecePath(r: number, c: number) {
  const [x0, y0, x1, y1] = [c * S, r * S, (c + 1) * S, (r + 1) * S];
  return `M${x0} ${y0}${edge([x0, y0], [x1, y0], r ? sign(r, c) : 0)}${edge([x1, y0], [x1, y1], c < COLS - 1 ? -sign(r, c + 1) : 0)}${edge([x1, y1], [x0, y1], r < ROWS - 1 ? -sign(r + 1, c) : 0)}${edge([x0, y1], [x0, y0], c ? sign(r, c) : 0)}Z`;
}
const CELLS = Array.from({ length: ROWS * COLS }, (_, i) => [Math.floor(i / COLS), i % COLS] as const);
const GAP = [2, 1] as const;

function Seams({ skip = false }: { skip?: boolean }) {
  return (
    <g fill="none" strokeLinejoin="round">
      {CELLS.filter(([r, c]) => !skip || r !== GAP[0] || c !== GAP[1]).map(([r, c]) => (
        <path key={`${r}${c}`} d={piecePath(r, c)} stroke="rgba(16,26,38,.5)" strokeWidth=".8" />
      ))}
    </g>
  );
}

export function PuzzleHero({ data, guestName }: SigProps) {
  const id = useId();
  const date = formatDate(data.weddingDate);
  const [g, b] = names(data);
  const ev = mainEvent(data);
  const lunar = lunarOf(data);
  // Mảnh góc phải dưới đang rời ra: khoét khỏi ảnh và đặt lệch đi một chút
  const [r, c] = [ROWS - 1, COLS - 1];
  const cover = <Img src={data.coverPhoto} alt="Ảnh cưới của cô dâu và chú rể" eager fk="cover" position={data.photoPos.cover} className="h-full w-full" />;
  return (
    <header className={`relative flex ${H} flex-col items-center overflow-hidden bg-[var(--hero-bg)] pb-12 text-[var(--hero-text)]`}>
      <div className="relative aspect-[3/4] w-full max-w-[34rem]">
        {cover}
        <svg viewBox="0 0 300 400" className="pointer-events-none absolute inset-0 h-full w-full overflow-visible" aria-hidden>
          <defs>
            <clipPath id={id} clipPathUnits="objectBoundingBox">
              <path d={piecePath(r, c)} transform={`scale(${1 / 300} ${1 / 400})`} />
            </clipPath>
          </defs>
          <Seams />
          <path d={piecePath(r, c)} className="fill-[var(--hero-bg)]" stroke="var(--hero-bg)" strokeWidth="2" />
        </svg>
        <div className="pointer-events-none absolute inset-0 [filter:drop-shadow(-3px_7px_6px_rgba(20,34,48,.4))]" style={{ transform: "translate(-3%, 9%) rotate(-7deg)", transformOrigin: "83% 88%" }} aria-hidden>
          <div className="h-full w-full" style={{ clipPath: `url(#${id})` }}>
            {cover}
          </div>
        </div>
      </div>
      <div className="w-full max-w-[34rem] px-6 pt-8">
        <h1 className="tpl-heading tpl-rise max-w-[74%] text-[2.7rem] font-semibold leading-[1.02] tracking-[-0.025em]" style={d(160)}>
          <span className="block">
            <F f="groom.name">{g}</F>
          </span>
          &amp; <F f="bride.name">{b}</F>
        </h1>
        <div className="tpl-rise mt-5 text-[17px] leading-relaxed" style={d(280)}>
          <p>
            <F f="headline">{data.headline}</F>
          </p>
          <p className="font-semibold">{date ? `${date.time}, ${date.weekday} ${date.day}.${date.month}.${date.year}` : "Ngày cưới sẽ báo sau"}</p>
          {lunar && <p>{lunar}</p>}
          {ev?.venue && <p>{ev.venue}</p>}
          {guestName && <p className="mt-3">Mời {guestName} đến chung vui.</p>}
        </div>
      </div>
    </header>
  );
}

export function PieceGate({ data, opening, onOpen }: GateProps) {
  const [placed, setPlaced] = useState(false);
  const [pos, setPos] = useState({ x: 0, y: 0 });
  const [dragging, setDragging] = useState(false);
  const start = useRef<{ x: number; y: number; k: number } | null>(null);
  const svg = useRef<SVGSVGElement>(null);
  const clip = useId();
  const src = coverOf(data);
  const [r, c] = GAP;
  const HOME = { x: 0, y: 228 }; // chỗ mảnh nằm chờ, tính từ vị trí đúng
  const place = () => {
    if (placed || opening) return;
    setPlaced(true);
    setPos({ x: 0, y: 0 });
    setTimeout(onOpen, 650);
  };
  const at = placed ? { x: 0, y: 0 } : { x: HOME.x + pos.x, y: HOME.y + pos.y };
  return (
    <div className="flex h-full flex-col items-center justify-center bg-[var(--hero-bg)] px-6 text-center text-[var(--hero-text)]">
      <svg ref={svg} viewBox="0 0 300 560" className="h-[min(72svh,34rem)] max-w-full overflow-visible">
        <defs>
          <clipPath id={clip}>
            <path d={piecePath(r, c)} />
          </clipPath>
        </defs>
        <rect width="300" height="400" fill="#8fa3b5" />
        {src && <image href={src} width="300" height="400" preserveAspectRatio="xMidYMid slice" />}
        <Seams skip />
        <path d={piecePath(r, c)} fill="#dfe6ec" className="transition-opacity duration-300" opacity={placed ? 0 : 1} />
        <g
          role="button"
          tabIndex={0}
          aria-label="Đặt mảnh ghép cuối vào ảnh để mở thiệp"
          onClick={place}
          onKeyDown={(e) => (e.key === "Enter" || e.key === " ") && place()}
          onPointerDown={(e) => {
            if (placed) return;
            const box = svg.current!.getBoundingClientRect();
            start.current = { x: e.clientX, y: e.clientY, k: 560 / box.height };
            setDragging(true);
            e.currentTarget.setPointerCapture(e.pointerId);
          }}
          onPointerMove={(e) => {
            const s = start.current;
            if (s) setPos({ x: (e.clientX - s.x) * s.k, y: (e.clientY - s.y) * s.k });
          }}
          onPointerUp={() => {
            start.current = null;
            setDragging(false);
            // Thả gần chỗ trống thì hút vào; chạm (không kéo) thì onClick lo
            if (Math.hypot(HOME.x + pos.x, HOME.y + pos.y) < 70) place();
            else setPos({ x: 0, y: 0 });
          }}
          onPointerCancel={() => {
            start.current = null;
            setDragging(false);
            setPos({ x: 0, y: 0 });
          }}
          className="cursor-grab touch-none [filter:drop-shadow(0_8px_10px_rgba(20,34,48,.45))] focus-visible:outline-4 focus-visible:outline-[#1f4e79]"
          style={{ transform: `translate(${at.x}px, ${at.y}px) rotate(${placed ? 0 : -8}deg)`, transformOrigin: `${(c + 0.5) * S}px ${(r + 0.5) * S}px`, transition: dragging ? "none" : "transform .5s cubic-bezier(.3,1.3,.5,1)" }}
        >
          <g clipPath={`url(#${clip})`}>
            <rect x="60" y="160" width="180" height="180" fill="#8fa3b5" />
            {src && <image href={src} width="300" height="400" preserveAspectRatio="xMidYMid slice" />}
          </g>
          <path d={piecePath(r, c)} fill="none" stroke={placed ? "rgba(16,26,38,.5)" : "#fff"} strokeWidth={placed ? 0.8 : 1.6} />
        </g>
      </svg>
      <p className="mt-4 text-[17px]" aria-live="polite">
        {placed ? "Vừa khít" : "Chạm hoặc kéo mảnh cuối vào chỗ trống"}
      </p>
    </div>
  );
}

/* =====================================================================
 * Phòng Tranh: tường trắng, khung đen mảnh, biển chú thích
 * ===================================================================== */

function Framed({ children, className = "" }: { children: ReactNode; className?: string }) {
  return (
    <span className={`block border-[7px] border-[#191b1c] bg-[#fdfdfc] p-[7%] shadow-[0_18px_22px_-12px_rgba(25,30,34,.5)] ${className}`}>
      <span className="block outline outline-1 outline-black/15">{children}</span>
    </span>
  );
}

export function MuseumHero({ data, guestName }: SigProps) {
  const date = formatDate(data.weddingDate);
  const [g, b] = names(data);
  const ev = mainEvent(data);
  const lunar = lunarOf(data);
  return (
    <header className={`relative flex ${H} flex-col bg-[var(--hero-bg)] text-[var(--hero-text)]`}>
      <div className="mx-auto w-full max-w-[29rem] flex-1 px-7 pb-14 pt-14">
        <div className="tpl-rise">
          <Framed>
            <Img src={data.coverPhoto} alt="Ảnh cưới của cô dâu và chú rể" eager fk="cover" position={data.photoPos.cover} className="aspect-[4/5] w-full" />
          </Framed>
        </div>
        {/* Biển chú thích đặt lệch phải, thấp hơn tranh, như trong bảo tàng */}
        <div className="tpl-rise ml-auto mt-9 w-[82%] bg-white px-5 py-5 shadow-[0_2px_3px_rgba(25,30,34,.22)]" style={d(220)}>
          <h1 className="tpl-heading text-[2rem] font-semibold leading-[1.08] tracking-[-0.015em]">
            <span className="block">
              <F f="groom.name">{g}</F> &amp;
            </span>
            <F f="bride.name">{b}</F>
          </h1>
          <p className="mt-1 text-base italic">
            <F f="headline">{data.headline}</F>
            {date ? `, ${date.year}` : ""}
          </p>
          <div className="mt-4 text-base leading-relaxed">
            <p className="tabular-nums">{date ? `${date.time}, ${date.weekday} ${date.day}.${date.month}.${date.year}` : "Ngày cưới sẽ báo sau"}</p>
            {lunar && <p>{lunar}</p>}
            {ev?.venue && <p>{ev.venue}</p>}
          </div>
          {guestName && <p className="mt-4 text-base">Kính mời {guestName}</p>}
        </div>
      </div>
      <div className="h-16 border-t-[6px] border-white bg-[#b9bdbd]" aria-hidden />
    </header>
  );
}

export function LampGate({ data, opening, onOpen }: GateProps) {
  const [pressed, setPressed] = useState(false);
  const [g, b] = names(data);
  const src = coverOf(data);
  const on = pressed || opening;
  const go = () => {
    if (on) return;
    setPressed(true);
    setTimeout(onOpen, 500);
  };
  return (
    <button type="button" onClick={go} aria-label="Bật đèn để xem thiệp" className="relative flex h-full w-full cursor-pointer flex-col items-center justify-center overflow-hidden bg-[var(--hero-bg)] px-7 text-center focus-visible:outline-none">
      <span className="block w-full max-w-[17rem]">
        <Framed>
          {src ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={src} alt="" className="aspect-[4/5] w-full object-cover" />
          ) : (
            <span className="block aspect-[4/5] w-full bg-zinc-400" />
          )}
        </Framed>
      </span>
      {/* Phòng chưa bật đèn: lớp tối phủ lên cả tường lẫn tranh */}
      <span className="absolute inset-0 bg-[#0f1315] transition-opacity duration-500" style={{ opacity: on ? 0 : 0.9 }} aria-hidden />
      <span className={`relative mt-10 block transition-colors duration-500 ${on ? "text-[var(--hero-text)]" : "text-white"}`}>
        <span className="tpl-heading block text-[1.9rem] leading-tight">
          {g} &amp; {b}
        </span>
        {/* Công tắc tường */}
        <span className="mx-auto mt-7 grid h-[72px] w-12 place-items-center rounded-[5px] bg-[#f4f4f1] shadow-[0_1px_2px_rgba(0,0,0,.5)]" aria-hidden>
          <span className={`block h-11 w-6 rounded-[3px] border border-black/20 ${on ? "bg-[linear-gradient(#fff_50%,#d5d6d3_50%)]" : "bg-[linear-gradient(#d5d6d3_50%,#fff_50%)]"}`} />
        </span>
        <span className="mt-4 block text-[17px]">{on ? "Mời vào xem" : "Chạm để bật đèn"}</span>
      </span>
    </button>
  );
}

/* =====================================================================
 * Cảnh Một: áp phích phim, phần chữ là bảng ghi công thật
 * ===================================================================== */

const STRIPES: CSSProperties = { backgroundImage: "repeating-linear-gradient(118deg, #f1f1ee 0 30px, #17191c 30px 60px)" };

/** Hai thanh của clapper; up = thanh trên đang mở. */
function ClapSticks({ up }: { up: boolean }) {
  return (
    <div aria-hidden>
      <div className="h-7 origin-bottom-left transition-transform duration-150 ease-in" style={{ ...STRIPES, transform: up ? "rotate(-17deg)" : "none" }} />
      <div className="h-7 -scale-x-100 border-t border-[#17191c]" style={STRIPES} />
    </div>
  );
}

function Credit({ k, v }: { k: string; v: string[] }) {
  if (!v.length) return null;
  return (
    <div className="contents">
      <dt className="text-right font-light text-white/80">{k}</dt>
      <dd className="font-medium">
        {v.map((x) => (
          <span key={x} className="block">
            {x}
          </span>
        ))}
      </dd>
    </div>
  );
}

export function SlateHero({ data, guestName }: SigProps) {
  const date = formatDate(data.weddingDate);
  const [g, b] = names(data);
  const ev = mainEvent(data);
  const lunar = lunarOf(data);
  return (
    <header className={`relative flex ${H} flex-col bg-[var(--hero-bg)] text-[var(--hero-text)]`}>
      <div className="relative w-full">
        <Img src={data.coverPhoto} alt="Ảnh cưới của cô dâu và chú rể" eager fk="cover" position={data.photoPos.cover} className="h-[74svh] min-h-[28rem] w-full" />
        <span className="pointer-events-none absolute inset-x-0 bottom-0 h-3/5 bg-gradient-to-t from-[var(--hero-bg)] to-transparent" aria-hidden />
      </div>
      <div className="relative z-10 mx-auto -mt-52 w-full max-w-[34rem] px-5 pb-12 text-center">
        <p className="tpl-rise text-[17px]">
          <F f="headline">{data.headline}</F>
        </p>
        <h1 className="tpl-heading tpl-rise mt-1 text-[4.1rem] font-bold uppercase leading-[1.12] tracking-[-0.02em]" style={d(140)}>
          <span className="block">
            <F f="groom.name">{g}</F>
          </span>
          <F f="bride.name">{b}</F>
        </h1>
        <p className="tpl-heading tpl-rise mt-3 text-[1.55rem] font-medium tabular-nums text-[#f0b36a]" style={d(240)}>
          {date ? `${date.day}.${date.month}.${date.year}` : "Ngày cưới sẽ báo sau"}
        </p>
        <dl className="tpl-heading tpl-rise mx-auto mt-6 grid w-fit grid-cols-[auto_auto] gap-x-4 gap-y-1.5 text-left text-base leading-snug" style={d(340)}>
          <Credit k="Nhà trai" v={parentsOf(data.groom)} />
          <Credit k="Nhà gái" v={parentsOf(data.bride)} />
          <Credit k="Giờ" v={date ? [`${date.time}, ${date.weekday}`] : []} />
          <Credit k="Âm lịch" v={lunar ? [lunar] : []} />
          <Credit k="Địa điểm" v={ev?.venue ? [ev.venue] : []} />
          <Credit k="Khách mời" v={guestName ? [guestName] : []} />
        </dl>
      </div>
    </header>
  );
}

export function ClapGate({ data, opening, onOpen }: GateProps) {
  const [hit, setHit] = useState(false);
  const [g, b] = names(data);
  const date = formatDate(data.weddingDate);
  const src = coverOf(data);
  const go = () => {
    if (hit || opening) return;
    setHit(true);
    setTimeout(onOpen, 260);
  };
  // Đập xong, hai nửa màn đen kéo ra như mở khung hình
  const half = "absolute inset-x-0 h-[calc(50%+1px)] bg-[#0c0e11] transition-transform delay-200 duration-700 ease-[cubic-bezier(.7,0,.2,1)]";
  return (
    <button type="button" onClick={go} aria-label="Đập bảng quay phim để mở thiệp" className="relative flex h-full w-full cursor-pointer flex-col items-center justify-center overflow-hidden bg-[#0c0e11] px-6 text-left text-white focus-visible:outline-none">
      {src && (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={src} alt="" className="absolute inset-0 h-full w-full object-cover" />
      )}
      <span className={`${half} top-0`} style={{ transform: opening ? "translateY(-100%)" : undefined }} aria-hidden />
      <span className={`${half} bottom-0`} style={{ transform: opening ? "translateY(100%)" : undefined }} aria-hidden />
      <span className={`relative block w-full max-w-[21rem] transition duration-300 ${opening ? "opacity-0" : ""}`}>
        <ClapSticks up={!hit} />
        <span className="block bg-[#23272c] px-4 pb-4 pt-5">
          <span className="tpl-heading block text-[2.6rem] font-bold uppercase leading-[1.14] tracking-[-0.015em]">
            {g}
            <span className="block">{b}</span>
          </span>
          <span className="tpl-heading mt-4 flex justify-between border-t border-white/40 pt-3 text-lg tabular-nums">
            <span>Cảnh 1</span>
            <span>{date ? `${date.day}.${date.month}.${date.year}` : ""}</span>
          </span>
        </span>
      </span>
      <span className={`relative mt-9 text-[17px] transition-opacity ${hit ? "opacity-0" : ""}`}>Chạm để bấm máy</span>
    </button>
  );
}
