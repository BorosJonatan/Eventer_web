import type { EventList, EventPublic } from './types';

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

export async function getPublicEvent(eventId: string, signal: AbortSignal) {
  const response = await fetch(`/api/events/${encodeURIComponent(eventId)}`, {
    headers: { Accept: 'application/json' },
    signal,
  });

  if (response.status === 404) return null;
  if (!response.ok) {
    throw new Error(`Public event request failed (${response.status})`);
  }

  const data: EventPublic = await response.json();
  if (
    typeof data?.name !== 'string' ||
    typeof data.id !== 'string' ||
    typeof data.location !== 'string' ||
    typeof data.contactEmail !== 'string' ||
    typeof data.seminarsEnabled !== 'boolean' ||
    !['published', 'cancelled', 'ended'].includes(data.status) ||
    !['free', 'paid', 'unconfigured'].includes(data.pricing) ||
    !data.registration ||
    !['scheduled', 'open', 'closed'].includes(data.registration.phase) ||
    ![
      data.startsAt,
      data.endsAt,
      data.registration.opensAt,
      data.registration.deadlineAt,
    ].every(
      (value) =>
        typeof value === 'string' && Number.isFinite(Date.parse(value)),
    ) ||
    (data.description !== undefined && typeof data.description !== 'string') ||
    (data.coverImageUrl !== undefined && typeof data.coverImageUrl !== 'string')
  ) {
    throw new Error('Invalid public event response');
  }

  return { ...data, isMock: response.headers.get('X-Eventer-Mock') === 'true' };
}
