"use client";

/**
 * Signature Series, 6 mẫu tiếp theo. Mỗi mẫu một đồ vật, một bố cục, một cách mở:
 *  - bloc    (Lịch Bloc):            xé từng tờ lịch tới ngày cưới
 *  - chat    (Cuộc Gọi Hạnh Phúc):   nghe cuộc gọi mời cưới, thiệp là đoạn tin nhắn
 *  - lantern (Phố Đèn Lồng):         thắp từng chiếc đèn lồng
 *  - puzzle  (Mảnh Ghép Cuối):       đặt mảnh ghép còn thiếu vào ảnh cưới
 *  - museum  (Phòng Tranh):          kéo dây bật đèn rọi tranh
 *  - slate   (Cảnh Một):             đập clapper mở màn
 * Mọi màn mở đều chạm / bấm phím được, thao tác kéo chỉ là cách làm thêm.
 */
import { useEffect, useId, useRef, useState, type CSSProperties, type ReactNode } from "react";
import type { InvitationData } from "@/lib/invitation";
import { Icon } from "./icons";
import { useMode } from "./motion";
import { F, formatDate, Img } from "./parts";
import { Cue, d, H, lunarOf, mainEvent, names, placeOf, type SigProps } from "./signatureShared";

type GateProps = { data: InvitationData; guestName?: string; opening: boolean; onOpen: () => void };

const coverOf = (data: InvitationData) => data.coverPhoto || data.gallery[0] || "";
const FOCUS = "focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[var(--primary)]/50";
const goTo = (id: string) => document.getElementById(id)?.scrollIntoView({ behavior: "smooth" });

/* =====================================================================
 * Lịch Bloc
 * ===================================================================== */

/** Một tờ lịch bloc: tháng năm, số ngày lớn, thứ, dòng dưới. Chủ nhật in đỏ như lịch thật. */
function BlocPage({ date, children, big = "8.5rem" }: { date: Date; children?: ReactNode; big?: string }) {
  const f = formatDate(`${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}T12:00`)!;
  const ink = date.getDay() === 0 ? "#b8182b" : "#1f5a3c";
  return (
    <div className="flex h-full flex-col items-center bg-[#fffdf7] px-5 pb-5 pt-4 text-center text-[#2a211b]">
      <div className="flex w-full items-baseline justify-between border-b border-[#2a211b]/25 pb-2 text-[13px] font-semibold uppercase tracking-[0.08em]">
        <span>Tháng {date.getMonth() + 1}</span>
        <span>{date.getFullYear()}</span>
      </div>
      <p className="tpl-heading mt-3 leading-[0.92] tabular-nums" style={{ color: ink, fontSize: big }}>
        {date.getDate()}
      </p>
      <p className="mt-2 text-lg font-bold uppercase tracking-[0.12em]" style={{ color: ink }}>
        {f.weekday}
      </p>
      {children}
    </div>
  );
}

/** Đai kim loại và lỗ treo của cuốn lịch. */
function BlocClip() {
  return (
    <div className="relative z-10 flex h-9 items-center justify-center gap-24 rounded-t-md bg-gradient-to-b from-[#d2293c] to-[#9d1222] shadow-[inset_0_-3px_0_rgba(0,0,0,.2)]" aria-hidden>
      <span className="h-3 w-3 rounded-full bg-black/45" />
      <span className="h-3 w-3 rounded-full bg-black/45" />
    </div>
  );
}

const WALL: CSSProperties = { backgroundImage: "radial-gradient(110% 70% at 50% 15%, rgba(255,255,255,.16), transparent 65%)" };

