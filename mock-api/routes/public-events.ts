import { randomUUID } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import type { IncomingMessage, ServerResponse } from 'node:http';
import { resolve } from 'node:path';
import type { Connect, Plugin } from 'vite';

import type {
  EventList,
  EventPublic,
} from '../../src/features/events/types.ts';
import { isCalendarDate } from '../calendar-date.ts';
import { publicEvents, type MockPublicEvent } from '../data/public-events.ts';
import {
  isSameOrigin,
  sendAuthenticationRequired,
  sendForbiddenOrigin,
} from '../middleware/auth.ts';
import { readEventForm } from '../read-event-form.ts';
import { sendMockJson } from '../send-json.ts';

type StoredEvent = {
  event: MockPublicEvent;
  ownerId?: string;
  cover?: { bytes: Buffer; type: string };
};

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

function normalizeSearch(value: string) {
  return value
    .normalize('NFD')
    .replace(/\p{Diacritic}/gu, '')
    .toLocaleLowerCase('hu-HU')
    .trim();
}

function getEventStatus(event: MockPublicEvent, now: number) {
  return event.status === 'published' &&
    event.endsAt &&
    now >= Date.parse(event.endsAt)
    ? 'ended'
    : event.status;
}

function listEvents(
  records: Iterable<StoredEvent>,
  params: URLSearchParams,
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
  const matches = Array.from(records, ({ event }) => event)
    .filter((event) => {
      if (!search && Date.parse(event.endsAt ?? event.startsAt) <= now) {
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
    .sort((a, b) => a.startsAt.localeCompare(b.startsAt));

  const offset =
    cursor === null ? 0 : matches.findIndex((event) => event.id === cursor) + 1;
  if (cursor !== null && offset === 0) return;

  const items = matches.slice(offset, offset + limit).map((event) => {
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

function getEventDetail(event: MockPublicEvent): EventPublic {
  const now = Date.now();
  const status = getEventStatus(event, now);
  const { registration, ...details } = event;
  if (!registration) return { ...details, status };

  const { opensAt, deadlineAt } = registration;
  const phase =
    status !== 'published' || now >= Date.parse(deadlineAt)
      ? 'closed'
      : now < Date.parse(opensAt)
        ? 'scheduled'
        : 'open';

  return { ...details, status, registration: { opensAt, deadlineAt, phase } };
}

export function publicEventsMock(
  getSessionAccount: (request: IncomingMessage) => { id: string } | undefined,
): Plugin {
  const events = new Map<string, StoredEvent>(
    publicEvents.map((event) => [event.id, { event }]),
  );

  async function handleCreateEvent(
    request: IncomingMessage,
    response: ServerResponse,
  ) {
    if (!isSameOrigin(request)) return sendForbiddenOrigin(response);
    if (!getSessionAccount(request))
      return sendAuthenticationRequired(response);

    const result = await readEventForm(request);
    if (response.destroyed) return;
    if (result.error === 'payload_too_large') {
      return sendMockJson(response, 413, {
        code: result.error,
        message: 'A kérés mérete legfeljebb 10 MiB lehet.',
      });
    }
    if (!result.event) {
      return sendMockJson(response, 400, {
        code: 'invalid_request',
        message: 'Érvénytelen eseményadatok.',
      });
    }

    const { image, ...details } = result.event;
    const cover =
      image.source === 'file'
        ? {
            bytes: Buffer.from(await image.file.arrayBuffer()),
            type: image.file.type,
          }
        : undefined;
    if (response.destroyed) return;
    const account = getSessionAccount(request);
    if (!account) return sendAuthenticationRequired(response);

    const id = randomUUID();
    const event: MockPublicEvent = {
      ...details,
      id,
      status: 'published',
      pricing: 'unconfigured',
      coverImageUrl: image.source === 'url' ? image.url : `/mock-covers/${id}`,
      registration: {
        opensAt: new Date().toISOString(),
        deadlineAt: details.startsAt,
      },
      seminarsEnabled: false,
    };
    events.set(id, { event, ownerId: account.id, cover });
    response.setHeader('Location', `/events/${id}`);
    return sendMockJson(response, 201, { id });
  }

  function install(server: {
    config: { root: string };
    middlewares: Connect.Server;
  }) {
    server.middlewares.use((request, response, next) => {
      const url = new URL(request.url ?? '/', 'http://localhost');
      if (request.method === 'POST' && url.pathname === '/events') {
        return void handleCreateEvent(request, response).catch(next);
      }
      if (request.method !== 'GET') return next();

      if (url.pathname === '/events') {
        const list = listEvents(events.values(), url.searchParams);
        return sendMockJson(
          response,
          list ? 200 : 400,
          list ?? {
            code: 'invalid_request',
            message: 'Érvénytelen keresési paraméter.',
          },
        );
      }

      const eventPath = /^\/events\/([^/]+)$/.exec(url.pathname);
      if (eventPath) {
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
        return sendMockJson(
          response,
          record ? 200 : 404,
          record
            ? getEventDetail(record.event)
            : {
                code: 'not_found',
                message: 'Az esemény nem található.',
              },
        );
      }

      const coverPrefix = '/mock-covers/';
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
      if (!file) return next();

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

  return {
    name: 'eventer-public-events-mock',
    configureServer: install,
    configurePreviewServer: install,
  };
}
