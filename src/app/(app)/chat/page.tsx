import type { Metadata } from "next";
import { ComingSoon } from "@/components/ComingSoon";

export const metadata: Metadata = { title: "Chat" };

export default function ChatPage() {
  return <ComingSoon title="Chat" />;
}