export function BlocHero({ data, guestName }: SigProps) {
  const date = formatDate(data.weddingDate);
  const [g, b] = names(data);
  const ev = mainEvent(data);
  const lunar = lunarOf(data);
  return (
    <header className={`relative flex ${H} flex-col items-center justify-center overflow-hidden bg-[var(--hero-bg)] px-5 py-14 text-[var(--hero-text)]`} style={WALL}>
      <span className="absolute left-1/2 top-0 h-14 w-px bg-white/40" aria-hidden />
      <article className="tpl-rise relative w-full max-w-[21rem] shadow-[0_34px_60px_-26px_rgba(0,0,0,.6)]">
        {/* Tấm bìa treo: ảnh cưới phía trên, cuốn lịch phía dưới như lịch bloc đại */}
        <div className="overflow-hidden rounded-t-lg bg-[#8f1020]">
          <Img src={data.coverPhoto} alt="Ảnh cưới của cô dâu và chú rể" eager fk="cover" position={data.photoPos.cover} className="aspect-[4/3] w-full" />
          <h1 className="tpl-heading px-4 py-4 text-center text-[1.75rem] leading-tight text-[#ffe9b8]">
            <F f="groom.name">{g}</F> &amp; <F f="bride.name">{b}</F>
          </h1>
        </div>
        <BlocClip />
        {date ? (
          <BlocPage date={date.date}>
            <div className="mt-4 grid w-full grid-cols-2 border-y border-[#2a211b]/25 text-sm">
              <div className="border-r border-[#2a211b]/25 px-2 py-3">
                <p className="text-xs text-[#6d6054]">Giờ lành</p>
                <p className="text-base font-bold">{date.time}</p>
              </div>
              <div className="px-2 py-3">
                <p className="text-xs text-[#6d6054]">Việc nên làm</p>
                <p className="text-base font-bold">Cưới</p>
              </div>
            </div>
            {lunar && <p className="mt-3 text-[15px] font-semibold leading-snug">{lunar}</p>}
            {ev?.venue && <p className="mt-1 text-sm text-[#6d6054]">{ev.venue}</p>}
          </BlocPage>
        ) : (
          <div className="bg-[#fffdf7] px-5 py-12 text-center text-[#2a211b]">Ngày cưới sẽ được báo sau</div>
        )}
        {/* Mép các tờ còn lại */}
        <span className="block h-1 border-b border-[#2a211b]/20 bg-[#f4eddc]" aria-hidden />
        <span className="mx-0.5 block h-1 border-b border-[#2a211b]/20 bg-[#eae1cb]" aria-hidden />
      </article>
      <p className="tpl-rise mt-8 text-center text-sm" style={d(400)}>
        <F f="headline">{data.headline}</F>
      </p>
      {guestName && (
        <p className="tpl-rise mt-2 text-center" style={d(520)}>
          Kính mời <span className="font-bold">{guestName}</span>
        </p>
      )}
      <div className="mt-6">
        <Cue light />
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
    <div className="flex h-full flex-col items-center justify-center bg-[var(--hero-bg)] px-6 text-[var(--hero-text)]" style={WALL}>
      <p className="tpl-heading mb-6 text-center text-2xl">
        {g} &amp; {b}
      </p>
      <button type="button" onClick={tear} aria-label={left > 0 ? `Xé tờ lịch, còn ${left} ngày tới ngày cưới` : "Đã tới ngày cưới"} className={`relative w-full max-w-[17rem] cursor-pointer rounded-md ${FOCUS}`}>
        <BlocClip />
        <div className="relative h-[19rem] shadow-[0_30px_50px_-24px_rgba(0,0,0,.6)]">
          <div className="absolute inset-0">{target ? <BlocPage date={target}><p className="mt-4 rounded-full bg-[#b8182b] px-4 py-1.5 text-sm font-bold text-white">Ngày cưới</p></BlocPage> : <div className="h-full bg-[#fffdf7]" />}</div>
          {pages.map((p, i) => (
            <div
              key={i}
              className="absolute inset-0 origin-top-left border-t border-[#2a211b]/10 shadow-[0_2px_6px_rgba(0,0,0,.12)] transition-[transform,opacity] duration-[620ms] ease-[cubic-bezier(.4,0,.7,.4)]"
              style={{ zIndex: total - i, transform: i < torn ? `translate(${i % 2 ? "-" : ""}70%, 110%) rotate(${i % 2 ? -38 : 42}deg)` : undefined, opacity: i < torn ? 0 : 1 }}
            >
              <BlocPage date={p}>
                <p className="mt-4 text-sm text-[#6d6054]">Còn {total - i} ngày nữa</p>
              </BlocPage>
            </div>
          ))}
        </div>
      </button>
      <p className="mt-6 text-center text-sm" aria-live="polite">
        {left > 0 ? "Chạm để xé từng tờ lịch" : "Đến ngày vui rồi!"}
      </p>
    </div>
  );
}

/* =====================================================================
 * Cuộc Gọi Hạnh Phúc
 * ===================================================================== */

