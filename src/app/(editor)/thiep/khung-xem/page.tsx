import type { Metadata } from "next";
import { DraftFrame } from "@/components/thiep/DraftFrame";

export const metadata: Metadata = {
  title: "Xem trước thiệp",
  robots: { index: false, follow: false },
};

export default function DraftFramePage() {
  return <DraftFrame />;
}
