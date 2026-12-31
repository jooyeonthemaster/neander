import { expect, test, type Page } from '@playwright/test';
import { QUOTE_COPY } from '../../src/components/quote-studio/copy';
import { FAKE_ESTIMATE, fillPerfumeGuests, mockQuoteSubmission, sidebarOptionSummaries, leaveMobileOptions } from './helpers/quote-preview-options';
import { calculateQuote, type QuoteInput } from '../../src/lib/quote/engine';
import { QUOTE_STORAGE_KEY } from '../../src/components/quote-studio/history';

/* 휴대폰 견적 단계 (2026-12-30 모바일 단계 개편)
   0 첫 화면 → 1 행사 기본 → 2 날짜 · 운영 → 3 체험 고르기 → 4 옵션 → 5 견적서 받기.
   단계마다 화면 하나에 들어가야 한다(아래 고정 막대 위까지). 긴 가격표는 「₩ 가격표」 · 「자세히」 창으로만 본다. */

test.beforeEach(async ({ page }, testInfo) => {
  test.skip(testInfo.project.name !== 'mobile', 'phone layout');
  await page.addInitScript(() => {
    if (!sessionStorage.getItem('e2e-quote-reset')) { localStorage.clear(); sessionStorage.setItem('e2e-quote-reset', '1'); }
    // 개발 서버의 Next.js 표시(N)가 왼쪽 아래 「이전」 버튼을 덮는다 — 배포본에는 없다
    document.addEventListener('DOMContentLoaded', () => {
      const style = document.createElement('style');
      style.textContent = 'nextjs-portal{display:none!important}';
      document.head.append(style);
    });
  });
});

/** 지금 단계의 보이는 내용이 아래 고정 막대 위에서 끝나고, 페이지가 굴러가 있지 않다 */
async function expectOneScreen(page: Page, label: string) {
  await page.waitForTimeout(500);
  const { bottom, barTop, scrollY } = await page.evaluate(() => {
    const section = document.querySelector('[data-quote-step]')!;
    let max = 0;
    section.querySelectorAll('*').forEach((element) => {
      const style = getComputedStyle(element);
      const rect = element.getBoundingClientRect();
      // 화면 읽기 전용(sr-only)처럼 1px 로 숨긴 것, 닫힌 <details> 안쪽처럼 그려지지 않는 것은 빼고 잰다
      if (rect.width > 2 && rect.height > 2 && style.position !== 'absolute' && element.checkVisibility({ visibilityProperty: true, opacityProperty: false })) max = Math.max(max, rect.bottom);
    });
    return { bottom: max, barTop: document.querySelector('[data-quote-bottom-bar]')!.getBoundingClientRect().top, scrollY: window.scrollY };
  });
  expect(scrollY, `${label}: page stays at the top`).toBeLessThan(2);
  expect(bottom, `${label}: content ends above the bottom bar`).toBeLessThanOrEqual(barTop + 1);
}

async function stage(page: Page, n: number) {
  await expect(page.getByTestId('quote-mobile-bar')).toContainText(`${n} / 5`);
}

test('ko: a preset walks through five one-screen stages to the estimate form', async ({ page }) => {
  await page.goto('/quote');
  await expect(page.getByTestId('quote-mobile-quick')).toBeVisible();
  await expectOneScreen(page, 'start');
  // 제목 칸은 화면에서 숨겼지만 h1 은 남아 있다
  await expect(page.locator('h1#quote-title')).toHaveCount(1);

  await page.getByTestId('quote-mobile-preset-campus-orientation').click();
  await stage(page, 1);
  await expect(page.getByTestId('quote-cart-count')).toHaveText('2');
  await expectOneScreen(page, 'stage 1');

  await page.getByTestId('quote-next').click();
  await stage(page, 2);
  await expectOneScreen(page, 'stage 2');

  await page.getByTestId('quote-next').click();
  await stage(page, 3);
  await expect(page.getByTestId('quote-add-photoBooth')).toHaveAttribute('aria-pressed', 'true');
  await expectOneScreen(page, 'stage 3');

  await page.getByTestId('quote-next').click();
  await stage(page, 4);
  await expect(page.getByTestId('quote-options-photoBooth')).toBeVisible();
  await expectOneScreen(page, 'stage 4');
  await page.getByTestId('quote-mobile-tab-rental').click();
  await expect(page.getByTestId('quote-options-rental')).toBeVisible();
  await expect(page.getByTestId('quote-options-photoBooth')).toBeHidden();

  await page.getByTestId('quote-next').click();
  await stage(page, 5);
  await expect(page.getByTestId('quote-next')).toHaveText('견적서 받기');
  await expectOneScreen(page, 'stage 5');
  // 이름 · 회사 · 연락처는 펼쳐야 보인다
  await expect(page.locator('#q-name')).toBeHidden();
  await page.getByTestId('quote-optional-fields').locator('summary').click();
  await expect(page.locator('#q-name')).toBeVisible();

  // 이전으로 한 단계씩 돌아간다
  for (const n of [4, 3, 2, 1]) {
    await page.getByTestId('quote-prev').click();
    await stage(page, n);
  }
  await page.getByTestId('quote-prev').click();
  await expect(page.getByTestId('quote-mobile-quick')).toBeVisible();
});

