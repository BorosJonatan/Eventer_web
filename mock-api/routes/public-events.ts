import { randomUUID } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import type { IncomingMessage, ServerResponse } from 'node:http';
import { resolve } from 'node:path';
import type { Connect, Plugin } from 'vite';

import {
  eventPermissions,
  type EventPermission,
} from '../../src/features/events/event-permissions.ts';
import type {
  EventList,
  EventPublic,
  EventViewerRole,
} from '../../src/features/events/types.ts';
import type {
  Workgroup,
  WorkgroupPerson,
} from '../../src/features/events/workgroups/types.ts';
import { isCalendarDate } from '../calendar-date.ts';
import {
  getStarterEventDetails,
  publicEvents,
  type MockPublicEvent,
} from '../data/public-events.ts';
import { getTeamRole } from '../event-team.ts';
import {
  isSameOrigin,
  sendAuthenticationRequired,
  sendForbiddenOrigin,
} from '../middleware/auth.ts';
import { readEventForm, type EventFormImage } from '../read-event-form.ts';
import { sendMockJson } from '../send-json.ts';
import {
  eventInvitationsMiddleware,
  type StoredInvitation,
} from './event-invitations.ts';
import { workgroupsMiddleware } from './workgroups.ts';

export type StoredEvent = {
  event: MockPublicEvent;
  ownerId?: string;
  leaderIds?: ReadonlySet<string>;
  helpers?: readonly Pick<WorkgroupPerson, 'id' | 'name'>[];
  workgroups?: Workgroup[];
  participants: Set<string>;
  invitations?: StoredInvitation[];
  cover?: { bytes: Buffer; type: string };
};

type DemoTeam = Pick<StoredEvent, 'leaderIds' | 'helpers'>;
type NewEventDetails = Pick<
  MockPublicEvent,
  | 'name'
  | 'description'
  | 'location'
  | 'startsAt'
  | 'endsAt'
  | 'capacity'
  | 'coverImageUrl'
>;

const dateInBudapest = new Intl.DateTimeFormat('sv-SE', {
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
  timeZone: 'Europe/Budapest',
});

const coverFiles = new Map(
  publicEvents.flatMap(({ id, coverImageUrl }) =>
    coverImageUrl ? [[coverImageUrl, `${id}.jpg`] as const] : [],
  ),
);
const coverPrefix = '/mock-covers/';

function normalizeSearch(value: string) {
  return value
    .normalize('NFD')
    .replace(/\p{Diacritic}/gu, '')
    .toLocaleLowerCase('hu-HU')
    .trim();
}

function getEventStatus(event: MockPublicEvent, now: number) {
  return event.status === 'published' &&
    now >= Date.parse(event.endsAt ?? event.startsAt)
    ? 'ended'
    : event.status;
}

function listEvents(
  records: Iterable<StoredEvent>,
  params: URLSearchParams,
  accountId?: string,
  includePast = false,
): EventList | undefined {
  const query = params.get('q');
  const from = params.get('startsOnOrAfter');
  const until = params.get('startsBefore');
  const limit = Number(params.get('limit') ?? 25);
  const cursor = params.get('cursor');

  if (
    query === '' ||
    (from !== null && !isCalendarDate(from)) ||
    (until !== null && !isCalendarDate(until)) ||
    !Number.isInteger(limit) ||
    limit < 1 ||
    limit > 100
  ) {
    return;
  }

  const search = normalizeSearch(query ?? '');
  const now = Date.now();
  const matches = Array.from(records)
    .filter(({ event }) => {
      if (
        !includePast &&
        !search &&
        Date.parse(event.endsAt ?? event.startsAt) <= now
      ) {
        return false;
      }

      const start = dateInBudapest.format(new Date(event.startsAt));
      return (
        (from === null || start >= from) &&
        (until === null || start < until) &&
        [event.name, event.location].some((value) =>
          normalizeSearch(value).includes(search),
        )
      );
    })
    .sort((a, b) => a.event.startsAt.localeCompare(b.event.startsAt));

  const offset =
    cursor === null
      ? 0
      : matches.findIndex(({ event }) => event.id === cursor) + 1;
  if (cursor !== null && offset === 0) return;

  const items = matches.slice(offset, offset + limit).map((record) => {
    const { event } = record;
    const { id, name, startsAt, endsAt, location, pricing, coverImageUrl } =
      event;
    return {
      id,
      name,
      startsAt,
      endsAt,
      location,
      status: getEventStatus(event, now),
      pricing,
      coverImageUrl,
      ...(accountId && { viewerRole: getViewerRole(record, accountId) }),
    };
  });
  return {
    items,
    pagination: {
      itemsReturned: items.length,
      nextCursor:
        offset + limit < matches.length ? (items.at(-1)?.id ?? null) : null,
    },
  };
}