function Bubble({ children, me = false, delay = 0, wide = false }: { children: ReactNode; me?: boolean; delay?: number; wide?: boolean }) {
  return (
    <div className={`tpl-rise flex ${me ? "justify-end" : "justify-start"}`} style={d(delay)}>
      <div className={`${wide ? "w-[80%]" : "max-w-[82%]"} overflow-hidden text-[15px] leading-relaxed ${me ? "rounded-[20px] rounded-br-md bg-[var(--primary)] text-[var(--on-primary)]" : "rounded-[20px] rounded-bl-md bg-[var(--surface)] text-[var(--text)]"}`}>{children}</div>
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
      <div className="flex w-full max-w-[30rem] flex-1 flex-col px-4 pb-8 pt-20">
        <div className="tpl-rise flex flex-col items-center text-center">
          <Img src={data.coverPhoto} alt="" eager className="h-20 w-20 rounded-full" position={data.photoPos.cover} />
          <h1 className="tpl-heading mt-3 text-[1.9rem] font-bold leading-tight">
            <F f="groom.name">{g}</F> &amp; <F f="bride.name">{b}</F>
          </h1>
          <p className="text-sm text-[var(--muted)]">Đang rất hạnh phúc</p>
        </div>
        <div className="mt-7 space-y-2.5">
          <Bubble delay={200}>
            <p className="px-4 py-2.5">{guestName ? `${guestName} ơi!` : "Bạn ơi!"} Tụi mình cưới nhé</p>
          </Bubble>
          <Bubble delay={380} wide>
            <Img src={data.coverPhoto} alt="Ảnh cưới của cô dâu và chú rể" eager fk="cover" position={data.photoPos.cover} className="aspect-[4/5] w-full" />
          </Bubble>
          <Bubble delay={560} wide>
            <div className="p-4">
              <p className="text-sm text-[var(--muted)]">
                <F f="headline">{data.headline}</F>
              </p>
              {date ? (
                <>
                  <p className="tpl-heading mt-1 text-[1.7rem] font-bold leading-tight tabular-nums text-[var(--primary)]">
                    {date.day}.{date.month}.{date.year}
                  </p>
                  <p className="font-semibold">
                    {date.weekday}, {date.time}
                  </p>
                </>
              ) : (
                <p className="mt-1 font-semibold">Ngày cưới sẽ báo sau</p>
              )}
              {lunar && <p className="mt-1 text-sm text-[var(--muted)]">{lunar}</p>}
              {ev?.venue && <p className="mt-3 border-t border-[var(--accent)] pt-3">{ev.venue}</p>}
            </div>
          </Bubble>
          <Bubble delay={740}>
            <p className="px-4 py-2.5">
              <F f="invitationText">{data.invitationText}</F>
            </p>
          </Bubble>
          {/* Câu trả lời gợi ý: cuộn tới phần tương ứng của thiệp */}
          {!thumb && <div className="tpl-rise flex flex-wrap justify-end gap-2 pt-2" style={d(920)}>
            {data.sections.events && (
              <button type="button" onClick={() => goTo("su-kien")} className={`min-h-11 cursor-pointer rounded-full border-2 border-[var(--primary)] px-4 text-sm font-semibold text-[var(--primary)] ${FOCUS}`}>
                Gửi mình chỗ tổ chức
              </button>
            )}
            {data.sections.rsvp && (
              <button type="button" onClick={() => goTo("xac-nhan")} className={`min-h-11 cursor-pointer rounded-full bg-[var(--primary)] px-4 text-sm font-semibold text-[var(--on-primary)] ${FOCUS}`}>
                Mình sẽ đến!
              </button>
            )}
          </div>}
        </div>
      </div>
    </header>
  );
}

export function CallGate({ data, guestName, opening, onOpen }: GateProps) {
  const [g, b] = names(data);
  const src = coverOf(data);
  return (
    <div className="relative flex h-full flex-col items-center justify-between overflow-hidden bg-[#10201a] px-6 pb-24 pt-24 text-center text-white">
      {src && (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={src} alt="" className="absolute inset-0 h-full w-full scale-110 object-cover opacity-45 blur-xl" />
      )}
      <div className={`relative transition duration-500 ${opening ? "-translate-y-6 opacity-0" : ""}`}>
        <p className="text-base text-white/85">Cuộc gọi đến{guestName ? ` cho ${guestName}` : ""}</p>
        <p className="tpl-heading mt-2 text-[2.1rem] font-bold leading-tight">
          {g} &amp; {b}
        </p>
        <p className="mt-1 text-white/85">Có tin vui muốn báo với bạn</p>
      </div>
      <div className={`relative grid h-44 w-44 place-items-center transition duration-500 ${opening ? "scale-125 opacity-0" : ""}`}>
        <span className="tpl-sig-ring absolute inset-0 rounded-full bg-white/20" aria-hidden />
        <span className="tpl-sig-ring absolute inset-0 rounded-full bg-white/20 [animation-delay:.9s]" aria-hidden />
        {src ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={src} alt="" className="relative h-36 w-36 rounded-full border-4 border-white object-cover" />
        ) : (
          <span className="relative h-36 w-36 rounded-full border-4 border-white bg-white/20" />
        )}
      </div>
      <button type="button" onClick={onOpen} className="relative flex cursor-pointer flex-col items-center gap-3 rounded-3xl px-6 py-2 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-white/60">
        <span className={`grid h-20 w-20 place-items-center rounded-full bg-[#1f9d63] ${opening ? "" : "tpl-sig-shake"}`}>
          <Icon name="phone" size={32} />
        </span>
        <span className="text-base font-semibold">Nghe máy</span>
      </button>
    </div>
  );
}

/* =====================================================================
 * Phố Đèn Lồng
 * ===================================================================== */

/** Đèn lồng lụa: ba dáng (tròn, củ tỏi, trụ). lit = đang sáng. */
function Lantern({ shape, color, lit, className = "", style }: { shape: 0 | 1 | 2; color: string; lit: boolean; className?: string; style?: CSSProperties }) {
  const body = ["M50 22C84 22 94 46 94 68S84 114 50 114 6 90 6 68 16 22 50 22z", "M50 18C66 18 92 40 92 62C92 88 66 100 60 118H40C34 100 8 88 8 62C8 40 34 18 50 18z", "M26 20H74C82 44 82 92 74 116H26C18 92 18 44 26 20z"][shape];
  const id = useId();
  return (
    <svg viewBox="0 0 100 168" className={`overflow-visible ${className}`} style={style} aria-hidden>
      <defs>
        <radialGradient id={id} cx=".5" cy=".55" r=".62">
          <stop offset="0" stopColor="#fff3c4" />
          <stop offset=".45" stopColor={color} />
          <stop offset="1" stopColor={color} />
        </radialGradient>
      </defs>
      <circle cx="50" cy="68" r="88" fill={color} className="transition-opacity duration-700" opacity={lit ? 0.16 : 0} />
      <path d="M50 -60V14" stroke="#c79a55" strokeWidth="1.6" />
      <path d={body} fill={color} opacity=".32" />
      <path d={body} fill={`url(#${id})`} className="transition-opacity duration-700" opacity={lit ? 1 : 0} />
      <path d={body} fill="none" stroke="#2a1a16" strokeOpacity=".35" />
      <path d="M50 18V116M50 20C30 40 30 96 44 116M50 20C70 40 70 96 56 116" fill="none" stroke="#2a1a16" strokeOpacity=".28" strokeWidth="1.2" />
      <rect x="34" y="13" width="32" height="7" rx="2" fill="#8a5a2b" />
      <rect x="37" y="114" width="26" height="6" rx="2" fill="#8a5a2b" />
      <path d="M50 120v14M46 134h8l2 26M50 134v28M46 134l-2 26" stroke="#d9a441" strokeWidth="2" fill="none" strokeLinecap="round" />
    </svg>
  );
}

