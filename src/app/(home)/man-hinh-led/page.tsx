import Link from "next/link";
import { LedGallery } from "@/components/tools/LedGallery";

export const metadata = {
  title: "Màn hình LED đám cưới miễn phí",
  description: "Tạo nền màn hình LED tiệc cưới: sao rơi, ngân hà, lụa satin, tên cô dâu chú rể, ngày cưới kèm âm lịch và tên hai họ. Có link trình chiếu kèm mã QR, tải video MP4 hoặc ảnh PNG. Miễn phí, không cần đăng ký.",
};

export default function LedPage() {
  return (
    <>
      <section className="bg-[#1d1a17] px-4 pb-14 pt-14 text-white lg:pt-20">
        <div className="mx-auto max-w-6xl">
          <p className="text-[11px] font-semibold uppercase tracking-[0.45em] text-[#d8cdbf]">Công cụ miễn phí</p>
          <h1 className="font-serif-display mt-5 max-w-3xl text-5xl leading-[1] sm:text-6xl">
            Màn hình LED <em className="text-[#d8cdbf]">cho ngày cưới</em>
          </h1>
          <p className="mt-5 max-w-xl text-lg leading-relaxed text-white/70">
            Sao rơi, ngân hà hay lụa satin, mang tên hai bạn. Ngày cưới kèm âm lịch tự tính, tên hai họ lần lượt hiện ra như một thước phim. Lưu lại để có link trình chiếu kèm mã QR, hoặc tải video đúng khổ màn LED của nhà hàng.
          </p>
          <div className="mt-8 flex flex-wrap gap-3">
            <Link href="/man-hinh-led/thiet-ke" className="inline-flex min-h-12 items-center rounded-full bg-[#f3ece3] px-6 font-semibold text-[#1d1a17] hover:bg-white">
              Tạo màn hình miễn phí
            </Link>
            <a href="#mau" className="inline-flex min-h-12 items-center rounded-full border border-white/30 px-6 font-semibold text-white hover:bg-white/10">
              Xem các mẫu
            </a>
          </div>
        </div>
      </section>
      <section id="mau" className="scroll-mt-20 bg-[#f6f2ec] px-4 py-12 lg:py-16">
        <div className="mx-auto max-w-6xl">
          <LedGallery />
        </div>
      </section>
      <section className="bg-white px-4 py-16">
        <div className="mx-auto grid max-w-6xl gap-10 md:grid-cols-3">
          {[
            ["Trình chiếu bằng link", "Lưu màn hình để có link riêng kèm mã QR. Mở link trên máy tính nối màn LED, bấm toàn màn hình là xong; sửa lại thì link tự cập nhật. Cần file thì tải video MP4 chép vào USB."],
            ["Chọn đúng khổ màn hình", "Hỏi nhà hàng độ phân giải màn LED. Màn ngang thông thường dùng 16:9, màn dài sau sân khấu dùng 3:1; màn có kích thước lạ thì tự nhập số điểm ảnh."],
            ["Đã có thiệp mời online?", "Dùng cùng tên và ngày cưới trên thiệp để khách nhận ra ngay khi bước vào sảnh."],
          ].map(([title, body]) => (
            <div key={title}>
              <h2 className="font-serif-display text-2xl font-semibold">{title}</h2>
              <p className="mt-2 text-sm leading-relaxed text-zinc-600">{body}</p>
            </div>
          ))}
        </div>
        <div className="mx-auto mt-12 flex max-w-6xl flex-wrap gap-3">
          <Link href="/slideshow" className="btn btn-outline min-h-11">
            Làm slideshow ảnh cưới
          </Link>
          <Link href="/thiep" className="btn btn-primary min-h-11">
            Xem mẫu thiệp mời online
          </Link>
        </div>
      </section>
    </>
  );
}
