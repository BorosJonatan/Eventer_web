import { randomUUID } from 'node:crypto';
import { expect, test } from '@playwright/test';

const origin = 'http://localhost:5173';

test('A sütis munkamenet frissítéskor visszaáll, kijelentkezéskor megszűnik', async ({
  page,
  context,
  request,
}) => {
  const account = {
    username: 'kovacs.anna',
    email: `${randomUUID()}@example.com`,
    password: ' próba jelszó ',
    birthDate: '2000-02-29',
  };

  await page.goto(`${origin}/regisztracio`);
  await page.getByLabel('Felhasználónév').fill(account.username);
  await page.getByLabel('E-mail-cím', { exact: true }).fill(account.email);
  await page.getByLabel('Jelszó', { exact: true }).fill(account.password);
  await page.getByLabel('Születési dátum').fill(account.birthDate);
  await page.getByRole('button', { name: 'Fiók létrehozása' }).click();

  await page.getByRole('link', { name: 'Tovább a bejelentkezéshez' }).click();
  const password = page.getByLabel('Jelszó', { exact: true });
  await page
    .getByLabel('E-mail-cím', { exact: true })
    .fill(account.email.toUpperCase());
  await password.fill('hibás jelszó');
  const login = page.getByRole('button', {
    name: 'Bejelentkezés',
    exact: true,
  });
  await login.click();
  await expect(page.getByRole('alert')).toHaveText(
    'Hibás e-mail-cím vagy jelszó.',
  );
  expect(await context.cookies(origin)).toHaveLength(0);

  await password.fill(account.password);
  const loginResponse = page.waitForResponse('**/auth/login');
  await login.click();
  const response = await loginResponse;
  expect(response.status()).toBe(201);
  expect(await response.request().headerValue('x-eventer-session')).toBe(
    'cookie',
  );
  await expect(
    page.getByRole('heading', { name: 'Bejelentkezve' }),
  ).toBeVisible();
  await expect(
    page.getByRole('main').getByText(account.username, { exact: true }),
  ).toBeVisible();

  const [sessionCookie] = await context.cookies(origin);
  expect(sessionCookie).toMatchObject({
    name: '__Host-eventer_session',
    httpOnly: true,
    secure: true,
    sameSite: 'Strict',
  });
  expect(await page.evaluate(() => document.cookie)).toBe('');

  await page.getByRole('link', { name: 'Események böngészése' }).click();

  const accountResponse = page.waitForResponse(
    (response) =>
      new URL(response.url()).pathname === '/sessions/current' &&
      response.request().method() === 'GET',
  );
  await page.reload();
  const me = await accountResponse;
  expect(me.status()).toBe(200);
  expect(await me.request().headerValue('authorization')).toBeNull();
  const accountButton = page
    .getByRole('navigation', { name: 'Fiók' })
    .getByRole('button', { name: account.username });
  await expect(accountButton).toBeVisible();

  const cookie = `${sessionCookie.name}=${sessionCookie.value}`;
  const crossOriginAttempt = await request.delete(`${origin}/auth/logout`, {
    headers: { Cookie: cookie, Origin: 'http://example.test' },
  });
  expect(crossOriginAttempt.status()).toBe(403);
  await accountButton.click();
  const logoutResponse = page.waitForResponse(
    (response) =>
      new URL(response.url()).pathname === '/auth/logout' &&
      response.request().method() === 'DELETE',
  );
  await page
    .getByRole('button', { name: 'Kijelentkezés', exact: true })
    .click();
  expect((await logoutResponse).status()).toBe(204);
  await expect(
    page.getByRole('heading', { name: 'Bejelentkezés', exact: true }),
  ).toBeVisible();
  expect(await context.cookies(origin)).toHaveLength(0);

  const oldSession = await request.get(`${origin}/sessions/current`, {
    headers: { Cookie: cookie },
  });
  expect(oldSession.status()).toBe(401);
});

test('A kliens 201 után a szervertől ellenőrzi, hogy használható-e a munkamenet', async ({
  page,
}) => {
  await page.route('**/auth/login', (route) => route.fulfill({ status: 201 }));
  await page.goto(`${origin}/bejelentkezes`);
  await page.getByLabel('E-mail-cím', { exact: true }).fill('anna@example.com');
  await page.getByLabel('Jelszó', { exact: true }).fill('próbajelszó');
  await page
    .getByRole('button', { name: 'Bejelentkezés', exact: true })
    .click();

  await expect(page.getByRole('alert')).toContainText(
    'A szerver nem ismerte fel az új munkamenetet.',
  );
  await expect(
    page.getByRole('heading', { name: 'Bejelentkezve' }),
  ).toHaveCount(0);
});