const LANTERNS: { shape: 0 | 1 | 2; color: string; x: string; y: string; w: string; s: number }[] = [
  { shape: 0, color: "#e2542f", x: "4%", y: "3%", w: "23%", s: 5.2 },
  { shape: 1, color: "#f0a52a", x: "31%", y: "-2%", w: "17%", s: 6.4 },
  { shape: 2, color: "#d23a6a", x: "55%", y: "4%", w: "15%", s: 5.8 },
  { shape: 0, color: "#f3c340", x: "76%", y: "0%", w: "21%", s: 6.9 },
];

const NIGHT: CSSProperties = { backgroundImage: "radial-gradient(90% 45% at 50% 38%, rgba(214,104,46,.32), transparent 70%), linear-gradient(180deg, #16142b, #2b1c33 62%, #1a1526)" };

export function LanternHero({ data, guestName }: SigProps) {
  const date = formatDate(data.weddingDate);
  const [g, b] = names(data);
  const ev = mainEvent(data);
  const lunar = lunarOf(data);
  return (
    <header className={`relative flex ${H} flex-col items-center justify-end overflow-hidden bg-[var(--hero-bg)] text-center text-[var(--hero-text)]`} style={NIGHT}>
      <div className="absolute inset-x-0 top-0 mx-auto h-64 max-w-[34rem]" aria-hidden>
        {LANTERNS.map((l, i) => (
          <Lantern key={i} shape={l.shape} color={l.color} lit className="tpl-sig-sway absolute" style={{ left: l.x, top: l.y, width: l.w, animationDuration: `${l.s}s` }} />
        ))}
      </div>
      <div className="relative z-10 flex w-full max-w-[30rem] flex-col items-center px-6 pt-60">
        <p className="tpl-rise text-base">
          <F f="headline">{data.headline}</F>
        </p>
        <h1 className="tpl-heading tpl-rise mt-3 text-[2.7rem] leading-[1.15]" style={d(160)}>
          <F f="groom.name">{g}</F>
          <span className="tpl-script block text-[0.75em] text-[#f3b95a]">&amp;</span>
          <F f="bride.name">{b}</F>
        </h1>
        {date && (
          <p className="tpl-rise mt-5 text-lg font-semibold tabular-nums" style={d(300)}>
            {date.weekday}, {date.day}.{date.month}.{date.year}
          </p>
        )}
        {lunar && (
          <p className="tpl-rise mt-1 text-[15px] opacity-85" style={d(360)}>
            {lunar}
          </p>
        )}
        {(date || ev?.venue) && (
          <p className="tpl-rise mt-1 text-[15px] opacity-85" style={d(420)}>
            {[date?.time, ev?.venue].filter(Boolean).join(", ")}
          </p>
        )}
        {guestName && (
          <p className="tpl-rise mt-5 text-base" style={d(500)}>
            Kính mời <span className="font-bold">{guestName}</span>
          </p>
        )}
      </div>
      {/* Bến sông: ảnh cưới trên bờ, bóng ảnh và ánh đèn dưới nước */}
      <div className="relative mt-8 w-full" style={{ background: "linear-gradient(180deg, transparent 58%, #0f0d1c 58%)" }}>
        <div className="tpl-rise relative mx-auto w-[min(78%,21rem)]" style={d(620)}>
          <Img src={data.coverPhoto} alt="Ảnh cưới của cô dâu và chú rể" eager fk="cover" position={data.photoPos.cover} className="aspect-[4/3] w-full rounded-t-[10rem]" />
          <div className="h-28 overflow-hidden opacity-35 [mask-image:linear-gradient(#000,transparent)]" aria-hidden>
            <div className="-scale-y-100">
              <Img src={data.coverPhoto} alt="" position={data.photoPos.cover} className="aspect-[4/3] w-full rounded-t-[10rem] blur-[3px]" />
            </div>
          </div>
        </div>
        {LANTERNS.map((l, i) => (
          <span key={i} className="tpl-sig-ripple absolute bottom-3 h-14 rounded-full blur-md" style={{ left: l.x, width: l.w, background: `linear-gradient(180deg, ${l.color}, transparent)`, animationDuration: `${l.s}s` }} aria-hidden />
        ))}
        <div className="relative pb-6">
          <Cue light />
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
    <div className="flex h-full flex-col items-center justify-center overflow-hidden bg-[#16142b] px-4 text-center text-[#fdeccb]">
      <div className="pointer-events-none absolute inset-0 transition-opacity duration-1000" style={{ ...NIGHT, opacity: count / 3 }} aria-hidden />
      <div className="relative flex w-full max-w-[25rem] items-start justify-center gap-1">
        {LANTERNS.slice(0, 3).map((l, i) => (
          <button
            key={i}
            type="button"
            aria-pressed={lit[i]}
            aria-label={`Thắp đèn thứ ${i + 1}`}
            onClick={() => setLit((x) => x.map((v, j) => (j === i ? true : v)))}
            className={`min-w-0 flex-1 cursor-pointer rounded-3xl px-2 pb-3 ${i === 1 ? "mt-14" : ""} ${FOCUS}`}
          >
            <Lantern shape={l.shape} color={l.color} lit={lit[i]} className="tpl-sig-sway w-full" style={{ animationDuration: `${l.s}s` }} />
          </button>
        ))}
      </div>
      <p className={`tpl-heading relative mt-10 text-[2rem] leading-tight transition-opacity duration-700 ${count === 3 ? "opacity-100" : "opacity-60"}`}>
        {g} &amp; {b}
      </p>
      <p className="relative mt-3 text-base" aria-live="polite">
        {opening || count === 3 ? "Phố đã lên đèn" : count ? `Còn ${3 - count} chiếc đèn nữa` : "Chạm vào từng chiếc đèn để thắp sáng"}
      </p>
      {count < 3 && (
        <button type="button" onClick={() => setLit([true, true, true])} className={`relative mt-4 min-h-11 cursor-pointer rounded-full border border-[#fdeccb]/50 px-5 text-sm font-semibold ${FOCUS}`}>
          Thắp hết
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
        <path key={`${r}${c}`} d={piecePath(r, c)} stroke="rgba(20,14,50,.42)" strokeWidth="1.2" />
      ))}
    </g>
  );
}

