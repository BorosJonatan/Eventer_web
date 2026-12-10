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
    apiPath: `${origin}/events/${id}`,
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

test('A szervező belépés után visszajut az áttekintésre, és az adatlapról is megnyithatja', async ({
  request,
  page,
}) => {
  const owner = await createAccount(request);
  const event = await createEvent(request);
  const overview = event.detail + '/attekintes';
  await page.goto(overview);
  await expect(page).toHaveURL(origin + '/bejelentkezes');
  await page.getByLabel('E-mail-cím').fill(owner.email);
  await page.getByLabel('Jelszó').fill(owner.password);
  await page.getByRole('button', { name: 'Bejelentkezés' }).click();
  await expect(page).toHaveURL(overview);
  await page.reload();
  await expect(
    page.getByRole('heading', { name: 'Szervezői összefoglaló' }),
  ).toBeVisible();
  await expect(page.getByText('1 fő', { exact: true })).toBeVisible();
  const banner = page.getByRole('banner');
  const menu = page.getByRole('navigation', { name: 'Eseménymenü' });
  await expect(menu.getByRole('link')).toHaveCount(1);
  await expect(menu.getByRole('link', { name: 'Áttekintés' })).toHaveAttribute(
    'aria-current',
    'page',
  );
  const menuBox = (await menu.boundingBox())!;
  const headerBox = (await banner.boundingBox())!;
  const contentBox = (await page.getByRole('article').boundingBox())!;
  expect(menuBox.x).toBe(0);
  expect(menuBox.y).toBeCloseTo(headerBox.y + headerBox.height);
  expect(menuBox.y + menuBox.height).toBeGreaterThanOrEqual(
    page.viewportSize()!.height,
  );
  expect(contentBox.x).toBeCloseTo(menuBox.x + menuBox.width);
  expect(contentBox.x + contentBox.width).toBeCloseTo(headerBox.width);
  await page.getByRole('link', { name: 'Vissza az eseményadatlapra' }).click();
  await page.getByRole('link', { name: 'Részletesen' }).click();
  await expect(page).toHaveURL(overview);
  await expect(page.getByRole('heading', { name: event.name })).toBeVisible();
});

test('A jelentkezés mobilon is megnyitja a résztvevői áttekintést', async ({
  request,
  page,
}) => {
  await createAccount(request);
  const event = await createEvent(request);
  await createAccount(page.request);
  const overview = event.detail + '/attekintes';
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto(overview);
  await expect(page).toHaveURL(event.detail);
  await expect(
    page.getByText('Az esemény munkaterét a szervező', { exact: false }),
  ).toBeVisible();
  const more = page.getByRole('link', { name: 'Részletesen' });
  await expect(more).toHaveCount(0);
  await page.getByRole('button', { name: 'Jelentkezem', exact: true }).click();
  await page.getByRole('button', { name: 'Igen, jelentkezem' }).click();
  await more.click();
  await expect(page).toHaveURL(overview);
  await page.reload();
  await expect(page.getByText('Közös program', { exact: true })).toBeVisible();
  await expect(page.getByText('Szervezői összefoglaló')).toHaveCount(0);
  const menuBox = (await page
    .getByRole('navigation', { name: 'Eseménymenü' })
    .boundingBox())!;
  const headerBox = (await page.getByRole('banner').boundingBox())!;
  const contentBox = (await page.getByRole('article').boundingBox())!;
  expect(menuBox.x).toBe(0);
  expect(menuBox.width).toBeCloseTo(headerBox.width);
  expect(menuBox.y).toBeCloseTo(headerBox.y + headerBox.height);
  expect(contentBox.y).toBeCloseTo(menuBox.y + menuBox.height);
  expect(contentBox.width).toBeCloseTo(headerBox.width);
  const mainBox = (await page.getByRole('main').boundingBox())!;
  expect(mainBox.y + mainBox.height).toBeGreaterThanOrEqual(
    page.viewportSize()!.height,
  );
});

test('Az áttekintés újrapróbálható betöltési hiba után, és jelzi a hiányzó eseményt', async ({
  page,
}) => {
  await createAccount(page.request);
  const event = await createEvent(page.request);
  await page.route(event.apiPath, (route) => route.fulfill({ status: 503 }), {
    times: 1,
  });
  await page.goto(event.detail + '/attekintes');
  await expect(page.getByRole('alert')).toHaveText(
    'Az eseményt nem sikerült betölteni.',
  );
  await page.getByRole('button', { name: 'Újrapróbálkozás' }).click();
  await expect(page.getByRole('heading', { name: event.name })).toBeVisible();
  await page.goto(origin + '/esemeny/ismeretlen/attekintes');
  await expect(
    page.getByRole('heading', { name: 'Az esemény nem található' }),
  ).toBeVisible();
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
