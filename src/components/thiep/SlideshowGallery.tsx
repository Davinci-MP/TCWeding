"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { googleFontsUrl } from "@/lib/fonts";
import { DEMO_COUPLE } from "@/lib/invitation";
import { SLIDE_DEMO_PHOTOS, SLIDE_MOTIONS, SLIDE_SCRIPTS, SLIDE_STYLES_SHOWN as SLIDE_STYLES, type SlideStyle } from "@/lib/thiep";
import { Icon } from "@/templates/icons";
import { contrastRatio } from "@/templates/palettes";

/** Vân hạt phim (nhiễu SVG), lặp lại làm nền cho lớp phủ. */
const GRAIN = `url("data:image/svg+xml;utf8,${encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="160" height="160"><filter id="n"><feTurbulence type="fractalNoise" baseFrequency=".9" numOctaves="2" stitchTiles="stitch"/><feColorMatrix values="0 0 0 0 .5  0 0 0 0 .5  0 0 0 0 .5  0 0 0 1.4 -.35"/></filter><rect width="100%" height="100%" filter="url(#n)"/></svg>')}")`;
import { patchDraft } from "./draftStore";

const SCENES = 12; // mở đầu + 10 ảnh + kết
const SCENE_MS = 4200;
/** Thời gian chuyển cảnh: cảnh cũ vẫn nằm dưới trong lúc cảnh mới vào. */
const TRANS_MS = 1200;

/** Dòng chữ nhỏ trên từng cảnh ảnh, đổi theo cảnh để video không lặp một câu. */
const CAPTIONS = ["Ngày chung đôi", "Forever & always", "Mãi mãi bên nhau", "Just married", "Ngày hạnh phúc", "Together", "Trọn đời bên nhau", "Our wedding day", "Love & joy", "Happily ever after"];

const photoAt = (n: number) => SLIDE_DEMO_PHOTOS[((n % SLIDE_DEMO_PHOTOS.length) + SLIDE_DEMO_PHOTOS.length) % SLIDE_DEMO_PHOTOS.length];

/* eslint-disable @next/next/no-img-element */

/** Ảnh chuyển động chậm suốt cảnh (Ken Burns), mỗi cảnh một hướng. */
function LivePhoto({ src, i, strong, className = "", filter }: { src: string; i: number; strong?: boolean; className?: string; filter?: string }) {
  const origins = ["30% 40%", "70% 35%", "50% 60%", "40% 30%"];
  return (
    <img
      src={src}
      alt=""
      draggable={false}
      className={`h-full w-full object-cover ${className}`}
      style={{
        transformOrigin: origins[i % origins.length],
        animation: `${i % 2 ? "ss-life-out" : "ss-life-in"}${strong ? "-strong" : ""} ${SCENE_MS + TRANS_MS}ms linear both`,
        filter,
      }}
    />
  );
}

/** Tên đôi viết tay: font chữ ký có khoảng trắng hẹp, nên tách "&" ra và chừa khoảng hai bên. */
function Names({ names }: { names: string }) {
  const parts = names.split(/\s*&\s*/);
  if (parts.length !== 2) return <>{names}</>;
  return (
    <>
      <span className="whitespace-nowrap">{parts[0]}</span>
      <span className="mx-[0.28em] inline-block">&amp;</span>
      <span className="whitespace-nowrap">{parts[1]}</span>
    </>
  );
}

/** Lớp chữ trên ảnh: nền mờ dần ở đáy, câu ngắn hiện lên rồi tên cô dâu chú rể. */
function Caption({ s, i, names, top }: { s: SlideStyle; i: number; names: string; top?: boolean }) {
  const p = s.palette;
  const withNames = i % 3 === 1;
  return (
    <div className={`pointer-events-none absolute inset-x-0 ${top ? "top-0 pt-[6%]" : "bottom-0 pb-[7%]"} flex flex-col items-center px-[8%] text-center text-white`}>
      <div className={`absolute inset-x-0 ${top ? "top-0" : "bottom-0"} h-[180%] ${top ? "bg-gradient-to-b" : "bg-gradient-to-t"} from-black/70 via-black/25 to-transparent`} style={{ animation: `ss-fade 900ms ease ${TRANS_MS * 0.4}ms both` }} aria-hidden />
      <span
        className="relative uppercase"
        style={{ fontFamily: p.heading, fontSize: "max(8px, 1.55cqw)", letterSpacing: "0.32em", textShadow: "0 1px 10px rgba(0,0,0,.45)", animation: `ss-rise 900ms cubic-bezier(.22,1,.36,1) ${TRANS_MS * 0.55}ms both` }}
      >
        {CAPTIONS[(i - 1) % CAPTIONS.length]}
      </span>
      {withNames && (
        <span
          className="relative mt-[0.5cqw] leading-none"
          style={{ fontFamily: p.script, fontSize: "max(16px, 5.2cqw)", textShadow: "0 2px 18px rgba(0,0,0,.35)", animation: `ss-reveal 1400ms cubic-bezier(.22,1,.36,1) ${TRANS_MS * 0.75}ms both` }}
        >
          <Names names={names} />
        </span>
      )}
      <span className="relative mt-[1.1cqw] h-px w-[12%] origin-center bg-white/70" style={{ animation: `ss-draw 1100ms cubic-bezier(.65,0,.35,1) ${TRANS_MS * 0.9}ms both` }} aria-hidden />
    </div>
  );
}