/** Mảnh ghép màu mang tên, núm của mảnh trái khớp vào lõm của mảnh phải. */
function NamePiece({ side, children }: { side: "l" | "r"; children: ReactNode }) {
  const knob = edge([100, 0], [100, 60], -1);
  const path = side === "l" ? `M0 0L100 0${knob}L0 60Z` : `M100 0L200 0L200 60L100 60${edge([100, 60], [100, 0], 1)}Z`;
  return (
    <>
      <path d={path} fill={side === "l" ? "#5b46c9" : "#ffffff"} stroke="#251f47" strokeWidth="1.4" strokeLinejoin="round" />
      <foreignObject x={side === "l" ? 4 : 118} y="0" width={side === "l" ? 92 : 78} height="60">
        <div className="flex h-full items-center justify-center text-center" style={{ color: side === "l" ? "#fff" : "#251f47" }}>
          {children}
        </div>
      </foreignObject>
    </>
  );
}

export function PuzzleHero({ data, guestName }: SigProps) {
  const date = formatDate(data.weddingDate);
  const [g, b] = names(data);
  const ev = mainEvent(data);
  const lunar = lunarOf(data);
  const fit = (n: string) => ({ fontSize: `${Math.min(12.5, 78 / Math.max(5, n.length) + 3)}px`, lineHeight: 1.15 });
  return (
    <header className={`relative flex ${H} flex-col items-center justify-center overflow-hidden bg-[var(--hero-bg)] px-5 py-14 text-[var(--hero-text)]`}>
      <div className="tpl-rise relative w-full max-w-[21rem] rotate-[-1.5deg] shadow-[0_26px_44px_-24px_rgba(37,31,71,.65)]">
        <Img src={data.coverPhoto} alt="Ảnh cưới của cô dâu và chú rể" eager fk="cover" position={data.photoPos.cover} className="aspect-[3/4] w-full rounded-md" />
        <svg viewBox="0 0 300 400" className="pointer-events-none absolute inset-0 h-full w-full" aria-hidden>
          <Seams />
        </svg>
      </div>
      <h1 className="tpl-rise relative -mt-10 w-full max-w-[25rem]" style={d(220)}>
        <span className="sr-only">
          {g} và {b}
        </span>
        <svg viewBox="-2 -2 204 64" className="w-full overflow-visible" aria-hidden>
          <NamePiece side="r">
            <span className="tpl-heading font-bold" style={fit(b)}>
              <F f="bride.name">{b}</F>
            </span>
          </NamePiece>
          <NamePiece side="l">
            <span className="tpl-heading font-bold" style={fit(g)}>
              <F f="groom.name">{g}</F>
            </span>
          </NamePiece>
        </svg>
      </h1>
      <div className="tpl-rise mt-6 text-center" style={d(380)}>
        <p className="text-base font-semibold">
          <F f="headline">{data.headline}</F>
        </p>
        {date && (
          <p className="tpl-heading mt-2 text-2xl font-bold tabular-nums">
            {date.day}.{date.month}.{date.year}
          </p>
        )}
        <p className="mt-1 font-semibold">{[date?.weekday, date?.time, ev?.venue].filter(Boolean).join(", ")}</p>
        {lunar && <p className="mt-0.5 text-[15px]">{lunar}</p>}
        {guestName && <p className="mt-4">Mời {guestName} đến xem bức tranh hoàn chỉnh</p>}
      </div>
      <div className="mt-6">
        <Cue />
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
        <rect width="300" height="400" fill="#8b7fd6" />
        {src && <image href={src} width="300" height="400" preserveAspectRatio="xMidYMid slice" />}
        <Seams skip />
        <path d={piecePath(r, c)} fill="#251f47" className="transition-opacity duration-300" opacity={placed ? 0 : 1} />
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
          className="cursor-grab touch-none [filter:drop-shadow(0_8px_10px_rgba(37,31,71,.45))] focus-visible:outline-4 focus-visible:outline-[#5b46c9]"
          style={{ transform: `translate(${at.x}px, ${at.y}px) rotate(${placed ? 0 : -8}deg)`, transformOrigin: `${(c + 0.5) * S}px ${(r + 0.5) * S}px`, transition: dragging ? "none" : "transform .5s cubic-bezier(.3,1.3,.5,1)" }}
        >
          <g clipPath={`url(#${clip})`}>
            <rect x="60" y="160" width="180" height="180" fill="#8b7fd6" />
            {src && <image href={src} width="300" height="400" preserveAspectRatio="xMidYMid slice" />}
          </g>
          <path d={piecePath(r, c)} fill="none" stroke={placed ? "rgba(20,14,50,.42)" : "#fff"} strokeWidth={placed ? 1.2 : 4} />
        </g>
      </svg>
      <p className="mt-4 text-base font-semibold" aria-live="polite">
        {placed ? "Vừa khít!" : "Chạm hoặc kéo mảnh cuối vào chỗ trống"}
      </p>
    </div>
  );
}