test('the price list and details open in sheets instead of under every stage', async ({ page }) => {
  await page.goto('/quote');
  await page.getByTestId('quote-mobile-blank').click();
  await stage(page, 1);

  // 가격 한눈에는 페이지 아래에 접혀 있다 (글은 HTML 에 그대로)
  const fold = page.getByTestId('quote-prices-fold-services');
  await expect(fold).toContainText('120만원');
  await expect(fold.getByTestId('booth-staff-split')).toBeHidden();

  await page.getByTestId('quote-price-open').click();
  const sheet = page.getByTestId('quote-price-sheet');
  await expect(sheet).toBeVisible();
  await expect(sheet.getByTestId('price-detail-photoBooth')).toContainText('120만원부터');
  await sheet.getByTestId('price-tab-acscent').click();
  await expect(sheet.getByTestId('price-detail-acscent')).toContainText('99만원부터');
  await sheet.getByTestId('price-tab-common').click();
  await expect(sheet.getByTestId('price-detail-common')).toContainText('지역별 운송');
  await page.keyboard.press('Escape');
  await expect(sheet).toBeHidden();

  await page.getByTestId('quote-next').click();
  await page.getByTestId('quote-next').click();
  await stage(page, 3);
  await expect(page.getByTestId('quote-next')).toBeDisabled();
  await page.getByTestId('quote-detail-rental').click();
  const detail = page.getByTestId('quote-detail-sheet');
  await expect(detail.getByTestId('price-detail-rental')).toContainText('89만원부터');
  await detail.getByTestId('quote-detail-add').click();
  await expect(detail).toBeHidden();
  await expect(page.getByTestId('quote-add-rental')).toHaveAttribute('aria-pressed', 'true');

  // 상담형 체험은 담지 않고 안내와 상담 요청을 띄운다
  await page.getByTestId('quote-add-mediaArt').click();
  await expect(detail.getByTestId('quote-consultation-notice')).toBeVisible();
  await detail.getByTestId('quote-detail-sheet-close').click();
  await expect(page.getByTestId('quote-cart-count')).toHaveText('1');
});

test('an unfinished perfume headcount keeps the options stage from moving on', async ({ page }) => {
  await page.goto('/quote');
  await page.getByTestId('quote-mobile-blank').click();
  await page.getByTestId('quote-next').click();
  await page.getByTestId('quote-next').click();
  await page.getByTestId('quote-add-acscent').click();
  await page.getByTestId('quote-next').click();
  await stage(page, 4);
  await page.getByTestId('quote-next').click();
  await stage(page, 4);
  await expect(page.getByTestId('quote-next-blocked')).toBeVisible();
  await fillPerfumeGuests(page, 100);
  await expect(page.getByTestId('quote-next-blocked')).toBeHidden();
  await page.getByTestId('quote-next').click();
  await stage(page, 5);
});

test('en: the steps read in English and the preview sheet shows the 3D layout', async ({ page }) => {
  await page.goto('/en/quote');
  await page.getByTestId('quote-mobile-preset-campus-festival').click();
  await expect(page.getByTestId('quote-mobile-bar')).toContainText('Event basics');
  await page.getByTestId('quote-next').click();
  await page.getByTestId('quote-next').click();
  await page.getByTestId('quote-next').click();
  await expect(page.getByTestId('quote-mobile-bar')).toContainText('Options');
  await page.getByTestId('quote-mobile-preview').click();
  const sheet = page.getByTestId('quote-preview-sheet');
  await expect(sheet.getByTestId('event-preview')).toBeVisible();
  await expect(sheet).toContainText('220 V');
});

test('ko: the last stage checks the email and consent, then issues only a mocked estimate', async ({ page }) => {
  const c = QUOTE_COPY.ko;
  const { estimates } = await mockQuoteSubmission(page);
  const downloads: string[] = [];
  page.on('download', (download) => downloads.push(download.suggestedFilename()));
  await page.goto('/quote');
  await page.getByTestId('quote-mobile-preset-graduation-ceremony').click();
  await stage(page, 1);
  // 담아 온 구성은 1단계에서 바로 견적서로 갈 수 있다
  await page.getByTestId('quote-mobile-to-final').click();
  await stage(page, 5);
  const form = page.getByTestId('quote-estimate-form');
  await page.getByTestId('quote-next').click();
  await expect(form.getByRole('alert')).toHaveText(c.required);
  await expect(page.locator('#q-email')).toBeFocused();
  await page.locator('#q-email').fill('quote-e2e@example.com');
  await form.locator('input[name="consent"]').check();
  await page.getByTestId('quote-next').click();
  await expect(page.getByRole('status').filter({ hasText: c.pdfDone(FAKE_ESTIMATE.no) })).toBeVisible();
  expect(estimates.map((entry) => entry.mode)).toEqual(['pdf']);
  await expect.poll(() => downloads).toEqual([`neander-estimate-${FAKE_ESTIMATE.no}.pdf`]);

  // 보고서 · 요청사항 상담은 팝업으로
  await page.getByTestId('quote-again').click();
  await page.getByTestId('quote-final-request').click();
  await expect(page.locator('#qm-note')).toBeVisible();
});

test('an incoming experience skips the start screen and clearing returns to it', async ({ page }) => {
  await page.goto('/quote?service=ai-personal-color');
  await stage(page, 1);
  await expect(page.getByTestId('quote-cart-count')).toHaveText('1');
  await expect(page.getByTestId('quote-mobile-to-final')).toBeVisible();
  await page.getByTestId('quote-cart').click();
  await page.getByTestId('quote-clear').click();
  // 한 번 묻고 비운다. 비우면 장바구니 창도 닫힌다
  await page.getByTestId('quote-confirm-yes').click();
  await expect(page.getByTestId('quote-cart')).toHaveCount(0);
  await expect(page.getByTestId('quote-mobile-quick')).toBeVisible();
  await expect(page.getByTestId('quote-cart-count')).toHaveCount(0);
});

