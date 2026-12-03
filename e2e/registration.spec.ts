import { randomUUID } from 'node:crypto';
import { expect, test, type Page } from '@playwright/test';

const username = 'kovacs.anna';
const password = ' próba jelszó ';
const birthDate = '2000-02-29';

async function fillRegistration(page: Page, email: string) {
  await page.getByLabel('Felhasználónév').fill(` ${username} `);
  await page.getByLabel('E-mail-cím', { exact: true }).fill(email);
  await page.getByLabel('Jelszó', { exact: true }).fill(password);
  await page.getByLabel('Születési dátum').fill(birthDate);
}

test('A helyi regisztráció létrejön, és a foglalt e-mail-cím külön hibát kap', async ({
  page,
}) => {
  const email = `registration-${randomUUID()}@example.com`;
  await page.goto('http://localhost:5173/');
  await page.getByRole('link', { name: 'Regisztráció', exact: true }).click();
  await expect(page).toHaveURL(/\/regisztracio$/);
  await fillRegistration(page, email);

  const responsePromise = page.waitForResponse('**/auth/signin');
  await page.getByRole('button', { name: 'Fiók létrehozása' }).click();
  const response = await responsePromise;
  expect(response.status()).toBe(201);
  expect(response.request().postDataJSON()).toEqual({
    username,
    email,
    password,
    birthDate,
  });
  await expect(
    page.getByRole('heading', { name: 'Fiók létrehozva' }),
  ).toBeFocused();
  await expect(
    page.getByRole('link', { name: 'Tovább a bejelentkezéshez' }),
  ).toBeVisible();
  await expect(page.getByLabel('Jelszó', { exact: true })).toHaveCount(0);

  await page.reload();
  await fillRegistration(page, email.toUpperCase());
  await page.getByRole('button', { name: 'Fiók létrehozása' }).click();

  await expect(page.getByRole('alert')).toHaveText(
    'Ehhez az e-mail-címhez már tartozik fiók.',
  );
  await expect(page.getByLabel('E-mail-cím', { exact: true })).toHaveAttribute(
    'aria-invalid',
    'true',
  );
});

test('Hálózati hiba után a megadott adatokkal újra lehet próbálni', async ({
  page,
}) => {
  const email = `registration-${randomUUID()}@example.com`;
  await page.route('**/auth/signin', (route) => route.abort(), { times: 1 });
  await page.goto('http://localhost:5173/regisztracio');
  await fillRegistration(page, email);
  const submit = page.getByRole('button', { name: 'Fiók létrehozása' });
  await submit.click();

  await expect(page.getByRole('alert')).toContainText('Megszakadt a kapcsolat');
  await expect(page.getByLabel('E-mail-cím', { exact: true })).toHaveValue(
    email,
  );
  await expect(page.getByLabel('Jelszó', { exact: true })).toHaveValue(
    password,
  );
  await expect(submit).toBeEnabled();
  await submit.click();
  await expect(
    page.getByRole('heading', { name: 'Fiók létrehozva' }),
  ).toBeVisible();
});

test('Folyamatban lévő beküldésnél az űrlap vár a szerver válaszára', async ({
  page,
}) => {
  const email = 'anna@example.com';
  const response = Promise.withResolvers<void>();
  await page.route('**/auth/signin', async (route) => {
    await response.promise;
    await route.fulfill({
      status: 201,
      json: { id: 'test-account', username, email },
    });
  });
  await page.goto('http://localhost:5173/regisztracio');
  await fillRegistration(page, email);
  const submit = page.getByRole('button', { name: 'Fiók létrehozása' });

  try {
    await submit.click();
    await expect(submit).toBeDisabled();
    await expect(page.getByRole('status')).toHaveText(
      'Fiók létrehozása folyamatban…',
    );
  } finally {
    response.resolve();
  }

  await expect(
    page.getByRole('heading', { name: 'Fiók létrehozva' }),
  ).toBeVisible();
});