/** Góc khung kiểu thiệp in: hai nét mảnh gặp nhau, có chấm nhỏ ở đầu. */
function Corner({ pos, color, delay }: { pos: string; color: string; delay: string }) {
  const flip = { tl: "", tr: "scaleX(-1)", bl: "scaleY(-1)", br: "scale(-1,-1)" }[pos];
  const place = { tl: "left-[4%] top-[6%]", tr: "right-[4%] top-[6%]", bl: "left-[4%] bottom-[6%]", br: "right-[4%] bottom-[6%]" }[pos];
  return (
    <svg viewBox="0 0 60 60" className={`absolute w-[6.5%] ${place}`} style={{ transform: flip, color, animation: `ss-fade 1600ms ease ${delay} both` }} aria-hidden>
      <path d="M2 58V14Q2 2 14 2H58M10 58V20Q10 10 20 10H58" fill="none" stroke="currentColor" strokeWidth="1" vectorEffect="non-scaling-stroke" />
      <circle cx="58" cy="2" r="1.6" fill="currentColor" />
      <circle cx="2" cy="58" r="1.6" fill="currentColor" />
    </svg>
  );
}

/** Cảnh mở đầu / kết: chữ hiện lần lượt trên nền màu của phong cách, góc khung mảnh, quầng sáng và vân giấy. */
function TitleCard({ s, end, names }: { s: SlideStyle; end: boolean; names: string }) {
  const p = s.palette;
  const t = (ms: number) => `${TRANS_MS * 0.4 + ms}ms`;
  // Tên đôi là chữ chính của cảnh: màu nhấn chìm vào nền thì dùng màu chữ
  const ink = contrastRatio(p.accent, p.bg) < 3 ? p.text : p.accent;
  const glow = p.light ? "#ffffff" : p.accent;
  return (
    <div
      className="absolute inset-0 flex flex-col items-center justify-center px-[12%] text-center"
      style={{ background: `radial-gradient(60% 70% at 50% 42%, color-mix(in srgb, ${glow} ${p.light ? 55 : 14}%, ${p.bg}), ${p.bg} 72%), ${p.bg}`, color: p.text }}
    >
      <span className="absolute inset-[3.2%] border" style={{ borderColor: `color-mix(in srgb, ${p.accent} 35%, transparent)`, animation: `ss-fade 1400ms ease ${t(0)} both` }} aria-hidden />
      {(["tl", "tr", "bl", "br"] as const).map((c) => <Corner key={c} pos={c} color={p.accent} delay={t(150)} />)}
      <p className="uppercase" style={{ fontFamily: p.heading, fontSize: "max(7px, 1.35cqw)", letterSpacing: "0.42em", color: `color-mix(in srgb, ${p.text} 72%, ${p.bg})`, animation: `ss-rise 1000ms cubic-bezier(.22,1,.36,1) ${t(200)} both` }}>
        {end ? "Thank you" : s.script.title}
      </p>
      <p className="mt-[1.6cqw] leading-[0.95]" style={{ fontFamily: p.script, color: ink, fontSize: "max(22px, 8.6cqw)", textShadow: p.light ? "none" : `0 0 2.4cqw color-mix(in srgb, ${p.accent} 30%, transparent)`, animation: `ss-reveal 1700ms cubic-bezier(.22,1,.36,1) ${t(450)} both` }}>
        <Names names={names} />
      </p>
      <span className="mt-[2cqw] flex items-center gap-[1.2cqw]" style={{ color: ink }} aria-hidden>
        <span className="h-px w-[9cqw] origin-right" style={{ background: "linear-gradient(to left, currentColor, transparent)", animation: `ss-draw 1000ms cubic-bezier(.65,0,.35,1) ${t(1000)} both` }} />
        <span className="h-[0.7cqw] max-h-2 min-h-1 w-[0.7cqw] min-w-1 max-w-2 rotate-45 border border-current" style={{ animation: `ss-fade 600ms ease ${t(1200)} both` }} />
        <span className="h-px w-[9cqw] origin-left" style={{ background: "linear-gradient(to right, currentColor, transparent)", animation: `ss-draw 1000ms cubic-bezier(.65,0,.35,1) ${t(1000)} both` }} />
      </span>
      <p className="mt-[2cqw] max-w-[74%] italic" style={{ fontFamily: p.heading, fontSize: "max(8px, 1.75cqw)", color: `color-mix(in srgb, ${p.text} 85%, ${p.bg})`, animation: `ss-rise 1000ms cubic-bezier(.22,1,.36,1) ${t(1300)} both` }}>
        {end ? "Cảm ơn mọi người đã đến chung vui cùng chúng mình." : s.script.line}
      </p>
    </div>
  );
}

