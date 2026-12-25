import { ConfirmDialog } from "@/components/ui/ConfirmDialog";
import { tasks, type Task } from "@/lib/api";

export function DeleteTaskDialog({
  task,
  onClose,
  onDeleted,
}: {
  task: Task;
  onClose: () => void;
  onDeleted: () => void;
}) {
  return (
    <ConfirmDialog
      title="Delete task?"
      confirmLabel="Delete task"
      onClose={onClose}
      onConfirm={async () => {
        await tasks.softDelete(task.id);
        onDeleted();
      }}
    >
      “{task.title}” will be hidden from the dashboards. Its history is kept, and you can restore it
      from “Show deleted”.
    </ConfirmDialog>
  );
}