function getViewerRole(
  record: StoredEvent,
  accountId?: string,
): EventViewerRole | null {
  if (!accountId) return null;
  const teamRole = getTeamRole(record, accountId);
  if (teamRole) return teamRole;
  return record.participants.has(accountId) ? 'participant' : null;
}

const leaderPermissions = [
  eventPermissions.viewSettings,
  eventPermissions.editSettings,
  eventPermissions.manageWorkgroups,
  eventPermissions.manageTeam,
] as const;

function getEventPermissions(
  record: StoredEvent,
  accountId?: string,
): readonly EventPermission[] {
  const role = getViewerRole(record, accountId);
  if (role === 'admin')
    return [...leaderPermissions, eventPermissions.deleteEvent];
  if (role === 'leader') return leaderPermissions;
  return [];
}

function getEventDetail(record: StoredEvent, accountId?: string): EventPublic {
  const { event, participants } = record;
  const now = Date.now();
  const status = getEventStatus(event, now);
  const { registration, ...fields } = event;
  const details = {
    ...fields,
    status,
    viewerRole: getViewerRole(record, accountId),
    viewerPermissions: getEventPermissions(record, accountId),
    isFull: event.capacity !== undefined && participants.size >= event.capacity,
  };
  if (!registration) return details;

  const { opensAt, deadlineAt } = registration;
  const phase =
    status !== 'published' || now >= Date.parse(deadlineAt)
      ? 'closed'
      : now < Date.parse(opensAt)
        ? 'scheduled'
        : 'open';

  return { ...details, registration: { opensAt, deadlineAt, phase } };
}

async function prepareEventCover(image: EventFormImage, coverPath: string) {
  if (image.source === 'url') {
    return { cover: undefined, coverImageUrl: image.url };
  }

  return {
    cover: {
      bytes: Buffer.from(await image.file.arrayBuffer()),
      type: image.file.type,
    },
    coverImageUrl: coverPath,
  };
}

function sendEventFormError(response: ServerResponse, error?: string) {
  if (error === 'payload_too_large') {
    return sendMockJson(response, 413, {
      code: error,
      message: 'A kérés mérete legfeljebb 10 MiB lehet.',
    });
  }
  return sendMockJson(response, 400, {
    code: 'invalid_request',
    message: 'Érvénytelen eseményadatok.',
  });
}

function sendEventNotFound(response: ServerResponse) {
  return sendMockJson(response, 404, {
    code: 'not_found',
    message: 'Az esemény nem található.',
  });
}

function sendEventPermissionRequired(response: ServerResponse) {
  return sendMockJson(response, 403, {
    code: 'forbidden',
    message: 'Nincs jogosultságod ehhez a művelethez.',
  });
}