test('stage controls keep at least 40px touch targets', async ({ page }) => {
  await page.goto('/quote');
  await page.getByTestId('quote-mobile-preset-campus-festival').click();
  for (const n of [1, 2, 3]) {
    await stage(page, n);
    const small = await page.evaluate(() => [...document.querySelectorAll<HTMLElement>('[data-quote-step] button, [data-quote-step] [role="radio"], [data-quote-bottom-bar] button')]
      .filter((element) => element.offsetParent !== null)
      .map((element) => ({ text: (element.textContent || element.getAttribute('aria-label') || '').trim().slice(0, 20), height: element.getBoundingClientRect().height }))
      .filter((entry) => entry.height < 40 && entry.text !== '자세히'));
    expect(small, `stage ${n}`).toEqual([]);
    await page.getByTestId('quote-next').click();
  }
});

test('the options stage keeps the bottom total, VAT basis and kiosk summary in step', async ({ page }) => {
  const saved = () => page.evaluate((key) => JSON.parse(localStorage.getItem(key) || 'null'), QUOTE_STORAGE_KEY) as Promise<QuoteInput>;
  await page.goto('/quote');
  await page.getByTestId('quote-mobile-blank').click();
  await page.getByTestId('quote-next').click();
  await page.getByTestId('quote-next').click();
  await page.getByTestId('quote-add-rental').click();
  await page.getByTestId('quote-next').click();
  await stage(page, 4);
  const options = page.getByTestId('quote-options-rental');
  await options.locator('#k-count').fill('3');
  await options.locator('#k-count').press('Enter');
  await expect.poll(async () => (await saved()).items[0].options).toMatchObject({ kiosks: 3 });
  const quote = calculateQuote(await saved(), 'ko');
  await expect(page.getByTestId('quote-total')).toHaveAttribute('data-amount', String(quote.total));
  await page.getByTestId('quote-cart').click();
  const summary = page.getByTestId('quote-summary-sheet');
  await expect(summary.getByTestId('quote-items-vat-note')).toBeVisible();
  await expect.poll(async () => (await sidebarOptionSummaries(page)).join('\n')).toContain('3대 · 체험 미정');
  expect((await sidebarOptionSummaries(page)).join('\n')).not.toContain('상담 후 결정 3대');
});

/* 2026-12-30 휴대폰 점검에서 나온 것들 — 작은 화면 · 뒤로 가기 · 확인 창 */
for (const lang of ['ko', 'en'] as const) for (const [width, height] of [[375, 667], [360, 740], [390, 664], [430, 932]] as const) {
  test(`${lang}: every stage fits a ${width}x${height} phone`, async ({ page }) => {
    await page.setViewportSize({ width, height });
    await page.goto(lang === 'en' ? '/en/quote' : '/quote');
    await expect(page.getByTestId('quote-mobile-quick')).toBeVisible();
    await expectOneScreen(page, 'start');
    await page.getByTestId('quote-mobile-preset-campus-orientation').click();
    for (const n of [1, 2, 3, 4, 5]) {
      await stage(page, n);
      await expectOneScreen(page, `stage ${n}`);
      if (n === 4) await leaveMobileOptions(page); else if (n < 5) await page.getByTestId('quote-next').click();
    }
    // 받기 버튼이 실제로 눌리는 자리에 있다
    await page.getByTestId('quote-next').click({ trial: true });
  });
}

test('a stage opened from a scrolled start screen begins at the top', async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 560 });
  await page.goto('/quote');
  await page.getByTestId('quote-mobile-more').scrollIntoViewIfNeeded();
  await page.evaluate(() => window.scrollTo(0, 150));
  await page.getByTestId('quote-mobile-preset-perfume-gift').click();
  await stage(page, 1);
  await expect.poll(() => page.evaluate(() => window.scrollY)).toBeLessThan(2);
});

test('the browser back button walks the stages and closes an open sheet first', async ({ page }) => {
  await page.goto('/faq');
  await page.goto('/quote');
  await page.getByTestId('quote-mobile-preset-campus-orientation').click();
  await stage(page, 1);
  await page.getByTestId('quote-next').click();
  await stage(page, 2);
  await page.getByTestId('quote-next').click();
  await stage(page, 3);
  await page.getByTestId('quote-price-open').click();
  await expect(page.getByTestId('quote-price-sheet')).toBeVisible();
  await page.goBack();
  await expect(page.getByTestId('quote-price-sheet')).toBeHidden();
  await stage(page, 3);
  await page.waitForTimeout(700);
  await page.goBack();
  await stage(page, 2);
  // 화면의 「이전」도 같은 기록을 되돌린다 — 다시 뒤로 가면 그 앞 단계
  await page.getByTestId('quote-prev').click();
  await stage(page, 1);
  await page.waitForTimeout(700);
  await page.goBack();
  await expect(page.getByTestId('quote-mobile-quick')).toBeVisible();
  await page.waitForTimeout(700);
  await page.goBack();
  await expect(page).toHaveURL(/\/faq/);
});

test('reload keeps the stage', async ({ page }) => {
  await page.goto('/quote');
  await page.getByTestId('quote-mobile-preset-campus-orientation').click();
  for (const n of [1, 2, 3]) { await stage(page, n); await page.getByTestId('quote-next').click(); }
  await stage(page, 4);
  await page.reload();
  await stage(page, 4);
  await expect(page.getByTestId('quote-options-photoBooth')).toBeVisible();
  await page.goBack();
  await stage(page, 3);
});

