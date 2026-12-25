import { EmptyState } from "@/components/ui/EmptyState";
import { PageHeading } from "@/components/ui/PageHeading";

export function ComingSoon({ title }: { title: string }) {
  return (
    <>
      <PageHeading title={title} />
      <div className="rounded-card border border-line bg-paper">
        <EmptyState title="Coming in a later phase" message="This page is not built yet." />
      </div>
    </>
  );
}