export function publicEventsMock(
  getSessionAccount: (
    request: IncomingMessage,
  ) => { id: string; username?: string } | undefined,
  initialEvents: readonly StoredEvent[] = publicEvents.map((event) => ({
    event,
    participants: new Set<string>(),
  })),
  {
    getAccountName,
    getAccountById,
    getAccountByEmail,
    demoTeam,
  }: {
    getAccountName?: (accountId: string) => string | undefined;
    getAccountById?: (
      accountId: string,
    ) => { id: string; email: string } | undefined;
    getAccountByEmail?: (
      email: string,
    ) => { id: string; email: string } | undefined;
    demoTeam?: DemoTeam;
  } = {},
) {
  const events = new Map<string, StoredEvent>(
    initialEvents.map((record) => [record.event.id, record]),
  );

  function saveOwnedEvent(
    id: string,
    ownerId: string,
    details: NewEventDetails,
    team: DemoTeam | undefined,
    cover?: StoredEvent['cover'],
  ) {
    events.set(id, {
      event: {
        ...details,
        id,
        status: 'published',
        pricing: 'unconfigured',
        registration: {
          opensAt: new Date().toISOString(),
          deadlineAt: details.startsAt,
        },
        seminarsEnabled: false,
      },
      ownerId,
      ...team,
      participants: new Set(),
      cover,
    });
  }

  function createStarterEvent(ownerId: string, team: DemoTeam) {
    saveOwnedEvent(randomUUID(), ownerId, getStarterEventDetails(), team);
  }

  async function handleCreateEvent(
    request: IncomingMessage,
    response: ServerResponse,
  ) {
    if (!isSameOrigin(request)) return sendForbiddenOrigin(response);
    if (!getSessionAccount(request))
      return sendAuthenticationRequired(response);

    const result = await readEventForm(request);
    if (response.destroyed) return;
    if (!result.event?.image) {
      return sendEventFormError(response, result.error);
    }

    const { image, ...details } = result.event;
    const id = randomUUID();
    const { cover, coverImageUrl } = await prepareEventCover(
      image,
      `${coverPrefix}${id}`,
    );
    if (response.destroyed) return;
    const account = getSessionAccount(request);
    if (!account) return sendAuthenticationRequired(response);

    saveOwnedEvent(
      id,
      account.id,
      { ...details, coverImageUrl },
      demoTeam,
      cover,
    );
    response.setHeader('Location', `/events/${id}`);
    return sendMockJson(response, 201, { id });
  }

  async function handleUpdateEvent(
    request: IncomingMessage,
    response: ServerResponse,
    eventId: string,
  ) {
    const result = await readEventForm(request, 'update');
    if (response.destroyed) return;
    if (!result.event) return sendEventFormError(response, result.error);

    const { image, ...details } = result.event;
    const newCover =
      image &&
      (await prepareEventCover(
        image,
        `${coverPrefix}${eventId}?v=${randomUUID()}`,
      ));
    if (response.destroyed) return;

    // The session, permissions, or participant count may have changed during upload.
    const account = getSessionAccount(request);
    if (!account) return sendAuthenticationRequired(response);
    const record = events.get(eventId);
    if (!record) return sendEventNotFound(response);
    if (
      !getEventPermissions(record, account.id).includes(
        eventPermissions.editSettings,
      )
    ) {
      return sendEventPermissionRequired(response);
    }
    if (
      details.capacity !== undefined &&
      details.capacity < record.participants.size
    ) {
      return sendMockJson(response, 409, {
        code: 'capacity_below_registrations',
        message: 'A létszámkorlát nem lehet kisebb a jelentkezők számánál.',
      });
    }

    const registration = record.event.registration;
    const updated: StoredEvent = {
      ...record,
      cover: newCover ? newCover.cover : record.cover,
      event: {
        ...record.event,
        ...details,
        coverImageUrl: newCover?.coverImageUrl ?? record.event.coverImageUrl,
        registration: registration && {
          ...registration,
          deadlineAt: details.startsAt,
        },
      },
    };
    events.set(eventId, updated);
    return sendMockJson(response, 200, getEventDetail(updated, account.id));
  }

  function install(server: {
    config: { root: string };
    middlewares: Connect.Server;
  }) {
    server.middlewares.use(
      eventInvitationsMiddleware({
        events,
        getSessionAccount,
        getAccountName: (id) => getAccountName?.(id),
        getAccountById,
        getAccountByEmail,
        canManage: (record, accountId) =>
          getEventPermissions(record, accountId).includes(
            eventPermissions.manageTeam,
          ),
      }),
    );
    server.middlewares.use(
      workgroupsMiddleware({
        events,
        getSessionAccount,
        getAccountName,
        canManage: (record, accountId) =>
          getEventPermissions(record, accountId).includes(
            eventPermissions.manageWorkgroups,
          ),
      }),
    );
    server.middlewares.use((request, response, next) => {
      const url = new URL(request.url ?? '/', 'http://localhost');
      if (request.method === 'POST' && url.pathname === '/events') {
        return void handleCreateEvent(request, response).catch(next);
      }
      if (
        request.method === 'GET' &&
        (url.pathname === '/events' || url.pathname === '/users/me/events')
      ) {
        const personal = url.pathname === '/users/me/events';
        const account = getSessionAccount(request);
        let records: Iterable<StoredEvent> = events.values();
        if (personal) {
          if (!account) return sendAuthenticationRequired(response);
          const role = url.searchParams.get('role');
          if (role !== 'admin' && role !== 'participant') {
            return sendMockJson(response, 400, {
              code: 'invalid_request',
              message: 'Érvénytelen eseményszerep.',
            });
          }
          records = Array.from(records).filter(
            (record) => getViewerRole(record, account.id) === role,
          );
        }
        const list = listEvents(
          records,
          url.searchParams,
          account?.id,
          personal,
        );
        return sendMockJson(
          response,
          list ? 200 : 400,
          list ?? {
            code: 'invalid_request',
            message: 'Érvénytelen keresési paraméter.',
          },
        );
      }

      const eventPattern = {
        GET: /^\/events\/([^/]+)$/,
        POST: /^\/events\/([^/]+)\/registrations$/,
        PUT: /^\/events\/([^/]+)$/,
        DELETE: /^\/events\/([^/]+)(\/registrations\/me)?$/,
      };
      const method = request.method;
      if (
        method !== 'GET' &&
        method !== 'POST' &&
        method !== 'PUT' &&
        method !== 'DELETE'
      )
        return next();
      const eventPath = eventPattern[method].exec(url.pathname);
      if (eventPath) {
        const account = getSessionAccount(request);
        if (method !== 'GET') {
          if (!isSameOrigin(request)) return sendForbiddenOrigin(response);
          if (!account) return sendAuthenticationRequired(response);
        }
        let eventId: string;
        try {
          eventId = decodeURIComponent(eventPath[1]);
        } catch {
          return sendMockJson(response, 400, {
            code: 'invalid_request',
            message: 'Érvénytelen eseményazonosító.',
          });
        }

        const record = events.get(eventId);
        if (!record) return sendEventNotFound(response);
        if (method === 'GET') {
          return sendMockJson(
            response,
            200,
            getEventDetail(record, account?.id),
          );
        }
        if (!account) return sendAuthenticationRequired(response);
        if (method === 'PUT' || (method === 'DELETE' && !eventPath[2])) {
          const permission =
            method === 'PUT'
              ? eventPermissions.editSettings
              : eventPermissions.deleteEvent;
          if (!getEventPermissions(record, account.id).includes(permission)) {
            return sendEventPermissionRequired(response);
          }
          if (method === 'PUT') {
            return void handleUpdateEvent(request, response, eventId).catch(
              next,
            );
          }

          events.delete(eventId);
          response.statusCode = 204;
          response.setHeader('Cache-Control', 'no-store');
          response.setHeader('X-Eventer-Mock', 'true');
          return response.end();
        }

        const detail = getEventDetail(record, account.id);
        if (getTeamRole(record, account.id)) {
          return sendMockJson(response, 403, {
            code: 'organizer',
            message: 'A szervező nem jelentkezhet résztvevőként.',
          });
        }
        if (detail.registration?.phase !== 'open') {
          return sendMockJson(response, 409, {
            code: 'registration_closed',
            message: 'A jelentkezési időszak nem aktív.',
          });
        }
        if (method === 'DELETE') {
          record.participants.delete(account.id);
        } else {
          if (detail.isFull && detail.viewerRole !== 'participant') {
            return sendMockJson(response, 409, {
              code: 'event_full',
              message: 'Az esemény betelt.',
            });
          }
          record.participants.add(account.id);
        }
        return sendMockJson(response, 200, getEventDetail(record, account.id));
      }

      if (method !== 'GET') return next();
      if (url.pathname.startsWith(coverPrefix)) {
        const cover = events.get(url.pathname.slice(coverPrefix.length))?.cover;
        if (cover) {
          response.setHeader('Content-Type', cover.type);
          response.setHeader(
            'Content-Security-Policy',
            "sandbox; default-src 'none'; style-src 'unsafe-inline'",
          );
          response.setHeader('X-Content-Type-Options', 'nosniff');
          response.setHeader('Cache-Control', 'no-store');
          return response.end(cover.bytes);
        }
      }

      const file = coverFiles.get(url.pathname);
      if (!file) {
        if (url.pathname.startsWith(coverPrefix))
          return sendEventNotFound(response);
        return next();
      }

      const path = resolve(
        server.config.root,
        'eventer-arculati-demo',
        'dist',
        file,
      );
      void readFile(path).then((cover) => {
        response.setHeader('Content-Type', 'image/jpeg');
        response.end(cover);
      }, next);
    });
  }

  const plugin: Plugin = {
    name: 'eventer-public-events-mock',
    configureServer: install,
    configurePreviewServer: install,
  };

  return { plugin, createStarterEvent };
}