test('picking another event asks before replacing the current setup', async ({ page }) => {
  await page.goto('/quote');
  await page.getByTestId('quote-mobile-preset-campus-orientation').click();
  await stage(page, 1);
  await page.locator('#q-event-name').fill('우리 행사');
  await page.getByTestId('quote-prev').click();
  await page.getByTestId('quote-mobile-preset-perfume-gift').click();
  const sheet = page.getByTestId('quote-confirm-sheet');
  await expect(sheet).toBeVisible();
  await sheet.getByRole('button', { name: '그대로 두기' }).click();
  await expect(sheet).toBeHidden();
  await expect(page.getByTestId('quote-cart-count')).toHaveText('2');
  await page.getByTestId('quote-mobile-preset-perfume-gift').click();
  await page.getByTestId('quote-confirm-yes').click();
  await stage(page, 1);
  await expect(page.getByTestId('quote-cart-count')).toHaveText('1');
});

test('the bottom bar sends the estimate form and points at what is missing', async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 540 });
  await page.goto('/quote');
  await page.getByTestId('quote-mobile-preset-campus-orientation').click();
  await page.getByTestId('quote-mobile-to-final').click();
  await stage(page, 5);
  await expect(page.getByTestId('quote-next')).toHaveText('견적서 받기');
  await page.getByTestId('quote-next').click();
  await expect(page.locator('#q-email')).toBeFocused();
  await expect(page.getByTestId('quote-email-required')).toBeVisible();
});

test('the perfume hint leaves once a number is typed and the empty stage says why it is blocked', async ({ page }) => {
  await page.goto('/quote');
  await page.getByTestId('quote-mobile-blank').click();
  await page.getByTestId('quote-next').click();
  await page.getByTestId('quote-next').click();
  await stage(page, 3);
  await expect(page.locator('[data-quote-bottom-bar]').getByTestId('quote-next-blocked')).toBeVisible();
  await page.getByTestId('quote-add-acscent').click();
  await page.getByTestId('quote-next').click();
  await stage(page, 4);
  await page.locator('#p-guests').fill('30');
  await expect(page.locator('#p-guests-tip')).toBeHidden();
  await expect(page.getByRole('tooltip')).toHaveCount(0);
});

test('a wrong email is flagged without moving the fields below it', async ({ page }) => {
  await page.goto('/quote');
  await page.getByTestId('quote-mobile-preset-campus-orientation').click();
  await page.getByTestId('quote-mobile-to-final').click();
  await stage(page, 5);
  await page.waitForTimeout(500);
  const optional = page.getByTestId('quote-optional-fields');
  const before = (await optional.boundingBox())!.y;
  await page.locator('#q-email').fill('abc');
  await page.locator('#q-email').blur();
  const error = page.getByTestId('quote-email-error');
  await expect(error).toBeVisible();
  expect((await optional.boundingBox())!.y).toBeCloseTo(before, 0);
  const [label, message] = [await page.locator('label[for="q-email"]').boundingBox(), await error.boundingBox()];
  expect(message!.x).toBeGreaterThan(label!.x + label!.width);
});

test('the logo stays under an open request window', async ({ page }) => {
  await page.goto('/quote');
  await page.getByTestId('quote-mobile-preset-campus-orientation').click();
  await page.getByTestId('quote-mobile-to-final').click();
  await page.getByTestId('quote-final-report').click();
  await expect(page.getByTestId('quote-request-modal')).toBeVisible();
  await page.waitForTimeout(400);
  await page.mouse.click(90, 30);
  await expect(page).toHaveURL(/\/quote/);
  await stage(page, 5);
});

test('small explanations stay behind the info buttons and open by touch', async ({ page }) => {
  await page.goto('/quote');
  const quick = page.getByTestId('quote-mobile-quick');
  await expect(quick).toBeVisible();
  await expect(quick).not.toContainText('300명');
  // 직접 고르기가 구성 타일보다 위에, 더 크게 있다
  const blank = (await page.getByTestId('quote-mobile-blank').boundingBox())!;
  const tile = (await page.getByTestId('quote-mobile-preset-campus-festival').boundingBox())!;
  expect(blank.y + blank.height).toBeLessThanOrEqual(tile.y);
  expect(blank.width).toBeGreaterThan(tile.width * 1.8);
  const pop = page.getByTestId('quote-info-pop');
  // (i) 를 눌러도 그 구성이 골라지지 않는다
  await page.getByTestId('quote-mobile-info-campus-festival').tap();
  await expect(pop).toContainText('300명');
  await expect(quick).toBeVisible();
  await page.locator('h2').first().tap();
  await expect(pop).toHaveCount(0);

  // 「다른 행사」 창 안에서도 창 위에 뜨고, Esc 는 설명만 닫는다
  await page.getByTestId('quote-mobile-more').tap();
  const sheet = page.getByTestId('quote-mobile-more-sheet');
  await sheet.getByRole('button', { name: /설명 보기/ }).first().tap();
  await expect(pop).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(pop).toHaveCount(0);
  await expect(sheet).toHaveAttribute('data-open', '');
  await page.getByTestId('quote-mobile-more-sheet-close').tap();

  await page.getByTestId('quote-mobile-preset-campus-orientation').tap();
  await stage(page, 1);
  await expect(page.locator('[data-quote-step]').getByText('제주 및 도서 지역은 운영하지 않습니다.')).toHaveCount(0);
  await page.getByRole('button', { name: '행사 지역 설명 보기' }).tap();
  await expect(pop).toContainText('제주');
  for (let i = 0; i < 3; i += 1) { await page.getByTestId('quote-next').tap(); await stage(page, i + 2); }
  // 옵션 이름 옆 (i) — 예전에는 마우스로만 열렸다
  await page.getByTestId('quote-options-photoBooth').getByRole('button', { name: /설명 보기/ }).first().tap();
  await expect(pop).toContainText('QR');
});

