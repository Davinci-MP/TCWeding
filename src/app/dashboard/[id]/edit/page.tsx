import { notFound } from "next/navigation";
import { Editor } from "@/components/editor/Editor";
import { getOwnedInvitation, requireUser } from "@/lib/auth";
import { parseInvitationData } from "@/lib/invitation";
import { getMusicLibrary } from "@/lib/settings";
import { getTemplateWithConfig, listTemplates } from "@/lib/templates";

export const metadata = { title: "Chỉnh sửa thiệp" };

export default async function EditPage({ params }: { params: Promise<{ id: string }> }) {
  const user = await requireUser();
  const inv = await getOwnedInvitation((await params).id, user);
  if (!inv) notFound();
  const [list, musicLibrary, current] = await Promise.all([listTemplates(), getMusicLibrary(), getTemplateWithConfig(inv.templateId)]);
  // Thiệp cũ dùng biến thể màu (đã ẩn khỏi danh sách): vẫn giữ mẫu đang dùng để trình sửa hiện đúng
  const templates = current && !list.some((t) => t.id === current.id) ? [current, ...list] : list;
  return (
    <Editor
      id={inv.id}
      initial={{ templateId: inv.templateId, slug: inv.slug, status: inv.status, data: parseInvitationData(inv.data) }}
      templates={templates.map((t) => ({ id: t.id, name: t.name, category: t.category, isPremium: t.isPremium }))}
      canUsePremium={user.plan === "PREMIUM" || user.role === "ADMIN"}
      musicLibrary={musicLibrary}
    />
  );
}
