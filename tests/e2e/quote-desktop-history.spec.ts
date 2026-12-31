import { expect, test, type Page } from '@playwright/test';

/* PC 견적의 뒤로 가기 · 새로고침 · 비우기 · 이메일 안내 (2026-12-30 어사이드 점검)
   뒤로 가기는 견적 밖으로 나가지 않고 이전 단계로, 옵션 창이 열려 있으면 창만 닫는다. */
test.beforeEach(async ({ page }, testInfo) => {
  test.skip(testInfo.project.name === 'mobile', 'desktop layout');
  await page.addInitScript(() => {
    if (!sessionStorage.getItem('e2e-quote-reset')) { localStorage.clear(); sessionStorage.setItem('e2e-quote-reset', '1'); }
  });
});
const stage = (page: Page, step: number, part?: number) => page.locator(`[data-quote-step="${step}"]${part ? `[data-quote-page="${part}"]` : ''}`);
async function toExperiences(page: Page) {
  await page.goto('/faq', { waitUntil: 'domcontentloaded' });
  await page.goto('/quote', { waitUntil: 'domcontentloaded' });
  await expect(stage(page, 1, 1)).toBeVisible();
  await page.getByTestId('quote-next').click();
  await expect(stage(page, 1, 2)).toBeVisible();
  await page.getByTestId('quote-next').click();
  await expect(stage(page, 2)).toBeVisible();
}

test('back closes the options window first, then walks the stages, then leaves', async ({ page }) => {
  await toExperiences(page);
  await page.getByTestId('quote-add-rental').click();
  await expect(page.getByTestId('quote-options-popover')).toBeVisible();
  await page.waitForTimeout(700);
  await page.goBack();
  await expect(page.getByTestId('quote-options-popover')).toBeHidden();
  await expect(stage(page, 2)).toBeVisible();
  await page.waitForTimeout(700);
  await page.getByTestId('quote-next').last().click();
  await expect(stage(page, 3)).toBeVisible();
  await page.goBack();
  await expect(stage(page, 2)).toBeVisible();
  await page.goBack();
  await expect(stage(page, 1, 2)).toBeVisible();
  await page.goBack();
  await expect(stage(page, 1, 1)).toBeVisible();
  await page.goBack();
  await expect(page).toHaveURL(/\/faq$/);
});

test('reload keeps the stage, and the on-page Previous button does not add history', async ({ page }) => {
  await toExperiences(page);
  await page.reload({ waitUntil: 'domcontentloaded' });
  await expect(stage(page, 2)).toBeVisible();
  await page.getByTestId('quote-prev').click();
  await expect(stage(page, 1, 2)).toBeVisible();
  await page.waitForTimeout(700);
  await page.goBack();
  await expect(stage(page, 1, 1)).toBeVisible();
  await expect(page).toHaveURL(/\/quote$/);
});

test('clearing asks first, and the email message does not push the buttons down', async ({ page }) => {
  await page.goto('/quote?preset=local-festival', { waitUntil: 'domcontentloaded' });
  await expect(page.getByTestId('quote-preset-banner')).toContainText('2,629,000');
  await page.getByTestId('quote-preset-to-final').click();
  const submit = page.getByTestId('quote-estimate-submit');
  await expect(submit).toBeVisible();
  await page.waitForTimeout(500);
  const before = (await submit.boundingBox())!.y + await page.evaluate(() => window.scrollY);
  await page.locator('#q-email').fill('abc');
  await page.locator('#q-email').blur();
  await expect(page.getByTestId('quote-email-error')).toBeVisible();
  const after = (await submit.boundingBox())!.y + await page.evaluate(() => window.scrollY);
  expect(Math.abs(after - before)).toBeLessThan(1);
  await page.getByTestId('quote-clear').click();
  await page.getByRole('button', { name: '그대로 두기' }).click();
  await expect(page.getByTestId('quote-confirm-modal')).toBeHidden();
  await expect(page.getByTestId('quote-clear')).toBeEnabled();
  await page.getByTestId('quote-clear').click();
  await page.getByTestId('quote-confirm-yes').click();
  await expect(page.getByTestId('quote-clear')).toBeDisabled();
});

// 화면 움직임이 켜진 상태에서만 창이 닫히던 문제가 있어 두 설정을 모두 본다 (2026-12-31)
for (const reducedMotion of ['reduce', 'no-preference'] as const) {
  for (const from of ['first', 'last'] as const) {
    test(`the arrow in the estimate opens that item’s options from the ${from} stage (${reducedMotion})`, async ({ page }) => {
      await page.emulateMedia({ reducedMotion });
      await page.goto('/quote?preset=local-festival', { waitUntil: 'domcontentloaded' });
      await expect(page.getByTestId('quote-preset-banner')).toContainText('2,629,000');
      if (from === 'last') {
        await page.getByTestId('quote-preset-to-final').click();
        await expect(stage(page, 3)).toBeVisible();
      }
      const popover = page.getByTestId('quote-options-popover');
      // 두 번째는 이미 체험 고르기 단계에 있을 때
      for (let i = 0; i < 2; i += 1) {
        await page.getByRole('button', { name: 'AI 포토부스 옵션 수정' }).click();
        await expect(stage(page, 2)).toBeVisible();
        await expect(popover).toBeVisible();
        // 잠깐 떴다 닫히지 않는지
        await page.waitForTimeout(1500);
        await expect(popover).toBeVisible();
        await page.keyboard.press('Escape');
        await expect(popover).toBeHidden();
      }
    });
  }
}

test('asking for the estimate without a perfume guest count opens that field', async ({ page }) => {
  await toExperiences(page);
  await page.getByTestId('quote-add-acscent').click();
  await expect(page.getByTestId('quote-options-popover')).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(page.getByTestId('quote-options-popover')).toBeHidden();
  await page.getByTestId('quote-summary-action').click();
  await expect(page.getByTestId('quote-options-popover')).toBeVisible();
  await expect(page.locator('#p-guests')).toBeFocused();
  await expect(page.locator('#p-guests')).toBeInViewport();
});
