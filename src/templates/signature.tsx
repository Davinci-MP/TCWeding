"use client";

/**
 * Signature Series: 10 mẫu thiệp phá cách, mỗi mẫu một phần đầu thiệp và một kiểu mở thiệp riêng.
 * File này: 4 mẫu đầu và khung màn mở chung (SignatureGate). 6 mẫu còn lại ở signature2.tsx.
 *  - pass    (Chuyến Bay Chung Đôi): thẻ lên tàu, mở bằng cách xé cuống vé
 *  - reveal  (Dấu Sáp Hẹn Ước):      bẻ dấu sáp, cào lớp nhũ để lộ ngày cưới
 *  - gazette (Báo Tin Vui):          trang nhất báo giấy, mở tờ báo gấp đôi
 *  - desk    (Bàn Polaroid):          ảnh polaroid cỡ lớn, chạm để "rửa" ảnh
 *
 * Dùng chung dữ liệu thiệp (InvitationData) với mọi mẫu khác: tên, gia đình, sự kiện, âm lịch, ảnh.
 * Máy yếu / bật giảm chuyển động / tiết kiệm dữ liệu: màn mở thu gọn thành thẻ tên + nút "Mở thiệp".
 */
import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";
import type { InvitationData } from "@/lib/invitation";
import { isImmersive, useMode } from "./motion";
import { F, formatDate, Img } from "./parts";
import { BlocGate, CallGate, ClapGate, LampGate, LightsGate, PieceGate } from "./signature2";
import { d, H, lunarOf, mainEvent, names, parentsOf, type SigProps as Props } from "./signatureShared";

export type GateKind = "ticket" | "wax" | "press" | "develop" | "tear" | "call" | "lights" | "piece" | "lamp" | "clap";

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
 * 1. Chuyến Bay Chung Đôi: thẻ lên tàu đặt đè lên chân ảnh cưới
 * ===================================================================== */

/** Hai lỗ bấm ở đường xé, khoét thật bằng mask để lộ nền phía sau: nửa tròn trên thân vé, nửa tròn trên cuống. */
const punch = (y: "0" | "100%"): CSSProperties => {
  const hole = (x: string) => `radial-gradient(circle 9px at ${x} ${y}, transparent 98%, #000)`;
  const img = `${hole("0")}, ${hole("100%")}`;
  return { WebkitMaskImage: img, WebkitMaskSize: "51% 100%", WebkitMaskPosition: "left, right", WebkitMaskRepeat: "no-repeat", maskImage: img, maskSize: "51% 100%", maskPosition: "left, right", maskRepeat: "no-repeat" };
};
const PASS_EDGE = punch("0");
const PASS_BODY = punch("100%");

function PassField({ k, children, className = "" }: { k: string; children: ReactNode; className?: string }) {
  return (
    <div className={className}>
      <dt className="text-[13px] text-[var(--muted)]">{k}</dt>
      <dd className="text-[17px] font-semibold leading-snug">{children}</dd>
    </div>
  );
}

