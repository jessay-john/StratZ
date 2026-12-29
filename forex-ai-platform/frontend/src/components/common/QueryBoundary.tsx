import type { UseQueryResult } from '@tanstack/react-query';
import type { ReactNode } from 'react';
import { Skeleton } from '@/components/ui/skeleton';
import { ErrorState } from './ErrorState';

/** Renders a skeleton while loading, an error state on failure, otherwise the children with the data. */
export function QueryBoundary<T>({ query, skeleton, children, empty }: {
  query: Pick<UseQueryResult<T>, 'data' | 'error' | 'isLoading' | 'isError' | 'refetch'>;
  skeleton?: ReactNode;
  empty?: (data: T) => ReactNode | null;
  children: (data: T) => ReactNode;
}) {
  if (query.isLoading) return <>{skeleton ?? <Skeleton className="h-32 w-full" />}</>;
  if (query.isError) return <ErrorState error={query.error} onRetry={() => void query.refetch()} />;
  if (query.data === undefined) return null;
  const e = empty?.(query.data);
  if (e) return <>{e}</>;
  return <>{children(query.data)}</>;
}