/* =====================================================================
 * Phòng Tranh
 * ===================================================================== */

const beam = (on: boolean): CSSProperties => ({
  background: "linear-gradient(180deg, rgba(255,240,200,.75), rgba(255,240,200,.08) 80%, transparent)",
  clipPath: "polygon(38% 0, 62% 0, 100% 100%, 0 100%)",
  opacity: on ? 1 : 0,
});

function Framed({ children, className = "" }: { children: ReactNode; className?: string }) {
  return (
    <div className={`bg-[linear-gradient(135deg,#d6b26a,#8f6a2c_45%,#e3c583_55%,#7d5b22)] p-2.5 shadow-[0_26px_40px_-18px_rgba(0,0,0,.7)] ${className}`}>
      <div className="bg-[#f7f4ea] p-4 shadow-[inset_0_2px_6px_rgba(0,0,0,.35)]">{children}</div>
    </div>
  );
}

export function MuseumHero({ data, guestName }: SigProps) {
  const date = formatDate(data.weddingDate);
  const [g, b] = names(data);
  const ev = mainEvent(data);
  const lunar = lunarOf(data);
  const from = [placeOf(data.groom.address), placeOf(data.bride.address)].filter((x, i, a) => x && a.indexOf(x) === i).join(" và ");
  return (
    <header className={`relative flex ${H} flex-col overflow-hidden bg-[var(--hero-bg)] text-[var(--hero-text)]`}>
      <div className="relative flex flex-1 flex-col items-center px-6 pb-12 pt-20">
        <span className="absolute left-1/2 top-0 h-[78%] w-[min(130%,40rem)] -translate-x-1/2" style={beam(true)} aria-hidden />
        <span className="absolute left-1/2 top-0 h-7 w-20 -translate-x-1/2 rounded-b-xl bg-[#1c2420]" aria-hidden />
        <div className="tpl-rise relative w-full max-w-[20rem]">
          <Framed>
            <Img src={data.coverPhoto} alt="Ảnh cưới của cô dâu và chú rể" eager fk="cover" position={data.photoPos.cover} className="aspect-[4/5] w-full" />
          </Framed>
        </div>
        {/* Biển chú thích tác phẩm: nằm lệch phải như trong bảo tàng */}
        <div className="tpl-rise relative mt-7 w-full max-w-[20rem]" style={d(260)}>
          <div className="bg-[#fbfaf6] p-5 text-[#1f2623] shadow-[0_10px_20px_-10px_rgba(0,0,0,.6)]">
            <h1 className="tpl-heading text-[1.9rem] font-semibold leading-[1.12]">
              <F f="groom.name">{g}</F> &amp; <F f="bride.name">{b}</F>
            </h1>
            <p className="mt-1 text-[15px] italic">
              <F f="headline">{data.headline}</F>
              {date ? `, ${date.year}` : ""}
            </p>
            <p className="mt-2 text-sm text-[#4f5853]">Tình yêu trên đời thực, kích thước trọn đời.{from ? ` Sưu tầm từ ${from}.` : ""}</p>
            <div className="mt-4 border-t border-[#1f2623]/20 pt-3 text-[15px] leading-relaxed">
              <p className="font-bold">Khai mạc</p>
              <p className="tabular-nums">{date ? `${date.weekday}, ${date.day}.${date.month}.${date.year}, ${date.time}` : "Sẽ công bố sau"}</p>
              {lunar && <p className="text-[#4f5853]">{lunar}</p>}
              {ev?.venue && <p>{ev.venue}</p>}
            </div>
          </div>
        </div>
      </div>
      {/* Sàn gỗ và dây chắn */}
      <div className="relative bg-[#6b4a31] px-6 pb-7 pt-9 text-center shadow-[inset_0_10px_0_#e8e3d4]">
        <svg viewBox="0 0 300 60" className="absolute -top-9 left-1/2 h-20 w-[min(100%,26rem)] -translate-x-1/2" aria-hidden>
          <path d="M40 14Q150 58 260 14" fill="none" stroke="#a3222f" strokeWidth="5" strokeLinecap="round" />
          {[40, 260].map((x) => (
            <g key={x} fill="#d6b26a">
              <circle cx={x} cy="9" r="5" />
              <rect x={x - 2} y="12" width="4" height="40" />
              <ellipse cx={x} cy="53" rx="13" ry="4" />
            </g>
          ))}
        </svg>
        <p className="tpl-rise relative mt-8 text-[15px] text-white" style={d(480)}>
          {guestName ? `Trân trọng kính mời ${guestName} đến thưởng lãm` : "Trân trọng kính mời quý khách đến thưởng lãm"}
        </p>
      </div>
    </header>
  );
}