/** Nội dung một cảnh (chưa gồm hiệu ứng chuyển cảnh). */
function SceneBody({ s, i, names }: { s: SlideStyle; i: number; names: string }) {
  const p = s.palette;
  if (i === 0 || i === SCENES - 1) return <TitleCard s={s} end={i === SCENES - 1} names={names} />;
  const n = i - 1;
  const photo = photoAt(n);
  const m = s.motion.id;

  if (m === "polaroid") {
    // Ảnh mới rơi xuống chồng lên hai ảnh trước, như bày ảnh trên bàn
    const tilt = (k: number) => [-5, 4, -2, 6, -7, 3][((k % 6) + 6) % 6];
    const card = (src: string, k: number, style: React.CSSProperties) => (
      <div className="absolute left-1/2 top-1/2 bg-[#fdfbf7] p-[1.3%] pb-[4.6%] shadow-[0_1.4cqw_3cqw_-1cqw_rgba(0,0,0,.45)]" style={{ height: "74%", aspectRatio: "4 / 4.7", ...style }}>
        <img src={src} alt="" className="h-full w-full object-cover" style={{ filter: p.grade }} draggable={false} />
        {k === n && (
          <span className="absolute inset-x-0 bottom-[1.2%] text-center" style={{ fontFamily: p.script, color: "#3b302a", fontSize: "max(9px, 2.2cqw)", animation: `ss-fade 900ms ease ${TRANS_MS}ms both` }}>
            {CAPTIONS[n % CAPTIONS.length]}
          </span>
        )}
      </div>
    );
    return (
      <div className="absolute inset-0 overflow-hidden" style={{ background: `radial-gradient(80% 70% at 50% 40%, color-mix(in srgb, ${p.accent} 18%, ${p.bg}), ${p.bg})` }}>
        {card(photoAt(n - 2), n - 2, { transform: `translate(-62%, -50%) rotate(${tilt(n - 2)}deg)`, opacity: 0.9 })}
        {card(photoAt(n - 1), n - 1, { transform: `translate(-40%, -52%) rotate(${tilt(n - 1)}deg)` })}
        {card(photo, n, { ["--tilt" as string]: `${tilt(n)}deg`, transform: `translate(-50%, -50%) rotate(${tilt(n)}deg)`, animation: `ss-drop 1300ms cubic-bezier(.2,.85,.25,1) ${TRANS_MS * 0.35}ms both` })}
      </div>
    );
  }

  if (m === "split") {
    // Hai ảnh mở ra từ đường giữa, mỗi ảnh trôi một hướng
    return (
      <div className="absolute inset-0 grid grid-cols-2 gap-[0.6%] overflow-hidden" style={{ background: p.bg }}>
        <div className="overflow-hidden" style={{ animation: `ss-wipe-up 1300ms cubic-bezier(.77,0,.18,1) ${TRANS_MS * 0.3}ms both` }}>
          <LivePhoto src={photo} i={n} filter={p.grade} />
        </div>
        <div className="overflow-hidden" style={{ animation: `ss-wipe-down 1300ms cubic-bezier(.77,0,.18,1) ${TRANS_MS * 0.5}ms both` }}>
          <LivePhoto src={photoAt(n + 5)} i={n + 1} filter={p.grade} />
        </div>
        <Caption s={s} i={i} names={names} />
      </div>
    );
  }

  if (m === "film") {
    // Cuộn phim nhựa trôi ngang, có lỗ răng cưa và ánh sáng nhấp nháy như máy chiếu
    const holes = Array.from({ length: 16 });
    const row = (pos: "top" | "bottom") => (
      <div className={`absolute inset-x-0 ${pos === "top" ? "top-[2.5%]" : "bottom-[2.5%]"} flex justify-around`} aria-hidden>
        {holes.map((_, k) => (
          <span key={k} className="h-[3%] min-h-[3px] w-[2.4%] rounded-[2px] bg-[#f3ece0]/85" style={{ height: "max(3px, 1.1cqw)" }} />
        ))}
      </div>
    );
    return (
      <div className="absolute inset-0 overflow-hidden bg-[#0f0d0c]">
        <div className="absolute inset-y-[9%] flex w-[180%] gap-[1.2%]" style={{ left: "-40%", animation: `ss-strip ${SCENE_MS + TRANS_MS}ms linear both` }}>
          {[n - 1, n, n + 1].map((k) => (
            <div key={k} className="relative h-full flex-1 overflow-hidden">
              <img src={photoAt(k)} alt="" className="h-full w-full object-cover" style={{ filter: k === n ? p.grade : `${p.grade} brightness(.5)` }} draggable={false} />
            </div>
          ))}
        </div>
        {row("top")}
        {row("bottom")}
        <div className="pointer-events-none absolute inset-0 mix-blend-screen" style={{ background: "radial-gradient(60% 50% at 50% 50%, rgba(255,230,190,.10), transparent 70%)", animation: "ss-flicker 2.2s steps(6) infinite" }} aria-hidden />
        <Caption s={s} i={i} names={names} />
      </div>
    );
  }

  return (
    <div className="absolute inset-0 overflow-hidden" style={{ background: m === "cinema" ? "#000" : p.bg }}>
      <LivePhoto src={photo} i={n} strong={m === "kenburns"} filter={m === "cinema" ? `${p.grade} contrast(1.05)` : p.grade} />
      {m === "cinema" && <div className="pointer-events-none absolute inset-0" style={{ background: "radial-gradient(85% 75% at 50% 50%, transparent 55%, rgba(0,0,0,.55))" }} aria-hidden />}
      <Caption s={s} i={i} names={names} />
    </div>
  );
}