export function PassHero({ data, guestName }: Props) {
  const date = formatDate(data.weddingDate);
  const [g, b] = names(data);
  const ev = mainEvent(data);
  const lunar = lunarOf(data);
  return (
    <header className={`relative flex ${H} flex-col bg-[var(--hero-bg)] text-[var(--text)]`}>
      <Img src={data.coverPhoto} alt="Ảnh cưới của cô dâu và chú rể" eager fk="cover" position={data.photoPos.cover} className="h-[56svh] min-h-[22rem] w-full" />
      <article className="tpl-rise relative z-10 mx-auto -mt-20 mb-10 w-[calc(100%-2rem)] max-w-[27rem]" style={d(150)} aria-label="Thẻ lên tàu của khách mời">
        <div className="rounded-t-[10px] bg-[var(--surface)] px-5 pb-6" style={PASS_BODY}>
          <div className="-mx-5 flex items-center justify-between rounded-t-[10px] bg-[var(--primary)] px-5 py-3 text-[15px] font-medium text-[var(--on-primary)]">
            <span>Thẻ lên tàu</span>
            <span>
              <F f="headline">{data.headline}</F>
            </span>
          </div>
          <h1 className="tpl-heading mt-5 font-semibold leading-[1.02] text-[var(--primary)]">
            <span className="block text-[13px] font-normal text-[var(--muted)] [font-family:var(--f-body)]">Từ</span>
            <span className="block text-[3.4rem]">
              <F f="groom.name">{g}</F>
            </span>
            <span className="mt-3 block text-[13px] font-normal text-[var(--muted)] [font-family:var(--f-body)]">Đến</span>
            <span className="block text-[3.4rem]">
              <F f="bride.name">{b}</F>
            </span>
          </h1>
          <dl className="mt-6 grid grid-cols-[1.5fr_1fr] gap-x-4 gap-y-4 border-t border-[var(--text)]/20 pt-4">
            <PassField k="Ngày">{date ? `${date.weekday}, ${date.day}.${date.month}.${date.year}` : "Sẽ báo sau"}</PassField>
            <PassField k="Giờ">{date?.time ?? "Sẽ báo sau"}</PassField>
            {ev?.venue && (
              <PassField k="Nơi đón khách" className="col-span-2">
                {ev.venue}
              </PassField>
            )}
            {lunar && (
              <PassField k="Âm lịch" className="col-span-2">
                {lunar}
              </PassField>
            )}
          </dl>
        </div>
        <div className="flex items-end justify-between gap-5 rounded-b-[10px] bg-[var(--surface)] px-5 pb-5 pt-5" style={PASS_EDGE}>
          <span className="absolute inset-x-4 border-t-2 border-dotted border-[var(--text)]/30" style={{ marginTop: "-1px", alignSelf: "flex-start", transform: "translateY(-1.25rem)" }} aria-hidden />
          <div className="min-w-0">
            <p className="text-[13px] text-[var(--muted)]">Khách mời</p>
            <p className="text-lg font-semibold leading-snug">{guestName || "Quý khách"}</p>
          </div>
          <Barcode seed={`${g}${b}`} className="h-12 w-28 shrink-0 text-[var(--text)]" />
        </div>
      </article>
    </header>
  );
}

/* =====================================================================
 * 2. Dấu Sáp Hẹn Ước: thiệp in chữ trang trọng, cào để lộ ngày cưới
 * ===================================================================== */

/** Lớp phủ phủ lên ngày cưới: cào bằng ngón tay / chuột, hoặc bấm "Hiện ngày". */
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
      // Lớp phủ in vân guilloche như thẻ cào thật: nền đỏ rượu, nét mảnh, không giả ánh kim
      ctx.fillStyle = "#7a1722";
      ctx.fillRect(0, 0, r.width, r.height);
      ctx.strokeStyle = "rgba(255,236,224,.2)";
      ctx.lineWidth = 0.7;
      for (let k = 0; k < 14; k++) {
        ctx.beginPath();
        for (let x = 0; x <= r.width; x += 3) ctx.lineTo(x, r.height / 2 + Math.sin(x / 19 + k * 0.45) * (r.height * 0.42) * Math.cos(x / 83 + k * 0.22));
        ctx.stroke();
      }
      ctx.font = "500 16px 'EB Garamond', serif";
      ctx.textAlign = "center";
      const w = ctx.measureText(label).width + 36;
      ctx.fillStyle = "#7a1722";
      ctx.fillRect(r.width / 2 - w / 2, r.height / 2 - 18, w, 36);
      ctx.fillStyle = "#fbeee6";
      ctx.fillText(label, r.width / 2, r.height / 2 + 5);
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
          <button type="button" onClick={() => setDone(true)} className="absolute -bottom-12 left-1/2 min-h-11 -translate-x-1/2 cursor-pointer px-4 text-[15px] text-[var(--primary)] underline underline-offset-4">
            Hiện ngày cưới
          </button>
        </>
      )}
    </div>
  );
}

const monoOf = (data: InvitationData) => {
  const first = (s: string) => (s.trim().split(/\s+/).pop() ?? s)[0] ?? "";
  const [g, b] = names(data);
  return [first(g), first(b)] as const;
};

