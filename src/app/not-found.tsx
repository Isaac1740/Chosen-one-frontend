import Link from "next/link";
import { EmptyState } from "@/components/ui/EmptyState";

export default function NotFound() {
  return (
    <main className="mx-auto max-w-md p-4">
      <h1 className="sr-only">Page not found</h1>
      <EmptyState
        icon="?"
        title="Page not found"
        action={
          <Link href="/dashboard" className="font-semibold text-green underline">
            Back to the dashboard
          </Link>
        }
      />
    </main>
  );
}
