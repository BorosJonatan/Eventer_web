import { randomBytes, randomUUID, scrypt, timingSafeEqual } from 'node:crypto';
import type { IncomingMessage, ServerResponse } from 'node:http';
import { TLSSocket } from 'node:tls';
import type { Connect, Plugin } from 'vite';

import { isCalendarDate } from '../calendar-date.ts';
import { sendMockJson } from '../send-json.ts';

const maxBodyBytes = 1024 * 1024;
const cookieName = '__Host-eventer_session';
const cookieAttributes = 'Path=/; HttpOnly; Secure; SameSite=Strict';
const sessionLifetimeMs = 60 * 60 * 1000;

type Account = {
  id: string;
  username: string;
  email: string;
};
type RegisteredAccount = {
  account: Account;
  birthDate: string;
  passwordHash: Buffer;
  salt: Buffer;
};
type MockSession = { account: Account; expiresAt: number };

function derivePassword(password: string, salt: Buffer) {
  return new Promise<Buffer>((resolve, reject) => {
    scrypt(password, salt, 64, (error, hash) => {
      if (error) reject(error);
      else resolve(hash);
    });
  });
}

async function readJsonBody(request: IncomingMessage): Promise<unknown> {
  const chunks: Buffer[] = [];
  let bytes = 0;

  try {
    for await (const chunk of request.iterator({ destroyOnReturn: false })) {
      bytes += chunk.length;
      if (bytes > maxBodyBytes) {
        request.resume();
        return;
      }
      chunks.push(chunk);
    }

    return JSON.parse(Buffer.concat(chunks).toString('utf8'));
  } catch {
    return;
  }
}

function parseCredentials(data: unknown, fieldCount: number) {
  if (
    typeof data === 'object' &&
    data !== null &&
    'email' in data &&
    typeof data.email === 'string' &&
    /^[^\s@]+@[^\s@]+$/.test(data.email) &&
    'password' in data &&
    typeof data.password === 'string' &&
    data.password !== '' &&
    Object.keys(data).length === fieldCount
  ) {
    return { email: data.email, password: data.password };
  }
}

function parseRegistration(data: unknown) {
  const credentials = parseCredentials(data, 4);
  if (
    credentials &&
    typeof data === 'object' &&
    data !== null &&
    'username' in data &&
    typeof data.username === 'string' &&
    data.username.trim() !== '' &&
    'birthDate' in data &&
    typeof data.birthDate === 'string' &&
    isCalendarDate(data.birthDate)
  ) {
    return {
      ...credentials,
      username: data.username.trim(),
      birthDate: data.birthDate,
    };
  }
}

function sendNoContent(response: ServerResponse) {
  response.writeHead(204, {
    'Cache-Control': 'no-store',
    'X-Eventer-Mock': 'true',
  });
  response.end();
}

function sendAuthenticationRequired(response: ServerResponse) {
  response.setHeader('WWW-Authenticate', 'Bearer');
  return sendMockJson(response, 401, {
    code: 'authentication_required',
    message: 'A művelethez be kell jelentkezni.',
  });
}

function isSameOrigin(request: IncomingMessage) {
  const scheme = request.socket instanceof TLSSocket ? 'https' : 'http';
  return (
    Boolean(request.headers.host) &&
    request.headers.origin === `${scheme}://${request.headers.host}`
  );
}

function readSessionId(request: IncomingMessage) {
  const prefix = `${cookieName}=`;
  const cookie = request.headers.cookie
    ?.split(';')
    .find((part) => part.trimStart().startsWith(prefix));
  return cookie?.trim().slice(prefix.length);
}

