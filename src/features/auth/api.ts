export type AccountRegistration = {
  username: string;
  email: string;
  password: string;
  birthDate: string;
};

export type Account = {
  id: string;
  username: string;
  email: string;
};

type LoginCredentials = Pick<AccountRegistration, 'email' | 'password'>;

export type LoginError =
  'invalid_credentials' | 'invalid_request' | 'network' | 'unexpected';

type LoginResult =
  { status: 'signed_in' } | { status: 'error'; reason: LoginError };

export type RegistrationError =
  'email_in_use' | 'invalid_request' | 'network' | 'unexpected';

type RegistrationResult =
  { status: 'created' } | { status: 'error'; reason: RegistrationError };

function isAccount(data: unknown): data is Account {
  return (
    typeof data === 'object' &&
    data !== null &&
    'id' in data &&
    typeof data.id === 'string' &&
    data.id !== '' &&
    'username' in data &&
    typeof data.username === 'string' &&
    'email' in data &&
    typeof data.email === 'string'
  );
}

async function postAuthRequest(
  path: string,
  body: object,
  headers?: Record<string, string>,
) {
  try {
    return await fetch(path, {
      method: 'POST',
      headers: {
        Accept: 'application/json',
        'Content-Type': 'application/json',
        ...headers,
      },
      credentials: 'same-origin',
      body: JSON.stringify(body),
    });
  } catch {
    return undefined;
  }
}

async function readErrorCode(response: Response) {
  const error: unknown = await response.json().catch(() => null);
  if (
    typeof error === 'object' &&
    error !== null &&
    'code' in error &&
    typeof error.code === 'string'
  ) {
    return error.code;
  }
}

export async function signIn(
  credentials: LoginCredentials,
): Promise<LoginResult> {
  const response = await postAuthRequest('/auth/login', credentials, {
    'X-Eventer-Session': 'cookie',
  });
  if (!response) return { status: 'error', reason: 'network' };
  if (response.status === 201) return { status: 'signed_in' };
  if (response.status === 401)
    return { status: 'error', reason: 'invalid_credentials' };
  if (response.status === 400)
    return { status: 'error', reason: 'invalid_request' };
  return { status: 'error', reason: 'unexpected' };
}

export async function getCurrentAccount(
  signal: AbortSignal,
): Promise<(Account & { isMock: boolean }) | null> {
  const response = await fetch('/sessions/current', {
    headers: { Accept: 'application/json' },
    credentials: 'same-origin',
    cache: 'no-store',
    signal,
  });

  if (response.status === 401) return null;
  if (response.status !== 200)
    throw new Error('Could not load the current account');

  const account: unknown = await response.json();
  if (!isAccount(account)) throw new Error('Invalid current account response');
  return {
    ...account,
    isMock: response.headers.get('X-Eventer-Mock') === 'true',
  };
}

export async function signOut() {
  const response = await fetch('/auth/logout', {
    method: 'DELETE',
    credentials: 'same-origin',
  });
  if (response.status !== 204 && response.status !== 401) {
    throw new Error('Could not end the current session');
  }
}

export async function registerAccount(
  registration: AccountRegistration,
): Promise<RegistrationResult> {
  const response = await postAuthRequest('/auth/signin', registration);
  if (!response) {
    return { status: 'error', reason: 'network' };
  }

  if (response.status === 201) {
    return { status: 'created' };
  }

  if (response.status === 400) {
    return { status: 'error', reason: 'invalid_request' };
  }

  if (
    response.status === 409 &&
    (await readErrorCode(response)) === 'email_in_use'
  ) {
    return { status: 'error', reason: 'email_in_use' };
  }

  return { status: 'error', reason: 'unexpected' };
}