/*
 * Font của từng mẫu phải tải xong (kể cả phần dấu tiếng Việt, Google tách thành tệp riêng)
 * trước khi chữ hiện, nếu không tên sẽ hiện bằng font khác rồi đổi giữa chừng.
 */
const loadedFonts = new Set<string>();
const VI_SAMPLE = "ăâđêôơưĂÂĐÊÔƠƯ àảãáạằẳẵắặầẩẫấậèẻẽéẹềểễếệìỉĩíịòỏõóọồổỗốộờởỡớợùủũúụừửữứựỳỷỹýỵ ÀẢÃÁẠÒỎÕÓỌÙỦŨÚỤ";

function useFontsReady(families: string[], text: string) {
  const key = families.join("|") + "|" + text;
  const [ready, setReady] = useState(() => loadedFonts.has(key));
  useEffect(() => {
    if (loadedFonts.has(key)) return setReady(true);
    setReady(false);
    let alive = true;
    const sample = `${text} ${text.toUpperCase()} ${VI_SAMPLE}`;
    const until = performance.now() + 3500;
    (async () => {
      // Bảng CSS của Google Fonts có thể chưa nạp xong: chưa có @font-face thì load() trả mảng rỗng, chờ rồi thử lại
      while (alive && performance.now() < until) {
        try {
          const got = await Promise.all(families.map((f) => document.fonts.load(`1em ${f}`, sample)));
          if (got.every((x) => x.length > 0)) break;
        } catch {
          break;
        }
        await new Promise((r) => setTimeout(r, 120));
      }
      if (!alive) return;
      loadedFonts.add(key);
      setReady(true);
    })();
    return () => {
      alive = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);
  return ready;
}

/**
 * Sân khấu của slideshow: giữ cảnh trước nằm dưới trong lúc cảnh mới chạy hiệu ứng vào,
 * nên chuyển cảnh liền mạch như video thay vì nhảy cảnh.
 */
function Stage({ s, i, names, progress }: { s: SlideStyle; i: number; names: string; progress?: boolean }) {
  const [layers, setLayers] = useState<{ i: number; out: boolean }[]>([{ i, out: false }]);
  const last = useRef(i);
  useEffect(() => {
    if (i === last.current) return;
    last.current = i;
    setLayers((ls) => [...ls.filter((l) => !l.out).map((l) => ({ ...l, out: true })), { i, out: false }]);
    const t = setTimeout(() => setLayers((ls) => ls.filter((l) => !l.out)), TRANS_MS + 50);
    return () => clearTimeout(t);
  }, [i]);
  // Đổi mẫu: bỏ cảnh cũ của mẫu trước
  const styleId = useRef(s.id);
  useEffect(() => {
    if (styleId.current === s.id) return;
    styleId.current = s.id;
    setLayers([{ i: last.current, out: false }]);
  }, [s.id]);

  const fontsReady = useFontsReady([s.palette.heading, s.palette.script], `${names} ${s.script.title} ${s.script.line} ${CAPTIONS.join(" ")}`);

  const m = s.motion.id;
  return (
    <div className="@container absolute inset-0 overflow-hidden" style={{ background: m === "cinema" || m === "film" ? "#000" : s.palette.bg }}>
      {fontsReady && layers.map((l) => (
        <div
          key={`${s.id}-${l.i}`}
          className="absolute inset-0"
          style={{ zIndex: l.out ? 1 : 2, animation: `${l.out ? `ss-out-${m}` : `ss-in-${m}`} ${TRANS_MS}ms ${m === "slide" || m === "film" ? "cubic-bezier(.77,0,.18,1)" : "ease"} both` }}
        >
          <SceneBody s={s} i={l.i} names={names} />
        </div>
      ))}
      {/* Lớp hoàn thiện kiểu phim: vệt sáng lúc chuyển cảnh, viền tối nhẹ, hạt phim */}
      {fontsReady && s.palette.leak && i > 0 && (
        <span key={`leak-${i}`} className="pointer-events-none absolute inset-0 z-[5] mix-blend-screen" style={{ background: `radial-gradient(55% 80% at ${i % 2 ? "88%" : "12%"} 30%, ${s.palette.leak}, transparent 70%)`, animation: `ss-leak ${TRANS_MS + 900}ms ease-out both` }} aria-hidden />
      )}
      <span className="pointer-events-none absolute inset-0 z-[6]" style={{ background: `radial-gradient(90% 85% at 50% 50%, transparent 58%, ${s.palette.light ? "rgba(70,48,24,.1)" : "rgba(0,0,0,.32)"})` }} aria-hidden />
      <span className="pointer-events-none absolute -inset-[10%] z-[7] mix-blend-overlay" style={{ backgroundImage: GRAIN, backgroundSize: "160px", opacity: 0.16 * s.palette.grain, animation: "ss-grain 900ms steps(5) infinite" }} aria-hidden />
      {m === "cinema" && (
        <>
          <span className="absolute inset-x-0 top-0 z-10 h-[10%] bg-black" aria-hidden />
          <span className="absolute inset-x-0 bottom-0 z-10 h-[10%] bg-black" aria-hidden />
        </>
      )}
      {progress && (
        <span key={`p-${i}`} className="absolute bottom-0 left-0 z-20 h-[3px] origin-left bg-white/80" style={{ width: "100%", animation: `ss-progress ${SCENE_MS}ms linear both` }} aria-hidden />
      )}
    </div>
  );
}
/* eslint-enable @next/next/no-img-element */

const KEYFRAMES = `
  @keyframes ss-fade { from { opacity: 0 } to { opacity: 1 } }
  @keyframes ss-leak { from { opacity: 0 } 35% { opacity: 1 } to { opacity: 0 } }
  @keyframes ss-grain { 0% { transform: translate(0, 0) } 20% { transform: translate(-3%, 2%) } 40% { transform: translate(2%, -3%) } 60% { transform: translate(-2%, -1%) } 80% { transform: translate(3%, 3%) } 100% { transform: translate(0, 0) } }
  @keyframes ss-rise { from { opacity: 0; transform: translateY(40%) } to { opacity: 1; transform: none } }
  @keyframes ss-reveal { from { opacity: 0; filter: blur(8px); clip-path: inset(-20% 100% -20% 0); transform: translateY(6%) } 40% { opacity: 1 } to { opacity: 1; filter: blur(0); clip-path: inset(-20% -5% -20% 0); transform: none } }
  @keyframes ss-draw { from { transform: scaleX(0) } to { transform: scaleX(1) } }
  @keyframes ss-progress { from { transform: scaleX(0) } to { transform: scaleX(1) } }
  @keyframes ss-life-in { from { transform: scale(1.03) } to { transform: scale(1.12) } }
  @keyframes ss-life-out { from { transform: scale(1.13) } to { transform: scale(1.03) } }
  @keyframes ss-life-in-strong { from { transform: scale(1.02) translate(1.5%, 1%) } to { transform: scale(1.22) translate(-2%, -1.5%) } }
  @keyframes ss-life-out-strong { from { transform: scale(1.22) translate(-2%, 1%) } to { transform: scale(1.04) translate(1.5%, -1%) } }
  @keyframes ss-drop { from { opacity: 0; transform: translate(-50%, -85%) rotate(calc(var(--tilt) * -3)) scale(1.12) } 60% { opacity: 1 } to { opacity: 1; transform: translate(-50%, -50%) rotate(var(--tilt)) scale(1) } }
  @keyframes ss-wipe-up { from { clip-path: inset(100% 0 0 0) } to { clip-path: inset(0) } }
  @keyframes ss-wipe-down { from { clip-path: inset(0 0 100% 0) } to { clip-path: inset(0) } }
  @keyframes ss-strip { from { transform: translateX(6%) } to { transform: translateX(-6%) } }
  @keyframes ss-flicker { 0%, 100% { opacity: .55 } 30% { opacity: .9 } 60% { opacity: .4 } }
  @keyframes ss-in-fade { from { opacity: 0 } to { opacity: 1 } }
  @keyframes ss-out-fade { from { opacity: 1 } to { opacity: 1 } }
  @keyframes ss-in-kenburns { from { opacity: 0 } to { opacity: 1 } }
  @keyframes ss-out-kenburns { from { opacity: 1 } to { opacity: 1 } }
  @keyframes ss-in-slide { from { transform: translateX(100%) } to { transform: none } }
  @keyframes ss-out-slide { from { transform: none; filter: brightness(1) } to { transform: translateX(-30%); filter: brightness(.55) } }
  @keyframes ss-in-cinema { 0%, 35% { opacity: 0; transform: scale(1.1); filter: blur(8px) } to { opacity: 1; transform: none; filter: blur(0) } }
  @keyframes ss-out-cinema { from { opacity: 1 } 45% { opacity: 0 } to { opacity: 0 } }
  @keyframes ss-in-polaroid { from { opacity: 0 } to { opacity: 1 } }
  @keyframes ss-out-polaroid { from { opacity: 1 } to { opacity: 1 } }
  @keyframes ss-in-split { from { clip-path: inset(0 50% 0 50%) } to { clip-path: inset(0) } }
  @keyframes ss-out-split { from { opacity: 1 } to { opacity: .6 } }
  @keyframes ss-in-film { from { transform: translateX(100%) } to { transform: none } }
  @keyframes ss-out-film { from { transform: none } to { transform: translateX(-100%) } }
  @media (prefers-reduced-motion: reduce) {
    [style*="ss-"] { animation: none !important }
  }
`;

function useTicker(on: boolean, ms: number) {
  const [i, setI] = useState(0);
  useEffect(() => {
    if (!on) return;
    const t = setInterval(() => setI((x) => (x + 1) % SCENES), ms);
    return () => clearInterval(t);
  }, [on, ms]);
  return [i, setI] as const;
}

/** Ô xem trước nhỏ: chỉ chạy khi nằm trong màn hình để không tốn pin. */
function PreviewCard({ s, names, onPlay, onPick }: { s: SlideStyle; names: string; onPlay: () => void; onPick: () => void }) {
  const ref = useRef<HTMLDivElement>(null);
  const [visible, setVisible] = useState(false);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const io = new IntersectionObserver(([e]) => setVisible(e.isIntersecting), { threshold: 0.3 });
    io.observe(el);
    return () => io.disconnect();
  }, []);
  const [i] = useTicker(visible, SCENE_MS);
  return (
    <div>
      <button type="button" onClick={onPlay} className="group relative block aspect-video w-full overflow-hidden rounded-xl ring-offset-2 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[#d9a0a8]" aria-label={`Xem trình chiếu mẫu ${s.code}`}>
        <div ref={ref} className="absolute inset-0">
          <Stage s={s} i={i} names={names} progress />
        </div>
        <span className="absolute bottom-2 right-2 rounded bg-black/50 px-1.5 text-[10px] tabular-nums text-white">
          {String(i + 1).padStart(2, "0")} / {SCENES}
        </span>
        <span className="absolute inset-0 flex items-center justify-center bg-black/0 opacity-0 transition group-hover:bg-black/30 group-hover:opacity-100">
          <span className="rounded-full bg-white/90 px-4 py-2 text-sm font-semibold text-[#1d1a17]">▶ Xem</span>
        </span>
      </button>
      <p className="mt-3 text-xs font-semibold uppercase tracking-[0.2em] text-white/80">
        {s.code} · {s.script.label}
      </p>
      <p className="text-sm text-white/55">
        {s.motion.label} · {s.palette.name}
      </p>
      <div className="mt-2 flex gap-2">
        <button type="button" onClick={onPlay} className="min-h-10 rounded-full border border-white/25 px-4 text-sm text-white hover:border-white">
          ▶ Xem
        </button>
        <button type="button" onClick={onPick} className="min-h-10 rounded-full border border-white/25 px-4 text-sm text-white hover:border-white">
          ♡ Chọn
        </button>
      </div>
    </div>
  );
}

