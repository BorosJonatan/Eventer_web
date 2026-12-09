import { randomUUID } from 'node:crypto';
import { expect, test, type APIRequestContext } from '@playwright/test';

const origin = 'http://localhost:5173';
const headers = { Origin: origin };

async function createAccount(api: APIRequestContext, signIn = true) {
  const credentials = {
    email: `${randomUUID()}@example.com`,
    password: 'tesztjelszó',
  };
  expect(
    (
      await api.post(`${origin}/auth/signin`, {
        data: { ...credentials, username: 'Tesztelő', birthDate: '2000-02-29' },
      })
    ).status(),
  ).toBe(201);
  if (signIn) {
    expect(
      (
        await api.post(`${origin}/auth/login`, {
          headers: { ...headers, 'X-Eventer-Session': 'cookie' },
          data: credentials,
        })
      ).status(),
    ).toBe(201);
  }
  return credentials;
}

async function createEvent(
  api: APIRequestContext,
  startsAt = Date.now() + 86_400_000,
) {
  const name = `Találkozó ${randomUUID()}`;
  const response = await api.post(`${origin}/events`, {
    headers,
    multipart: {
      name,
      description: 'Közös program',
      location: 'Budapest',
      startsAt: new Date(startsAt).toISOString(),
      capacity: '1',
      imageSource: 'url',
      imageUrl: `${origin}/mock-covers/kreativ-napok.jpg`,
    },
  });
  expect(response.status()).toBe(201);
  const { id } = await response.json();
  return {
    name,
    detail: `${origin}/esemeny/${id}`,
    registrations: `${origin}/events/${id}/registrations`,
  };
}

test('A szervező és a résztvevő külön listát lát, a jelentkezés és a visszavonás frissíti az adatlapot', async ({
  request,
  page,
}) => {
  const owner = await createAccount(request);
  const event = await createEvent(request);
  const visitor = await createAccount(page.request, false);

  await page.goto(event.detail);
  const nav = page.getByRole('navigation', { name: 'Főmenü' });
  const main = page.getByRole('main');
  await expect(nav).toHaveCount(0);
  await expect(
    page
      .getByRole('banner')
      .getByRole('link', { name: 'Események', exact: true }),
  ).toHaveCount(0);
  await main
    .getByRole('link', { name: 'Bejelentkezés a jelentkezéshez' })
    .click();
  async function signIn(credentials: typeof visitor) {
    await page.getByLabel('E-mail-cím').fill(credentials.email);
    await page.getByLabel('Jelszó').fill(credentials.password);
    await page.getByRole('button', { name: 'Bejelentkezés' }).click();
  }
  await signIn(visitor);
  await expect(page).toHaveURL(event.detail);
  const join = main.getByRole('button', { name: 'Jelentkezem', exact: true });
  const dialog = page.getByRole('dialog');
  await join.click();
  await expect(dialog).toHaveAccessibleName(
    'Biztosan jelentkezel az eseményre?',
  );
  await expect(dialog).toHaveAccessibleDescription(event.name);
  await expect(dialog.getByRole('button', { name: 'Mégse' })).toBeFocused();
  await dialog.getByRole('button', { name: 'Mégse' }).click();
  await expect(dialog).toBeHidden();
  await expect(join).toBeFocused();
  await join.click();
  await dialog.getByRole('button', { name: 'Igen, jelentkezem' }).click();
  await expect(
    main.getByText('Sikeresen jelentkeztél az eseményre.'),
  ).toBeVisible();
  await expect(main.getByText('Jelentkeztél', { exact: true })).toBeVisible();
  await expect(main.getByText('Betelt', { exact: true })).toBeVisible();
  await nav.getByRole('link', { name: 'Jelentkezéseim' }).click();
  await main.getByRole('link', { name: event.name }).click();
  await main.getByRole('link', { name: 'Vissza a jelentkezéseimhez' }).click();
  await main.getByRole('link', { name: event.name }).click();
  const withdraw = main.getByRole('button', {
    name: 'Jelentkezés visszavonása',
  });
  await withdraw.click();
  await expect(dialog).toHaveAccessibleName(
    'Biztosan visszavonod a jelentkezésedet?',
  );
  await page.keyboard.press('Escape');
  await expect(dialog).toBeHidden();
  await expect(withdraw).toBeFocused();
  await withdraw.click();
  await dialog.getByRole('button', { name: 'Igen, visszavonom' }).click();
  await expect(main.getByText('Visszavontad a jelentkezésedet.')).toBeVisible();
  await expect(main.getByRole('button', { name: 'Jelentkezem' })).toBeVisible();
  await main.getByRole('link', { name: 'Vissza a jelentkezéseimhez' }).click();
  await expect(
    main.getByText('Még egy eseményre sem jelentkeztél.'),
  ).toBeVisible();
  await nav.getByRole('link', { name: 'Saját események' }).click();
  await expect(main.getByText('Még nem hoztál létre eseményt.')).toBeVisible();

  await page
    .getByRole('navigation', { name: 'Fiók' })
    .getByRole('link', { name: 'Tesztelő' })
    .click();
  await main.getByRole('button', { name: 'Kijelentkezés' }).click();
  await signIn(owner);
  await nav.getByRole('link', { name: 'Saját események' }).click();
  await main.getByRole('link', { name: event.name }).click();
  await expect(main.getByText('Admin', { exact: true })).toBeVisible();
  await expect(main.getByRole('button', { name: 'Jelentkezem' })).toHaveCount(
    0,
  );
  await main.getByRole('link', { name: 'Vissza a saját eseményekhez' }).click();
  await expect(main.getByRole('link', { name: event.name })).toBeVisible();
});

test('Az utolsó hely, ismételt kérések és a lezárt jelentkezés', async ({
  request,
  playwright,
}) => {
  await createAccount(request);
  const event = await createEvent(request);
  const first = await playwright.request.newContext();
  const second = await playwright.request.newContext();
  try {
    const join = (api: APIRequestContext) =>
      api.post(event.registrations, { headers });
    expect((await join(first)).status()).toBe(401);
    expect(
      (await first.get(`${origin}/users/me/events?role=admin`)).status(),
    ).toBe(401);
    expect((await join(request)).status()).toBe(403);
    await Promise.all([createAccount(first), createAccount(second)]);
    const results = await Promise.all([join(first), join(second)]);
    expect(results.map((r) => r.status()).sort()).toEqual([200, 409]);
    const [winner, other] = results[0].ok() ? [first, second] : [second, first];
    expect((await join(winner)).status()).toBe(200);
    expect(
      (await other.delete(`${event.registrations}/me`, { headers })).status(),
    ).toBe(200);
    expect((await join(other)).status()).toBe(409);
    expect(
      (await winner.delete(`${event.registrations}/me`, { headers })).status(),
    ).toBe(200);
    expect((await join(other)).status()).toBe(200);

    const past = await createEvent(request, Date.now() - 3_600_000);
    expect((await first.post(past.registrations, { headers })).status()).toBe(
      409,
    );
    expect(
      (await first.delete(`${past.registrations}/me`, { headers })).status(),
    ).toBe(409);
    const owned = await request.get(`${origin}/users/me/events?role=admin`);
    expect((await owned.json()).items).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ name: past.name, status: 'ended' }),
      ]),
    );
  } finally {
    await Promise.all([first.dispose(), second.dispose()]);
  }
});
