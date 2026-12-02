import type { EventList } from './types';

export async function searchEvents(
  query: string,
  cursor: string | null,
  signal: AbortSignal,
) {
  const params = new URLSearchParams();
  if (query) params.set('q', query);
  if (cursor) params.set('cursor', cursor);

  const search = params.size > 0 ? `?${params}` : '';
  const response = await fetch(`/api/events${search}`, {
    headers: { Accept: 'application/json' },
    signal,
  });

  if (!response.ok) {
    throw new Error(`Event search failed (${response.status})`);
  }

  const data: EventList = await response.json();
  if (!Array.isArray(data?.items) || !data.pagination) {
    throw new Error('Invalid event search response');
  }

  return { ...data, isMock: response.headers.get('X-Eventer-Mock') === 'true' };
}
