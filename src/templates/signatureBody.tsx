"use client";

/**
 * Phần thân thiệp của Signature Series: chữ lớn, ảnh lớn, không khung viền, không họa tiết, không nhãn phụ.
 * Font và màu lấy từ từng mẫu nên mỗi thiệp vẫn giữ giọng riêng của phần đầu.
 */
import { safeUrl, mapEmbedUrl, type InvitationData, type Person } from "@/lib/invitation";
import { Countdown } from "./interactive";
import { EventLinks, visibleEvents } from "./layouts";
import { Parallax, Reveal, useMode } from "./motion";
import { F, formatDate, Img, Section, SectionTitle } from "./parts";
import type { TemplateDef } from "./registry";
import { lunarOf, parentsOf } from "./signatureShared";

type P = { tpl: TemplateDef; data: InvitationData };

export function SigQuote({ data }: P) {
  return (
    <Section>
      <Reveal>
        <blockquote data-tf="quote.text" className="tpl-heading max-w-[24ch] text-[2rem] leading-[1.25] tracking-[-0.01em] @3xl:text-5xl" style={{ textWrap: "balance" }}>
          {data.quote.text}
        </blockquote>
        {data.quote.author && (
          <p data-tf="quote.author" className="mt-5 text-[17px] text-[var(--muted)]">
            {data.quote.author}
          </p>
        )}
      </Reveal>
    </Section>
  );
}

export function SigFamilies({ data }: P) {
  const sides: [string, string, Person][] = [
    ["Nhà trai", "groom", data.groom],
    ["Nhà gái", "bride", data.bride],
  ];
  return (
    <Section tone="surface" id="loi-moi">
      <Reveal>
        <p data-tf="invitationText" className="max-w-[36rem] whitespace-pre-line text-[1.3rem] leading-[1.6] @3xl:text-2xl @3xl:leading-[1.6]">
          {data.invitationText}
        </p>
      </Reveal>
      <div className="mt-10 grid gap-x-10 gap-y-8 @2xl:grid-cols-2">
        {sides.map(([label, k, p]) => (
          <Reveal key={k} className="border-t border-[var(--text)]/25 pt-4">
            <p className="text-[17px] text-[var(--primary)]">{label}</p>
            <div data-tf={`${k}.parents`} className="tpl-heading mt-1 text-[1.45rem] leading-snug">
              {parentsOf(p).map((x) => (
                <p key={x}>{x}</p>
              ))}
            </div>
            {p.address && (
              <p className="mt-2 text-base text-[var(--muted)]">
                <F f={`${k}.address`}>{p.address}</F>
              </p>
            )}
          </Reveal>
        ))}
      </div>
    </Section>
  );
}

export function SigCouple({ tpl, data }: P) {
  const people: [string, string, Person][] = [
    ["Chú rể", "groom", data.groom],
    ["Cô dâu", "bride", data.bride],
  ];
  return (
    <Section id="co-dau-chu-re" wide>
      <SectionTitle tpl={tpl} title="Cô dâu và chú rể" />
      <div className="grid gap-12 @2xl:grid-cols-2 @2xl:gap-8">
        {people.map(([role, k, p], i) => (
          <Reveal key={k} className={i ? "@2xl:mt-20" : ""}>
            {/* Trên điện thoại hai ảnh lệch về hai phía để không thành hai khối giống hệt nhau */}
            {p.photo && <Img fk={`${k}.photo`} src={p.photo} alt={`${role} ${p.name}`} className={`aspect-[4/5] w-[88%] @2xl:w-full ${i ? "ml-auto" : ""}`} />}
            <div className={i ? "ml-[12%] @2xl:ml-0" : ""}>
              <h3 className="tpl-heading mt-4 text-[2rem] leading-[1.1] tracking-[-0.015em]">
                <F f={`${k}.fullName`}>{p.fullName || p.name}</F>
              </h3>
              <p className="mt-1 text-base text-[var(--primary)]">{role}</p>
              {p.bio && (
                <p className="mt-2 max-w-[34ch] text-[17px] leading-relaxed text-[var(--muted)]">
                  <F f={`${k}.bio`}>{p.bio}</F>
                </p>
              )}
            </div>
          </Reveal>
        ))}
      </div>
    </Section>
  );
}

