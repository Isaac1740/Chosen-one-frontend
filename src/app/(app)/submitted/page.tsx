import type { Metadata } from "next";
import { ComingSoon } from "@/components/ComingSoon";

export const metadata: Metadata = { title: "Submitted" };

export default function SubmittedPage() {
  return <ComingSoon title="Submitted" />;
}
