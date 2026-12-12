"use client";

import { useEffect, useMemo, useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { submitThiepAction } from "@/app/actions/thiep";
import { TemplateThumb } from "@/components/TemplateThumb";
import { chip, EditorFrame, Field, FullIcon, Group, type EditorPanel } from "@/components/tools/editorUi";
import { DEMO_COUPLE } from "@/lib/invitation";
import { lunarText } from "@/lib/lunar";
import { MAX_THIEP_PHOTOS, SLIDE_STYLES, emptyEvent, mainDate, sampleDraft, templateCode, templateHash, templateIdFrom, type DraftGift, type ThiepDraft } from "@/lib/thiep";
import { TRACKS } from "@/templates/music/tracks";
import { FRAME_MSG } from "./DraftFrame";
import { HeartIcon, type TplLite } from "./TemplateCard";
import { clearDraft, loadDraft, saveDraft } from "./draftStore";
import { useTemplateFavorites } from "./templateFavorites";
import { uploadThiepPhoto } from "./upload";

export type ThiepEditorProps = {
  templates: TplLite[];
  library: { id: string; name: string }[];
  price: { price: number; deposit: number; intro: string };
  studioName: string;
};

type Panel = "templates" | "couple" | "events" | "photos" | "extras" | "send";

const PANELS: EditorPanel<Panel>[] = [
  { id: "templates", label: "Mẫu", title: "Chọn mẫu thiệp", note: "Đổi mẫu thoải mái, thông tin và ảnh đã điền vẫn giữ nguyên.", icon: <path d="M4 4h6v6H4zM14 4h6v6h-6zM4 14h6v6H4zM14 14h6v6h-6z" /> },
  { id: "couple", label: "Hai bạn", title: "Cô dâu, chú rể & gia đình", note: "Tên hiện ở bìa thiệp; tên bố mẹ hiện ở phần lời mời.", icon: <path d="M8 11a3 3 0 1 0 0-6 3 3 0 0 0 0 6ZM16 11a3 3 0 1 0 0-6 3 3 0 0 0 0 6ZM2 20c0-3 2.7-5 6-5s6 2 6 5M14.5 15.2c.5-.1 1-.2 1.5-.2 3.3 0 6 2 6 5" /> },
  { id: "events", label: "Lịch cưới", title: "Lịch cưới", note: "Mỗi lễ một khung. Ngày âm lịch tự tính theo ngày dương.", icon: <path d="M4 6h16v14H4zM4 10h16M9 3v4M15 3v4" /> },
  { id: "photos", label: "Ảnh", title: "Ảnh cưới", note: "Ảnh đầu tiên làm ảnh bìa. Ảnh gửi thẳng cho studio, dùng chung cho thiệp và video.", icon: <path d="M4 5h16v14H4zM4 15l5-5 4 4 3-3 4 4M15 9h.01" /> },
  { id: "extras", label: "Nhạc & mừng", title: "Nhạc nền & hộp mừng cưới", note: "Nhạc phát khi khách mở thiệp; tài khoản nhận mừng cưới của hai nhà.", icon: <path d="M9 18V5l11-2v13M9 18a3 3 0 1 1-6 0 3 3 0 0 1 6 0ZM20 16a3 3 0 1 1-6 0 3 3 0 0 1 6 0Z" /> },
  { id: "send", label: "Gửi studio", title: "Gửi cho studio", note: "Không cần tài khoản, không cần trả tiền trước. Studio liên hệ lại qua số điện thoại bạn để.", icon: <path d="m22 2-7 20-4-9-9-4Z M22 2 11 13" /> },
];

/** Bước trong thông báo lỗi của máy chủ (form cũ có 9 bước) → mục tương ứng của trình chỉnh sửa. */
const STEP_PANEL: Record<string, Panel> = { "1": "templates", "2": "couple", "3": "couple", "4": "events", "8": "photos", "9": "send" };

const money = (n: number) => `${n.toLocaleString("vi-VN")}đ`;
const SHOWN = 12;

export function ThiepEditor({ templates, library, price, studioName }: ThiepEditorProps) {
  const router = useRouter();
  const [d, setD] = useState<ThiepDraft | null>(null);
  const [panel, setPanel] = useState<Panel>("templates");
  const [savedLocal, setSavedLocal] = useState(true);
  const [error, setError] = useState("");
  const [pending, start] = useTransition();

  // Nháp trên máy; mẫu trên URL (?mau=tc-02) được ưu tiên
  useEffect(() => {
    const draft = loadDraft();
    const q = new URLSearchParams(location.search);
    const id = templateIdFrom(q.get("mau") ?? "");
    if (id) draft.templateId = id;
    setD(draft);
    if (q.get("muc") === "gui" || sessionStorage.getItem("tcw-thiep-jump") === "gui") {
      sessionStorage.removeItem("tcw-thiep-jump");
      setPanel("send");
    } else if (draft.templateId) setPanel("couple");
  }, []);

  useEffect(() => {
    if (!d) return;
    setSavedLocal(false);
    const t = setTimeout(() => setSavedLocal(saveDraft(d)), 400);
    return () => clearTimeout(t);
  }, [d]);

  if (!d) return <div className="h-dvh bg-[#f4f2ef]" />;

  const set = (patch: Partial<ThiepDraft>) => setD((x) => (x ? { ...x, ...patch } : x));
  const selected = templates.find((t) => t.id === d.templateId);
  type Missing = { text: string; panel: Panel };
  const missing = ([
    !selected && { text: "Chọn mẫu thiệp", panel: "templates" },
    (!d.groom.name.trim() || !d.bride.name.trim()) && { text: "Tên chú rể và cô dâu", panel: "couple" },
    !mainDate(d) && { text: "Ngày của ít nhất một lễ cưới", panel: "events" },
    !/^(\+84|0)\d{9,10}$/.test(d.phone.replace(/[\s.()-]/g, "")) && { text: "Số điện thoại / Zalo", panel: "send" },
  ] as (Missing | false)[]).filter((x): x is Missing => !!x);

  function submit() {
    setError("");
    start(async () => {
      const r = await submitThiepAction(JSON.stringify(d));
      if (r.error) {
        const step = /bước (\d)/.exec(r.error)?.[1];
        if (step && STEP_PANEL[step]) setPanel(STEP_PANEL[step]);
        setError(r.error.replace(/\s*\(bước \d\)/, ""));
        return;
      }
      clearDraft();
      router.push(`/don/${r.token}`);
    });
  }

  return (
    <EditorFrame
      backHref="/thiep"
      backLabel="Về thư viện mẫu thiệp"
      title="Thiệp cưới online"
      subtitle={selected ? `${templateCode(selected.id)} · ${selected.name}` : "Chưa chọn mẫu"}
      status={{ saving: false, saved: true, dirty: false }}
      badge={savedLocal ? { text: "Đã lưu nháp trên máy", cls: "bg-emerald-50 text-emerald-700" } : { text: "Đang lưu…", cls: "bg-zinc-100 text-zinc-600" }}
      presentLabel="Xem toàn màn hình"
      onPresent={() => window.open("/thiep#xem", "_blank")}
      saveLabel={pending ? "Đang gửi…" : "Gửi cho studio"}
      saveDisabled={pending}
      onSave={() => (panel === "send" && !missing.length ? submit() : setPanel("send"))}
      panels={PANELS}
      panel={panel}
      setPanel={setPanel}
      error={error}
      previewInfo={
        <>
          <span className="flex items-center gap-2">
            <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" /> Xem trước trực tiếp
            {!d.photos.length && <span className="rounded bg-amber-100 px-1.5 py-0.5 text-[11px] text-amber-800">Ảnh minh hoạ</span>}
          </span>
          <span>Bấm vào thiệp để thử nhạc, chỉ đường, xác nhận tham dự</span>
        </>
      }
      preview={<PhonePreview draft={d} />}
      controls={
        <>
          <p className="min-w-0 truncate text-sm text-zinc-600">{selected ? `${templateCode(selected.id)} · ${selected.category}` : "Chọn một mẫu để bắt đầu"}</p>
          <a href="/thiep#xem" target="_blank" rel="noopener" className="inline-flex min-h-10 shrink-0 items-center gap-2 rounded-full bg-zinc-900 px-4 text-sm font-semibold text-white hover:bg-black">
            <FullIcon /> Xem toàn màn hình
          </a>
        </>
      }
    >
      {panel === "templates" && (
        <TemplatesPanel
          templates={templates}
          value={d.templateId}
          onPick={(id) => {
            set({ templateId: id });
            history.replaceState(null, "", `?mau=${templateHash(id)}`);
          }}
        />
      )}
      {panel === "couple" && <CouplePanel d={d} setD={setD} />}
      {panel === "events" && <EventsPanel d={d} setD={setD} />}
      {panel === "photos" && <PhotosPanel d={d} set={set} />}
      {panel === "extras" && <ExtrasPanel d={d} setD={setD} library={library} />}
      {panel === "send" && <SendPanel d={d} set={set} price={price} studioName={studioName} missing={missing} setPanel={setPanel} onSubmit={submit} pending={pending} />}
    </EditorFrame>
  );
}

/* ---------------- Khung điện thoại xem trước ---------------- */

const PHONE_W = 390;
const PHONE_H = 844;
const BEZEL = 12;

function PhonePreview({ draft }: { draft: ThiepDraft }) {
  const wrap = useRef<HTMLDivElement>(null);
  const frame = useRef<HTMLIFrameElement>(null);
  const [scale, setScale] = useState(0.6);
  const latest = useRef(draft);
  latest.current = draft;

  useEffect(() => {
    const el = wrap.current;
    if (!el) return;
    const ro = new ResizeObserver(([e]) => {
      const { width, height } = e.contentRect;
      setScale(Math.max(0.3, Math.min(1, height / (PHONE_H + BEZEL * 2), width / (PHONE_W + BEZEL * 2))));
    });
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  // Gửi bản nháp mới vào khung (gõ liền tay thì gom lại, 250ms một lần)
  useEffect(() => {
    const post = () => frame.current?.contentWindow?.postMessage({ type: FRAME_MSG, draft: latest.current }, location.origin);
    const t = setTimeout(post, 250);
    return () => clearTimeout(t);
  }, [draft]);
  useEffect(() => {
    const on = (e: MessageEvent) => {
      if (e.origin === location.origin && e.data?.type === `${FRAME_MSG}-ready`) frame.current?.contentWindow?.postMessage({ type: FRAME_MSG, draft: latest.current }, location.origin);
    };
    window.addEventListener("message", on);
    return () => window.removeEventListener("message", on);
  }, []);

  const outerW = PHONE_W + BEZEL * 2;
  const outerH = PHONE_H + BEZEL * 2;
  return (
    <div ref={wrap} className="flex h-[36svh] w-full items-center justify-center self-stretch lg:h-auto">
      <div style={{ width: outerW * scale, height: outerH * scale }}>
        <div className="origin-top-left rounded-[48px] bg-zinc-900 shadow-[0_30px_70px_-25px_rgba(0,0,0,.55)] ring-1 ring-black/20" style={{ width: outerW, height: outerH, padding: BEZEL, transform: `scale(${scale})` }}>
          <iframe ref={frame} src="/thiep/khung-xem" title="Xem trước thiệp cưới" className="block h-full w-full rounded-[38px] bg-white" />
        </div>
      </div>
    </div>
  );
}

/* ---------------- Các bảng ---------------- */

function TemplatesPanel({ templates, value, onPick }: { templates: TplLite[]; value: string; onPick: (id: string) => void }) {
  const favs = useTemplateFavorites();
  const [cat, setCat] = useState("");
  const [all, setAll] = useState(false);
  const categories = useMemo(() => [...new Set(templates.map((t) => t.category))], [templates]);
  const list = useMemo(() => templates.filter((t) => (cat === "fav" ? favs.includes(t.id) : !cat || t.category === cat)), [templates, cat, favs]);
  const shown = useMemo(() => {
    if (all) return list;
    const first = list.slice(0, SHOWN);
    const sel = list.find((t) => t.id === value);
    if (sel && !first.includes(sel)) first.unshift(sel);
    return first;
  }, [list, all, value]);
  return (
    <>
      <div className="flex flex-wrap gap-1.5">
        <button type="button" onClick={() => setCat("")} className={chip(!cat)}>
          Tất cả ({templates.length})
        </button>
        <button type="button" onClick={() => setCat("fav")} className={`${chip(cat === "fav")} inline-flex items-center gap-1`}>
          <HeartIcon on size={12} /> Đã thích ({favs.filter((id) => templates.some((t) => t.id === id)).length})
        </button>
        {categories.map((c) => (
          <button key={c} type="button" onClick={() => setCat(c)} className={chip(cat === c)}>
            {c}
          </button>
        ))}
      </div>
      {shown.length ? (
        <ul className="grid grid-cols-2 gap-3">
          {shown.map((t) => {
            const on = t.id === value;
            return (
              <li key={t.id}>
                <button
                  type="button"
                  onClick={() => onPick(t.id)}
                  aria-pressed={on}
                  className={`block w-full cursor-pointer overflow-hidden rounded-xl border text-left transition focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-zinc-900/20 ${on ? "border-zinc-900 ring-2 ring-zinc-900/15" : "border-zinc-200 hover:border-zinc-400"}`}
                >
                  <TemplateThumb templateId={t.id} height={230} />
                  <span className="block px-2.5 pb-2 pt-1.5">
                    <span className="flex items-center gap-1 text-[13px] font-semibold leading-tight">
                      {templateCode(t.id)}
                      {favs.includes(t.id) && (
                        <span className="text-[#c0392b]">
                          <HeartIcon on size={11} />
                        </span>
                      )}
                      {on && <span className="ml-auto rounded-full bg-zinc-900 px-1.5 py-0.5 text-[10px] text-white">Đang dùng</span>}
                    </span>
                    <span className="block truncate text-[11px] text-zinc-500">{t.name}</span>
                  </span>
                </button>
              </li>
            );
          })}
        </ul>
      ) : (
        <p className="text-sm text-zinc-500">{cat === "fav" ? "Bạn chưa thả tim mẫu nào. Thả tim ở thư viện mẫu để lọc nhanh tại đây." : "Chưa có mẫu trong mục này."}</p>
      )}
      {!all && list.length > shown.length && (
        <button type="button" onClick={() => setAll(true)} className="btn btn-outline min-h-11 w-full">
          Xem tất cả {list.length} mẫu
        </button>
      )}
    </>
  );
}

type SetD = React.Dispatch<React.SetStateAction<ThiepDraft | null>>;

function CouplePanel({ d, setD }: { d: ThiepDraft; setD: SetD }) {
  const person = (who: "groom" | "bride", k: keyof ThiepDraft["groom"], v: string) => setD((x) => (x ? { ...x, [who]: { ...x[who], [k]: v } } : x));
  return (
    <>
      <button
        type="button"
        onClick={() => {
          if (d.groom.name && !confirm("Thay thông tin đang điền bằng thông tin mẫu?")) return;
          setD({ ...sampleDraft(d.templateId), photos: d.photos, phone: d.phone, contactName: d.contactName });
        }}
        className="btn btn-outline min-h-10 w-full text-sm"
      >
        Điền thử thông tin mẫu
      </button>
      <Group title="Cô dâu & chú rể">
        <div className="grid grid-cols-2 gap-3">
          <Field label="Tên chú rể">
            <input className="input" value={d.groom.name} onChange={(e) => person("groom", "name", e.target.value)} maxLength={60} placeholder={DEMO_COUPLE.groom} />
          </Field>
          <Field label="Thứ bậc">
            <input className="input" value={d.groom.rank} onChange={(e) => person("groom", "rank", e.target.value)} maxLength={40} placeholder="Trưởng nam" />
          </Field>
          <Field label="Tên cô dâu">
            <input className="input" value={d.bride.name} onChange={(e) => person("bride", "name", e.target.value)} maxLength={60} placeholder={DEMO_COUPLE.bride} />
          </Field>
          <Field label="Thứ bậc">
            <input className="input" value={d.bride.rank} onChange={(e) => person("bride", "rank", e.target.value)} maxLength={40} placeholder="Út nữ" />
          </Field>
        </div>
      </Group>
      {(["groom", "bride"] as const).map((who) => (
        <Group key={who} title={`Gia đình nhà ${who === "groom" ? "trai" : "gái"}`}>
          <div className="grid grid-cols-2 gap-3">
            <Field label="Họ tên bố">
              <input className="input" value={d[who].father} onChange={(e) => person(who, "father", e.target.value)} maxLength={80} placeholder="Ông …" />
            </Field>
            <Field label="Họ tên mẹ">
              <input className="input" value={d[who].mother} onChange={(e) => person(who, "mother", e.target.value)} maxLength={80} placeholder="Bà …" />
            </Field>
          </div>
          <Field label="Địa chỉ">
            <input className="input" value={d[who].address} onChange={(e) => person(who, "address", e.target.value)} maxLength={200} />
          </Field>
        </Group>
      ))}
    </>
  );
}

function EventsPanel({ d, setD }: { d: ThiepDraft; setD: SetD }) {
  const event = (i: number, patch: Partial<ThiepDraft["events"][number]>) =>
    setD((x) => {
      if (!x) return x;
      const events = x.events.map((e, j) => {
        if (j !== i) return e;
        const next = { ...e, ...patch };
        // Ngày âm tự tính theo ngày dương nếu khách chưa tự sửa
        if (patch.date !== undefined && (!e.lunar || e.lunar === lunarText(e.date))) next.lunar = lunarText(patch.date);
        return next;
      });
      return { ...x, events };
    });
  const remove = (i: number) => setD((x) => (x ? { ...x, events: x.events.filter((_, j) => j !== i) } : x));
  const move = (i: number, dir: number) =>
    setD((x) => {
      if (!x) return x;
      const j = i + dir;
      if (j < 0 || j >= x.events.length) return x;
      const events = [...x.events];
      [events[i], events[j]] = [events[j], events[i]];
      return { ...x, events };
    });
  return (
    <>
      {d.events.map((e, i) => (
        <section key={e.id} className="space-y-3 rounded-xl border border-zinc-200 p-3.5">
          <div className="flex items-center gap-1">
            <h3 className="min-w-0 flex-1 truncate text-sm font-semibold">{e.title || `Sự kiện ${i + 1}`}</h3>
            <button type="button" disabled={i === 0} onClick={() => move(i, -1)} className="h-8 w-8 cursor-pointer rounded-lg text-xs text-zinc-500 hover:bg-zinc-100 disabled:opacity-30" aria-label={`Đưa ${e.title || "sự kiện"} lên trước`}>
              ↑
            </button>
            <button type="button" onClick={() => remove(i)} className="h-8 cursor-pointer rounded-lg px-2 text-xs text-zinc-500 hover:bg-red-50 hover:text-red-700">
              Bỏ
            </button>
          </div>
          <Field label="Tên sự kiện">
            <input className="input" value={e.title} onChange={(ev) => event(i, { title: ev.target.value })} maxLength={60} placeholder="Lễ Thành Hôn" />
          </Field>
          <div className="grid grid-cols-[1fr_7rem] gap-3">
            <Field label="Ngày dương">
              <input type="date" className="input tcw-native-dt min-w-0" value={e.date} onChange={(ev) => event(i, { date: ev.target.value })} />
            </Field>
            <Field label="Giờ">
              <input type="time" className="input tcw-native-dt min-w-0" value={e.time} onChange={(ev) => event(i, { time: ev.target.value })} />
            </Field>
          </div>
          <Field label="Ngày âm (tự tính, sửa được)">
            <input className="input" value={e.lunar} onChange={(ev) => event(i, { lunar: ev.target.value })} maxLength={80} />
          </Field>
          <Field label="Tên địa điểm">
            <input className="input" value={e.venue} onChange={(ev) => event(i, { venue: ev.target.value })} maxLength={120} placeholder="Tư gia nhà trai" />
          </Field>
          <Field label="Địa chỉ">
            <input className="input" value={e.address} onChange={(ev) => event(i, { address: ev.target.value })} maxLength={200} />
          </Field>
          <Field label="Link Google Maps (nếu có)">
            <input type="url" className="input" value={e.mapUrl} onChange={(ev) => event(i, { mapUrl: ev.target.value })} maxLength={500} placeholder="https://maps.app.goo.gl/…" />
          </Field>
        </section>
      ))}
      {d.events.length < 8 && (
        <button type="button" onClick={() => setD((x) => (x ? { ...x, events: [...x.events, emptyEvent()] } : x))} className="min-h-11 w-full cursor-pointer rounded-xl border border-dashed border-zinc-300 text-sm font-medium hover:border-zinc-600">
          + Thêm sự kiện
        </button>
      )}
    </>
  );
}

function PhotosPanel({ d, set }: { d: ThiepDraft; set: (p: Partial<ThiepDraft>) => void }) {
  const [progress, setProgress] = useState<{ done: number; total: number } | null>(null);
  const [errors, setErrors] = useState<string[]>([]);
  const input = useRef<HTMLInputElement>(null);
  const latest = useRef(d.photos);
  latest.current = d.photos;
  const photos = d.photos;
  const room = MAX_THIEP_PHOTOS - photos.length;

  async function add(files: File[]) {
    const list = files.filter((f) => f.type.startsWith("image/")).slice(0, room);
    if (!list.length) return;
    setErrors([]);
    setProgress({ done: 0, total: list.length });
    const errs: string[] = [];
    let next = 0;
    const results: (string | null)[] = new Array(list.length).fill(null);
    const worker = async () => {
      while (next < list.length) {
        const i = next++;
        try {
          results[i] = await uploadThiepPhoto(list[i]);
        } catch (e) {
          errs.push((e as Error).message);
        }
        setProgress((p) => p && { ...p, done: p.done + 1 });
      }
    };
    await Promise.all([worker(), worker(), worker()]);
    set({ photos: [...latest.current, ...results.filter((u): u is string => !!u)].slice(0, MAX_THIEP_PHOTOS) });
    setErrors(errs);
    setProgress(null);
  }

  const toFront = (i: number) => set({ photos: [photos[i], ...photos.filter((_, j) => j !== i)] });
  const moveLeft = (i: number) => {
    const next = [...photos];
    [next[i - 1], next[i]] = [next[i], next[i - 1]];
    set({ photos: next });
  };

  return (
    <>
      <button
        type="button"
        disabled={!!progress || room <= 0}
        onClick={() => input.current?.click()}
        onDragOver={(e) => e.preventDefault()}
        onDrop={(e) => {
          e.preventDefault();
          add([...e.dataTransfer.files]);
        }}
        className="flex min-h-24 w-full cursor-pointer flex-col items-center justify-center rounded-xl border-2 border-dashed border-zinc-300 bg-zinc-50 p-4 text-center hover:border-zinc-500 disabled:cursor-default disabled:opacity-60"
      >
        <span className="text-sm font-semibold">{progress ? `Đang tải ${progress.done}/${progress.total} ảnh…` : room > 0 ? "Chọn ảnh hoặc kéo thả vào đây" : `Đã đủ ${MAX_THIEP_PHOTOS} ảnh`}</span>
        <span className="mt-1 text-xs text-zinc-500">
          {photos.length}/{MAX_THIEP_PHOTOS} ảnh · nên chọn 10–20 ảnh đẹp nhất
        </span>
      </button>
      <input ref={input} type="file" accept="image/*" multiple className="hidden" onChange={(e) => add([...(e.target.files ?? [])]).finally(() => (e.target.value = ""))} />
      {errors.length > 0 && (
        <ul role="alert" className="space-y-1 text-sm text-red-700">
          {errors.map((e, i) => (
            <li key={i}>{e}</li>
          ))}
        </ul>
      )}
      {photos.length > 0 ? (
        <ul className="grid grid-cols-3 gap-2">
          {photos.map((u, i) => (
            <li key={u} className="group relative aspect-square overflow-hidden rounded-lg bg-zinc-100">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={u} alt={`Ảnh ${i + 1}`} className="h-full w-full object-cover" />
              {i === 0 ? (
                <span className="absolute left-1 top-1 rounded bg-black/65 px-1.5 text-[10px] font-semibold text-white">Ảnh bìa</span>
              ) : (
                <button type="button" onClick={() => toFront(i)} className="absolute left-1 top-1 cursor-pointer rounded bg-white/90 px-1.5 text-[10px] font-semibold shadow">
                  Làm bìa
                </button>
              )}
              <button type="button" onClick={() => set({ photos: photos.filter((x) => x !== u) })} aria-label={`Bỏ ảnh ${i + 1}`} className="absolute right-1 top-1 grid h-6 w-6 cursor-pointer place-items-center rounded-full bg-white/90 text-xs shadow">
                ✕
              </button>
              {i > 0 && (
                <button type="button" onClick={() => moveLeft(i)} aria-label={`Đưa ảnh ${i + 1} lên trước`} className="absolute bottom-1 left-1 grid h-6 w-6 cursor-pointer place-items-center rounded-full bg-white/90 text-xs shadow">
                  ◀
                </button>
              )}
            </li>
          ))}
        </ul>
      ) : (
        <p className="text-sm text-zinc-500">Chưa có ảnh, thiệp xem trước đang dùng ảnh minh hoạ.</p>
      )}
      <Field label="Hoặc dán link ảnh (Google Drive, Google Photos, Zalo…)">
        <textarea className="input min-h-16" value={d.photoLinks} onChange={(e) => set({ photoLinks: e.target.value })} maxLength={1000} />
      </Field>
      <p className="-mt-3 text-xs text-zinc-500">Link Google Drive nhớ để chế độ “Bất kỳ ai có đường liên kết đều xem được”.</p>
    </>
  );
}

function ExtrasPanel({ d, setD, library }: { d: ThiepDraft; setD: SetD; library: { id: string; name: string }[] }) {
  const set = (patch: Partial<ThiepDraft>) => setD((x) => (x ? { ...x, ...patch } : x));
  const gift = (who: "groom" | "bride", patch: Partial<DraftGift>) => setD((x) => (x ? { ...x, gifts: { ...x.gifts, [who]: { ...x.gifts[who], ...patch } } } : x));
  return (
    <>
      <Group title="Nhạc nền thiệp">
        <select value={d.music} onChange={(e) => set({ music: e.target.value })} className="input min-h-11" aria-label="Bài hát">
          <option value="">Để studio chọn giúp</option>
          {library.length > 0 && (
            <optgroup label="Thư viện nhạc">
              {library.map((t) => (
                <option key={t.id} value={`lib:${t.id}`}>
                  {t.name}
                </option>
              ))}
            </optgroup>
          )}
          <optgroup label="Nhạc không lời có sẵn">
            {TRACKS.map((t) => (
              <option key={t.id} value={`track:${t.id}`}>
                {t.name} – {t.by}
              </option>
            ))}
          </optgroup>
          <option value="other">Bài khác (ghi ở mục Gửi studio)</option>
        </select>
        <Field label="Hoặc dán link YouTube bài hát">
          <input type="url" className="input" value={d.musicYoutube} onChange={(e) => set({ musicYoutube: e.target.value })} maxLength={300} placeholder="https://youtube.com/…" />
        </Field>
      </Group>
      {(["groom", "bride"] as const).map((who) => (
        <Group key={who} title={`Mừng cưới nhà ${who === "groom" ? "trai" : "gái"} (không bắt buộc)`}>
          <Field label="Chủ tài khoản">
            <input className="input" value={d.gifts[who].name} onChange={(e) => gift(who, { name: e.target.value })} maxLength={80} />
          </Field>
          <div className="grid grid-cols-2 gap-3">
            <Field label="Ngân hàng">
              <input className="input" value={d.gifts[who].bank} onChange={(e) => gift(who, { bank: e.target.value })} maxLength={80} placeholder="Vietcombank" />
            </Field>
            <Field label="Số tài khoản">
              <input className="input" value={d.gifts[who].number} onChange={(e) => gift(who, { number: e.target.value.replace(/[^\dA-Za-z]/g, "") })} maxLength={30} inputMode="numeric" />
            </Field>
          </div>
          <QrUpload value={d.gifts[who].qr} onChange={(qr) => gift(who, { qr })} />
        </Group>
      ))}
    </>
  );
}

function QrUpload({ value, onChange }: { value: string; onChange: (url: string) => void }) {
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  const input = useRef<HTMLInputElement>(null);
  return (
    <div className="flex flex-wrap items-center gap-3">
      {value && (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={value} alt="Ảnh mã QR" className="h-14 w-14 rounded-lg border object-cover" />
      )}
      <button type="button" disabled={busy} onClick={() => input.current?.click()} className="btn btn-outline min-h-10 px-3 text-sm">
        {busy ? "Đang tải…" : value ? "Đổi ảnh QR" : "Tải ảnh mã QR ngân hàng"}
      </button>
      {value && (
        <button type="button" onClick={() => onChange("")} className="min-h-10 cursor-pointer px-2 text-sm text-zinc-500 hover:text-red-700">
          Xoá
        </button>
      )}
      {err && <p className="w-full text-xs text-red-700">{err}</p>}
      <input
        ref={input}
        type="file"
        accept="image/*"
        className="hidden"
        onChange={async (e) => {
          const f = e.target.files?.[0];
          e.target.value = "";
          if (!f) return;
          setBusy(true);
          setErr("");
          try {
            onChange(await uploadThiepPhoto(f, 1200));
          } catch (x) {
            setErr((x as Error).message);
          } finally {
            setBusy(false);
          }
        }}
      />
    </div>
  );
}

function SendPanel({
  d,
  set,
  price,
  studioName,
  missing,
  setPanel,
  onSubmit,
  pending,
}: {
  d: ThiepDraft;
  set: (p: Partial<ThiepDraft>) => void;
  price: ThiepEditorProps["price"];
  studioName: string;
  missing: { text: string; panel: Panel }[];
  setPanel: (p: Panel) => void;
  onSubmit: () => void;
  pending: boolean;
}) {
  return (
    <>
      <Group title="Liên hệ">
        <Field label="Tên người liên hệ">
          <input className="input" value={d.contactName} onChange={(e) => set({ contactName: e.target.value })} maxLength={80} autoComplete="name" />
        </Field>
        <Field label="Số điện thoại / Zalo">
          <input type="tel" className="input" value={d.phone} onChange={(e) => set({ phone: e.target.value })} maxLength={20} inputMode="tel" autoComplete="tel" placeholder="09xx xxx xxx" required />
        </Field>
        <Field label="Yêu cầu thêm">
          <textarea className="input min-h-20" value={d.note} onChange={(e) => set({ note: e.target.value })} maxLength={2000} placeholder="Tên bài hát khác, màu sắc mong muốn, lời mời riêng…" />
        </Field>
      </Group>

      <Group title="Video slideshow chiếu tiệc (không bắt buộc)">
        <label className="flex min-h-11 cursor-pointer items-center justify-between gap-3 text-sm">
          <span>
            <span className="block font-medium">Làm thêm video slideshow</span>
            <span className="block text-xs text-zinc-500">Dùng chung tên, ngày cưới và ảnh với thiệp</span>
          </span>
          <input type="checkbox" className="h-5 w-5 accent-zinc-900" checked={d.slideshow} onChange={(e) => set({ slideshow: e.target.checked })} />
        </label>
        {d.slideshow && (
          <>
            <select value={d.slideshowId} onChange={(e) => set({ slideshowId: e.target.value })} className="input min-h-11" aria-label="Mẫu video">
              <option value="">Để studio chọn giúp</option>
              {SLIDE_STYLES.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.code} · {s.script.label} · {s.motion.label} · {s.palette.name}
                </option>
              ))}
            </select>
            <a href="/#slideshow" target="_blank" rel="noopener" className="text-sm font-medium underline-offset-4 hover:underline">
              Xem các mẫu video ↗
            </a>
          </>
        )}
      </Group>

      {(price.price > 0 || price.intro) && (
        <Group title="Phí làm thiệp">
          {price.price > 0 && (
            <p className="text-sm text-zinc-700">
              <strong>{money(price.price)}</strong>
              {price.deposit > 0 ? ` · đặt cọc ${money(price.deposit)} sau khi studio xác nhận` : ""}. Bạn chỉ thanh toán sau khi gửi thông tin và trao đổi với {studioName}.
            </p>
          )}
          {price.intro && <p className="whitespace-pre-line text-sm text-zinc-600">{price.intro}</p>}
        </Group>
      )}

      <Group title="Kiểm tra trước khi gửi">
        {missing.length ? (
          <ul className="space-y-1.5">
            {missing.map((m) => (
              <li key={m.text}>
                <button type="button" onClick={() => setPanel(m.panel)} className="flex w-full cursor-pointer items-center gap-2 rounded-lg bg-amber-50 px-3 py-2 text-left text-sm text-amber-900 hover:bg-amber-100">
                  <span className="grid h-5 w-5 shrink-0 place-items-center rounded-full border border-amber-400 text-[10px]" aria-hidden />
                  Còn thiếu: {m.text}
                  <span className="ml-auto text-xs underline">Điền</span>
                </button>
              </li>
            ))}
          </ul>
        ) : (
          <p className="rounded-lg bg-emerald-50 px-3 py-2 text-sm text-emerald-800">Đủ thông tin cần thiết. Ảnh và nhạc có thể bổ sung sau khi studio liên hệ.</p>
        )}
        <button type="button" onClick={onSubmit} disabled={pending || missing.length > 0} className="btn btn-primary min-h-12 w-full text-base">
          {pending ? "Đang gửi…" : "Gửi cho studio"}
        </button>
        <p className="text-xs text-zinc-500">Bản nháp được lưu trên máy này, điền dở có thể quay lại sau.</p>
      </Group>
    </>
  );
}
