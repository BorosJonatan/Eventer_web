import { queryOptions } from '@tanstack/react-query';
import { getPublicEvent } from './api';

export function eventDetailQuery(
  eventId: string | undefined,
  accountId?: string,
) {
  return queryOptions({
    queryKey: ['public-event', eventId, accountId],
    queryFn: ({ signal }) => (eventId ? getPublicEvent(eventId, signal) : null),
    retry: false,
  });
}