/** Mục Slideshow tiệc cưới trên trang chủ: lọc theo kịch bản / chuyển cảnh, xem toàn màn hình, chọn mẫu để đặt làm. */
export function SlideshowGallery({ names = DEMO_COUPLE.pair }: { names?: string }) {
  const [script, setScript] = useState("");
  const [motion, setMotion] = useState("");
  const [count, setCount] = useState(8);
  const [playing, setPlaying] = useState<SlideStyle | null>(null);
  useEffect(() => setCount(8), [script, motion]);
  const list = useMemo(() => SLIDE_STYLES.filter((s) => (!script || s.script.id === script) && (!motion || s.motion.id === motion)), [script, motion]);
  const shown = list.slice(0, count);
  const hero = list[0] ?? SLIDE_STYLES[0];
  const [heroI, setHeroI] = useTicker(!playing, SCENE_MS);
  // Font chữ của các mẫu đang hiện (tên viết tay, tiêu đề) — thiếu thì tên hiện bằng font thường
  // Mỗi font một link riêng: mở thêm mẫu chỉ nạp font mới, không nạp lại cả bộ
  const fontHrefs = useMemo(
    () => [...new Set([hero, ...shown, ...(playing ? [playing] : [])].flatMap((x) => [x.palette.heading, x.palette.script]).map((f) => googleFontsUrl([f])).filter(Boolean))],
    [hero, shown, playing],
  );

  function pick(s: SlideStyle) {
    patchDraft({ slideshow: true, slideshowId: s.id });
    window.location.href = "/thiep/thiet-ke?muc=gui";
  }
  const chip = (active: boolean) => `min-h-10 rounded-full px-4 text-sm transition ${active ? "bg-[#efe7dc] text-[#1d1a17]" : "border border-white/20 text-white/75 hover:border-white/60 hover:text-white"}`;

  return (
    <>
      <style>{KEYFRAMES}</style>
      {fontHrefs.map((href) => (
        <link key={href} rel="stylesheet" href={href} precedence="default" />
      ))}
      <div className="grid items-center gap-10 lg:grid-cols-[1.25fr_1fr]">
        <div>
          <button type="button" onClick={() => setPlaying(hero)} className="relative block aspect-video w-full overflow-hidden rounded-2xl shadow-2xl ring-1 ring-white/10" aria-label={`Xem trình chiếu mẫu ${hero.code}`}>
            <Stage s={hero} i={heroI} names={names} progress />
          </button>
          <div className="mt-3 flex items-center justify-between text-sm text-white/60">
            <span>
              {hero.code} · {hero.script.label} · {SCENES} cảnh
            </span>
            <span className="flex gap-1">
              <button type="button" onClick={() => setHeroI((heroI - 1 + SCENES) % SCENES)} aria-label="Cảnh trước" className="flex h-9 w-9 items-center justify-center rounded-full hover:bg-white/10">
                <Icon name="left" size={18} />
              </button>
              <span className="w-14 py-2 text-center tabular-nums">
                {String(heroI + 1).padStart(2, "0")} / {SCENES}
              </span>
              <button type="button" onClick={() => setHeroI((heroI + 1) % SCENES)} aria-label="Cảnh sau" className="flex h-9 w-9 items-center justify-center rounded-full hover:bg-white/10">
                <Icon name="right" size={18} />
              </button>
            </span>
          </div>
        </div>
        <div>
          <p className="text-white/70">Mỗi mẫu dùng chính ảnh cưới, tên và màu sắc của hai bạn, chạy liền như video và có nhạc nền. Bấm để xem toàn màn hình.</p>
          <div className="mt-6 flex flex-wrap gap-3">
            <button type="button" onClick={() => setPlaying(hero)} className="min-h-12 rounded-full bg-[#efe7dc] px-6 font-semibold text-[#1d1a17] hover:bg-white">
              ▶ Xem trình chiếu
            </button>
            <button type="button" onClick={() => pick(hero)} className="min-h-12 rounded-full border border-white/30 px-6 font-semibold text-white hover:border-white">
              ♡ Chọn mẫu này
            </button>
          </div>
          <div className="mt-8 space-y-3">
            <div className="flex flex-wrap gap-2">
              <button type="button" onClick={() => setScript("")} aria-pressed={!script} className={chip(!script)}>
                Mọi kịch bản
              </button>
              {SLIDE_SCRIPTS.map((x) => (
                <button key={x.id} type="button" onClick={() => setScript(x.id)} aria-pressed={script === x.id} className={chip(script === x.id)}>
                  {x.label}
                </button>
              ))}
            </div>
            <div className="flex flex-wrap gap-2">
              <button type="button" onClick={() => setMotion("")} aria-pressed={!motion} className={chip(!motion)}>
                Mọi chuyển cảnh
              </button>
              {SLIDE_MOTIONS.map((x) => (
                <button key={x.id} type="button" onClick={() => setMotion(x.id)} aria-pressed={motion === x.id} className={chip(motion === x.id)}>
                  {x.label}
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>

      <p className="mt-14 text-xs font-semibold uppercase tracking-[0.3em] text-[#d8cdbf]">
        {list.length} mẫu động · {SCENES} cảnh mỗi mẫu
      </p>
      <ul className="mt-6 grid gap-x-5 gap-y-8 sm:grid-cols-2 lg:grid-cols-4">
        {shown.map((s) => (
          <li key={s.id}>
            <PreviewCard s={s} names={names} onPlay={() => setPlaying(s)} onPick={() => pick(s)} />
          </li>
        ))}
      </ul>
      {list.length > count && (
        <div className="mt-8 text-center">
          <button type="button" onClick={() => setCount((c) => c + 16)} className="min-h-11 rounded-full border border-white/25 px-6 text-white hover:border-white">
            Xem thêm {Math.min(16, list.length - count)} mẫu ↓ ({list.length - count} mẫu nữa)
          </button>
        </div>
      )}
      {playing && <Player s={playing} names={names} onClose={() => setPlaying(null)} onPick={() => pick(playing)} />}
    </>
  );
}

function Player({ s, names, onClose, onPick }: { s: SlideStyle; names: string; onClose: () => void; onPick: () => void }) {
  const [i, setI] = useTicker(true, SCENE_MS);
  const closeRef = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    closeRef.current?.focus();
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
      if (e.key === "ArrowRight") setI((x) => (x + 1) % SCENES);
      if (e.key === "ArrowLeft") setI((x) => (x - 1 + SCENES) % SCENES);
    };
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = prev;
      window.removeEventListener("keydown", onKey);
    };
  }, [onClose, setI]);
  return (
    <div role="dialog" aria-modal="true" aria-label={`Trình chiếu mẫu ${s.code}`} className="fixed inset-0 z-50 flex flex-col bg-black">
      <div className="relative flex-1">
        <div className="absolute inset-0 m-auto aspect-video max-h-full max-w-full">
          <Stage s={s} i={i} names={names} progress />
        </div>
      </div>
      <div className="flex flex-wrap items-center justify-between gap-3 bg-[#120f0d] px-4 py-3 text-sm text-white">
        <span className="text-white/70">
          {s.code} · {s.script.label} · {s.motion.label} · {String(i + 1).padStart(2, "0")}/{SCENES}
        </span>
        <span className="flex gap-2">
          <button type="button" onClick={onPick} className="min-h-10 rounded-full bg-[#efe7dc] px-4 font-semibold text-[#1d1a17]">
            ♡ Chọn mẫu này
          </button>
          <button ref={closeRef} type="button" onClick={onClose} className="min-h-10 rounded-full border border-white/30 px-4">
            Đóng ✕
          </button>
        </span>
      </div>
    </div>
  );
}