/** Dấu sáp: mép chảy không đều, vành ép lõm, hai chữ cái dập nổi. */
function WaxSeal({ mono, className = "", style }: { mono: readonly [string, string]; className?: string; style?: CSSProperties }) {
  const letter: CSSProperties = { fontFamily: "'Cormorant Garamond', serif", fontSize: 37, fontWeight: 500 };
  return (
    <svg viewBox="0 0 120 120" className={className} style={{ filter: "drop-shadow(0 3px 4px rgba(50,8,12,.35))", ...style }} aria-hidden>
      <path d="M60 4c13-2 21 4 31 9 11 6 17 12 20 24 3 11 7 19 4 31-3 11-7 19-15 28-9 9-17 17-31 18-12 2-22 3-33-3C24 105 15 99 9 87 4 76 2 66 5 54c2-12 6-21 14-31C28 13 46 6 60 4z" fill="#7a1722" />
      <path d="M60 4c13-2 21 4 31 9 11 6 17 12 20 24 3 11 7 19 4 31" fill="none" stroke="#b34a52" strokeWidth="2.2" strokeLinecap="round" opacity=".7" />
      <circle cx="60" cy="59" r="41" fill="#6c121d" />
      <path d="M20 66A41 41 0 0 1 60 18a41 41 0 0 1 32 15" fill="none" stroke="#4b0a12" strokeWidth="2" />
      <path d="M100 53a41 41 0 0 1-72 33" fill="none" stroke="#a83f48" strokeWidth="1.6" opacity=".8" />
      {[
        ["#3f070e", -0.9],
        ["#b9606a", 0.9],
        ["#8a2430", 0],
      ].map(([c, o]) => (
        <g key={String(c)} fill={String(c)} transform={`translate(${o} ${o})`} textAnchor="middle">
          <text x="46" y="71" style={letter}>
            {mono[0]}
          </text>
          <text x="75" y="71" style={letter}>
            {mono[1]}
          </text>
        </g>
      ))}
    </svg>
  );
}

function Family({ k, people }: { k: string; people: string[] }) {
  return (
    <div>
      <p className="text-[15px] italic text-[var(--muted)]">{k}</p>
      {people.map((x) => (
        <p key={x} className="text-[17px] leading-snug">
          {x}
        </p>
      ))}
    </div>
  );
}

export function RevealHero({ data, guestName }: Props) {
  const date = formatDate(data.weddingDate);
  const [g, b] = names(data);
  const ev = mainEvent(data);
  const lunar = lunarOf(data);
  const [pg, pb] = [parentsOf(data.groom), parentsOf(data.bride)];
  return (
    <header className={`relative flex ${H} flex-col items-center bg-[var(--hero-bg)] pb-14 text-center text-[var(--hero-text)]`}>
      <div className="w-full px-6 pb-9 pt-16">
        <p className="tpl-rise text-[17px] italic">
          <F f="headline">{data.headline}</F>
        </p>
        <h1 className="tpl-heading tpl-rise mt-4 text-[3.9rem] font-normal leading-[0.98] tracking-[-0.01em] text-[var(--primary)]" style={d(120)}>
          <F f="groom.name">{g}</F>
          <span className="block text-[0.5em] italic leading-[1.3] text-[var(--hero-text)]">và</span>
          <F f="bride.name">{b}</F>
        </h1>
      </div>
      <Img src={data.coverPhoto} alt="Ảnh cưới của cô dâu và chú rể" eager fk="cover" position={data.photoPos.cover} className="aspect-[4/5] max-h-[44rem] w-full max-w-[34rem]" />
      <div className="tpl-rise relative z-10 -mt-20 w-[calc(100%-3rem)] max-w-[23rem] pb-14" style={d(260)}>
        <ScratchCard label="Cào nhẹ để xem ngày cưới">
          <div className="bg-[var(--surface)] px-5 py-7">
            <p className="text-[17px]">{date ? `${date.time}, ${date.weekday}` : "Ngày cưới"}</p>
            <p className="tpl-heading mt-1 text-[2.9rem] leading-none tabular-nums text-[var(--primary)]">{date ? `${date.day}.${date.month}.${date.year}` : "Sẽ báo sau"}</p>
            {lunar && <p className="mt-3 text-[15px] italic text-[var(--muted)]">{lunar}</p>}
          </div>
        </ScratchCard>
      </div>
      {(pg.length > 0 || pb.length > 0) && (
        <div className="mt-6 grid w-full max-w-[27rem] grid-cols-2 gap-4 px-6">
          <Family k="Nhà trai" people={pg} />
          <Family k="Nhà gái" people={pb} />
        </div>
      )}
      {ev?.venue && <p className="mt-6 px-8 text-[17px]">{ev.venue}</p>}
      {guestName && (
        <p className="mt-6 px-8 text-[17px]">
          Trân trọng kính mời <span className="tpl-heading block text-[1.7rem] leading-snug text-[var(--primary)]">{guestName}</span>
        </p>
      )}
    </header>
  );
}

