import { errorMessage } from '@/lib/api';
import { EmptyState } from './EmptyState';

export function LoadError({ error, onRetry }: { error: unknown; onRetry: () => void }) {
  return (
    <EmptyState
      icon="cloud-offline-outline"
      title="Couldn't load"
      message={errorMessage(error)}
      actionLabel="Try again"
      actionIcon="refresh"
      onAction={onRetry}
    />
  );
}
