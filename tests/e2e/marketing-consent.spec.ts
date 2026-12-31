import { expect, test, type Page } from '@playwright/test';
import { enterExperienceStep, nextPreviewStep, openEstimateForm, openPreviewOptions } from './helpers/quote-preview-options';
import { MARKETING_COPY } from '../../src/components/site/MarketingConsent';

/** 「제안 메일 수신 동의 (선택)」 — 처음엔 비어 있고, 비워도 요청이 되며, 고른 값이 그대로 전달된다. 실제 저장 · 메일은 막는다. */
async function blockWrites(page: Page) {
  const brochure: Record<string, unknown>[] = [];
  await page.route('**/api/track**', route => route.fulfill({ status: 204, body: '' }));
  await page.route('**/firestore.googleapis.com/**', route => route.abort());
  await page.route('**/api/inquiry-notify', route => route.fulfill({ json: { ok: true } }));
  await page.route('**/api/brochure', async route => { brochure.push(route.request().postDataJSON()); await route.fulfill({ json: { ok: true, url: '/robots.txt' } }); });
  await page.route('**/api/quote-pdf**', route => route.fulfill({ json: { no: 'NQ-TEST', token: 'test' }, headers: { 'X-Estimate-No': 'NQ-TEST', 'X-Estimate-Token': 'test' } }));
  return { brochure };
}

for (const lang of ['ko', 'en'] as const) {
  for (const agree of [false, true]) {
    test(`brochure ${lang}: 제안 메일 ${agree ? '동의' : '비움'}`, async ({ page }) => {
      const { brochure } = await blockWrites(page);
      await page.goto(lang === 'en' ? '/en/portfolio#download' : '/portfolio#download');
      const box = page.getByRole('checkbox', { name: MARKETING_COPY[lang].label });
      await expect(box).not.toBeChecked();
      await page.locator('#brochure-name').fill('테스트');
      await page.locator('#brochure-email').fill('e2e@example.com');
      await page.locator('input[name="consent"]').check();
      if (agree) await box.check();
      await page.locator('form button[type="submit"]').click();
      await expect.poll(() => brochure.length).toBe(1);
      expect(brochure[0]).toMatchObject({ consent: true, marketing: agree });
    });
  }
}

for (const agree of [false, true]) {
  test(`quote: 제안 메일 ${agree ? '동의' : '비움'}`, async ({ page }) => {
    await blockWrites(page);
    await page.goto('/quote');
    await enterExperienceStep(page);
    await openPreviewOptions(page, 'photoBooth');
    await nextPreviewStep(page);
    const form = await openEstimateForm(page);
    const box = form.getByRole('checkbox', { name: MARKETING_COPY.ko.label });
    await expect(box).not.toBeChecked();
    await form.locator('#q-email').fill('e2e@example.com');
    // 제안 메일만 체크해서는 보낼 수 없다 (필수 동의와 별개)
    if (agree) await box.check();
    await form.getByTestId('quote-estimate-submit').click();
    await expect(page.getByTestId('quote-consent-error')).toBeVisible();
    await form.locator('input[name="consent"]').check();
    await form.getByTestId('quote-estimate-submit').click();
    // 동의 여부와 관계없이 가견적서가 나온다 (Firestore 저장은 막아 두어 여기서 보지 않는다)
    await expect(page.getByTestId('quote-consent-error')).toHaveCount(0);
    await expect(page.getByRole('status').filter({ hasText: 'NQ-TEST' })).toBeVisible();
  });
}
