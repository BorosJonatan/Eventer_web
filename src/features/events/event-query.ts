import { queryOptions, type QueryClient } from '@tanstack/react-query';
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

export function invalidateEventLists(client: QueryClient) {
  return Promise.all([
    client.invalidateQueries({ queryKey: ['public-events'] }),
    client.invalidateQueries({ queryKey: ['personal-events'] }),
  ]);
}
