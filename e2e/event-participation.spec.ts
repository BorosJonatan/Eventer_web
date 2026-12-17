import { randomUUID } from 'node:crypto';
import { expect, test, type APIRequestContext } from '@playwright/test';
import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import { createServer } from 'vite';

import { publicEvents } from '../mock-api/data/public-events';
import { accountsMock } from '../mock-api/routes/accounts';
import {
  publicEventsMock,
  type StoredEvent,
} from '../mock-api/routes/public-events';
import type { EventWorkgroups } from '../src/features/events/workgroups/types';

const origin = 'http://localhost:5173';
const headers = { Origin: origin };

async function createAccount(
  api: APIRequestContext,
  signIn = true,
  baseUrl = origin,
  username = 'Tesztelő',
) {
  const credentials = {
    email: `${randomUUID()}@example.com`,
    password: 'tesztjelszó',
  };
  expect(
    (
      await api.post(`${baseUrl}/auth/signin`, {
        data: { ...credentials, username, birthDate: '2000-02-29' },
      })
    ).status(),
  ).toBe(201);
  if (signIn) {
    expect(
      (
        await api.post(`${baseUrl}/auth/login`, {
          headers: { Origin: baseUrl, 'X-Eventer-Session': 'cookie' },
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
  capacity = '1',
) {
  const name = `Találkozó ${randomUUID()}`;
  const response = await api.post(`${origin}/events`, {
    headers,
    multipart: {
      name,
      description: 'Közös program',
      location: 'Budapest',
      startsAt: new Date(startsAt).toISOString(),
      capacity,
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
  const rosterResponse = await request.get(`${event.apiPath}/groups`);
  expect(rosterResponse.ok()).toBe(true);
  const roster: EventWorkgroups = await rosterResponse.json();
  const demoLeader = roster.people.find(({ role }) => role === 'leader');
  expect(demoLeader).toBeDefined();
  expect(
    roster.groups.find(({ kind }) => kind === 'leader')?.memberIds,
  ).toEqual([demoLeader!.id]);
  expect(roster.people.filter(({ role }) => role === 'helper')).toHaveLength(3);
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
  await expect(main.getByRole('link', { name: 'Mintaesemény' })).toBeVisible();

  const accountMenu = page.getByRole('navigation', { name: 'Fiók' });
  await accountMenu.getByRole('button', { name: 'Tesztelő' }).click();
  await accountMenu.getByRole('button', { name: 'Kijelentkezés' }).click();
  await signIn(owner);
  await nav.getByRole('link', { name: 'Saját események' }).click();
  const ownedEvent = main.getByRole('link', { name: event.name });
  await expect(ownedEvent).toHaveAccessibleDescription('Admin');
  await ownedEvent.click();
  const registration = main.getByRole('region', { name: 'Jelentkezés' });
  await expect(registration.getByText('Admin', { exact: true })).toBeVisible();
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
  await expect(menu.getByRole('link')).toHaveText([
    'Áttekintés',
    'Eseménybeállítások',
    'Eseménycsapat',
  ]);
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
  const settings = event.detail + '/beallitasok';
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto(settings);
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
  await expect(
    page.getByRole('link', { name: 'Eseménybeállítások' }),
  ).toHaveCount(0);
  await page.goto(settings);
  await expect(page).toHaveURL(overview);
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

test('Az admin bejelentkezés után elmentheti az előtöltött eseményadatokat és lecserélheti a képet', async ({
  request,
  page,
}) => {
  const owner = await createAccount(request);
  const startsAt = new Date(Date.now() + 86_400_000);
  startsAt.setUTCHours(9, 0, 0, 0);
  const event = await createEvent(request, startsAt.getTime());
  const settings = event.detail + '/beallitasok';
  const originalCover = `${origin}/mock-covers/kreativ-napok.jpg`;
  const newName = `Módosított ${event.name}`;

  expect((await page.request.put(event.apiPath, { headers })).status()).toBe(
    401,
  );
  expect((await page.request.delete(event.apiPath, { headers })).status()).toBe(
    401,
  );
  await page.goto(settings);
  await expect(page).toHaveURL(origin + '/bejelentkezes');
  await page.getByLabel('E-mail-cím').fill(owner.email);
  await page.getByLabel('Jelszó').fill(owner.password);
  await page.getByRole('button', { name: 'Bejelentkezés' }).click();
  await expect(page).toHaveURL(settings);
  await expect(
    page.getByRole('link', { name: 'Eseménybeállítások' }),
  ).toHaveAttribute('aria-current', 'page');

  const name = page.getByLabel('Esemény neve');
  const start = page.getByLabel('Kezdés');
  const end = page.getByLabel('Befejezés');
  const description = page.getByLabel('Leírás');
  const location = page.getByLabel('Helyszín');
  const capacity = page.getByLabel('Létszámkorlát');
  const cover = page.getByRole('img', {
    name: 'Az esemény jelenlegi borítóképe',
  });
  const save = page.getByRole('button', { name: 'Mentés', exact: true });

  const timezone = await page.evaluate(
    () => Intl.DateTimeFormat().resolvedOptions().timeZone,
  );
  const dateFormat = new Intl.DateTimeFormat('sv-SE', {
    timeZone: timezone,
    dateStyle: 'short',
    timeStyle: 'short',
  });
  const localStart = dateFormat.format(startsAt).replace(' ', 'T');
  await expect(name).toHaveValue(event.name);
  await expect(start).toHaveValue(localStart);
  await expect(end).toHaveValue('');
  await expect(description).toHaveValue('Közös program');
  await expect(location).toHaveValue('Budapest');
  await expect(capacity).toHaveValue('1');
  await expect(cover).toHaveAttribute('src', originalCover);

  const newStart = new Date(startsAt.getTime() + 86_400_000);
  const newEnd = new Date(newStart.getTime() + 3_600_000);
  await name.fill(newName);
  await start.fill(dateFormat.format(newStart).replace(' ', 'T'));
  await end.fill(dateFormat.format(newEnd).replace(' ', 'T'));
  await location.fill('Szeged');
  await description.fill('Új programleírás');
  await capacity.fill('');
  await save.click();
  await expect(
    page.getByText('Az esemény módosításait mentettük.'),
  ).toBeVisible();
  await expect(cover).toHaveAttribute('src', originalCover);
  const saved = await (await request.get(event.apiPath)).json();
  expect(saved).toMatchObject({
    name: newName,
    startsAt: newStart.toISOString(),
    endsAt: newEnd.toISOString(),
    location: 'Szeged',
    description: 'Új programleírás',
    registration: { deadlineAt: newStart.toISOString() },
  });
  expect(saved.capacity).toBeUndefined();
  await expect(page).toHaveTitle(`${newName} – Eseménybeállítások – Eventer`);

  await page.getByLabel('Fájlfeltöltés').check();
  await page.getByLabel('Képfájl').setInputFiles('src/assets/hero.png');
  await save.click();
  await expect(cover).toHaveAttribute('src', /^\/mock-covers\/[\da-f-]+\?v=/);
  await expect
    .poll(() => cover.evaluate((img: HTMLImageElement) => img.naturalWidth))
    .toBeGreaterThan(0);
  await page.getByRole('link', { name: 'Vissza az eseményadatlapra' }).click();
  await expect(page.getByRole('heading', { name: newName })).toBeVisible();
  await expect(page.getByText('Új programleírás')).toBeVisible();
  await page.getByRole('link', { name: 'Saját események' }).click();
  await expect(page.getByRole('link', { name: newName })).toBeVisible();

  await page.route(event.apiPath, async (route) => {
    const response = await route.fetch();
    const responseHeaders = response.headers();
    delete responseHeaders['x-eventer-mock'];
    await route.fulfill({ response, headers: responseHeaders });
  });
  await page.goto(settings);
  await expect(name).toHaveValue(newName);
  await expect(save).toBeDisabled();
  await expect(
    page.getByRole('button', { name: 'Esemény törlése' }),
  ).toBeDisabled();
});

test('Két jelentkezés mellett a túl alacsony korlát nem menthető, az esemény megerősítéssel törölhető', async ({
  browser,
  page,
  request,
}) => {
  await createAccount(page.request);
  const event = await createEvent(page.request, undefined, '3');
  const participant = await browser.newPage();
  try {
    await createAccount(participant.request);
    await createAccount(request);
    for (const api of [participant.request, request]) {
      expect((await api.put(event.apiPath, { headers })).status()).toBe(403);
      expect((await api.delete(event.apiPath, { headers })).status()).toBe(403);
      expect((await api.post(event.registrations, { headers })).status()).toBe(
        200,
      );
    }
    await participant.goto(origin + '/jelentkezeseim');
    const registration = participant.getByRole('link', { name: event.name });
    await expect(registration).toBeVisible();

    await page.goto(event.detail + '/beallitasok');
    const capacity = page.getByLabel('Létszámkorlát');
    const save = page.getByRole('button', { name: 'Mentés', exact: true });
    await capacity.fill('1');
    await save.click();
    await expect(page.getByRole('alert')).toHaveText(
      'A létszámkorlát nem lehet kisebb a jelentkezők számánál.',
    );
    await expect(capacity).toHaveValue('1');
    expect(await (await request.get(event.apiPath)).json()).toMatchObject({
      capacity: 3,
      viewerRole: 'participant',
    });
    await capacity.fill('2');
    await save.click();
    await expect(
      page.getByText('Az esemény módosításait mentettük.'),
    ).toBeVisible();
    expect(await (await request.get(event.apiPath)).json()).toMatchObject({
      capacity: 2,
      viewerRole: 'participant',
      isFull: true,
    });

    const remove = page.getByRole('button', { name: 'Esemény törlése' });
    const dialog = page.getByRole('dialog', {
      name: 'Biztosan törlöd az eseményt?',
    });
    let deleteRequests = 0;
    page.on('request', (pending) => {
      if (pending.method() === 'DELETE' && pending.url() === event.apiPath) {
        deleteRequests++;
      }
    });
    await remove.click();
    await expect(dialog).toContainText(event.name);
    await expect(dialog.getByRole('button', { name: 'Mégse' })).toBeFocused();
    await page.keyboard.press('Escape');
    await expect(dialog).toBeHidden();
    await expect(remove).toBeFocused();
    expect(deleteRequests).toBe(0);
    expect((await request.get(event.apiPath)).status()).toBe(200);

    await remove.click();
    await dialog.getByRole('button', { name: 'Igen, törlöm' }).click();
    await expect(page).toHaveURL(origin + '/sajat-esemenyek');
    await expect(
      page.getByRole('link', { name: 'Mintaesemény' }),
    ).toBeVisible();
    await expect(page.getByRole('link', { name: event.name })).toHaveCount(0);
    expect(deleteRequests).toBe(1);
    await participant.reload();
    await expect(
      participant.getByText('Még egy eseményre sem jelentkeztél.'),
    ).toBeVisible();
    const search = await request.get(`${origin}/events`, {
      params: { q: event.name },
    });
    expect((await search.json()).items).toEqual([]);
    expect((await request.get(event.apiPath)).status()).toBe(404);
    await page.goto(event.detail);
    await expect(
      page.getByRole('heading', { name: 'Az esemény nem található' }),
    ).toBeVisible();
  } finally {
    await participant.close();
  }
});

test('A vezető a saját eseményén szerkeszthet, a törlése tiltott', async ({
  page,
}) => {
  const accounts = accountsMock();
  const leaderIds = new Set<string>();
  const [ledEvent, otherEvent] = publicEvents;
  const server = await createServer({
    configFile: false,
    cacheDir: 'node_modules/.vite-leader-test',
    plugins: [
      react(),
      tailwindcss(),
      accounts.plugin,
      publicEventsMock(accounts.getSessionAccount, [
        { event: ledEvent, leaderIds, participants: new Set() },
        { event: otherEvent, participants: new Set() },
      ]).plugin,
    ],
    server: { host: 'localhost', port: 0, hmr: false },
  });

  try {
    await server.listen();
    const baseUrl = new URL(server.resolvedUrls!.local[0]).origin;
    const api = `${baseUrl}/events/${ledEvent.id}`;
    const eventPage = `${baseUrl}/esemeny/${ledEvent.id}`;
    const requestOptions = { headers: { Origin: baseUrl } };
    await createAccount(page.request, true, baseUrl);
    const account = await page.request.get(`${baseUrl}/sessions/current`);
    expect(account.ok()).toBe(true);
    leaderIds.add((await account.json()).id);

    await page.goto(eventPage);
    await expect(page.getByText('Vezető', { exact: true })).toBeVisible();
    await expect(page.getByRole('button', { name: 'Jelentkezem' })).toHaveCount(
      0,
    );
    expect(
      (
        await page.request.post(`${api}/registrations`, requestOptions)
      ).status(),
    ).toBe(403);
    await page.getByRole('link', { name: 'Részletesen' }).click();
    await expect(
      page.getByRole('heading', { name: 'Szervezői összefoglaló' }),
    ).toBeVisible();
    await page.getByRole('link', { name: 'Eseménybeállítások' }).click();
    await expect(page).toHaveURL(`${eventPage}/beallitasok`);
    const newName = 'Vezető által módosított esemény';
    await page.getByLabel('Esemény neve').fill(newName);
    await page.getByRole('button', { name: 'Mentés', exact: true }).click();
    await expect(
      page.getByText('Az esemény módosításait mentettük.'),
    ).toBeVisible();
    await expect(
      page.getByRole('button', { name: 'Esemény törlése' }),
    ).toHaveCount(0);

    expect((await page.request.delete(api, requestOptions)).status()).toBe(403);
    expect(await (await page.request.get(api)).json()).toMatchObject({
      name: newName,
    });
    const otherApi = `${baseUrl}/events/${otherEvent.id}`;
    expect((await page.request.put(otherApi, requestOptions)).status()).toBe(
      403,
    );
    expect(await (await page.request.get(otherApi)).json()).toMatchObject({
      viewerPermissions: [],
    });
  } finally {
    await server.close();
  }
});

test('Az admin és a vezető eseményenként kezelhet munkacsoportokat és tagokat', async ({
  page,
  browser,
  request,
  playwright,
}) => {
  const accounts = accountsMock();
  const [sample, otherSample] = publicEvents;
  const leaderIds = new Set<string>();
  const event: StoredEvent = {
    event: sample,
    leaderIds,
    helpers: [
      { id: 'minta-segito', name: 'Minta Segítő' },
      { id: 'masodik-segito', name: 'Másik Segítő' },
    ],
    participants: new Set<string>(),
  };
  const otherEvent: StoredEvent = {
    event: otherSample,
    helpers: [{ id: 'idegen-segito', name: 'Idegen Segítő' }],
    participants: new Set<string>(),
  };
  const server = await createServer({
    configFile: false,
    cacheDir: 'node_modules/.vite-workgroups-test',
    plugins: [
      react(),
      tailwindcss(),
      accounts.plugin,
      publicEventsMock(accounts.getSessionAccount, [event, otherEvent], {
        getAccountName: accounts.getAccountName,
      }).plugin,
    ],
    server: { host: 'localhost', port: 0, hmr: false },
  });
  const leader = await browser.newPage();
  const participant = await browser.newPage();
  const outsider = await playwright.request.newContext();

  try {
    await server.listen();
    const baseUrl = new URL(server.resolvedUrls!.local[0]).origin;
    const eventPage = `${baseUrl}/esemeny/${sample.id}`;
    const settingsPage = `${eventPage}/beallitasok`;
    const groupsPage = `${settingsPage}/munkacsoportok`;
    const groupsList = `${baseUrl}/events/${sample.id}/groups`;
    const groupsApi = `${baseUrl}/groups`;
    const options = { headers: { Origin: baseUrl } };

    expect((await page.request.get(groupsList)).status()).toBe(401);
    const owner = await createAccount(request, true, baseUrl, 'Minta Admin');
    event.ownerId = (
      await (await request.get(`${baseUrl}/sessions/current`)).json()
    ).id;
    await createAccount(leader.request, true, baseUrl, 'Minta Vezető');
    const leaderId = (
      await (await leader.request.get(`${baseUrl}/sessions/current`)).json()
    ).id;
    leaderIds.add(leaderId);
    await createAccount(participant.request, true, baseUrl, 'Minta Résztvevő');
    const participantId = (
      await (
        await participant.request.get(`${baseUrl}/sessions/current`)
      ).json()
    ).id;
    event.participants.add(participantId);
    await createAccount(outsider, true, baseUrl, 'Másik Admin');
    otherEvent.ownerId = (
      await (await outsider.get(`${baseUrl}/sessions/current`)).json()
    ).id;

    await page.goto(groupsPage);
    await expect(page).toHaveURL(`${baseUrl}/bejelentkezes`);
    await page.getByLabel('E-mail-cím').fill(owner.email);
    await page.getByLabel('Jelszó').fill(owner.password);
    await page.getByRole('button', { name: 'Bejelentkezés' }).click();
    await expect(page).toHaveURL(groupsPage);

    const menu = page.getByRole('navigation', {
      name: 'Eseménybeállítások almenüje',
    });
    const deleteCard = page.getByRole('region', { name: 'Esemény törlése' });
    await expect(menu.getByRole('link')).toHaveCount(2);
    await expect(
      menu.getByRole('link', { name: 'Munkacsoportok' }),
    ).toHaveAttribute('aria-current', 'page');
    await expect(page.getByText('Még nincs munkacsoport.')).toBeVisible();
    await expect(
      page.getByRole('heading', { name: /^(Admin|Vezetők)$/ }),
    ).toHaveCount(0);
    await expect(
      page.getByRole('button', { name: 'Tagok szerkesztése' }),
    ).toHaveCount(0);
    await expect(deleteCard).toHaveCount(0);

    await menu.getByRole('link', { name: 'Eseményadatok' }).click();
    await expect(page).toHaveURL(settingsPage);
    const nameField = page.getByLabel('Esemény neve');
    const locationField = page.getByLabel('Helyszín');
    const saveButton = page.getByRole('button', {
      name: 'Mentés',
      exact: true,
    });
    await expect(nameField).toHaveValue(sample.name);
    await expect(deleteCard).toBeVisible();
    await expect(
      menu.getByRole('button', { name: 'Esemény törlése' }),
    ).toHaveCount(0);
    const desktopName = (await nameField.boundingBox())!;
    const desktopLocation = (await locationField.boundingBox())!;
    const desktopDelete = (await deleteCard.boundingBox())!;
    expect(desktopLocation.x).toBeGreaterThan(
      desktopName.x + desktopName.width,
    );
    expect(desktopDelete.x).toBeGreaterThan(
      desktopLocation.x + desktopLocation.width,
    );
    expect(desktopDelete.y).toBeLessThan(desktopName.y);

    await page.setViewportSize({ width: 390, height: 844 });
    const mobileName = (await nameField.boundingBox())!;
    const mobileLocation = (await locationField.boundingBox())!;
    const mobileSave = (await saveButton.boundingBox())!;
    const mobileDelete = (await deleteCard.boundingBox())!;
    expect(mobileLocation.y).toBeGreaterThan(mobileName.y + mobileName.height);
    expect(mobileDelete.y).toBeGreaterThan(mobileSave.y + mobileSave.height);
    expect(mobileDelete.x + mobileDelete.width).toBeLessThanOrEqual(390);

    await menu.getByRole('link', { name: 'Munkacsoportok' }).click();
    await expect(deleteCard).toHaveCount(0);
    await page.getByRole('button', { name: 'Új munkacsoport' }).click();
    const tagOptions = page.getByRole('group', { name: 'Tagok', exact: true });
    const permissionOptions = page.getByRole('group', {
      name: 'Mintajogok',
      exact: true,
    });
    const mobileTags = (await tagOptions.boundingBox())!;
    const mobilePermissions = (await permissionOptions.boundingBox())!;
    expect(mobilePermissions.y).toBeGreaterThan(
      mobileTags.y + mobileTags.height,
    );
    await page.setViewportSize({ width: 1440, height: 900 });
    const desktopTags = (await tagOptions.boundingBox())!;
    const desktopPermissions = (await permissionOptions.boundingBox())!;
    expect(desktopPermissions.x).toBeGreaterThan(
      desktopTags.x + desktopTags.width,
    );
    expect(desktopPermissions.y).toBeLessThan(
      desktopTags.y + desktopTags.height,
    );
    expect(desktopPermissions.x + desktopPermissions.width).toBeGreaterThan(
      1300,
    );

    await page.getByLabel('Munkacsoport neve').fill('Regisztrációs csapat');
    await page
      .getByRole('checkbox', { name: 'Minta Segítő', exact: true })
      .check();
    await page
      .getByRole('checkbox', { name: 'Másik Segítő', exact: true })
      .check();
    await expect(
      page.getByRole('checkbox', { name: /Minta Résztvevő|Idegen Segítő/ }),
    ).toHaveCount(0);
    await page.getByRole('button', { name: 'Összes kijelölése' }).click();
    await expect(
      page.getByRole('checkbox', { name: 'Jelentkezések kezelése' }),
    ).toBeChecked();
    await page
      .getByRole('checkbox', { name: 'Jelentkezések kezelése' })
      .uncheck();
    await page
      .getByRole('button', { name: 'Munkacsoport létrehozása' })
      .click();
    await expect(page.getByText('A munkacsoport létrejött.')).toBeVisible();

    const data: EventWorkgroups = await (
      await page.request.get(groupsList)
    ).json();
    const group = data.groups.find(({ kind }) => kind === 'custom')!;
    const groupPath = `${groupsApi}/${encodeURIComponent(group.id)}`;
    expect(group).toMatchObject({
      memberIds: ['minta-segito', 'masodik-segito'],
      permissionIds: ['registration.view'],
    });

    await leader.goto(groupsPage);
    await expect(
      leader.getByRole('button', { name: 'Esemény törlése' }),
    ).toHaveCount(0);
    await leader
      .getByRole('button', {
        name: 'Tagok szerkesztése – Regisztrációs csapat',
      })
      .click();
    await expect(
      leader.getByRole('checkbox', { name: /Minta Segítő/ }),
    ).toBeChecked();
    await expect(
      leader.getByRole('checkbox', { name: 'Jelentkezők megtekintése' }),
    ).toHaveCount(0);
    await expect(leader.getByLabel('Munkacsoport neve')).toHaveCount(0);
    await leader.getByRole('checkbox', { name: /Minta Segítő/ }).uncheck();
    await leader.getByRole('checkbox', { name: /Minta Vezető/ }).check();
    await leader.getByRole('button', { name: 'Tagok mentése' }).click();
    await expect(
      leader.getByText('A munkacsoport tagjait mentettük.'),
    ).toBeVisible();
    await leader.reload();
    const card = leader
      .getByRole('listitem')
      .filter({ has: leader.getByRole('heading', { name: group.name }) });
    await expect(card).toContainText('Minta Vezető');
    await expect(card).toContainText('Másik Segítő');
    await expect(card).toContainText('Jelentkezők megtekintése');
    await expect(card).not.toContainText('Minta Segítő');
    await leader.getByRole('button', { name: 'Új munkacsoport' }).click();
    await leader.getByLabel('Munkacsoport neve').fill('Második csapat');
    await leader
      .getByRole('button', { name: 'Munkacsoport létrehozása' })
      .click();
    await expect(
      leader.getByRole('heading', { name: 'Második csapat' }),
    ).toBeVisible();
    await expect(leader.getByRole('listitem')).toHaveCount(2);

    const editGroup = leader.getByRole('button', {
      name: `Tagok szerkesztése – ${group.name}`,
    });
    await editGroup.click();
    await expect(card).toBeVisible();
    await expect(leader.getByRole('listitem')).toHaveCount(1);
    const editorPanel = leader
      .getByRole('heading', { name: `Tagok szerkesztése – ${group.name}` })
      .locator('..');
    await expect(editorPanel).toHaveCSS('background-image', /radial-gradient/);
    await expect(card.locator(':scope > div')).toHaveCSS(
      'background-image',
      'none',
    );
    await leader.getByRole('button', { name: 'Mégse' }).click();
    await expect(leader.getByRole('listitem')).toHaveCount(2);
    await expect(editGroup).toBeFocused();

    await editGroup.click();
    await leader.getByRole('button', { name: 'Tagok mentése' }).click();
    await expect(leader.getByRole('listitem')).toHaveCount(2);
    await expect(editGroup).toBeFocused();

    const adminGroup = data.groups.find(({ kind }) => kind === 'admin')!;
    expect(
      (
        await page.request.put(
          `${groupsApi}/${encodeURIComponent(adminGroup.id)}`,
          {
            ...options,
            data: { memberIds: [] },
          },
        )
      ).status(),
    ).toBe(403);
    for (const invalid of [
      { memberIds: ['idegen-segito'] },
      { memberIds: [participantId] },
      { memberIds: [leaderId], permissionIds: ['registration.manage'] },
    ]) {
      expect(
        (
          await page.request.put(groupPath, { ...options, data: invalid })
        ).status(),
      ).toBe(400);
    }
    await participant.goto(groupsPage);
    await expect(participant).toHaveURL(`${eventPage}/attekintes`);
    await expect(
      participant.getByRole('link', {
        name: /Eseménybeállítások|Munkacsoportok/,
      }),
    ).toHaveCount(0);
    for (const api of [participant.request, outsider]) {
      expect((await api.get(groupsList)).status()).toBe(403);
      expect(
        (
          await api.put(groupPath, { ...options, data: { memberIds: [] } })
        ).status(),
      ).toBe(403);
      expect(
        (
          await api.post(groupsApi, {
            ...options,
            data: {
              eventId: sample.id,
              name: 'Új csoport',
              memberIds: [],
              permissionIds: [],
            },
          })
        ).status(),
      ).toBe(403);
    }
  } finally {
    await Promise.all([
      leader.close(),
      participant.close(),
      outsider.dispose(),
    ]);
    await server.close();
  }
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

test('A meghívó megnyitja az eseményt, és az elfogadott vezetői szerep felszabadítja a férőhelyet', async ({
  page,
  browser,
}) => {
  await createAccount(page.request, true, origin, 'Meghívó admin');
  const startsAt = Date.now() + 30 * 86_400_000;
  const event = await createEvent(page.request, startsAt);
  const searchUrl = `${origin}/?q=${encodeURIComponent(event.name)}`;
  const testEvents = [event];
  const recipient = await browser.newPage({
    viewport: { width: 360, height: 560 },
  });
  const helperPage = await browser.newPage();
  const helperRequest = helperPage.request;

  try {
    const account = await createAccount(
      recipient.request,
      true,
      origin,
      'Meghívott résztvevő',
    );
    const { id } = await (
      await recipient.request.get(`${origin}/sessions/current`)
    ).json();
    const join = await recipient.request.post(event.registrations, { headers });
    expect(await join.json()).toMatchObject({
      isFull: true,
      viewerRole: 'participant',
    });
    expect(
      (await recipient.request.get(`${event.apiPath}/invitations`)).status(),
    ).toBe(403);

    await page.goto(`${event.detail}/attekintes`);
    await page.getByRole('link', { name: 'Eseménycsapat' }).click();
    await expect(page.getByRole('heading', { name: 'Vezetők' })).toBeVisible();
    await page.getByRole('link', { name: 'Meghívók', exact: true }).click();
    await page.getByRole('button', { name: 'Új ember meghívása' }).click();
    await page.getByLabel('E-mail-cím').fill(account.email.toUpperCase());
    await page.getByLabel('Szerep').selectOption('leader');
    await page.getByRole('button', { name: 'Meghívó küldése' }).click();
    const pending = page
      .getByRole('listitem')
      .filter({ hasText: account.email });
    await expect(pending).toContainText('Vezető');
    await expect(pending).toContainText('Függőben');

    function invite(target = event) {
      return page.request.post(`${target.apiPath}/user/${id}`, {
        headers,
        data: { role: 'leader' },
      });
    }
    expect((await invite()).status()).toBe(409);
    for (let index = 0; index < 5; index++) {
      const otherEvent = await createEvent(page.request, startsAt);
      testEvents.push(otherEvent);
      expect((await invite(otherEvent)).status()).toBe(201);
    }

    await recipient.goto(searchUrl);
    const recipientCard = recipient.getByRole('link', {
      name: event.name,
      exact: true,
    });
    await expect(recipientCard).toHaveAccessibleDescription('Jelentkeztél');
    const accountButton = recipient.getByRole('button', {
      name: 'Meghívott résztvevő',
    });
    const inbox = recipient.getByRole('dialog', { name: 'Meghívóid' });
    async function openInbox() {
      await accountButton.click();
      await recipient.getByRole('button', { name: 'Meghívóid' }).click();
    }
    await openInbox();
    await expect(inbox.getByRole('listitem')).toHaveCount(6);
    expect(
      await inbox.getByRole('list').evaluate((list) => {
        const container = list.parentElement!;
        return container.scrollHeight > container.clientHeight;
      }),
    ).toBe(true);
    await inbox.getByRole('link', { name: new RegExp(event.name) }).click();
    await expect(inbox).not.toBeVisible();
    await expect(
      recipient.getByRole('heading', { name: event.name }),
    ).toBeVisible();
    await expect(
      recipient.getByText('Jelentkeztél', { exact: true }),
    ).toBeVisible();

    await openInbox();
    const invitation = inbox
      .getByRole('listitem')
      .filter({ hasText: event.name });
    await invitation.getByRole('button', { name: 'Elutasítom' }).click();
    await expect(invitation).toHaveCount(0);
    await expect(inbox.getByText('Elutasítottad a meghívót.')).toBeVisible();
    expect((await invite()).status()).toBe(201);
    await recipient.keyboard.press('Escape');
    await recipient.goBack();
    await expect(recipientCard).toHaveAccessibleDescription('Jelentkeztél');
    await openInbox();
    await expect(inbox.getByText('Elutasítottad a meghívót.')).toHaveCount(0);
    await invitation.getByRole('button', { name: 'Elfogadom' }).click();
    await expect(inbox.getByText('Elfogadtad a meghívót.')).toBeVisible();
    await inbox.getByRole('button', { name: 'Meghívók bezárása' }).click();
    await expect(
      recipientCard.getByText('Vezető', { exact: true }),
    ).toBeVisible();
    await expect(recipientCard).toHaveAccessibleDescription('Vezető');
    await openInbox();
    await expect(inbox.getByText('Elfogadtad a meghívót.')).toHaveCount(0);
    const detail = await recipient.request.get(event.apiPath);
    expect(await detail.json()).toMatchObject({
      isFull: false,
      viewerRole: 'leader',
    });

    await helperPage.goto(searchUrl);
    const helperCard = helperPage.getByRole('link', {
      name: event.name,
      exact: true,
    });
    await expect(helperCard).toBeVisible();
    await expect(helperCard).not.toContainText('Vezető');

    const helper = await createAccount(
      helperRequest,
      true,
      origin,
      'Meghívott segítő',
    );
    const helperId = (
      await (await helperRequest.get(`${origin}/sessions/current`)).json()
    ).id;
    expect(
      (await helperRequest.post(event.registrations, { headers })).status(),
    ).toBe(200);
    const asLeader = await recipient.request.post(
      `${event.apiPath}/user/${helperId}`,
      { headers, data: { role: 'helper' } },
    );
    expect(asLeader.status()).toBe(201);
    const pendingList = await recipient.request.get(
      `${event.apiPath}/invitations`,
    );
    const [helperInvitation] = await pendingList.json();
    expect(helperInvitation).toMatchObject({
      email: helper.email,
      role: 'helper',
    });
    const revoked = await recipient.request.delete(
      `${event.apiPath}/invitations/${helperInvitation.id}`,
      { headers },
    );
    expect(revoked.status()).toBe(200);

    const nextInvitation = await recipient.request.post(
      `${event.apiPath}/user/${helperId}`,
      { headers, data: { role: 'helper' } },
    );
    const { id: helperInvitationId } = await nextInvitation.json();
    const accept = await helperRequest.put(
      `${origin}/users/me/invitations/${helperInvitationId}`,
      { headers, data: { decision: 'accepted' } },
    );
    expect(accept.status()).toBe(200);
    expect(await (await helperRequest.get(event.apiPath)).json()).toMatchObject(
      {
        isFull: false,
        viewerRole: 'helper',
      },
    );
    expect(
      (await helperRequest.post(event.registrations, { headers })).status(),
    ).toBe(403);
    expect((await helperRequest.get(`${event.apiPath}/team`)).status()).toBe(
      403,
    );
    await helperPage.goto(searchUrl);
    await expect(helperCard.getByText('Segítő', { exact: true })).toBeVisible();
    await expect(helperCard).toHaveAccessibleDescription('Segítő');
    await page.getByRole('link', { name: 'Csapattagok' }).click();
    await expect(
      page.getByText('Meghívott segítő', { exact: true }),
    ).toBeVisible();
    await expect(
      page.getByText('Meghívott résztvevő', { exact: true }),
    ).toBeVisible();
  } finally {
    await Promise.all([recipient.close(), helperPage.close()]);
    await Promise.all(
      testEvents.map(({ apiPath }) =>
        page.request.delete(apiPath, { headers }),
      ),
    );
  }
});
