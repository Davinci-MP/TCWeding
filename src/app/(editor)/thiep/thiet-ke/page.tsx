import type { Metadata } from "next";
import { ThiepEditor } from "@/components/thiep/ThiepEditor";
import type { TplLite } from "@/components/thiep/TemplateCard";
import { settingsError } from "@/lib/orders";
import { getMusicLibrary, getOrderSettings } from "@/lib/settings";
import { listTemplates } from "@/lib/templates";
import { toTplLite } from "@/lib/thiep";

export const metadata: Metadata = {
  title: "Thiết kế thiệp cưới online",
  description: "Chọn mẫu, điền thông tin và xem ngay thiệp cưới mang tên hai bạn. Không cần tạo tài khoản.",
  robots: { index: false },
};

/** Mẫu, thư viện nhạc và phí đổi trong trang quản trị: làm mới mỗi 5 phút. */
export const revalidate = 300;

export default async function ThiepEditorPage() {
  const [templates, library, settings] = await Promise.all([listTemplates(), getMusicLibrary(), getOrderSettings()]);
  const list: TplLite[] = templates.map(toTplLite);
  const deposit = settings.enabled && !settingsError(settings) ? settings.deposit : 0;
  return (
    <ThiepEditor
      templates={list}
      library={library.map((t) => ({ id: t.id, name: t.name }))}
      price={{ price: settings.price, deposit, intro: settings.intro }}
      studioName="TCWedding"
    />
  );
}