export function LampGate({ data, opening, onOpen }: GateProps) {
  const [pull, setPull] = useState(false);
  const [g, b] = names(data);
  const src = coverOf(data);
  const on = pull || opening;
  const go = () => {
    if (on) return;
    setPull(true);
    setTimeout(onOpen, 500);
  };
  return (
    <button type="button" onClick={go} aria-label="Kéo dây bật đèn để xem thiệp" className="relative flex h-full w-full cursor-pointer flex-col items-center justify-center overflow-hidden bg-[#0d1210] px-6 text-center text-[#f3f1e9] focus-visible:outline-none">
      <span className="absolute inset-0 bg-[var(--hero-bg)] transition-opacity duration-500" style={{ opacity: on ? 1 : 0 }} aria-hidden />
      <span className="absolute left-1/2 top-0 h-[74%] w-[min(130%,40rem)] -translate-x-1/2 transition-opacity duration-300" style={beam(on)} aria-hidden />
      <span className="absolute left-1/2 top-0 h-7 w-20 -translate-x-1/2 rounded-b-xl bg-[#26302b]" aria-hidden />
      <span className="relative block w-full max-w-[15rem]">
        <span className="block transition-[filter] duration-500" style={{ filter: on ? "none" : "brightness(.13)" }}>
          <Framed>
            {src ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={src} alt="" className="aspect-[4/5] w-full object-cover" />
            ) : (
              <span className="block aspect-[4/5] w-full bg-zinc-400" />
            )}
          </Framed>
        </span>
      </span>
      {/* Dây đèn: rủ bên phải khung tranh, giật xuống khi kéo */}
      <span className="absolute right-[max(2rem,calc(50%-11rem))] top-0 flex h-[56%] flex-col items-center transition-transform duration-200 ease-out" style={{ transform: pull && !opening ? "translateY(26px)" : undefined }} aria-hidden>
        <span className="w-0.5 flex-1 bg-[#d6b26a]" />
        <span className={`h-9 w-5 rounded-b-full rounded-t-md bg-[#e3c583] ${on ? "" : "tpl-sig-nudge"}`} />
      </span>
      <span className="tpl-heading relative mt-8 block text-2xl">
        {g} &amp; {b}
      </span>
      <span className="relative mt-2 block text-base text-white/85">{on ? "Mời vào xem" : "Chạm để kéo dây bật đèn"}</span>
    </button>
  );
}

/* =====================================================================
 * Cảnh Một
 * ===================================================================== */

const STRIPES: CSSProperties = { backgroundImage: "repeating-linear-gradient(115deg, #f4f3ee 0 26px, #1a1b1d 26px 52px)" };

/** Hai thanh gỗ của clapper; up = thanh trên đang mở. */
function ClapSticks({ up }: { up: boolean }) {
  return (
    <div aria-hidden>
      <div className="h-8 origin-bottom-left rounded-sm border-2 border-[#f4f3ee]/90 transition-transform duration-150 ease-in" style={{ ...STRIPES, transform: up ? "rotate(-17deg)" : "none" }} />
      <div className="h-8 -scale-x-100 rounded-sm border-2 border-[#f4f3ee]/90" style={STRIPES} />
    </div>
  );
}

function SlateCell({ k, children, className = "" }: { k: string; children: ReactNode; className?: string }) {
  return (
    <div className={`border-[#f4f3ee]/35 px-3 py-2.5 ${className}`}>
      <p className="text-xs text-[#f4f3ee]/75">{k}</p>
      <div className="font-semibold leading-snug">{children}</div>
    </div>
  );
}

