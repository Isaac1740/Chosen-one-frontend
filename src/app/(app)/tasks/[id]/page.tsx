import type { Metadata } from "next";
import { AdminOnly } from "@/components/AdminOnly";
import { TaskDetail } from "@/components/tasks/TaskDetail";

export const metadata: Metadata = { title: "Task" };

export default async function TaskPage({ params }: PageProps<"/tasks/[id]">) {
  const { id } = await params;
  return (
    <AdminOnly>
      <TaskDetail key={id} id={id} />
    </AdminOnly>
  );
}