/* =====================================================================
 * 3. Báo Tin Vui: trang nhất in hai màu trên giấy báo hồng
 * ===================================================================== */

/** Đầu báo: tên tờ báo, ngày ra báo. Dùng chung cho màn mở và trang nhất. */
function Masthead({ date, lunar }: { date: Dt; lunar?: string }) {
  return (
    <>
      <p className="tpl-heading text-center text-[clamp(3.1rem,16.5cqw,6.4rem)] font-semibold leading-[1.05] tracking-[-0.035em]">Báo Tin Vui</p>
      <div className="mt-1 flex justify-between gap-4 border-y border-current py-1.5 text-[13px] leading-snug">
        <span className="shrink-0">{date ? `${date.weekday}, ${date.day}.${date.month}.${date.year}` : "Ngày cưới sẽ báo sau"}</span>
        {lunar && <span className="text-right [text-wrap:balance]">{lunar}</span>}
      </div>
    </>
  );
}

export function GazetteHero({ data, guestName }: Props) {
  const date = formatDate(data.weddingDate);
  const [g, b] = names(data);
  const events = data.events.filter((e) => e.title || e.venue).slice(0, 3);
  const [pg, pb] = [parentsOf(data.groom), parentsOf(data.bride)];
  return (
    <header className={`relative flex ${H} flex-col items-center bg-[var(--hero-bg)] px-4 pb-14 pt-8 text-[var(--hero-text)] @container`}>
      <article className="w-full max-w-[44rem]">
        <Masthead date={date} lunar={lunarOf(data)} />
        <h1 className="tpl-heading tpl-rise mt-5 text-[clamp(2.5rem,12.4cqw,5rem)] font-semibold leading-[1.02] tracking-[-0.025em]" style={d(100)}>
          <F f="groom.name">{g}</F> cưới <F f="bride.name">{b}</F>
        </h1>
        <figure className="mt-5">
          {/* In một màu mực trên giấy hồng: ảnh đen trắng nhân với nền */}
          <Img src={data.coverPhoto} alt="Ảnh cưới của cô dâu và chú rể" eager fk="cover" position={data.photoPos.cover} className="aspect-[5/6] w-full mix-blend-multiply [filter:grayscale(1)_contrast(1.12)_brightness(1.06)] @xl:aspect-[3/2]" />
          <figcaption className="mt-2 text-[13px]">
            {g} và {b}. <F f="headline">{data.headline}</F>.
          </figcaption>
        </figure>
        <div className="mt-6 grid gap-x-7 gap-y-6 @xl:grid-cols-[1.4fr_1fr]">
          <div>
            <p className="text-[17px] leading-[1.6] first-letter:float-left first-letter:mr-2 first-letter:text-[3.7rem] first-letter:font-semibold first-letter:leading-[0.86] first-letter:text-[var(--primary)]">{data.invitationText}</p>
            {(pg.length > 0 || pb.length > 0) && (
              <div className="mt-5 grid grid-cols-2 gap-4 border-t border-current/40 pt-3 text-[15px] leading-snug">
                {[
                  ["Nhà trai", pg],
                  ["Nhà gái", pb],
                ].map(([k, list]) => (
                  <div key={k as string}>
                    <p className="font-semibold text-[var(--primary)]">{k}</p>
                    {(list as string[]).map((x) => (
                      <p key={x}>{x}</p>
                    ))}
                  </div>
                ))}
              </div>
            )}
          </div>
          {events.length > 0 && (
            <div className="border-t-[3px] border-current pt-3 @xl:border-l @xl:border-t-0 @xl:border-current/40 @xl:pl-6 @xl:pt-0">
              {events.map((e) => {
                const ed = formatDate(e.date);
                return (
                  <div key={e.id} className="border-b border-current/40 py-3 first:pt-0 last:border-0">
                    <p className="tpl-heading text-[1.45rem] font-semibold leading-tight">{e.title}</p>
                    <p className="mt-1 text-[15px] leading-snug">
                      {ed && (
                        <span className="font-semibold">
                          {ed.time}, {ed.day}.{ed.month}.{ed.year}
                          <br />
                        </span>
                      )}
                      {e.venue}
                    </p>
                  </div>
                );
              })}
            </div>
          )}
        </div>
        {guestName && <p className="mt-6 border-t border-current pt-3 text-[17px]">Kính mời {guestName} đến chung vui cùng hai gia đình.</p>}
      </article>
    </header>
  );
}