/* 단계마다 버튼 위치 · 크기가 달라지지 않게 (2026-12-31 사용자) */
for (const [width, height] of [[390, 664], [390, 844], [360, 740]]) for (const lang of ['ko', 'en'] as const) {
  test(`${lang}: titles and buttons keep their place and size on every stage (${width}x${height})`, async ({ page }) => {
    await page.setViewportSize({ width, height });
    await page.goto(lang === 'en' ? '/en/quote' : '/quote');
    await page.getByTestId('quote-mobile-preset-campus-orientation').click();
    const box = async (id: string) => { const b = (await page.getByTestId(id).boundingBox())!; return [b.x, b.y, b.width, b.height].map(Math.round); };
    const seen: Record<string, number[]>[] = [];
    const control = height < 780 ? 44 : 48;
    for (const n of [1, 2, 3, 4, 5]) {
      await stage(page, n);
      await page.waitForTimeout(500);
      const title = (await page.locator('[data-quote-step] h2:visible').first().boundingBox())!;
      expect(await page.locator('[data-quote-step] h2:visible').first().evaluate((el) => el.scrollWidth <= el.clientWidth), 'title is not squeezed').toBe(true);
      seen.push({ next: await box('quote-next'), prev: await box('quote-prev'), cart: await box('quote-cart'), prices: await box('quote-price-open'), title: [title.x, title.y, title.height].map(Math.round) });
      if (n === 1) expect((await box('quote-attendees-100'))[3]).toBe(control);
      if (n === 3) {
        const actions = await Promise.all(['quote-add-acscent', 'quote-add-photoBooth', 'quote-add-spatialDesign'].map(box));
        expect(new Set(actions.map(([x, , w, h]) => `${x} ${w} ${h}`)).size, 'row buttons share one column').toBe(1);
        expect(actions[0][3]).toBe(control);
      }
      if (n === 4) expect((await box('quote-mobile-tab-photoBooth'))[3]).toBe(control);
      if (n === 5) expect((await box('quote-final-request'))[3]).toBe(control);
      if (n === 4) await leaveMobileOptions(page); else if (n < 5) await page.getByTestId('quote-next').click();
    }
    for (const entry of seen) expect(entry).toEqual(seen[0]);
    expect(seen[0].next[3]).toBe(control);
  });
}

/* 옵션 단계는 체험마다 접이식 (2026-12-31 사용자) */
test('the options stage opens the first experience and keeps one open at a time', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 664 });
  await page.goto('/quote');
  await page.getByTestId('quote-mobile-blank').click();
  await page.getByTestId('quote-next').click();
  await page.getByTestId('quote-next').click();
  // 담은 순서와 상관없이 목록의 맨 위가 열린다
  for (const key of ['photoBooth', 'acscent', 'rental']) await page.getByTestId(`quote-add-${key}`).click();
  await page.getByTestId('quote-next').click();
  await stage(page, 4);
  const row = (key: string) => page.getByTestId(`quote-mobile-tab-${key}`);
  const panel = (key: string) => page.getByTestId(`quote-options-${key}`);
  await expect(row('acscent')).toHaveAttribute('aria-expanded', 'true');
  await expect(panel('acscent')).toBeVisible();
  await expect(panel('photoBooth')).toBeHidden();
  await expect(panel('rental')).toBeHidden();

  await row('photoBooth').click();
  await expect(panel('photoBooth')).toBeVisible();
  await expect(panel('acscent')).toBeHidden();
  // 위 카드가 접혀도 새로 연 카드의 머리줄이 화면 안에 있다
  await row('rental').click();
  await page.waitForTimeout(700);
  const header = (await page.locator('header').first().boundingBox())!;
  const opened = (await row('rental').boundingBox())!;
  expect(opened.y).toBeGreaterThanOrEqual(header.y + header.height);
  expect(opened.y + opened.height).toBeLessThan((await page.locator('[data-quote-bottom-bar]').boundingBox())!.y);

  // 열린 것을 다시 누르면 접힌다. 인원을 안 적은 채 「다음」을 누르면 조향사가 열린다
  await row('rental').click();
  await expect(panel('rental')).toBeHidden();
  await page.getByTestId('quote-next').click();
  await stage(page, 4);
  await expect(panel('acscent')).toBeVisible();
  await fillPerfumeGuests(page, 100);

  // 빼면 남은 것 가운데 맨 위가 열린다
  await page.getByTestId('quote-remove-acscent').click();
  await expect(row('acscent')).toHaveCount(0);
  await expect(row('photoBooth')).toHaveAttribute('aria-expanded', 'true');
});

