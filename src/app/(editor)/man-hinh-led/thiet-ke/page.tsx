import type { Metadata } from "next";
import { LedEditor } from "@/components/tools/LedEditor";

export const metadata: Metadata = {
  title: "Thiết kế màn hình LED cưới",
  robots: { index: false },
};

export default function LedEditorPage() {
  return <LedEditor />;
}