/* =====================================================================
 * 4. Bàn Polaroid: một tấm lớn, hai tấm lấp ló ngoài mép
 * ===================================================================== */

function Polaroid({ src, caption, className = "", style, fk, position, onClick }: { src: string; caption?: ReactNode; className?: string; style?: CSSProperties; fk?: string; position?: string; onClick?: () => void }) {
  return (
    <figure onClick={onClick} className={`bg-[#f7f7f4] p-[5.5%] pb-0 shadow-[-10px_16px_26px_-10px_rgba(24,38,48,.45)] ${className}`} style={style}>
      {src ? <Img src={src} alt="Ảnh cưới" fk={fk} position={position} eager className="aspect-[79/80] w-full" /> : <div className="aspect-[79/80] w-full bg-zinc-300" />}
      <figcaption className="flex h-[3.6em] items-center justify-center truncate px-2 text-center text-[1.45rem] leading-tight text-[#28323a]" style={{ fontFamily: "'Patrick Hand', var(--f-script)" }}>
        {caption}
      </figcaption>
    </figure>
  );
}

export function DeskHero({ data, guestName }: Props) {
  const thumb = useMode() === "thumb";
  const date = formatDate(data.weddingDate);
  const [g, b] = names(data);
  const ev = mainEvent(data);
  const lunar = lunarOf(data);
  const all = [data.coverPhoto, ...data.gallery].filter((x, i, a) => x && a.indexOf(x) === i);
  // Chạm vào tấm phía sau để đưa lên trên cùng
  const [top, setTop] = useState(0);
  const at = [
    { left: "9%", top: "13%", width: "80%", rotate: "-2.5deg" },
    { left: "50%", top: "-7%", width: "62%", rotate: "7deg" },
    { left: "-26%", top: "46%", width: "60%", rotate: "-11deg" },
  ];
  return (
    <header className={`relative flex ${H} flex-col overflow-hidden bg-[var(--hero-bg)] text-[var(--hero-text)]`}>
      <div className="relative mx-auto mt-10 aspect-[10/12.4] w-full max-w-[29rem]">
        {[2, 1, 0].map((i) =>
          all[i] || i === 0 ? (
            <Polaroid
              key={i}
              src={all[i] ?? ""}
              fk={i === 0 ? "cover" : undefined}
              position={i === 0 ? data.photoPos.cover : undefined}
              className={`absolute ${thumb ? "" : "cursor-pointer"}`}
              style={{ ...at[i], zIndex: top === i ? 5 : i === 0 ? 3 : 1 }}
              onClick={() => setTop(i)}
              caption={i === 0 ? date?.short.replace(/ /g, "") : ""}
            />
          ) : null,
        )}
      </div>
      <div className="relative z-10 mx-auto w-full max-w-[29rem] px-6 pb-12 pt-10">
        <h1 className="tpl-heading tpl-rise text-[3.1rem] font-semibold leading-[1.05] tracking-[-0.02em]" style={d(200)}>
          <span className="block">
            <F f="groom.name">{g}</F> &amp;
          </span>
          <F f="bride.name">{b}</F>
        </h1>
        <p className="tpl-rise mt-3 text-[17px]" style={d(280)}>
          <F f="headline">{data.headline}</F>
        </p>
        <div className="tpl-rise mt-5 border-t border-current/30 pt-4 text-[17px] leading-relaxed" style={d(340)}>
          <p className="font-semibold">{date ? `${date.time}, ${date.weekday} ${date.day}.${date.month}.${date.year}` : "Ngày cưới sẽ báo sau"}</p>
          {lunar && <p>{lunar}</p>}
          {ev?.venue && <p>{ev.venue}</p>}
          {guestName && <p className="mt-3">Mời {guestName} đến chung vui.</p>}
        </div>
      </div>
    </header>
  );
}