test('next walks the option cards one by one, and extra options open one at a time', async ({ page }) => {
  await page.goto('/quote');
  await page.getByTestId('quote-mobile-blank').click();
  await page.getByTestId('quote-next').click();
  await page.getByTestId('quote-next').click();
  for (const key of ['acscent', 'photoBooth', 'rental']) await page.getByTestId(`quote-add-${key}`).click();
  await page.getByTestId('quote-next').click();
  await stage(page, 4);
  const row = (key: string) => page.getByTestId(`quote-mobile-tab-${key}`);
  const next = page.getByTestId('quote-next');

  // 인원을 안 적으면 넘어가지 않고 그 칸에 커서를 둔다
  await next.click();
  await expect(row('acscent')).toHaveAttribute('aria-expanded', 'true');
  await expect(page.locator('#p-guests')).toBeFocused();
  await fillPerfumeGuests(page, 100);
  await next.click();
  await expect(row('photoBooth')).toHaveAttribute('aria-expanded', 'true');
  await expect(row('acscent')).toHaveAttribute('data-done', 'true');

  // 한 줄을 누르면 그 주제만 뜨고, 고른 값이 줄에 남는다. 브라우저 뒤로 가기는 창만 닫는다
  const styles = page.getByTestId('option-row-photo-styles');
  await expect(styles).toContainText('골라 주세요');
  await styles.click();
  const sheet = page.getByTestId('option-sheet-photo-styles');
  await expect(sheet).toHaveAttribute('data-open', '');
  // 썸네일은 15종 모두 받아 가는 인화물이다 (화면 캡처 아님)
  const thumbs = await sheet.getByTestId('booth-templates-gallery').locator('img').evaluateAll((images) => images.map((image) => decodeURIComponent((image as HTMLImageElement).src)));
  expect(thumbs).toHaveLength(15);
  expect(thumbs.filter((src) => !/\/print[^/]*\.webp/.test(src))).toEqual([]);
  await sheet.getByTestId('booth-templates-gallery').locator('button[aria-pressed]').first().click();
  await page.getByTestId('option-done-photo-styles').click();
  await expect(sheet).not.toHaveAttribute('data-open', '');
  await expect(styles).not.toContainText('골라 주세요');
  await page.getByTestId('option-row-prints').click();
  await expect(page.getByTestId('option-sheet-prints')).toHaveAttribute('data-open', '');
  await page.goBack();
  await expect(page.getByTestId('option-sheet-prints')).not.toHaveAttribute('data-open', '');
  await stage(page, 4);

  await next.click();
  await expect(row('rental')).toHaveAttribute('aria-expanded', 'true');
  await next.click();
  await stage(page, 5);
});

/* 접이식 카드가 뚝 바뀌지 않고 부드럽게 여닫힌다 · 동작 줄이기를 켜면 바로 바뀐다 (2026-12-31 사용자) */
for (const motion of ['no-preference', 'reduce'] as const) {
  test(`option cards ${motion === 'reduce' ? 'switch at once with reduced motion' : 'glide open and closed'}`, async ({ page }) => {
    await page.emulateMedia({ reducedMotion: motion });
    await page.goto('/quote');
    await page.getByTestId('quote-mobile-preset-campus-orientation').click();
    for (const n of [1, 2, 3]) { await stage(page, n); await page.getByTestId('quote-next').click(); }
    await stage(page, 4);
    await page.waitForTimeout(500);
    const heights = await page.evaluate(async () => {
      const body = (key: string) => document.getElementById(`qm-options-${key}`)!;
      const seen: [number, number][] = [[body('photoBooth').offsetHeight, body('rental').offsetHeight]];
      document.querySelector<HTMLElement>('[data-testid="quote-mobile-tab-rental"]')!.click();
      const start = performance.now();
      while (performance.now() - start < 700) { await new Promise(requestAnimationFrame); seen.push([body('photoBooth').offsetHeight, body('rental').offsetHeight]); }
      return seen;
    });
    const [first, last] = [heights[0], heights[heights.length - 1]];
    expect(first[0]).toBeGreaterThan(100);
    expect(first[1]).toBe(0);
    expect(last[0]).toBe(0);
    expect(last[1]).toBeGreaterThan(100);
    const between = heights.filter(([a, b]) => a > 0 && a < first[0] && b > 0 && b < last[1]).length;
    if (motion === 'reduce') expect(between).toBeLessThanOrEqual(2); else expect(between).toBeGreaterThan(2);
  });
}

test('everything that folds uses the same arrow, and links to other sheets point right', async ({ page }) => {
  await page.goto('/quote');
  await page.getByTestId('quote-mobile-preset-campus-orientation').click();
  // 접히는 칸은 모두 같은 화살표(FoldChevron) 하나를 쓴다 — ＋ 가 ×로 도는 모양은 쓰지 않는다
  const folds = () => page.evaluate(() => [...document.querySelectorAll('main details > summary, main button[aria-expanded][aria-controls]')]
    .filter((element) => !element.closest('[role="combobox"]') && !element.matches('[aria-haspopup], [data-testid="quote-cart"], [data-testid="event-info-edit"]') && element.getClientRects().length > 0)
    .map((element) => ({ text: element.textContent!.trim().slice(0, 24), size: element.querySelector('[data-fold-icon]')?.getBoundingClientRect().width ?? null }))
    .filter((entry) => entry.size === null || Math.abs(entry.size - 16) > 0.5));
  for (const n of [1, 2, 3, 4]) {
    await stage(page, n);
    if (n === 4) expect(await folds()).toEqual([]);
    if (n < 4) await page.getByTestId('quote-next').click();
  }
  await leaveMobileOptions(page);
  await stage(page, 5);
  expect(await folds()).toEqual([]);
  expect(await page.evaluate(() => document.body.innerText.includes('›'))).toBe(false);

  const optional = page.getByTestId('quote-optional-fields');
  await expect(optional.locator('input').first()).toBeHidden();
  await optional.locator('summary').tap();
  await expect(optional.locator('input').first()).toBeVisible();
  await expect.poll(() => optional.locator('[data-fold-icon]').evaluate((icon) => getComputedStyle(icon).rotate)).toBe('180deg');

  const consent = page.getByTestId('marketing-consent-more');
  const detail = page.locator(`[id="${await consent.getAttribute('aria-controls')}"]`);
  await expect(detail).toBeHidden();
  await consent.tap();
  await expect(detail).toBeVisible();

  // 장바구니 창은 길게 내려도 닫기 버튼이 남는다
  await page.getByTestId('quote-mobile-final-summary').getByRole('button').tap();
  const sheet = page.getByTestId('quote-summary-sheet');
  await page.waitForTimeout(400);
  await sheet.evaluate((element) => { element.scrollTop = element.scrollHeight; });
  await expect(page.getByTestId('quote-sheet-close')).toBeInViewport();
  await page.getByTestId('quote-sheet-close').tap();
});

