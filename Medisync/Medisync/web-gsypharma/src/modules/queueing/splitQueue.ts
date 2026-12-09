import type { QueueItem } from './types/queue.types';

/** Statuses that count as "in line": not yet served, not finished. */
export const ACTIVE_QUEUE_STATUSES = ['WAITING', 'ARRIVED', 'CALLING', 'SKIPPED'];

export interface SplitQueue {
  serving: QueueItem[];
  next: QueueItem[];
  upcoming: QueueItem[];
}

/**
 * Splits a public-clinic-queue payload into serving / next / upcoming.
 * Queue numbers are shown exactly as the endpoint returns them — no
 * prefixes, no +100. Shared by the landing ticket (QueueTicket.tsx) and
 * the clinic wall display (QueueDisplayPage.tsx) so the two never drift
 * apart: same derivation, same states, same numbers.
 */
export function splitQueue(items: QueueItem[]): SplitQueue {
  const serving = items.filter((q) => q.status === 'SERVING');
  const next = items
    .filter((q) => q.status !== 'SERVING' && ACTIVE_QUEUE_STATUSES.includes(q.status ?? ''))
    .slice(0, 1);
  const upcoming = items.filter(
    (q) =>
      q.status !== 'SERVING' &&
      !next.some((n) => n.id === q.id) &&
      ACTIVE_QUEUE_STATUSES.includes(q.status ?? ''),
  );
  return { serving, next, upcoming };
}
