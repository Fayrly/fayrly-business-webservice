import { Event } from '../models/event.model';

/**
 * An event is over once its status is completed/cancelled, or once the clock
 * passes its end (or start when `ends_at` is empty). The API enforces the same
 * rule for ticket quota changes, so keep both in step.
 */
export function isEventEnded(
  event: Pick<Event, 'starts_at' | 'ends_at' | 'status'> | null | undefined,
): boolean {
  if (!event) {
    return false;
  }
  if (event.status === 'completed' || event.status === 'cancelled') {
    return true;
  }
  const closeAt = event.ends_at ?? event.starts_at;
  return !!closeAt && new Date(closeAt).getTime() <= Date.now();
}
