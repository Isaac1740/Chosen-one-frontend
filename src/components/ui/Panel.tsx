import type { ReactNode } from "react";
import { EmptyState, type EmptyStateProps } from "@/components/ui/EmptyState";
import { ErrorState } from "@/components/ui/ErrorState";
import { LoadingState } from "@/components/ui/LoadingState";
import type { ApiError } from "@/lib/api";

export function Card({ children }: { children: ReactNode }) {
  return <div className="overflow-hidden rounded-card border border-line bg-paper">{children}</div>;
}

export interface DataPanelProps<T> {
  resource: { data?: T; error?: ApiError; loading: boolean; reload: () => void };
  isEmpty: (data: T) => boolean;
  empty: EmptyStateProps;
  children: (data: T) => ReactNode;
}

/** The loading, error and empty states every data view needs (UI-005). */
export function DataPanel<T>({ resource, isEmpty, empty, children }: DataPanelProps<T>) {
  const { data, error, loading, reload } = resource;
  let content: ReactNode;
  if (error) content = <ErrorState message={error.message} onRetry={reload} />;
  // Old rows are never shown for new filters: they would not match what was asked for.
  else if (loading || data === undefined) content = <LoadingState />;
  else if (isEmpty(data)) content = <EmptyState {...empty} />;
  else content = children(data);

  return <Card>{content}</Card>;
}
