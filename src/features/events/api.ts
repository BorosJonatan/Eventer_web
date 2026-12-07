import type { EventList, EventPublic } from './types';

export type CreateEventError =
  | 'authentication_required'
  | 'invalid_request'
  | 'payload_too_large'
  | 'network'
  | 'unexpected';

type CreateEventResult =
  | { status: 'created'; id: string }
  | { status: 'error'; reason: CreateEventError };

export async function createEvent(
  fields: FormData,
): Promise<CreateEventResult> {
  for (const field of ['startsAt', 'endsAt']) {
    const value = fields.get(field);
    if (value === null || value === '') continue;
    if (typeof value !== 'string')
      return { status: 'error', reason: 'invalid_request' };

    const date = new Date(value);
    const localTime = date.getTime() - date.getTimezoneOffset() * 60_000;
    if (!Number.isFinite(localTime) || localTime !== Date.parse(`${value}Z`)) {
      return { status: 'error', reason: 'invalid_request' };
    }
    fields.set(field, date.toISOString());
  }

  let response: Response;
  try {
    response = await fetch('/events', {
      method: 'POST',
      headers: { Accept: 'application/json' },
      credentials: 'same-origin',
      body: fields,
    });
  } catch {
    return { status: 'error', reason: 'network' };
  }

  if (response.status === 401)
    return { status: 'error', reason: 'authentication_required' };
  if (response.status === 400)
    return { status: 'error', reason: 'invalid_request' };
  if (response.status === 413)
    return { status: 'error', reason: 'payload_too_large' };
  if (response.status === 201) {
    const data: unknown = await response.json().catch(() => null);
    if (
      typeof data === 'object' &&
      data !== null &&
      'id' in data &&
      typeof data.id === 'string' &&
      data.id !== ''
    ) {
      return { status: 'created', id: data.id };
    }
  }
  return { status: 'error', reason: 'unexpected' };
}

export async function searchEvents(
  query: string,
  cursor: string | null,
  signal: AbortSignal,
) {
  const params = new URLSearchParams();
  if (query) params.set('q', query);
  if (cursor) params.set('cursor', cursor);

  const search = params.size > 0 ? `?${params}` : '';
  const response = await fetch(`/events${search}`, {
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
  const response = await fetch(`/events/${encodeURIComponent(eventId)}`, {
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
    (data.contactEmail !== undefined &&
      typeof data.contactEmail !== 'string') ||
    typeof data.seminarsEnabled !== 'boolean' ||
    !['published', 'cancelled', 'ended'].includes(data.status) ||
    !['free', 'paid', 'unconfigured'].includes(data.pricing) ||
    !isEventDate(data.startsAt) ||
    (data.endsAt !== undefined && !isEventDate(data.endsAt)) ||
    (data.capacity !== undefined &&
      (!Number.isSafeInteger(data.capacity) || data.capacity < 1)) ||
    (data.registration !== undefined &&
      (!data.registration ||
        !['scheduled', 'open', 'closed'].includes(data.registration.phase) ||
        !isEventDate(data.registration.opensAt) ||
        !isEventDate(data.registration.deadlineAt))) ||
    (data.description !== undefined && typeof data.description !== 'string') ||
    (data.coverImageUrl !== undefined && typeof data.coverImageUrl !== 'string')
  ) {
    throw new Error('Invalid public event response');
  }

  return { ...data, isMock: response.headers.get('X-Eventer-Mock') === 'true' };
}

function isEventDate(value: unknown) {
  return typeof value === 'string' && Number.isFinite(Date.parse(value));
}
