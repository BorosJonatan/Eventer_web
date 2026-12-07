import { randomUUID } from 'node:crypto';
import { expect, test } from '@playwright/test';

const origin = 'http://localhost:5173';

test.use({ timezoneId: 'Europe/Budapest' });

test('A mentett esemény vendégként is kereshető és megnyílik rá a jelentkezés', async ({
  page,
  browser,
}) => {
  const email = `${randomUUID()}@example.com`;
  const password = 'próbajelszó';
  await page.goto(`${origin}/esemeny/letrehozas`);
  await expect(page).toHaveURL(/\/bejelentkezes$/);
  const main = page.getByRole('main');
  await main.getByRole('link', { name: 'Regisztráció' }).click();
  await page.getByLabel('Felhasználónév').fill('szervezo');
  await page.getByLabel('E-mail-cím').fill(email);
  await page.getByLabel('Jelszó').fill(password);
  await page.getByLabel('Születési dátum').fill('2000-02-29');
  await page.getByRole('button', { name: 'Fiók létrehozása' }).click();
  await page.getByRole('link', { name: 'Tovább a bejelentkezéshez' }).click();
  await page.getByLabel('E-mail-cím').fill(email);
  await page.getByLabel('Jelszó').fill(password);
  await page.getByRole('button', { name: 'Bejelentkezés' }).click();
  await expect(page).toHaveURL(/\/esemeny\/letrehozas$/);
  await expect(
    page.getByRole('link', { name: 'Esemény létrehozása' }),
  ).toBeVisible();

  const name = `Közösségi nap ${randomUUID()}`;
  const imageUrl = 'https://example.com/kep.jpg';
  await page.route(imageUrl, (route) => route.abort());
  const startsAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000);
  startsAt.setUTCHours(10, 0, 0, 0);
  const localStart = new Intl.DateTimeFormat('sv-SE', {
    timeZone: 'Europe/Budapest',
    dateStyle: 'short',
    timeStyle: 'short',
  })
    .format(startsAt)
    .replace(' ', 'T');
  await page.getByLabel('Esemény neve').fill(name);
  await page.getByLabel('Kezdés').fill(localStart);
  await page.getByLabel('Leírás').fill('Egész napos program.');
  await page.getByLabel('Helyszín').fill('Művelődési ház');
  await page.getByLabel('Hivatkozás', { exact: true }).check();
  await page.getByLabel('Kép webcíme').fill(imageUrl);
  const beforeSave = Date.now();
  await page.getByRole('button', { name: 'Létrehozás', exact: true }).click();
  await expect(page).toHaveURL(/\/esemeny\/[a-f\d-]+$/);
  const afterSave = Date.now();
  await expect(page.getByRole('heading', { name })).toBeVisible();
  const detailUrl = page.url();

  const guest = await browser.newPage();
  try {
    await guest.route(imageUrl, (route) => route.abort());
    await guest.goto(`${origin}/?q=${encodeURIComponent(name)}`);
    await guest.getByRole('link', { name }).click();
    await expect(guest).toHaveURL(detailUrl);
    await expect(guest.getByRole('heading', { name })).toBeVisible();
    await expect(guest.getByText('Egész napos program.')).toBeVisible();
    await expect(guest.locator('article img')).toHaveAttribute('src', imageUrl);
    const times = guest.locator('article > header time');
    await expect(times).toHaveCount(1);
    await expect(times.first()).toHaveAttribute(
      'datetime',
      startsAt.toISOString(),
    );

    const registration = guest.getByRole('region', { name: 'Jelentkezés' });
    await expect(registration.getByText('Jelentkezés nyitva')).toBeVisible();
    await expect(registration.getByText('Jelentkezés kezdete')).toBeVisible();
    await expect(registration.getByText('Jelentkezési határidő')).toBeVisible();
    const opensAt = await registration
      .locator('time')
      .first()
      .getAttribute('datetime');
    expect(Date.parse(opensAt ?? '')).toBeGreaterThanOrEqual(beforeSave);
    expect(Date.parse(opensAt ?? '')).toBeLessThanOrEqual(afterSave);
    await expect(registration.locator('time').last()).toHaveAttribute(
      'datetime',
      startsAt.toISOString(),
    );
    await expect(guest.getByText(email)).toHaveCount(0);
  } finally {
    await guest.close();
  }
});

test('Az űrlap ellenőrzi az adatokat és elmenti a feltöltött képet', async ({
  page,
}) => {
  const credentials = {
    email: `${randomUUID()}@example.com`,
    password: 'próbajelszó',
  };
  const registration = await page.request.post(`${origin}/auth/signin`, {
    data: { ...credentials, username: 'szervezo', birthDate: '2000-02-29' },
  });
  expect(registration.status()).toBe(201);
  const login = await page.request.post(`${origin}/auth/login`, {
    headers: { Origin: origin, 'X-Eventer-Session': 'cookie' },
    data: credentials,
  });
  expect(login.status()).toBe(201);

  let writes = 0;
  page.on('request', (request) => {
    if (request.method() === 'POST') writes++;
  });
  await page.goto(origin);
  await page.getByRole('link', { name: 'Esemény létrehozása' }).click();
  const submit = page.getByRole('button', { name: 'Létrehozás', exact: true });
  await submit.click();
  await expect(page.getByLabel('Esemény neve')).toBeFocused();
  await page.getByLabel('Esemény neve').fill('Közösségi nap');
  await page.getByLabel('Kezdés').fill('2020-05-01T10:00');
  await page.getByLabel('Leírás').fill('Egész napos program.');
  await page.getByLabel('Helyszín').fill('Művelődési ház');
  await submit.click();
  await expect(page.getByLabel('Képfájl')).toBeFocused();
  await page.getByLabel('Hivatkozás', { exact: true }).check();
  await page.getByLabel('Kép webcíme').fill('hibás');
  await submit.click();
  await expect(page.getByLabel('Kép webcíme')).toBeFocused();
  await page.getByLabel('Fájlfeltöltés').check();
  await page.getByLabel('Képfájl').setInputFiles('src/assets/hero.png');
  await page.getByLabel('Létszámkorlát').fill('0');
  await submit.click();
  await expect(page.getByLabel('Létszámkorlát')).toBeFocused();
  await page.getByLabel('Létszámkorlát').fill('100');
  await page.getByLabel('Befejezés').fill('2020-05-01T09:00');
  await submit.click();
  await expect(page.getByLabel('Befejezés')).toBeFocused();
  expect(writes).toBe(0);

  await page.getByLabel('Befejezés').fill('2020-05-01T18:00');
  await submit.click();
  await expect(page).toHaveURL(/\/esemeny\/[a-f\d-]+$/);
  expect(writes).toBe(1);
  await expect(
    page.getByRole('heading', { name: 'Közösségi nap' }),
  ).toBeVisible();
  await expect(page.getByText('100 fő')).toBeVisible();
  await expect(page.locator('article > header time').last()).toHaveAttribute(
    'datetime',
    '2020-05-01T16:00:00.000Z',
  );
  await expect(page.getByText('Jelentkezés lezárva')).toBeVisible();
  const image = page.locator('article img');
  await expect(image).toHaveAttribute('src', /^\/mock-covers\//);
  await expect
    .poll(() => image.evaluate((img: HTMLImageElement) => img.naturalWidth))
    .toBeGreaterThan(0);
});