export function SigCalendar({ tpl, data }: P) {
  const date = formatDate(data.weddingDate);
  if (!date) return null;
  const [y, m] = [date.date.getFullYear(), date.date.getMonth()];
  const first = (new Date(y, m, 1).getDay() + 6) % 7; // thứ Hai đầu tuần
  const cells = [...Array<null>(first).fill(null), ...Array.from({ length: new Date(y, m + 1, 0).getDate() }, (_, i) => i + 1)];
  return (
    <Section tone="hero" id="lich">
      <SectionTitle tpl={tpl} title={`Tháng ${m + 1} năm ${y}`} intro={[`${date.time}, ${date.weekday} ngày ${date.date.getDate()}`, lunarOf(data)].filter(Boolean).join(". ")} light />
      <Reveal className="max-w-[30rem]">
        <div className="grid grid-cols-7 text-center text-[17px] tabular-nums">
          {["T2", "T3", "T4", "T5", "T6", "T7", "CN"].map((w) => (
            <span key={w} className="border-b border-current/30 pb-2 text-[15px]">
              {w}
            </span>
          ))}
          {cells.map((c, i) =>
            c === date.date.getDate() ? (
              <span key={i} className="grid h-12 place-items-center">
                <span className="grid h-10 w-10 place-items-center rounded-full bg-[var(--primary)] font-semibold text-[var(--on-primary)] ring-1 ring-current/30">{c}</span>
              </span>
            ) : (
              <span key={i} className="grid h-12 place-items-center">
                {c ?? ""}
              </span>
            ),
          )}
        </div>
      </Reveal>
      <Reveal className="mt-10 max-w-[30rem]">
        <Countdown target={data.weddingDate} light />
      </Reveal>
    </Section>
  );
}

export function SigEvents({ tpl, data }: P) {
  const mode = useMode();
  const events = visibleEvents(data);
  if (!events.length) return null;
  return (
    <Section id="su-kien" wide>
      <SectionTitle tpl={tpl} title="Giờ lễ và địa điểm" />
      <div className="border-b border-[var(--text)]/25">
        {events.map((ev) => {
          const dt = formatDate(ev.date);
          return (
            <Reveal key={ev.id} className="grid gap-x-10 gap-y-3 border-t border-[var(--text)]/25 py-7 @3xl:grid-cols-[15rem_1fr_auto] @3xl:items-start">
              <div>
                <h3 className="tpl-heading text-[1.7rem] leading-tight tracking-[-0.01em]">
                  <F f={`event.${ev.id}.title`}>{ev.title}</F>
                </h3>
                {dt && (
                  <p className="mt-1 text-[17px] font-semibold tabular-nums text-[var(--primary)]">
                    {dt.time}, {dt.weekday} {dt.day}.{dt.month}.{dt.year}
                  </p>
                )}
                {ev.lunarDate && (
                  <p className="text-base text-[var(--muted)]">
                    <F f={`event.${ev.id}.lunarDate`}>{ev.lunarDate}</F>
                  </p>
                )}
              </div>
              <div className="text-[17px] leading-relaxed">
                {ev.venue && (
                  <p className="font-semibold">
                    <F f={`event.${ev.id}.venue`}>{ev.venue}</F>
                  </p>
                )}
                {ev.address && (
                  <p className="text-[var(--muted)]">
                    <F f={`event.${ev.id}.address`}>{ev.address}</F>
                  </p>
                )}
              </div>
              <EventLinks ev={ev} data={data} />
              {safeUrl(ev.mapUrl) && mapEmbedUrl(ev) && mode !== "thumb" && <iframe title={`Bản đồ ${ev.title}`} className="mt-3 h-56 w-full border-0 @3xl:col-span-3" loading="lazy" src={mapEmbedUrl(ev)} />}
            </Reveal>
          );
        })}
      </div>
    </Section>
  );
}