export function accountsMock(): Plugin {
  const accountsByEmail = new Map<string, RegisteredAccount>();
  const sessions = new Map<string, MockSession>();

  async function handleRegistration(
    request: IncomingMessage,
    response: ServerResponse,
  ) {
    const data = parseRegistration(await readJsonBody(request));
    if (response.destroyed) return;
    if (!data) {
      return sendMockJson(response, 400, {
        code: 'invalid_request',
        message: 'Érvénytelen regisztrációs adatok.',
      });
    }

    const salt = randomBytes(16);
    const passwordHash = await derivePassword(data.password, salt);
    if (response.destroyed) return;

    const emailKey = data.email.toLowerCase();
    if (accountsByEmail.has(emailKey)) {
      return sendMockJson(response, 409, {
        code: 'email_in_use',
        message: 'Ehhez az e-mail-címhez már tartozik fiók.',
      });
    }

    const account = {
      id: randomUUID(),
      username: data.username,
      email: data.email,
    };
    accountsByEmail.set(emailKey, {
      account,
      birthDate: data.birthDate,
      passwordHash,
      salt,
    });
    return sendMockJson(response, 201, account);
  }

  async function handleSignIn(
    request: IncomingMessage,
    response: ServerResponse,
  ) {
    const data = await readJsonBody(request);
    if (response.destroyed) return;
    const credentials = parseCredentials(data, 2);
    if (!credentials || request.headers['x-eventer-session'] !== 'cookie') {
      return sendMockJson(response, 400, {
        code: 'invalid_request',
        message: 'Érvénytelen bejelentkezési kérés.',
      });
    }

    const registered = accountsByEmail.get(credentials.email.toLowerCase());
    const hash = await derivePassword(
      credentials.password,
      registered?.salt ?? randomBytes(16),
    );
    if (response.destroyed) return;
    if (!registered || !timingSafeEqual(hash, registered.passwordHash)) {
      response.setHeader('WWW-Authenticate', 'Bearer');
      return sendMockJson(response, 401, {
        code: 'invalid_credentials',
        message: 'Hibás e-mail-cím vagy jelszó.',
      });
    }

    const previousSessionId = readSessionId(request);
    if (previousSessionId) sessions.delete(previousSessionId);

    const sessionId = randomBytes(32).toString('base64url');
    sessions.set(sessionId, {
      account: registered.account,
      expiresAt: Date.now() + sessionLifetimeMs,
    });
    response.setHeader(
      'Set-Cookie',
      `${cookieName}=${sessionId}; ${cookieAttributes}`,
    );
    return sendMockJson(response, 201, { account: registered.account });
  }

  function handleCurrentAccount(
    request: IncomingMessage,
    response: ServerResponse,
  ) {
    const sessionId = readSessionId(request);
    if (!sessionId) return sendAuthenticationRequired(response);

    const session = sessions.get(sessionId);
    if (!session || session.expiresAt <= Date.now()) {
      sessions.delete(sessionId);
      return sendAuthenticationRequired(response);
    }
    return sendMockJson(response, 200, session.account);
  }

  function handleSignOut(request: IncomingMessage, response: ServerResponse) {
    const sessionId = readSessionId(request);
    const session = sessionId ? sessions.get(sessionId) : undefined;
    if (sessionId) sessions.delete(sessionId);
    response.setHeader(
      'Set-Cookie',
      `${cookieName}=; Max-Age=0; ${cookieAttributes}`,
    );
    if (!session || session.expiresAt <= Date.now())
      return sendAuthenticationRequired(response);
    sendNoContent(response);
  }

  function install(server: { middlewares: Connect.Server }) {
    server.middlewares.use((request, response, next) => {
      const { method, url } = request;
      const isLogin = method === 'POST' && url === '/auth/login';
      const isLogout = method === 'DELETE' && url === '/auth/logout';
      if ((isLogin || isLogout) && !isSameOrigin(request)) {
        return sendMockJson(response, 403, {
          code: 'forbidden',
          message: 'A kérés eredete nem engedélyezett.',
        });
      }
      if (isLogin) return void handleSignIn(request, response).catch(next);
      if (isLogout) return void handleSignOut(request, response);
      if (method === 'GET' && url === '/sessions/current')
        return void handleCurrentAccount(request, response);

      if (method === 'POST' && url === '/auth/signin') {
        return void handleRegistration(request, response).catch(next);
      }
      next();
    });
  }

  return {
    name: 'eventer-accounts-mock',
    configureServer: install,
    configurePreviewServer: install,
  };
}
