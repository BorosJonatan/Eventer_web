import { readFile } from 'node:fs/promises';
import type { ServerResponse } from 'node:http';
import { resolve } from 'node:path';
import type { Connect, Plugin } from 'vite';

import type {
  EventList,
  EventPublic,
} from '../../src/features/events/types.ts';
import { publicEvents } from '../data/public-events.ts';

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

function isCalendarDate(value: string) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const date = new Date(value);
  return (
    !Number.isNaN(date.getTime()) && date.toISOString().slice(0, 10) === value
  );
}

function normalizeSearch(value: string) {
  return value
    .normalize('NFD')
    .replace(/\p{Diacritic}/gu, '')
    .toLocaleLowerCase('hu-HU')
    .trim();
}

function listEvents(params: URLSearchParams): EventList | undefined {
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
  const matches = publicEvents
    .filter((event) => {
      if (Date.parse(event.endsAt) <= now) return false;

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

  const items = matches
    .slice(offset, offset + limit)
    .map(
      ({
        id,
        name,
        startsAt,
        endsAt,
        location,
        status,
        pricing,
        coverImageUrl,
      }) => ({
        id,
        name,
        startsAt,
        endsAt,
        location,
        status,
        pricing,
        coverImageUrl,
      }),
    );
  return {
    items,
    pagination: {
      itemsReturned: items.length,
      nextCursor:
        offset + limit < matches.length ? (items.at(-1)?.id ?? null) : null,
    },
  };
}

function sendJson(response: ServerResponse, status: number, body: unknown) {
  response.statusCode = status;
  response.setHeader('Content-Type', 'application/json; charset=utf-8');
  response.setHeader('Cache-Control', 'no-store');
  response.setHeader('X-Eventer-Mock', 'true');
  response.end(JSON.stringify(body));
}

function getEventDetail(eventId: string): EventPublic | undefined {
  const event = publicEvents.find(({ id }) => id === eventId);
  if (!event) return;

  const now = Date.now();
  const { opensAt, deadlineAt } = event.registration;
  const status =
    event.status === 'published' && now >= Date.parse(event.endsAt)
      ? 'ended'
      : event.status;
  const phase =
    status !== 'published' || now >= Date.parse(deadlineAt)
      ? 'closed'
      : now < Date.parse(opensAt)
        ? 'scheduled'
        : 'open';

  return { ...event, status, registration: { opensAt, deadlineAt, phase } };
}

export function publicEventsMock(): Plugin {
  function install(server: {
    config: { root: string };
    middlewares: Connect.Server;
  }) {
    server.middlewares.use((request, response, next) => {
      if (request.method !== 'GET') return next();

      const url = new URL(request.url ?? '/', 'http://localhost');
      if (url.pathname === '/api/events') {
        const events = listEvents(url.searchParams);
        return sendJson(
          response,
          events ? 200 : 400,
          events ?? {
            code: 'invalid_request',
            message: 'Érvénytelen keresési paraméter.',
          },
        );
      }

      const eventPath = /^\/api\/events\/([^/]+)$/.exec(url.pathname);
      if (eventPath) {
        let eventId: string;
        try {
          eventId = decodeURIComponent(eventPath[1]);
        } catch {
          return sendJson(response, 400, {
            code: 'invalid_request',
            message: 'Érvénytelen eseményazonosító.',
          });
        }

        const event = getEventDetail(eventId);
        return sendJson(
          response,
          event ? 200 : 404,
          event ?? {
            code: 'not_found',
            message: 'Az esemény nem található.',
          },
        );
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