export function SigSchedule({ tpl, data }: P) {
  if (!data.schedule.length) return null;
  return (
    <Section tone="surface" id="lich-trinh">
      <SectionTitle tpl={tpl} title="Lịch trình trong ngày" />
      <ol className="border-b border-[var(--text)]/25">
        {data.schedule.map((s) => (
          <Reveal as="li" key={s.id} className="grid grid-cols-[5.2rem_1fr] items-baseline gap-4 border-t border-[var(--text)]/25 py-4">
            <span className="tpl-heading text-[1.5rem] tabular-nums text-[var(--primary)]">
              <F f={`schedule.${s.id}.time`}>{s.time}</F>
            </span>
            <div>
              <h3 className="text-[1.15rem] font-semibold leading-snug">
                <F f={`schedule.${s.id}.title`}>{s.title}</F>
              </h3>
              {s.description && (
                <p className="mt-0.5 text-base leading-relaxed text-[var(--muted)]">
                  <F f={`schedule.${s.id}.description`}>{s.description}</F>
                </p>
              )}
            </div>
          </Reveal>
        ))}
      </ol>
    </Section>
  );
}

export function SigStory({ tpl, data }: P) {
  if (!data.story.length) return null;
  return (
    <Section id="chuyen-tinh" wide>
      <SectionTitle tpl={tpl} title="Chuyện chúng mình" />
      <div className="space-y-14 @3xl:space-y-24">
        {data.story.map((st, i) => (
          <Reveal key={st.id} className="grid gap-5 @3xl:grid-cols-[1.25fr_1fr] @3xl:items-end @3xl:gap-12">
            {st.photo && <Img fk={`story.${st.id}`} src={st.photo} alt={st.title} className={`w-full ${i % 2 ? "aspect-square @3xl:order-2" : "aspect-[3/2]"}`} />}
            <div>
              <p className="text-base text-[var(--primary)]">
                <F f={`story.${st.id}.date`}>{st.date}</F>
              </p>
              <h3 className="tpl-heading mt-1 text-[1.8rem] leading-[1.15] tracking-[-0.01em] @3xl:text-4xl">
                <F f={`story.${st.id}.title`}>{st.title}</F>
              </h3>
              <p className="mt-3 max-w-[38rem] text-[17px] leading-[1.65] text-[var(--muted)]">
                <F f={`story.${st.id}.content`}>{st.content}</F>
              </p>
            </div>
          </Reveal>
        ))}
      </div>
    </Section>
  );
}

export function SigThanks({ data }: P) {
  const own = !!data.thankYouPhoto;
  const date = formatDate(data.weddingDate);
  return (
    <footer className="relative flex min-h-[90svh] items-end overflow-hidden text-white">
      <Parallax speed={0.12} className="absolute inset-0">
        <Img src={data.thankYouPhoto || data.coverPhoto} alt="" className="h-full w-full" position={own ? data.photoPos.thanks : data.photoPos.cover} fk={own ? "thanks" : undefined} />
      </Parallax>
      <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/30 to-transparent" aria-hidden />
      <Reveal className="relative w-full px-6 pb-28 @3xl:px-14">
        <p data-tf="closingText" className="tpl-heading max-w-[24ch] text-[1.9rem] leading-[1.25] tracking-[-0.01em] @3xl:text-5xl" style={{ textWrap: "balance" }}>
          {data.closingText}
        </p>
        <p className="mt-5 text-[17px]">
          {data.groom.name} và {data.bride.name}
          {date ? `, ${date.day}.${date.month}.${date.year}` : ""}
        </p>
      </Reveal>
    </footer>
  );
}
