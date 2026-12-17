import type { IncomingMessage, ServerResponse } from 'node:http';
import { TLSSocket } from 'node:tls';

import { sendMockJson } from '../send-json.ts';

export function isSameOrigin(request: IncomingMessage) {
  const scheme = request.socket instanceof TLSSocket ? 'https' : 'http';
  const host = request.headers.host ?? request.headers[':authority'];
  return (
    typeof host === 'string' &&
    host !== '' &&
    request.headers.origin === `${scheme}://${host}`
  );
}

export function sendForbiddenOrigin(response: ServerResponse) {
  return sendMockJson(response, 403, {
    code: 'forbidden',
    message: 'A kérés eredete nem engedélyezett.',
  });
}

export function sendAuthenticationRequired(response: ServerResponse) {
  response.setHeader('WWW-Authenticate', 'Bearer');
  return sendMockJson(response, 401, {
    code: 'authentication_required',
    message: 'A művelethez be kell jelentkezni.',
  });
}
