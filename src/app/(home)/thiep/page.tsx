import { ThiepApp } from "@/components/thiep/ThiepApp";
import type { TplLite } from "@/components/thiep/TemplateCard";
import { listTemplates } from "@/lib/templates";
import { toTplLite } from "@/lib/thiep";

export const metadata = {
  title: "Thiệp cưới online",
  description: "Chọn mẫu thiệp cưới online, xem thiệp chạy thật và điền thông tin để TCWedding làm thiệp cho hai bạn. Không cần tạo tài khoản.",
};

/**
 * Một trang, điều hướng bằng #hash giống quocanhwedding.com/thiep:
 * /thiep            thư viện mẫu (thả tim, hộp chi tiết mẫu)
 * /thiep#tc-02      thiệp chạy thật của mẫu TC-02
 * /thiep#chon-tc-02 (link cũ) chuyển sang trình thiết kế /thiep/thiet-ke?mau=tc-02
 * /thiep#xem        xem trước thiệp với thông tin khách đã điền
 */
export default async function ThiepPage() {
  const list: TplLite[] = (await listTemplates()).map(toTplLite);
  return <ThiepApp templates={list} />;
}
