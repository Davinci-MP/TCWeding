"use client";

/** Hàng nút lọc theo dòng mẫu trên các trang chọn mẫu: Tất cả, Cổ điển, rồi các nhãn đang có (Signature, Ambient, Stage). */
export function TagFilter({ items, value, onChange, compact = false }: { items: { tag?: string }[]; value: string; onChange: (v: string) => void; compact?: boolean }) {
  const tags = [...new Set(items.flatMap((x) => (x.tag ? [x.tag] : [])))];
  const opts = [
    { id: "", label: "Tất cả", n: items.length },
    { id: "classic", label: "Cổ điển", n: items.filter((x) => !x.tag).length },
    ...tags.map((t) => ({ id: t, label: t, n: items.filter((x) => x.tag === t).length })),
  ];
  return (
    <div role="group" aria-label="Lọc theo dòng mẫu" className="flex flex-wrap gap-2">
      {opts.map((o) => (
        <button
          key={o.id}
          type="button"
          aria-pressed={value === o.id}
          onClick={() => onChange(o.id)}
          className={`cursor-pointer rounded-full border font-semibold transition focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-zinc-900/20 ${compact ? "min-h-9 px-3 text-xs" : "min-h-11 px-4 text-sm"} ${value === o.id ? "border-zinc-900 bg-zinc-900 text-white" : "border-zinc-300 bg-white text-zinc-700 hover:border-zinc-500"}`}
        >
          {o.label} <span className="tabular-nums opacity-70">{o.n}</span>
        </button>
      ))}
    </div>
  );
}

export const matchTag = (x: { tag?: string }, v: string) => !v || (v === "classic" ? !x.tag : x.tag === v);