type Dt = ReturnType<typeof formatDate>;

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
  const fadeDelay = lite ? 0 : { ticket: 600, wax: 850, press: 800, develop: 1800, tear: 250, call: 350, lights: 900, piece: 900, lamp: 900, clap: 500 }[kind];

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
        <PressGate data={data} date={date} opening={opening} onOpen={() => open(1200)} />
      ) : kind === "tear" ? (
        <BlocGate data={data} opening={opening} onOpen={() => open(850)} />
      ) : kind === "call" ? (
        <CallGate data={data} guestName={guestName} opening={opening} onOpen={() => open(950)} />
      ) : kind === "lights" ? (
        <LightsGate data={data} opening={opening} onOpen={() => open(1500)} />
      ) : kind === "piece" ? (
        <PieceGate data={data} opening={opening} onOpen={() => open(1500)} />
      ) : kind === "lamp" ? (
        <LampGate data={data} opening={opening} onOpen={() => open(1500)} />
      ) : kind === "clap" ? (
        <ClapGate data={data} opening={opening} onOpen={() => open(1100)} />
      ) : (
        <DevelopGate data={data} g={g} b={b} opening={opening} onOpen={() => open(2400)} />
      )}
      {!lite && !opening && (
        <button type="button" onClick={() => open(300)} className={`absolute bottom-3 right-3 z-10 min-h-11 cursor-pointer px-4 text-sm font-medium underline underline-offset-4 ${["wax", "develop", "tear", "piece"].includes(kind) ? "text-[var(--hero-text)]" : "text-white"}`} style={{ marginBottom: "env(safe-area-inset-bottom)" }}>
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
      <p className="text-[15px]">Thiệp mời cưới</p>
      <p className="tpl-heading text-4xl leading-tight">
        {g}
        <span className="mx-2">&amp;</span>
        {b}
      </p>
      {date && <p className="tabular-nums">{date}</p>}
      {guestName && <p className="text-sm opacity-80">Kính mời {guestName}</p>}
      <button type="button" onClick={onOpen} className="mt-2 min-h-12 cursor-pointer rounded-full bg-[var(--primary)] px-7 font-semibold text-[var(--on-primary)]">
        Mở thiệp
      </button>
    </div>
  );
}

const HINT = "text-center text-[15px]";

