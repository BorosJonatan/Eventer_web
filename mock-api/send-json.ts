import type { ServerResponse } from 'node:http';

export function sendMockJson(
  response: ServerResponse,
  status: number,
  body: unknown,
) {
  response.statusCode = status;
  response.setHeader('Content-Type', 'application/json; charset=utf-8');
  response.setHeader('Cache-Control', 'no-store');
  response.setHeader('X-Eventer-Mock', 'true');
  response.end(JSON.stringify(body));
}
