import { getLocalEventDate } from './event-form-dates';
import type { EventDetail, EventList, EventPublic, EventRole } from './types';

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
  if (!normalizeEventDates(fields)) {
    return { status: 'error', reason: 'invalid_request' };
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

function normalizeEventDates(fields: FormData, event?: EventPublic) {
  for (const field of ['startsAt', 'endsAt'] as const) {
    const value = fields.get(field);
    if (value === null || value === '') continue;
    if (typeof value !== 'string') return false;

    const original = event?.[field];
    if (original && value === getLocalEventDate(original)) {
      // Preserve the original instant if this local time occurs twice.
      fields.set(field, new Date(original).toISOString());
      continue;
    }

    const date = new Date(value);
    const localTime = date.getTime() - date.getTimezoneOffset() * 60_000;
    if (!Number.isFinite(localTime) || localTime !== Date.parse(`${value}Z`)) {
      return false;
    }
    fields.set(field, date.toISOString());
  }
  return true;
}

export class EventSettingsError extends Error {
  readonly status?: number;

  constructor(message: string, status?: number) {
    super(message);
    this.status = status;
  }
}

export async function updateEvent(event: EventDetail, fields: FormData) {
  if (!normalizeEventDates(fields, event)) {
    throw new EventSettingsError('Ellenőrizd a megadott időpontokat.');
  }
  const response = await requestEventChange(event.id, 'PUT', fields);
  if (response.status !== 200) {
    throw new EventSettingsError('Nem sikerült visszaigazolni a mentést.');
  }
  return readEventDetail(response);
}

export async function deleteEvent(eventId: string) {
  const response = await requestEventChange(eventId, 'DELETE');
  if (response.status !== 204) {
    throw new EventSettingsError('Nem sikerült visszaigazolni a törlést.');
  }
}

async function requestEventChange(
  eventId: string,
  method: 'PUT' | 'DELETE',
  body?: FormData,
) {
  const response = await fetch(`/events/${encodeURIComponent(eventId)}`, {
    method,
    body,
    headers: { Accept: 'application/json' },
    credentials: 'same-origin',
  });
  if (response.ok) return response;
  if (response.status === 401) throw new SessionExpiredError();

  const messages: Partial<Record<number, string>> = {
    400: 'Ellenőrizd a megadott időpontokat és eseményadatokat.',
    403: 'Nincs jogosultságod az esemény módosításához vagy törléséhez.',
    404: 'Az esemény nem található.',
    409: 'A létszámkorlát nem lehet kisebb a jelentkezők számánál.',
    413: 'A kérés mérete legfeljebb 10 MiB lehet. Válassz kisebb képfájlt.',
  };
  throw new EventSettingsError(
    messages[response.status] ?? 'Most nem sikerült végrehajtani a műveletet.',
    response.status,
  );
}

export async function searchEvents(
  query: string,
  cursor: string | null,
  signal: AbortSignal,
  { role, signedIn }: { role?: EventRole; signedIn: boolean },
) {
  const params = new URLSearchParams();
  if (query) params.set('q', query);
  if (cursor) params.set('cursor', cursor);
  if (role) params.set('role', role);

  const search = params.size > 0 ? `?${params}` : '';
  const path = role ? '/users/me/events' : '/events';
  const response = await fetch(`${path}${search}`, {
    credentials: signedIn ? 'same-origin' : 'omit',
    headers: { Accept: 'application/json' },
    signal,
  });

  if (response.status === 401) throw new SessionExpiredError();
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
  return readEventDetail(response);
}

export class SessionExpiredError extends Error {
  constructor() {
    super('A művelethez jelentkezz be újra.');
  }
}

export async function changeRegistration(
  eventId: string,
  action: 'join' | 'withdraw',
) {
  const path = `/events/${encodeURIComponent(eventId)}/registrations`;
  const withdraw = action === 'withdraw';
  const response = await fetch(withdraw ? `${path}/me` : path, {
    method: withdraw ? 'DELETE' : 'POST',
    headers: { Accept: 'application/json' },
    credentials: 'same-origin',
  });
  if (response.status === 401) throw new SessionExpiredError();
  if (!response.ok) {
    const body = await response.json().catch(() => null);
    if (body?.code === 'event_full') throw new Error('Az esemény betelt.');
    if (body?.code === 'registration_closed')
      throw new Error('A jelentkezési időszak nem aktív.');
    throw new Error('Nem sikerült módosítani a jelentkezést.');
  }
  return readEventDetail(response);
}

async function readEventDetail(response: Response): Promise<EventDetail> {
  const data: EventPublic = await response.json();
  if (
    typeof data?.name !== 'string' ||
    typeof data.id !== 'string' ||
    typeof data.location !== 'string' ||
    (data.viewerRole != null &&
      !['admin', 'leader', 'helper', 'participant'].includes(
        data.viewerRole,
      )) ||
    (data.viewerPermissions !== undefined &&
      (!Array.isArray(data.viewerPermissions) ||
        !data.viewerPermissions.every(
          (permission) => typeof permission === 'string',
        ))) ||
    (data.isFull !== undefined && typeof data.isFull !== 'boolean') ||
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