export function SlateHero({ data, guestName }: SigProps) {
  const date = formatDate(data.weddingDate);
  const [g, b] = names(data);
  const ev = mainEvent(data);
  const lunar = lunarOf(data);
  const strip = [data.coverPhoto, ...data.gallery].filter((x, i, a) => x && a.indexOf(x) === i).slice(1, 4);
  return (
    <header className={`relative flex ${H} flex-col items-center justify-center overflow-hidden bg-[var(--hero-bg)] px-4 py-14 text-[var(--hero-text)]`}>
      <article className="tpl-rise w-full max-w-[26rem]">
        <ClapSticks up={false} />
        <div className="mt-1 border-2 border-[#f4f3ee]/35 bg-[#232528]">
          <SlateCell k="Tên phim" className="border-b-2">
            <h1 className="tpl-heading text-[1.95rem] font-bold leading-[1.12] text-[#f2c230]">
              <F f="groom.name">{g}</F> &amp; <F f="bride.name">{b}</F>
            </h1>
          </SlateCell>
          <div className="grid grid-cols-3">
            <SlateCell k="Cảnh" className="border-b-2 border-r-2">
              <span className="tpl-heading text-3xl font-bold tabular-nums">01</span>
            </SlateCell>
            <SlateCell k="Đúp" className="border-b-2 border-r-2">
              <span className="tpl-heading text-3xl font-bold tabular-nums">1/1</span>
            </SlateCell>
            <SlateCell k="Giờ bấm máy" className="border-b-2">
              <span className="tpl-heading text-3xl font-bold tabular-nums">{date?.time ?? "--:--"}</span>
            </SlateCell>
          </div>
          <Img src={data.coverPhoto} alt="Ảnh cưới của cô dâu và chú rể" eager fk="cover" position={data.photoPos.cover} className="aspect-[1.85] w-full" />
          <div className="grid grid-cols-2 border-t-2 border-[#f4f3ee]/35">
            <SlateCell k="Ngày quay" className="border-r-2">
              {date ? (
                <>
                  {date.weekday}, <span className="tabular-nums">{date.day}.{date.month}.{date.year}</span>
                </>
              ) : (
                "Sắp công bố"
              )}
            </SlateCell>
            <SlateCell k="Phim trường">{ev?.venue || "Sẽ báo sau"}</SlateCell>
            {lunar && (
              <SlateCell k="Âm lịch" className="col-span-2 border-t-2">
                {lunar}
              </SlateCell>
            )}
            <SlateCell k="Đạo diễn" className="border-r-2 border-t-2">
              Hai gia đình
            </SlateCell>
            <SlateCell k="Khách mời đặc biệt" className="border-t-2">
              <span className="text-[#f2c230]">{guestName || "Chính là bạn"}</span>
            </SlateCell>
          </div>
        </div>
        {/* Storyboard: các cảnh kế tiếp */}
        {strip.length > 1 && (
          <div className="mt-3 grid grid-cols-3 gap-2">
            {strip.map((u, i) => (
              <figure key={u}>
                <Img src={u} alt={`Ảnh cưới ${i + 2}`} className="aspect-[4/3] w-full" />
                <figcaption className="mt-1 text-xs tabular-nums text-[#f4f3ee]/75">Cảnh {String(i + 2).padStart(2, "0")}</figcaption>
              </figure>
            ))}
          </div>
        )}
      </article>
      <p className="tpl-rise mt-6 text-center" style={d(420)}>
        <F f="headline">{data.headline}</F>
      </p>
      <div className="mt-5">
        <Cue light />
      </div>
    </header>
  );
}

export function ClapGate({ data, opening, onOpen }: GateProps) {
  const [hit, setHit] = useState(false);
  const [g, b] = names(data);
  const go = () => {
    if (hit || opening) return;
    setHit(true);
    setTimeout(onOpen, 260);
  };
  // Đập xong, màn đen kéo lên và xuống như mở khung hình
  const half = "absolute inset-x-0 h-[calc(50%+1px)] bg-[var(--hero-bg)] transition-transform delay-200 duration-700 ease-[cubic-bezier(.7,0,.2,1)]";
  return (
    <button type="button" onClick={go} aria-label="Đập clapper để mở thiệp" className="relative flex h-full w-full cursor-pointer flex-col items-center justify-center overflow-hidden bg-[#f2c230] px-6 text-left text-[#f4f3ee] focus-visible:outline-none">
      <span className={`${half} top-0`} style={{ transform: opening ? "translateY(-100%)" : undefined }} aria-hidden />
      <span className={`${half} bottom-0`} style={{ transform: opening ? "translateY(100%)" : undefined }} aria-hidden />
      <span className={`relative block w-full max-w-[20rem] transition duration-300 ${opening ? "scale-110 opacity-0" : ""}`}>
        <ClapSticks up={!hit} />
        <span className="mt-1 block border-2 border-[#f4f3ee]/35 bg-[#232528] p-4">
          <span className="block text-sm text-[#f4f3ee]/75">Phim cưới</span>
          <span className="tpl-heading mt-1 block text-[1.7rem] font-bold leading-tight text-[#f2c230]">
            {g} &amp; {b}
          </span>
          <span className="mt-4 flex justify-between border-t-2 border-[#f4f3ee]/35 pt-3 font-semibold tabular-nums">
            <span>Cảnh 01</span>
            <span>Đúp 1/1</span>
          </span>
        </span>
      </span>
      <span className={`relative mt-8 text-lg font-semibold transition-opacity ${hit ? "opacity-0" : ""}`}>Chạm để hô “Diễn!”</span>
    </button>
  );
}