for (const lang of ['ko', 'en'] as const) test(`${lang}: every stage uses the same four text sizes`, async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto(lang === 'en' ? '/en/quote' : '/quote');
  const sizes = () => page.evaluate(() => {
    const found: Record<string, string> = {};
    for (const element of document.querySelectorAll<HTMLElement>('[data-quote-step] *')) {
      const text = element.matches('input:not([type=checkbox]):not([type=radio])') ? `<${element.id}>` : [...element.childNodes].filter((node) => node.nodeType === 3).map((node) => node.textContent!.trim()).join('');
      const { width, height } = element.getBoundingClientRect();
      if (!text || width < 3 || height < 3 || element.closest('.sr-only')) continue;
      const size = getComputedStyle(element).fontSize;
      if (!['13px', '15px', '17px', '21px'].includes(size)) found[text.slice(0, 20)] = size;
    }
    return found;
  });
  await expect(page.getByTestId('quote-mobile-quick')).toBeVisible();
  expect(await sizes(), 'start').toEqual({});
  await page.getByTestId('quote-mobile-preset-campus-orientation').click();
  for (const n of [1, 2, 3, 4, 5]) {
    await stage(page, n);
    expect(await sizes(), `stage ${n}`).toEqual({});
    const labels = await page.locator('[data-quote-step] label[for^="q-"]:visible > span:first-child').evaluateAll((all) => all.filter((e) => (e.id && e.textContent!.length > 1)).map((e) => getComputedStyle(e).fontSize));
    expect(labels.every((size) => size === '17px'), `labels on stage ${n}`).toBe(true);
    if (n === 4) await leaveMobileOptions(page); else if (n < 5) await page.getByTestId('quote-next').click();
  }
});

/* 2026-12-31 어사이드 점검에서 나온 것들 */
test('an emptied perfume guest count is asked for again instead of becoming 20', async ({ page }) => {
  await page.goto('/quote');
  await page.getByTestId('quote-mobile-blank').click();
  await page.getByTestId('quote-next').click();
  await page.getByTestId('quote-next').click();
  await page.getByTestId('quote-add-acscent').click();
  await page.getByTestId('quote-add-photoBooth').click();
  await page.getByTestId('quote-next').click();
  await stage(page, 4);
  await page.locator('#p-guests').fill('300');
  await page.getByTestId('quote-next').click();
  await expect(page.getByTestId('quote-mobile-tab-acscent')).toHaveAttribute('data-done', 'true');
  await page.getByTestId('quote-mobile-tab-acscent').click();
  await page.locator('#p-guests').fill('');
  await page.getByTestId('quote-mobile-tab-photoBooth').click();
  await expect(page.getByTestId('quote-mobile-tab-acscent')).not.toHaveAttribute('data-done', 'true');
  await page.getByTestId('quote-next').click();
  await expect(page.locator('[data-quote-bottom-bar]').getByTestId('quote-next-blocked')).toBeVisible();
  await stage(page, 4);
  await expect(page.locator('#p-guests')).toBeFocused();
  await page.locator('#p-guests').fill('150');
  await leaveMobileOptions(page);
  await stage(page, 5);
  await expect(page.getByTestId('quote-mobile-final-summary')).toContainText('150명');
});

test('clearing starts over: no leftover checks or red notes', async ({ page }) => {
  await page.goto('/quote');
  await page.getByTestId('quote-mobile-preset-campus-orientation').click();
  for (const n of [1, 2, 3]) { await stage(page, n); await page.getByTestId('quote-next').click(); }
  await leaveMobileOptions(page);
  await stage(page, 5);
  await page.getByTestId('quote-next').click();
  await expect(page.getByTestId('quote-email-required')).toBeVisible();
  await page.getByTestId('quote-cart').click();
  await page.getByTestId('quote-clear').click();
  await page.getByTestId('quote-confirm-yes').click();
  await page.getByTestId('quote-mobile-blank').click();
  await page.getByTestId('quote-next').click();
  await page.getByTestId('quote-next').click();
  await stage(page, 3);
  await page.getByTestId('quote-add-photoBooth').click();
  await page.getByTestId('quote-add-rental').click();
  await page.getByTestId('quote-next').click();
  await stage(page, 4);
  await expect(page.locator('[data-done="true"]')).toHaveCount(0);
  await page.getByTestId('quote-next').click();
  await stage(page, 4);
  await page.getByTestId('quote-next').click();
  await stage(page, 5);
  await expect(page.getByTestId('quote-email-required')).toHaveCount(0);
  await expect(page.getByTestId('quote-consent-error')).toHaveCount(0);
});