/** Thẻ lên tàu: kéo (hoặc chạm) cuống vé để xé theo đường đục lỗ. */
function TicketGate({ g, b, date, guestName, opening, onOpen }: { g: string; b: string; date: Dt; guestName?: string; opening: boolean; onOpen: () => void }) {
  const [dx, setDx] = useState(0);
  const drag = useRef<{ x: number } | null>(null);
  const torn = opening;
  const tear = () => !torn && onOpen();
  return (
    <div className="flex h-full flex-col items-center justify-center bg-[var(--primary)] px-6">
      <div className={`w-full max-w-[21rem] transition duration-700 ease-[cubic-bezier(.6,0,.3,1)] ${torn ? "-translate-y-[8%]" : ""}`}>
        <div className="rounded-t-[10px] bg-[var(--surface)] px-5 pb-7 pt-5 text-[var(--text)]" style={PASS_BODY}>
          <p className="flex justify-between text-[15px]">
            <span>Thẻ lên tàu</span>
            <span className="tabular-nums">{date ? `${date.day}.${date.month}.${date.year}` : ""}</span>
          </p>
          <p className="tpl-heading mt-6 text-[3.2rem] font-semibold leading-[1.04] text-[var(--primary)]">
            {g}
            <span className="block">{b}</span>
          </p>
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
          className="relative block w-full origin-top-right cursor-grab touch-pan-y transition-transform duration-[650ms] ease-[cubic-bezier(.5,0,.3,1)] focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-white/60 active:cursor-grabbing"
          style={{ transform: torn ? "translate(120%, 40px) rotate(14deg)" : dx ? `translateX(${dx}px) rotate(${dx / 18}deg)` : undefined, transitionDuration: dx && !torn ? "0ms" : undefined }}
          aria-label="Xé cuống vé để mở thiệp"
        >
          <span className="absolute inset-x-4 top-0 border-t-2 border-dotted border-[var(--text)]/40" aria-hidden />
          <span className="flex items-end justify-between gap-4 rounded-b-[10px] bg-[var(--surface)] px-5 py-5 text-left text-[var(--text)]" style={PASS_EDGE}>
            <span className="min-w-0">
              <span className="block text-[13px] text-[var(--muted)]">Khách mời</span>
              <span className="block text-lg font-semibold leading-snug">{guestName || "Quý khách"}</span>
            </span>
            <Barcode seed={`${g}${b}`} className="h-11 w-24 shrink-0" />
          </span>
        </button>
      </div>
      <p className={`mt-8 text-[var(--on-primary)] transition-opacity ${HINT} ${torn ? "opacity-0" : ""}`}>Kéo cuống vé sang phải hoặc chạm để xé</p>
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
  const mono = monoOf(data);
  const size = "h-32 w-32";
  return (
    <div className="relative h-full bg-[#e9e6e1] [perspective:1600px]">
      {/* Hai cánh bên và cánh dưới: ba sắc giấy gần nhau, đủ để thấy nếp gấp */}
      <div className="absolute inset-0 bg-[#e2ded8]" style={{ clipPath: "polygon(0 0, 50% 50%, 0 100%, 100% 100%, 50% 50%, 100% 0)" }} aria-hidden />
      <div className="absolute inset-0 bg-[#efece8]" style={{ clipPath: "polygon(0 100%, 50% 47%, 100% 100%)" }} aria-hidden />
      <div className="absolute inset-x-0 top-0 h-[52%] origin-top transition-transform duration-[900ms] ease-[cubic-bezier(.6,0,.3,1)] [backface-visibility:hidden] [filter:drop-shadow(0_3px_5px_rgba(60,40,30,.22))]" style={{ transform: opening ? "rotateX(178deg)" : undefined }} aria-hidden>
        <div className="h-full w-full bg-[#f6f4f1]" style={{ clipPath: "polygon(0 0, 100% 0, 50% 100%)" }} />
      </div>
      <button type="button" onClick={press} aria-label="Bẻ dấu sáp để mở thiệp" className={`absolute left-1/2 top-[51%] z-10 ${size} -translate-x-1/2 -translate-y-1/2 cursor-pointer rounded-full transition-opacity duration-500 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[var(--primary)]/40 ${opening ? "opacity-0" : ""}`}>
        {!pressing && <WaxSeal mono={mono} className={size} />}
        {pressing && (
          <>
            <span className="tpl-sig-crack-l pointer-events-none absolute inset-0" aria-hidden>
              <WaxSeal mono={mono} className={size} style={{ clipPath: "polygon(0 0, 52% 0, 44% 50%, 56% 100%, 0 100%)" }} />
            </span>
            <span className="tpl-sig-crack-r pointer-events-none absolute inset-0" aria-hidden>
              <WaxSeal mono={mono} className={size} style={{ clipPath: "polygon(52% 0, 100% 0, 100% 100%, 56% 100%, 44% 50%)" }} />
            </span>
          </>
        )}
      </button>
      <div className={`absolute inset-x-6 bottom-[13%] text-center text-[var(--hero-text)] transition-opacity duration-500 ${opening ? "opacity-0" : ""}`}>
        <p className="tpl-heading text-[2rem] leading-tight">
          {g} và {b}
        </p>
        {guestName && <p className="mt-1 text-[17px]">Kính gửi {guestName}</p>}
        <p className={`mt-4 text-[var(--muted)] ${HINT}`}>Chạm vào dấu sáp để mở thiệp</p>
      </div>
    </div>
  );
}

/** Tờ báo gấp đôi: chạm để mở trang nhất. */
function PressGate({ data, date, opening, onOpen }: { data: InvitationData; date: Dt; opening: boolean; onOpen: () => void }) {
  const [g, b] = names(data);
  const src = data.coverPhoto || data.gallery[0] || "";
  return (
    <div className="flex h-full flex-col items-center justify-center bg-[var(--primary)] px-5 [perspective:1800px]">
      <button type="button" onClick={onOpen} className="relative w-full max-w-[23rem] cursor-pointer text-left text-[var(--hero-text)] focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-white/60" aria-label="Mở tờ báo để xem thiệp">
        <div className={`h-[17rem] overflow-hidden bg-[var(--hero-bg)] px-4 pt-4 transition-transform duration-[1000ms] ease-[cubic-bezier(.6,0,.3,1)] ${opening ? "translate-y-[50%]" : ""}`}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          {src && <img src={src} alt="" className="h-full w-full object-cover mix-blend-multiply grayscale" />}
        </div>
        {/* Nửa trên gập xuống che ảnh, lật lên khi mở */}
        <div className="absolute inset-0 origin-top bg-[var(--hero-bg)] px-4 pt-3 shadow-[0_10px_22px_-10px_rgba(0,0,0,.55)] transition-transform duration-[1000ms] ease-[cubic-bezier(.6,0,.3,1)] @container [backface-visibility:hidden]" style={{ transform: opening ? "rotateX(178deg)" : undefined }}>
          <Masthead date={date} />
          <p className="tpl-heading mt-4 text-[2.5rem] font-semibold leading-[1.04] tracking-[-0.025em]">
            {g} cưới {b}
          </p>
        </div>
      </button>
      <p className={`mt-8 text-[var(--on-primary)] transition-opacity ${HINT} ${opening ? "opacity-0" : ""}`}>Chạm để mở báo</p>
    </div>
  );
}

/** Polaroid chưa rửa: chạm để ảnh hiện dần. */
function DevelopGate({ data, g, b, opening, onOpen }: { data: InvitationData; g: string; b: string; opening: boolean; onOpen: () => void }) {
  const src = data.coverPhoto || data.gallery[0] || "";
  return (
    <div className="flex h-full flex-col items-center justify-center bg-[var(--hero-bg)] px-6 text-[var(--hero-text)]">
      <button type="button" onClick={onOpen} className={`w-full max-w-[19rem] cursor-pointer bg-[#f7f7f4] p-4 pb-0 shadow-[-10px_16px_26px_-10px_rgba(24,38,48,.45)] transition-transform duration-700 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-white ${opening ? "rotate-0" : "-rotate-2"}`} aria-label="Chạm để rửa tấm ảnh và mở thiệp">
        <span className="relative block aspect-[79/80] w-full overflow-hidden bg-[#56625f]">
          {src && (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={src} alt="" className="h-full w-full object-cover transition-[filter,opacity] duration-[1800ms] ease-out" style={{ filter: opening ? "none" : "saturate(.2) contrast(.5) blur(3px)", opacity: opening ? 1 : 0.14 }} />
          )}
        </span>
        <span className="flex h-[4.6rem] items-center justify-center text-2xl text-[#28323a]" style={{ fontFamily: "'Patrick Hand', var(--f-script)" }}>
          {g} &amp; {b}
        </span>
      </button>
      <p className={`mt-9 transition-opacity ${HINT} ${opening ? "opacity-0" : ""}`}>Chạm vào tấm ảnh để ảnh hiện lên</p>
    </div>
  );
}
