// Luồng khách chọn mẫu & điền thông tin làm thiệp ở /thiep (không cần tài khoản).
// Dùng được cả client lẫn server.

import { DEMO_COUPLE, DEMO_PHOTOS, EFFECT_LABELS, SECTION_LABELS, defaultInvitationData, demoInvitationData, uid, unsplash, youtubeId, type EffectKind, type InvitationData, type SectionKey } from "@/lib/invitation";
import { findBank } from "@/lib/vnBanks";
import { cleanFrame, isDefaultFrame, type FrameMap } from "@/lib/imageFrame";
import { lunarText } from "@/lib/lunar";
import { ALL_PALETTES } from "@/templates/palettes";
import { nearestLook, type SlideLook } from "@/lib/slideLooks";
import { TEMPLATES, type TemplateDef } from "@/templates/registry";

/* ------------------------------ Mã mẫu ------------------------------ */

/** Mã ngắn hiển thị cho khách và dùng trên URL: TC-01, TC-02… (theo thứ tự trong registry, chỉ thêm vào cuối). */
export function templateCode(id: string) {
  const i = TEMPLATES.findIndex((t) => t.id === id);
  return i < 0 ? "" : `TC-${String(i + 1).padStart(2, "0")}`;
}

/** Nhận "tc-02", "TC-02" hoặc id gốc ("classic-ivory"), trả về id gốc. */
export function templateIdFrom(codeOrId: string) {
  const s = decodeURIComponent(codeOrId).trim().toLowerCase();
  const m = /^tc-(\d{1,3})$/.exec(s);
  if (m) return TEMPLATES[Number(m[1]) - 1]?.id ?? "";
  return TEMPLATES.some((t) => t.id === s) ? s : "";
}

export const templateHash = (id: string) => templateCode(id).toLowerCase();

/**
 * Biến thể màu đã bỏ khỏi thư viện mẫu: đổi về thiết kế gốc, giữ màu chủ đạo của biến thể
 * (bản nháp cũ, link /thiep#tc-xx cũ). Không phải biến thể thì giữ nguyên.
 */
export function baseOfVariant(id: string): { id: string; primary: string } {
  const t = TEMPLATES.find((x) => x.id === id);
  return t?.baseId ? { id: t.baseId, primary: t.colors.primary } : { id, primary: "" };
}

/** Dữ liệu gọn của một mẫu để gửi xuống trình duyệt (thư viện mẫu, trang chủ). */
export function toTplLite(t: TemplateDef & { isPremium: boolean }) {
  const base = t.baseId ? TEMPLATES.find((x) => x.id === t.baseId) : undefined;
  return {
    id: t.id,
    name: t.name,
    description: t.description,
    category: t.category,
    premium: t.isPremium,
    fonts: fontLabel(t),
    design: (base ?? t).name,
    color: t.colorName ?? "Màu gốc",
  };
}

