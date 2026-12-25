import type { Metadata } from "next";
import { SubmittedTasks } from "@/components/tasks/SubmittedTasks";

export const metadata: Metadata = { title: "Submitted" };

export default function SubmittedPage() {
  return <SubmittedTasks />;
}
