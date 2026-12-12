import { redirect } from "next/navigation";

/** Form đặt làm thiệp cũ: nay điền thông tin ở trình thiết kế /thiep/thiet-ke. */
export default function OldOrderForm() {
  redirect("/thiep/thiet-ke");
}