test('removing an experience can be undone and keeps its options', async ({ page }) => {
  await page.goto('/quote');
  await page.getByTestId('quote-mobile-blank').click();
  await page.getByTestId('quote-next').click();
  await page.getByTestId('quote-next').click();
  await page.getByTestId('quote-add-photoBooth').click();
  await page.getByTestId('quote-next').click();
  await stage(page, 4);
  await page.locator('#b-booths').fill('2');
  await page.getByTestId('quote-remove-photoBooth').click();
  await expect(page.getByTestId('quote-next')).toBeDisabled();
  await page.getByTestId('quote-remove-undo').click();
  await expect(page.locator('#b-booths')).toHaveValue('2');
  await expect(page.getByTestId('quote-removed')).toHaveCount(0);
  await page.getByTestId('quote-remove-photoBooth').click();
  await page.getByTestId('quote-options-repick').click();
  await stage(page, 3);
  await page.getByTestId('quote-add-photoBooth').click();
  await page.getByTestId('quote-next').click();
  await expect(page.locator('#b-booths')).toHaveValue('2');
});

test('back closes a sheet on the first screen, and leaves only when nothing is open', async ({ page }) => {
  await page.goto('/faq');
  await page.goto('/quote');
  for (const [open, sheet] of [['quote-price-open', 'quote-price-sheet'], ['quote-mobile-more', 'quote-mobile-more-sheet']]) {
    await page.getByTestId(open).click();
    await expect(page.getByTestId(sheet)).toBeVisible();
    await page.waitForTimeout(100);
    await page.goBack();
    await expect(page.getByTestId(sheet)).toBeHidden();
    await expect(page.getByTestId('quote-mobile-quick')).toBeVisible();
  }
  // ×로 닫으면 쌓아 둔 칸도 치운다 — 뒤로 한 번에 앞 화면으로
  await page.getByTestId('quote-price-open').click();
  await page.getByTestId('quote-price-sheet-close').click();
  await page.waitForTimeout(800);
  // 창에서 고르고 들어간 단계도 뒤로 한 번이면 첫 화면
  await page.getByTestId('quote-mobile-more').click();
  await page.getByTestId('quote-mobile-more-sheet').locator('button[data-testid^="quote-mobile-preset-"]').first().click();
  await stage(page, 1);
  await page.waitForTimeout(700);
  await page.goBack();
  await expect(page.getByTestId('quote-mobile-quick')).toBeVisible();
  await page.waitForTimeout(700);
  await page.goBack();
  await expect(page).toHaveURL(/\/faq/);
});

test('clearing from a linked setup does not bring it back', async ({ page }) => {
  await page.goto('/faq');
  await page.goto('/quote?preset=campus-orientation');
  await stage(page, 1);
  await page.getByTestId('quote-cart').click();
  await page.waitForTimeout(400);
  await page.getByTestId('quote-clear').click();
  await page.getByTestId('quote-confirm-yes').click();
  await expect(page.getByTestId('quote-mobile-quick')).toBeVisible();
  await page.waitForTimeout(700);
  await expect(page).toHaveURL(/\/quote$/);
  await expect(page.getByTestId('quote-cart')).toHaveCount(0);
  await page.goBack();
  await expect(page).toHaveURL(/\/faq/);
});

test('request windows keep their close button and long total changes are not cut', async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 740 });
  await page.goto('/quote');
  await page.getByTestId('quote-mobile-preset-campus-orientation').click();
  await page.getByTestId('quote-next').click();
  await stage(page, 2);
  await page.locator('#q-days').fill('4');
  const delta = page.locator('[data-quote-bottom-bar]').getByTestId('quote-total-delta');
  await expect(delta).toBeVisible();
  expect(await delta.evaluate((element) => { const row = element.parentElement!; return element.getBoundingClientRect().right <= row.getBoundingClientRect().right + 0.5; })).toBe(true);
  await page.getByTestId('quote-prev').click();
  await page.getByTestId('quote-mobile-to-final').click();
  await page.getByTestId('quote-final-report').click();
  const dialog = page.getByRole('dialog').filter({ has: page.getByTestId('quote-request-modal') });
  await page.waitForTimeout(400);
  await dialog.evaluate((element) => { element.scrollTop = element.scrollHeight; });
  await expect(dialog.getByRole('button', { name: 'Close modal' })).toBeInViewport({ ratio: 1 });
});

test('one consultation button opens the window with what was already typed', async ({ page }) => {
  await page.goto('/quote');
  await page.getByTestId('quote-mobile-preset-perfume-gift').click();
  await page.getByTestId('quote-mobile-to-final').click();
  await stage(page, 5);
  await expect(page.locator('[data-quote-step="3"]').getByRole('button', { name: /상담/ })).toHaveCount(1);
  await page.locator('#q-email').fill('quote-e2e@example.com');
  await page.getByTestId('quote-estimate-form').locator('input[name="consent"]').check();
  await page.getByTestId('quote-final-request').click();
  const form = page.getByTestId('quote-request-modal').locator('form');
  await expect(form.locator('#qm-email')).toHaveValue('quote-e2e@example.com');
  await expect(form.locator('input[name="consent"]')).toBeChecked();
  await expect(form.locator('#qm-note')).toBeFocused();
});
