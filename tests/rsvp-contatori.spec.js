import { test, expect } from '@playwright/test';

for (const gesto of ['click', 'tap']) test(`INV-RSVP-006 · ${gesto} su + modifica le persone senza inviare`, async ({ page }) => {
  const sent = [];
  await page.route('**/api/**', route => route.fulfill({ json: route.request().url().includes('nucleo') ? { ok: true, cognome: 'Rinaldi', componenti: 3, risposta: null } : { unlocked: false } }));
  await page.route('**/__rsvp', route => { sent.push(route.request().postDataJSON()); return route.fulfill({ json: { ok: true } }); });
  await page.goto('/?intro=0&i=DEMO01');
  await expect(page.locator('#rsvp-stage')).toHaveAttribute('data-quick', 'on');
  const plus = page.getByRole('button', { name: 'Una persona in più', exact: true });
  await plus[gesto]();
  await expect(page.locator('#people')).toHaveValue('4');
  await expect(page.locator('#rsvp-stage')).toHaveAttribute('data-quick', 'off');
  await expect(page.locator('#rsvp-submit')).toBeVisible();
  await page.waitForTimeout(300);
  expect(sent).toEqual([]);
  await plus[gesto]();
  await expect(page.locator('#people')).toHaveValue('5');
  expect(sent).toEqual([]);
});
