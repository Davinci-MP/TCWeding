import Link from "next/link";
import { Logo, SiteHeader } from "@/components/SiteHeader";
import { socialLinks } from "@/components/studio/Contact";
import { FavoritesBar } from "@/components/studio/FavoritesBar";
import { fontFamily, googleFontsUrl } from "@/lib/fonts";
import { contactLinks, getStudio, TYPO_DEFAULTS } from "@/lib/studio";
import { Icon } from "@/templates/icons";

// Trang công khai được lưu sẵn (cache) để mở nhanh, tự làm mới sau tối đa 5 phút.
// Khi admin lưu nội dung, các action gọi revalidatePath nên trang cập nhật ngay.
export const revalidate = 300;

export default async function HomeLayout({ children }: { children: React.ReactNode }) {
  const { contact, footerText, typo } = await getStudio();
  // Kiểu chữ chọn trong Quản trị › Nội dung trang chủ. Font mặc định đã được tải ở layout gốc.
  const extraFonts = [typo.headingFont, typo.bodyFont].filter((f) => f !== TYPO_DEFAULTS.headingFont && f !== TYPO_DEFAULTS.bodyFont);
  const fontsHref = googleFontsUrl(extraFonts);
  const typoStyle = { "--site-heading": fontFamily(typo.headingFont), "--site-body": fontFamily(typo.bodyFont), fontFamily: "var(--site-body)" } as React.CSSProperties;
  const l = contactLinks(contact);
  const social = socialLinks(contact);
  const col = "space-y-2 text-sm";
  const head = "text-[11px] uppercase tracking-[0.3em] text-[#d8cdbf]";
  return (
    <div style={typoStyle} data-body-size={typo.bodySize === "md" ? undefined : typo.bodySize}>
      {fontsHref && <link rel="stylesheet" href={fontsHref} precedence="default" />}
      <SiteHeader dark />
      <main className="overflow-x-clip">{children}</main>
      <FavoritesBar />
      <footer data-site-chrome className="bg-[#1d1a17] px-4 pb-24 pt-16 text-white/70">
        <div className="mx-auto grid max-w-6xl gap-10 sm:grid-cols-2 lg:grid-cols-[2fr_1fr_1fr_1fr_1fr]">
          <div>
            <span className="text-white">
              <Logo dark />
            </span>
            {footerText && <p className="mt-4 max-w-xs text-sm leading-relaxed">{footerText}</p>}
            {contact.area && <p className="mt-1 text-sm text-white/50">{contact.area}</p>}
            {social.length > 0 && (
              <div className="mt-5 flex gap-2">
                {social.map(([name, href, icon]) => (
                  <a
                    key={name}
                    href={href}
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label={name}
                    className="flex h-11 w-11 items-center justify-center rounded-full border border-white/15 transition hover:border-white/50 hover:text-white"
                  >
                    <Icon name={icon} size={18} />
                  </a>
                ))}
              </div>
            )}
          </div>
          <div className={col}>
            <p className={head}>Studio</p>
            <Link href="/bo-suu-tap" className="block hover:text-white">
              Bộ sưu tập
            </Link>
            <Link href="/ghep-album" className="block hover:text-white">
              Ghép album
            </Link>
            <Link href="/#bang-gia" className="block hover:text-white">
              Bảng giá chụp
            </Link>
            <Link href="/ve-toi" className="block hover:text-white">
              Về tôi
            </Link>
            <Link href="/#lien-he" className="block hover:text-white">
              Đặt lịch tư vấn
            </Link>
          </div>
          <div className={col}>
            <p className={head}>Thiệp & video</p>
            <Link href="/thiep" className="block hover:text-white">
              Mẫu thiệp cưới online
            </Link>
            <Link href="/thiep/thiet-ke" className="block hover:text-white">
              Đặt làm thiệp
            </Link>
            <Link href="/#slideshow" className="block hover:text-white">
              Slideshow tiệc cưới
            </Link>
          </div>
          <div className={col}>
            <p className={head}>Công cụ miễn phí</p>
            <Link href="/man-hinh-led" className="block hover:text-white">
              Màn hình LED
            </Link>
            <Link href="/slideshow" className="block hover:text-white">
              Tự làm slideshow
            </Link>
          </div>
          {(contact.phone || contact.email || contact.address) && (
            <div className={col}>
              <p className={head}>Liên hệ</p>
              {contact.phone && (
                <a href={l.tel} className="block hover:text-white">
                  {contact.phone}
                </a>
              )}
              {contact.email && (
                <a href={l.mail} className="block break-all hover:text-white">
                  {contact.email}
                </a>
              )}
              {contact.address && <p>{contact.address}</p>}
            </div>
          )}
        </div>
        <p className="mx-auto mt-12 max-w-6xl border-t border-white/10 pt-6 text-xs text-white/40">© {new Date().getFullYear()} TCWedding · tcwedding.vn</p>
      </footer>
    </div>
  );
}