/** Tên font hiển thị gọn: "'Playfair Display', serif" → "Playfair Display". */
export const fontLabel = (t: Pick<TemplateDef, "fonts">) =>
  [t.fonts.heading, t.fonts.script].map((f) => f.split(",")[0].replace(/['"]/g, "").trim()).filter((v, i, a) => a.indexOf(v) === i).join(" · ");

/** Mô tả ngắn một mẫu: bộ sưu tập · tông màu. */
export const templateMeta = (t: Pick<TemplateDef, "category" | "name">) => `${t.category} · ${t.name}`;

/* ------------------------------ Bản nháp ------------------------------ */

export type DraftEvent = { id: string; title: string; date: string; time: string; lunar: string; venue: string; address: string; mapUrl: string };
/** bankCode: mã VietQR chọn trong danh sách ngân hàng (có thì thiệp tự tạo mã QR chuyển khoản). */
export type DraftGift = { name: string; bank: string; bankCode: string; number: string; qr: string };
export type DraftPerson = { name: string; rank: string; father: string; mother: string; address: string; bio: string; photo: string };
export type DraftStory = { id: string; date: string; title: string; content: string; photo: string };
export type DraftSchedule = { id: string; time: string; title: string; description: string };
export type DraftFaq = { id: string; q: string; a: string };

/** Các phần khách được tự tắt (phần nội dung như chuyện tình, hỏi đáp… tự bật khi có nội dung). */
export const HIDEABLE_SECTIONS: SectionKey[] = ["couple", "families", "calendar", "gallery", "rsvp", "wishes", "gift"];
export const MAX_DRAFT_ITEMS = { story: 8, schedule: 10, faqs: 8, colors: 6 } as const;

/** Ba vị trí ảnh lớn trên thiệp. Giá trị: "" = tự động, "none" = không dùng (chỉ ảnh giữa thiệp), còn lại là URL ảnh đã tải. */
export type PhotoSlot = "cover" | "feature" | "thanks";
/** Điểm cần giữ khi cắt ảnh cho vừa khung, dạng CSS object-position "x% y%" (vd gương mặt hai bạn). */
export type SlotFocus = string;
export const PHOTO_SLOTS: { id: PhotoSlot; name: string; note: string; optional?: boolean }[] = [
  { id: "cover", name: "Ảnh bìa", note: "Ảnh đầu tiên khách thấy khi mở thiệp" },
  { id: "feature", name: "Ảnh lớn giữa thiệp", note: "Ảnh tràn màn hình, nằm trước album", optional: true },
  { id: "thanks", name: "Ảnh lời cảm ơn", note: "Ảnh nền phần cảm ơn cuối thiệp" },
];
export const FOCUS_CENTER = "50% 50%";
/** Bản nháp cũ lưu "top" / "center" / "bottom": đổi sang điểm tương ứng. */
const LEGACY_FOCUS: Record<string, string> = { top: "50% 22%", center: FOCUS_CENTER, bottom: "50% 78%" };
export function cleanFocus(v: unknown): SlotFocus {
  if (typeof v !== "string") return FOCUS_CENTER;
  if (LEGACY_FOCUS[v]) return LEGACY_FOCUS[v];
  const m = /^(\d{1,3}(?:\.\d+)?)% (\d{1,3}(?:\.\d+)?)%$/.exec(v);
  if (!m) return FOCUS_CENTER;
  const c = (n: string) => Math.round(Math.min(100, Math.max(0, Number(n))));
  return `${c(m[1])}% ${c(m[2])}%`;
}

/** Ảnh thật sự dùng cho từng vị trí: ảnh khách chọn (nếu còn trong danh sách), không thì tự chọn như trước. */
export function resolveSlots(d: Pick<ThiepDraft, "slots">, photos: string[]): Record<PhotoSlot, string> {
  const auto: Record<PhotoSlot, string> = { cover: photos[0] ?? "", feature: photos[1] ?? "", thanks: photos[photos.length - 1] ?? "" };
  const pick = (k: PhotoSlot) => (d.slots[k] === "none" ? "" : d.slots[k] && photos.includes(d.slots[k]) ? d.slots[k] : auto[k]);
  return { cover: pick("cover"), feature: pick("feature"), thanks: pick("thanks") };
}

export type ThiepDraft = {
  templateId: string;
  groom: DraftPerson;
  bride: DraftPerson;
  /** Chữ trên thiệp; để trống = dùng câu mặc định. */
  headline: string;
  invitationText: string;
  closingText: string;
  quote: { text: string; author: string };
  story: DraftStory[];
  schedule: DraftSchedule[];
  faqs: DraftFaq[];
  dressNote: string;
  dressColors: string[];
  videoUrl: string;
  /** "" = theo mẫu. */
  effect: string;
  primaryColor: string;
  hidden: string[];
  slots: Record<PhotoSlot, string>;
  slotFocus: Record<PhotoSlot, SlotFocus>;
  /** Ảnh đã tải nhưng không đưa vào album. */
  albumOff: string[];
  /** Cách căn ảnh khách kéo chỉnh ngay trên thiệp xem trước (khoá vị trí như data.frames của thiệp). */
  frames: FrameMap;
  events: DraftEvent[];
  gifts: { groom: DraftGift; bride: DraftGift };
  /** "" = để studio chọn; "track:<id>" nhạc dựng sẵn; "lib:<id>" thư viện nhạc; "other" bài khác */
  music: string;
  musicYoutube: string;
  slideshow: boolean;
  slideshowId: string;
  /** Ảnh đã tải lên (/api/files/... hoặc Vercel Blob). */
  photos: string[];
  photoLinks: string;
  contactName: string;
  phone: string;
  note: string;
};

const emptyGift = (): DraftGift => ({ name: "", bank: "", bankCode: "", number: "", qr: "" });
const emptyPerson = (): DraftPerson => ({ name: "", rank: "", father: "", mother: "", address: "", bio: "", photo: "" });
export const emptyEvent = (title = ""): DraftEvent => ({ id: uid(), title, date: "", time: "", lunar: "", venue: "", address: "", mapUrl: "" });

export function emptyDraft(templateId = ""): ThiepDraft {
  return {
    templateId,
    groom: emptyPerson(),
    bride: emptyPerson(),
    headline: "",
    invitationText: "",
    closingText: "",
    quote: { text: "", author: "" },
    story: [],
    schedule: [],
    faqs: [],
    dressNote: "",
    dressColors: [],
    videoUrl: "",
    effect: "",
    primaryColor: "",
    hidden: [],
    slots: { cover: "", feature: "", thanks: "" },
    slotFocus: { cover: FOCUS_CENTER, feature: FOCUS_CENTER, thanks: FOCUS_CENTER },
    albumOff: [],
    frames: {},
    events: [emptyEvent("Lễ Vu Quy"), emptyEvent("Lễ Thành Hôn"), emptyEvent("Tiệc Cưới")],
    gifts: { groom: emptyGift(), bride: emptyGift() },
    music: "",
    musicYoutube: "",
    slideshow: false,
    slideshowId: "",
    photos: [],
    photoLinks: "",
    contactName: "",
    phone: "",
    note: "",
  };
}

/** Thông tin mẫu để khách "Điền thử" và xem ngay thiệp trông thế nào. */
export function sampleDraft(templateId: string): ThiepDraft {
  const d = emptyDraft(templateId);
  const ev = (title: string, date: string, time: string, venue: string, address: string): DraftEvent => ({ ...emptyEvent(title), date, time, lunar: lunarText(date), venue, address });
  const demo = demoInvitationData();
  return {
    ...d,
    groom: { ...emptyPerson(), name: DEMO_COUPLE.groom, rank: "Trưởng nam", father: "Ông Trần Văn Hùng", mother: "Bà Nguyễn Thị Lan", address: "Phường Hưng Bình, TP Vinh, Nghệ An", bio: demo.groom.bio },
    bride: { ...emptyPerson(), name: DEMO_COUPLE.bride, rank: "Út nữ", father: "Ông Lê Quang Minh", mother: "Bà Phạm Thị Hoa", address: "Thị trấn Nghi Xuân, Hà Tĩnh", bio: demo.bride.bio },
    invitationText: demo.invitationText,
    closingText: demo.closingText,
    quote: { ...demo.quote },
    // Ảnh của chuyện tình để trống: khi xem trước dùng ảnh minh hoạ
    story: demo.story.map((x) => ({ id: uid(), date: x.date, title: x.title, content: x.content, photo: "" })),
    schedule: demo.schedule.map((x) => ({ ...x, id: uid() })),
    faqs: demo.faqs.map((x) => ({ ...x, id: uid() })),
    dressNote: demo.dressCode.note,
    dressColors: [...demo.dressCode.colors],
    events: [
      ev("Lễ Vu Quy", "2027-01-09", "08:30", "Tư gia nhà gái", "Thị trấn Nghi Xuân, Hà Tĩnh"),
      ev("Lễ Thành Hôn", "2027-01-10", "09:00", "Tư gia nhà trai", "Phường Hưng Bình, TP Vinh, Nghệ An"),
      ev("Tiệc Cưới", "2027-01-10", "17:30", "Trung tâm tiệc cưới Hoa Sen", "Đường Lê Hồng Phong, TP Vinh, Nghệ An"),
    ],
  };
}

/** Khoá vị trí ảnh khách được căn: ảnh lớn, ảnh riêng, chuyện tình, album (ảnh đã tải lên). */
const FRAME_KEY = /^(cover|feature|thanks|groom\.photo|bride\.photo|story\.[\w-]{1,40})$/;
const MAX_FRAMES = 60;
function draftFrames(raw: unknown): FrameMap {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return {};
  const out: FrameMap = {};
  for (const [k, v] of Object.entries(raw as Record<string, unknown>)) {
    if (Object.keys(out).length >= MAX_FRAMES) break;
    const ok = FRAME_KEY.test(k) || (k.startsWith("gallery:") && !!safeFile(k.slice(8)));
    const f = ok ? cleanFrame(v) : null;
    // Thiệp xem trên điện thoại: chỉ giữ một cách căn chung (bỏ bản riêng cho điện thoại)
    if (f && !isDefaultFrame(f)) out[k] = { x: f.x, y: f.y, z: f.z, fit: f.fit };
  }
  return out;
}

/** Đọc bản nháp lưu trên máy, trộn với mặc định để luôn đủ trường. */
export function normalizeDraft(raw: unknown): ThiepDraft {
  const base = emptyDraft();
  if (!raw || typeof raw !== "object") return base;
  const r = raw as Partial<ThiepDraft>;
  const str = (v: unknown, max = 300) => (typeof v === "string" ? v.slice(0, max) : "");
  const person = (p: unknown): DraftPerson => {
    const x = (p ?? {}) as Record<string, unknown>;
    return { name: str(x.name, 60), rank: str(x.rank, 40), father: str(x.father, 80), mother: str(x.mother, 80), address: str(x.address, 200), bio: str(x.bio, 400), photo: safeFile(str(x.photo)) };
  };
  const gift = (g: unknown): DraftGift => {
    const x = (g ?? {}) as Record<string, unknown>;
    const code = str(x.bankCode, 20);
    return { name: str(x.name, 80), bank: str(x.bank, 80), bankCode: findBank(code) ? code : "", number: str(x.number, 30), qr: safeFile(str(x.qr)) };
  };
  const list = <T,>(v: unknown, max: number, map: (x: Record<string, unknown>) => T) => (Array.isArray(v) ? v.slice(0, max).map((e) => map((e ?? {}) as Record<string, unknown>)) : []);
  const q = (r.quote ?? {}) as Record<string, unknown>;
  const slotsOf = (v: unknown): Record<PhotoSlot, string> => {
    const x = (v ?? {}) as Record<string, unknown>;
    const one = (k: PhotoSlot) => (k === "feature" && x[k] === "none" ? "none" : safeFile(str(x[k])));
    return { cover: one("cover"), feature: one("feature"), thanks: one("thanks") };
  };
  const focusOf = (v: unknown): Record<PhotoSlot, SlotFocus> => {
    const x = (v ?? {}) as Record<string, unknown>;
    return { cover: cleanFocus(x.cover), feature: cleanFocus(x.feature), thanks: cleanFocus(x.thanks) };
  };
  const variant = baseOfVariant(str(r.templateId, 60));
  const hex = (v: unknown) => (/^#[0-9a-f]{6}$/i.test(str(v)) ? str(v).toLowerCase() : "");
  const events = Array.isArray(r.events)
    ? r.events.slice(0, 8).map((e) => {
        const x = (e ?? {}) as Record<string, unknown>;
        return {
          id: str(x.id, 40) || uid(),
          title: str(x.title, 60),
          date: /^\d{4}-\d{2}-\d{2}$/.test(str(x.date)) ? str(x.date) : "",
          time: /^\d{2}:\d{2}$/.test(str(x.time)) ? str(x.time) : "",
          lunar: str(x.lunar, 80),
          venue: str(x.venue, 120),
          address: str(x.address, 200),
          mapUrl: /^https:\/\//.test(str(x.mapUrl)) ? str(x.mapUrl, 500) : "",
        };
      })
    : base.events;
  return {
    templateId: variant.id,
    groom: person(r.groom),
    bride: person(r.bride),
    headline: str(r.headline, 60),
    invitationText: str(r.invitationText, 600),
    closingText: str(r.closingText, 400),
    quote: { text: str(q.text, 300), author: str(q.author, 80) },
    story: list(r.story, MAX_DRAFT_ITEMS.story, (x) => ({ id: str(x.id, 40) || uid(), date: str(x.date, 40), title: str(x.title, 80), content: str(x.content, 600), photo: safeFile(str(x.photo)) })),
    schedule: list(r.schedule, MAX_DRAFT_ITEMS.schedule, (x) => ({ id: str(x.id, 40) || uid(), time: str(x.time, 20), title: str(x.title, 80), description: str(x.description, 200) })),
    faqs: list(r.faqs, MAX_DRAFT_ITEMS.faqs, (x) => ({ id: str(x.id, 40) || uid(), q: str(x.q, 160), a: str(x.a, 500) })),
    dressNote: str(r.dressNote, 300),
    dressColors: Array.isArray(r.dressColors) ? r.dressColors.map(hex).filter(Boolean).slice(0, MAX_DRAFT_ITEMS.colors) : [],
    videoUrl: youtubeId(str(r.videoUrl, 300)) ? str(r.videoUrl, 300) : "",
    effect: str(r.effect) in EFFECT_LABELS ? str(r.effect) : "",
    primaryColor: hex(r.primaryColor) || (/^#[0-9a-f]{6}$/i.test(variant.primary) ? variant.primary.toLowerCase() : ""),
    slots: slotsOf(r.slots),
    slotFocus: focusOf(r.slotFocus),
    frames: draftFrames(r.frames),
    albumOff: Array.isArray(r.albumOff) ? r.albumOff.map((u) => safeFile(str(u))).filter(Boolean).slice(0, MAX_THIEP_PHOTOS) : [],
    hidden: Array.isArray(r.hidden) ? r.hidden.map((x) => str(x, 20)).filter((x) => (HIDEABLE_SECTIONS as string[]).includes(x)) : [],
    events,
    gifts: { groom: gift(r.gifts?.groom), bride: gift(r.gifts?.bride) },
    music: str(r.music, 80),
    musicYoutube: str(r.musicYoutube, 300),
    slideshow: !!r.slideshow,
    slideshowId: str(r.slideshowId, 20),
    photos: Array.isArray(r.photos) ? r.photos.map((u) => safeFile(str(u))).filter(Boolean).slice(0, MAX_THIEP_PHOTOS) : [],
    photoLinks: str(r.photoLinks, 1000),
    contactName: str(r.contactName, 80),
    phone: str(r.phone, 20),
    note: str(r.note, 2000),
  };
}

export const MAX_THIEP_PHOTOS = 30;
/** Chỉ nhận file đã tải lên hệ thống: ổ đĩa (/api/files/…) hoặc Vercel Blob (thư mục uploads/). */
export const safeFile = (u: string) =>
  /^\/api\/files\/[a-z0-9]{16,40}\.(jpg|png|webp)$/.test(u) || /^https:\/\/[a-z0-9-]+\.public\.blob\.vercel-storage\.com\/uploads\/[a-z0-9]{16,40}\.(jpg|png|webp)$/.test(u) ? u : "";

/** Ngày cưới chính: ngày của lễ có chữ "thành hôn"/"tiệc", không có thì lễ đầu tiên có ngày. */
export function mainDate(d: ThiepDraft) {
  const dated = d.events.filter((e) => e.date);
  const main = dated.find((e) => /thành hôn/i.test(e.title)) ?? dated.find((e) => /tiệc/i.test(e.title)) ?? dated[0];
  return main ? { date: main.date, time: main.time || "11:00" } : null;
}

/** Bản nháp → dữ liệu thiệp để xem trước và để admin dựng thiệp. Thiếu ảnh thì dùng ảnh minh hoạ khi xem trước. */
export function draftToInvitationData(d: ThiepDraft, opts: { demoPhotos?: boolean } = {}): InvitationData {
  const data = defaultInvitationData();
  const photos = d.photos.length ? d.photos : opts.demoPhotos ? DEMO_GALLERY : [];
  const demo = opts.demoPhotos ? demoInvitationData() : null;
  // Giới thiệu: phần khách tự viết; chưa viết thì giữ thứ bậc như trước
  const person = (p: DraftPerson, fallbackName: string, demoPhoto: string) => ({
    ...data.groom,
    name: p.name || fallbackName,
    fullName: p.name,
    father: p.father,
    mother: p.mother,
    address: p.address,
    bio: p.bio.trim() || p.rank,
    photo: p.photo || demoPhoto,
  });
  data.groom = person(d.groom, "Chú Rể", demo?.groom.photo ?? "");
  data.bride = person(d.bride, "Cô Dâu", demo?.bride.photo ?? "");
  if (d.headline.trim()) data.headline = d.headline.trim();
  if (d.invitationText.trim()) data.invitationText = d.invitationText.trim();
  if (d.closingText.trim()) data.closingText = d.closingText.trim();
  data.quote = { text: d.quote.text.trim(), author: d.quote.author.trim() };
  data.story = d.story
    .filter((x) => x.title || x.content)
    .map((x, i) => ({ id: x.id, date: x.date, title: x.title, content: x.content, photo: x.photo || demo?.story[i % demo.story.length].photo || "" }));
  data.schedule = d.schedule.filter((x) => x.time || x.title).map((x) => ({ ...x }));
  data.faqs = d.faqs.filter((x) => x.q && x.a).map((x) => ({ ...x }));
  data.dressCode = { note: d.dressNote.trim(), colors: [...d.dressColors] };
  data.videoUrl = d.videoUrl;
  if (d.effect) data.effect = d.effect as EffectKind;
  if (d.primaryColor) data.primaryColor = d.primaryColor;
  const main = mainDate(d);
  data.weddingDate = main ? `${main.date}T${main.time}` : "";
  const events = d.events.filter((e) => e.title || e.date || e.venue);
  if (events.length)
    data.events = events.map((e) => ({
      id: e.id,
      title: e.title,
      date: e.date ? `${e.date}T${e.time || "11:00"}` : "",
      lunarDate: e.lunar || lunarText(e.date),
      venue: e.venue,
      address: e.address,
      mapUrl: e.mapUrl,
    }));
  // Ảnh khách tự chọn cho từng vị trí (chỉ áp dụng cho ảnh thật đã tải lên)
  const slot = d.photos.length ? resolveSlots(d, photos) : { cover: photos[0] ?? "", feature: photos[1] ?? "", thanks: photos[photos.length - 1] ?? "" };
  data.coverPhoto = slot.cover;
  data.featurePhoto = slot.feature;
  data.thankYouPhoto = slot.thanks;
  data.photoPos = { cover: cleanFocus(d.slotFocus.cover), feature: cleanFocus(d.slotFocus.feature), thanks: cleanFocus(d.slotFocus.thanks) };
  data.gallery = photos.filter((u) => !d.albumOff.includes(u));
  data.frames = { ...d.frames };
  data.gifts = (
    [
      ["Mừng cưới nhà trai", d.gifts.groom],
      ["Mừng cưới nhà gái", d.gifts.bride],
    ] as const
  )
    .filter(([, g]) => g.number || g.qr)
    .map(([label, g], i) => {
      const bank = findBank(g.bankCode);
      return { id: uid(), label, side: i === 0 ? ("groom" as const) : ("bride" as const), bankCode: bank ? bank.code : "", bankBin: bank?.bin, bankName: bank ? bank.short || bank.name : g.bank, accountNumber: g.number, accountName: g.name, qrImage: g.qr };
    });
  if (d.music.startsWith("track:")) data.music = d.music.slice(6);
  // Phần nội dung tự bật khi khách có điền; phần khách tắt thì tắt
  data.sections = {
    ...data.sections,
    gift: data.gifts.length > 0,
    story: data.story.length > 0,
    schedule: data.schedule.length > 0,
    video: !!youtubeId(data.videoUrl),
    dresscode: !!(data.dressCode.note || data.dressCode.colors.length),
    faq: data.faqs.length > 0,
    quote: !!data.quote.text,
  };
  for (const k of d.hidden) if (k in SECTION_LABELS) data.sections[k as SectionKey] = false;
  return data;
}

const DEMO_GALLERY = (["coupleClose", "coupleField", "coupleLaugh", "coupleVeilKiss", "coupleSunset", "rings", "coupleHill", "bouquet"] as const).map((k) => unsplash(DEMO_PHOTOS[k], 1200));

/** Tóm tắt các mục không nằm trong dữ liệu thiệp, để admin đọc trong đơn. */
export function draftExtras(d: ThiepDraft, musicLabel: string, slideshowLabel: string) {
  const lines = [
    d.groom.rank && `Thứ bậc chú rể: ${d.groom.rank}`,
    d.bride.rank && `Thứ bậc cô dâu: ${d.bride.rank}`,
    `Nhạc nền: ${musicLabel}`,
    d.musicYoutube && `Link nhạc YouTube: ${d.musicYoutube}`,
    d.slideshow ? `Làm thêm video slideshow: CÓ${slideshowLabel ? ` (mẫu ${slideshowLabel})` : ""}` : "",
    d.photoLinks && `Link ảnh: ${d.photoLinks}`,
    d.note && `Yêu cầu thêm: ${d.note}`,
  ];
  return lines.filter(Boolean).join("\n");
}

/* ------------------------------ Slideshow ------------------------------ */

export const SLIDE_SCRIPTS = [
  { id: "chao", label: "Lời chào & tri ân", title: "Cùng nhau viết nên ngày hạnh phúc", line: "Trân trọng chào đón gia đình và những người thân yêu." },
  { id: "cam-on", label: "Cảm ơn mọi người", title: "Chào mừng đến với ngày vui", line: "Cảm ơn mọi người đã đến chung vui cùng chúng mình." },
  { id: "bo-me", label: "Tri ân bố mẹ", title: "Gửi bố mẹ", line: "Thước phim nhỏ chúng con dành tặng bố mẹ hai bên." },
  { id: "love", label: "Love story", title: "Our love story", line: "Chuyện tình của chúng mình, kể bằng những khung hình." },
  // Thêm sau — chỉ dùng cho mẫu từ SS-31 trở đi để mẫu cũ không đổi
  { id: "save-date", label: "Save the date", title: "Save the date", line: "Hẹn gặp bạn trong ngày vui của chúng mình." },
  { id: "hanh-trinh", label: "Hành trình yêu", title: "Hành trình của chúng mình", line: "Từ lần đầu gặp gỡ đến ngày về chung một nhà." },
  { id: "dem-nguoc", label: "Đếm ngược giờ G", title: "Chỉ còn ít phút nữa thôi", line: "Cô dâu chú rể sắp bước ra lễ đường." },
  { id: "loi-cam-on", label: "Lời cảm ơn cuối tiệc", title: "Cảm ơn vì đã ở đây", line: "Sự hiện diện của bạn là món quà ý nghĩa nhất." },
] as const;

export const SLIDE_MOTIONS = [
  { id: "fade", label: "Nhẹ nhàng" },
  { id: "slide", label: "Lướt ngang" },
  { id: "cinema", label: "Điện ảnh" },
  // Thêm sau
  { id: "kenburns", label: "Phóng chậm" },
  { id: "polaroid", label: "Khung Polaroid" },
  { id: "split", label: "Chia đôi khung hình" },
  { id: "film", label: "Cuộn phim" },
] as const;

export type SlideStyle = {
  id: string;
  code: string;
  script: (typeof SLIDE_SCRIPTS)[number];
  motion: (typeof SLIDE_MOTIONS)[number];
  /** Phong cách màu chọn lọc, gần tông với mẫu thiệp (hoặc bảng màu) gốc để video hợp với thiệp. */
  palette: SlideLook;
};

const OLD_SCRIPTS = 4;
const OLD_MOTIONS = 3;
const OLD_STYLES = 30;
const code = (n: number) => `SS-${String(n).padStart(2, "0")}`;

/**
 * Mẫu slideshow:
 * 1. Mỗi mẫu thiệp sinh một mẫu cùng tông màu (SS-01…). 30 mẫu đầu giữ nguyên kịch bản/chuyển cảnh như trước.
 * 2. Thêm mỗi bảng màu × 4 kiểu khung hình mới (Phóng chậm, Polaroid, Chia đôi, Cuộn phim).
 * Chỉ thêm vào cuối để mã SS-xx khách đã chọn không đổi.
 */
const fromTemplates: SlideStyle[] = TEMPLATES.map((t, i) => {
  const old = i < OLD_STYLES;
  return {
    id: code(i + 1).toLowerCase(),
    code: code(i + 1),
    script: SLIDE_SCRIPTS[old ? i % OLD_SCRIPTS : i % SLIDE_SCRIPTS.length],
    motion: SLIDE_MOTIONS[old ? Math.floor(i / OLD_SCRIPTS) % OLD_MOTIONS : Math.floor(i / SLIDE_SCRIPTS.length) % SLIDE_MOTIONS.length],
    palette: nearestLook(t.colors.heroBg, t.colors.primary),
  };
});

const NEW_MOTIONS = SLIDE_MOTIONS.slice(OLD_MOTIONS);
const fromPalettes: SlideStyle[] = ALL_PALETTES.flatMap((p, pi) =>
  NEW_MOTIONS.map((m, mi) => {
    const n = TEMPLATES.length + pi * NEW_MOTIONS.length + mi + 1;
    return {
      id: code(n).toLowerCase(),
      code: code(n),
      script: SLIDE_SCRIPTS[(pi + mi * 3) % SLIDE_SCRIPTS.length],
      motion: m,
      palette: nearestLook(p.colors.heroBg, p.colors.primary),
    };
  }),
);

export const SLIDE_STYLES: SlideStyle[] = [...fromTemplates, ...fromPalettes];
export const getSlideStyle = (id: string) => SLIDE_STYLES.find((s) => s.id === id.toLowerCase());

/**
 * Mẫu slideshow để khách chọn: mỗi kiểu (kịch bản × chuyển cảnh) một mẫu. Các mẫu còn lại chỉ khác bảng màu
 * (sinh theo từng biến thể màu của thiệp / từng bảng màu) nên không hiện nữa; vẫn giữ trong SLIDE_STYLES để
 * mã SS-xx của đơn cũ đọc được.
 */
export const SLIDE_STYLES_SHOWN: SlideStyle[] = SLIDE_STYLES.filter((s, i) => SLIDE_STYLES.findIndex((x) => x.script.id === s.script.id && x.motion.id === s.motion.id) === i);

/** Ảnh minh hoạ cho xem trước slideshow (12 cảnh = mở đầu + 10 ảnh + kết). */
export const SLIDE_DEMO_PHOTOS = (
  ["coupleClose", "coupleField", "coupleLaugh", "coupleVeilKiss", "coupleSunset", "coupleHill", "coupleWalk", "coupleBeach", "coupleForehead", "coupleDance"] as const
).map((k) => unsplash(DEMO_PHOTOS[k], 1280));
