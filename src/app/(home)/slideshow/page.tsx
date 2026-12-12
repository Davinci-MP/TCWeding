import Link from "next/link";
import { SlideshowList } from "@/components/tools/SlideshowList";

export const metadata = {
  title: "Làm slideshow ảnh cưới miễn phí",
  description: "Ghép ảnh cưới thành slideshow có nhạc nền để chiếu ở tiệc: phim kể chuyện hoặc chiếu lặp suốt buổi lễ. Lấy link trình chiếu kèm mã QR hoặc tải video Full HD, miễn phí.",
};

export default function SlideshowPage() {
  return (
    <>
      <section className="bg-[#1d1a17] px-4 pb-14 pt-14 text-white lg:pt-20">
        <div className="mx-auto max-w-6xl">
          <p className="text-[11px] font-semibold uppercase tracking-[0.45em] text-[#d8cdbf]">Công cụ miễn phí</p>
          <h1 className="font-serif-display mt-5 max-w-3xl text-5xl leading-[1] sm:text-6xl">
            Slideshow ảnh cưới <em className="text-[#d8cdbf]">chiếu ở tiệc</em>
          </h1>
          <p className="mt-5 max-w-xl text-lg leading-relaxed text-white/70">
            Chọn một mẫu, thêm ảnh và một dòng kể chuyện cho từng ảnh. Lưu lại để có link trình chiếu kèm mã QR, hoặc tải video Full HD. Không cần tài khoản.
          </p>
          <div className="mt-8 flex flex-wrap gap-3">
            <Link href="/slideshow/thiet-ke" className="inline-flex min-h-12 items-center rounded-full bg-[#efe7dc] px-6 font-semibold text-[#1d1a17] hover:bg-white">
              Tạo slideshow miễn phí
            </Link>
            <a href="#mau" className="inline-flex min-h-12 items-center rounded-full border border-white/30 px-6 font-semibold text-white hover:border-white">
              Xem các mẫu
            </a>
          </div>
        </div>
      </section>
      <section id="mau" className="scroll-mt-16 bg-[#f6f2ec] px-4 py-12 lg:py-16">
        <div className="mx-auto max-w-6xl">
          <SlideshowList />
        </div>
      </section>
      <section className="bg-white px-4 py-16">
        <div className="mx-auto grid max-w-6xl gap-10 md:grid-cols-3">
          {[
            ["Ảnh ngang, ảnh dọc đều đẹp", "Ảnh ngang phủ kín màn hình và trôi nhẹ. Ảnh dọc đặt giữa, nền phía sau làm mờ từ chính bức ảnh."],
            ["Trình chiếu bằng link", "Bấm Lưu để có link và mã QR. Mở link trên máy nối máy chiếu, sửa lúc nào link cũng tự cập nhật. Ảnh chỉ tải lên khi bạn bấm Lưu."],
            ["Mẹo khi chiếu", "Thử link hoặc video trên máy chiếu của nhà hàng trước ngày cưới. Muốn chắc ăn khi mạng yếu, tải video về USB để dự phòng."],
          ].map(([title, body]) => (
            <div key={title}>
              <h2 className="font-serif-display text-2xl font-semibold">{title}</h2>
              <p className="mt-2 text-sm leading-relaxed text-zinc-600">{body}</p>
            </div>
          ))}
        </div>
        <div className="mx-auto mt-12 flex max-w-6xl flex-wrap gap-3">
          <Link href="/man-hinh-led" className="btn btn-outline min-h-11">
            Tạo màn hình LED
          </Link>
          <Link href="/thiep" className="btn btn-primary min-h-11">
            Xem mẫu thiệp mời online
          </Link>
        </div>
      </section>
    </>
  );
}
