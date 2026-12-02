import { test, expect } from '@playwright/test';

test('Az alkalmazás megnyílik', async ({ page }) => {
  await page.goto('http://localhost:5173/');

  await expect(page.locator('body')).toBeVisible();
});

test('A találatból vendégként megnyitható az eseményadatlap', async ({
  page,
}) => {
  await page.goto('http://localhost:5173/?q=Budapest');
  const header = page.getByRole('banner');
  await expect(header.getByRole('link', { name: 'Eventer' })).toBeVisible();
  await page.getByRole('link', { name: 'Kreatív Napok' }).click();

  await expect(page).toHaveURL(/\/esemeny\/kreativ-napok$/);
  await expect(
    page.getByRole('heading', { name: 'Kreatív Napok' }),
  ).toBeVisible();
  await expect(page.getByText('Jelentkezés nyitva')).toBeVisible();
  await expect(page.getByText('Ingyenes')).toBeVisible();
  await expect(header.getByRole('link', { name: 'Eventer' })).toHaveAttribute(
    'href',
    '/',
  );
  await expect(
    header.getByRole('link', { name: 'Bejelentkezés' }),
  ).toBeVisible();
  await expect(
    header.getByRole('link', { name: 'Regisztráció' }),
  ).toBeVisible();
  await expect(
    page.getByRole('link', { name: 'kreativ-napok@example.com' }),
  ).toHaveAttribute('href', 'mailto:kreativ-napok@example.com');

  await page.getByRole('link', { name: 'Vissza az eseményekhez' }).click();
  await expect(page).toHaveURL(/\?q=Budapest$/);
});

test('A lemondott esemény közvetlen linkről is megnyitható', async ({
  page,
}) => {
  await page.goto('http://localhost:5173/esemeny/varosi-forum');

  await expect(
    page.getByRole('heading', { name: 'Városi Fórum' }),
  ).toBeVisible();
  await expect(page.getByText('Lemondva')).toBeVisible();
  await expect(page.getByText('Jelentkezés lezárva')).toBeVisible();
});

test('Ismeretlen eseményhez érthető hibaüzenet jelenik meg', async ({
  page,
}) => {
  await page.goto('http://localhost:5173/esemeny/ismeretlen');

  await expect(
    page.getByRole('heading', { name: 'Az esemény nem található' }),
  ).toBeVisible();
  await expect(
    page.getByRole('link', { name: 'Vissza az eseményekhez' }),
  ).toBeVisible();
});
