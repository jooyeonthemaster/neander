import { expect, type Page } from '@playwright/test';
import { QUOTE_KIOSK_EXPERIENCES } from '../../../src/data/product-lines';

const publicKioskExperiences = QUOTE_KIOSK_EXPERIENCES;

/**
 * 휴대폰 견적은 단계가 나뉘어 있다 (2026-12-30 모바일 단계 개편):
 * 0 첫 화면 → 1 행사 기본 → 2 날짜 · 운영 → 3 체험 고르기 → 4 옵션 → 5 견적서 받기.
 * 위 단계 막대(quote-mobile-bar)가 보이면 휴대폰 흐름이다. 옵션은 말풍선이 아니라 4단계 화면에서 고른다.
 */
export async function isMobileFlow(page: Page) {
  return page.getByTestId('quote-mobile-bar').isVisible();
}

/** A restored draft opens on event details, just like a new quote. */
export async function enterExperienceStep(page: Page) {
  const experiences = page.locator('[data-quote-step="2"]');
  if (await experiences.isVisible()) return;
  const conditions = page.locator('[data-quote-step="1"]');
  await expect(conditions).toBeVisible();
  // 휴대폰 첫 화면(행사 종류 타일) — 「직접 하나씩 고르기」로 1단계부터
  const blank = page.getByTestId('quote-mobile-blank');
  if (await blank.isVisible()) {
    await blank.click();
    await expect(blank).toBeHidden();
  }
  if (await conditions.getAttribute('data-quote-page') === '1') await nextPreviewStep(page);
  await nextPreviewStep(page);
  await expect(experiences).toBeVisible();
}

/** 휴대폰: 「지금까지 고른 견적」은 아래 고정 막대의 장바구니 버튼을 눌러야 시트로 올라온다 (2026-12-30). 데스크톱은 그대로 둔다. */
export async function openQuoteSheet(page: Page) {
  const cart = page.getByTestId('quote-cart');
  if (!(await cart.isVisible())) return;
  // 옵션 말풍선이 열려 있으면 첫 탭은 말풍선만 닫는다 — 열릴 때까지 다시 누른다
  await expect(async () => {
    if ((await cart.getAttribute('aria-expanded')) !== 'true') await cart.click();
    await expect(cart).toHaveAttribute('aria-expanded', 'true', { timeout: 1_000 });
  }).toPass({ timeout: 10_000 });
}

/** 시트를 닫는다 — 휴대폰에서 시트 뒤 본문을 다시 누르기 전에. 열려 있지 않으면 그대로 둔다. */
export async function closeQuoteSheet(page: Page) {
  const cart = page.getByTestId('quote-cart');
  if (!(await cart.isVisible()) || (await cart.getAttribute('aria-expanded')) !== 'true') return;
  await page.getByTestId('quote-sheet-close').click();
  await expect(cart).toHaveAttribute('aria-expanded', 'false');
}

/** Close the live-updating editor without changing any selected option. */
export async function closePreviewOptions(page: Page) {
  const popover = page.getByTestId('quote-options-popover');
  if (await popover.isVisible()) {
    await page.getByTestId('quote-options-close').click();
    await expect(popover).toBeHidden();
  }
}

/** 휴대폰: 3단계에서 체험을 담고 4단계(옵션)의 그 체험 탭을 연다 */
async function openMobileOptions(page: Page, service: string) {
  const panel = page.getByTestId(`quote-options-${service}`);
  const options = page.getByTestId('quote-mobile-options');
  const tab = page.getByTestId(`quote-mobile-tab-${service}`);
  if (await options.isVisible() && !(await tab.count())) {
    // 아직 담지 않은 체험 — 체험 고르기로 돌아가 담는다
    await page.getByTestId('quote-prev').click();
    await expect(options).toBeHidden();
  }
  if (!(await options.isVisible())) {
    const add = page.getByTestId(`quote-add-${service}`);
    await expect(add).toBeVisible();
    if (await add.getAttribute('aria-pressed') !== 'true') await add.click();
    await expect(add).toHaveAttribute('aria-pressed', 'true');
    await page.getByTestId('quote-next').click();
    await expect(options).toBeVisible();
  }
  // 접이식 — 열려 있으면 다시 누르지 않는다 (누르면 접힌다)
  if (await tab.getAttribute('aria-expanded') !== 'true') await tab.click();
  await expect(panel).toBeVisible();
  if (service === 'acscent') await fillPerfumeGuests(page, 100);
  return panel;
}

export async function openPreviewOptions(page: Page, service: string) {
  if (await isMobileFlow(page)) return openMobileOptions(page, service);
  const panel = page.getByTestId(`quote-options-${service}`);
  if (await page.getByTestId('quote-options-popover').isVisible() && await panel.isVisible()) {
    if (service === 'acscent') await fillPerfumeGuests(page, 100);
    return panel;
  }
  await closePreviewOptions(page);
  const add = page.getByTestId(`quote-add-${service}`);
  const edit = page.getByTestId(`quote-edit-${service}`);
  // 단계 전환 애니메이션이 끝나 카드가 나타난 뒤에 담았는지(add/edit)를 가린다
  await expect(add.or(edit)).toBeVisible();
  await (await add.isVisible() ? add : edit).click();
  await expect(page.getByTestId('quote-options-popover')).toBeVisible();
  await expect(panel).toBeVisible();
  // 2026-11-23: AI 조향사를 담으면 향수 인원을 직접 적어야 한다 — 테스트는 예전 기본값(100명)을 고른다
  if (service === 'acscent') await fillPerfumeGuests(page, 100);
  return panel;
}

/** 휴대폰 4단계 — 「다음」이 체험 카드를 하나씩 넘기므로 5단계가 나올 때까지 누른다 */
export async function leaveMobileOptions(page: Page) {
  const options = page.getByTestId('quote-mobile-options');
  const cards = await options.locator(':scope > li').count();
  for (let i = 0; i < cards && await options.isVisible(); i += 1) {
    await page.getByTestId('quote-next').click();
    await page.waitForTimeout(150);
  }
  await expect(options).toBeHidden();
}

/** AI 조향사 인원 입력 칸이 떠 있으면 인원을 고른다 (이미 적었으면 아무것도 하지 않는다) */
export async function fillPerfumeGuests(page: Page, guests: number) {
  const prompt = page.getByTestId('perfume-guests-prompt');
  if (!(await prompt.isVisible())) return;
  const chip = prompt.getByTestId(`perfume-guests-${guests}`);
  if (await chip.count()) await chip.click();
  else {
    await prompt.locator('#p-guests').fill(String(guests));
    await prompt.locator('#p-guests').press('Enter');
  }
  await expect(prompt).toHaveCount(0);
}

export async function showOptionPage(page: Page, service: string, id: string) {
  const panel = await openPreviewOptions(page, service);
  if (await isMobileFlow(page)) {
    // 휴대폰: 카드의 한 줄을 누르면 그 주제만 창으로 뜬다 (기본 구성은 카드에 바로 있다)
    if (id === 'basic') return panel;
    await panel.getByTestId(`option-row-${id}`).click();
    const sheet = page.getByTestId(`option-sheet-${id}`);
    await expect(sheet).toHaveAttribute('data-open', '');
    return sheet;
  }
  const tab = panel.getByTestId(`option-tab-${id}`);
  if (await tab.getAttribute('aria-selected') !== 'true') await tab.click();
  await expect(panel.getByTestId(`option-page-${id}`)).toBeVisible();
  return panel;
}

export async function removePreviewService(page: Page, service: string) {
  await closePreviewOptions(page);
  if (await isMobileFlow(page)) {
    // 4단계: 그 체험 탭의 「빼기」 · 3단계: 담긴 버튼을 다시 누른다
    if (await page.getByTestId('quote-mobile-options').isVisible()) {
      const row = page.getByTestId(`quote-mobile-tab-${service}`);
      if (await row.getAttribute('aria-expanded') !== 'true') await row.click();
      await page.getByTestId(`quote-remove-${service}`).click();
    } else await page.getByTestId(`quote-add-${service}`).click();
    return;
  }
  await page.getByTestId(`quote-remove-${service}`).click();
}

/** 다음 단계로 — 휴대폰의 체험 단계에서는 체험 고르기 → 옵션 → 견적서 받기를 한 번에 넘긴다 (데스크톱의 「다음」 한 번과 같게) */
export async function nextPreviewStep(page: Page) {
  await closePreviewOptions(page);
  const mobile = await isMobileFlow(page);
  // 휴대폰 첫 화면(추천 구성)에서는 「직접 하나씩 고르기」로 1단계에 들어간 뒤 넘어간다
  const blank = page.getByTestId('quote-mobile-blank');
  if (mobile && await blank.isVisible()) await blank.click();
  const inExperiences = mobile && await page.locator('[data-quote-step="2"]').isVisible();
  const options = page.getByTestId('quote-mobile-options');
  const onOptions = inExperiences && await options.isVisible();
  await page.getByTestId('quote-next').click();
  if (inExperiences && !onOptions && !(await page.getByTestId('quote-next').isDisabled())) {
    await expect(options).toBeVisible();
    await leaveMobileOptions(page);
  } else if (onOptions && await options.isVisible()) await leaveMobileOptions(page);
}

/** Preview controls are outside the nonmodal balloon. Reopen the same editor
 * after inspecting its details, preserving the selected option topic. */
export async function openPreviewDetails(page: Page) {
  const detail = page.getByTestId('event-preview-detail');
  if (!(await detail.isVisible()) || await detail.getAttribute('aria-pressed') === 'true') return;
  const reopen = await page.getByTestId('quote-options-popover').isVisible();
  const service = await page.getByTestId('event-preview').getAttribute('data-active-service');
  await detail.click();
  await expect(page.getByTestId('event-preview')).toHaveAttribute('data-view', 'detail');
  await expect(page.getByTestId('service-preview')).toBeVisible();
  // The detail view changes the height of the column beside the service cards.
  // Let fonts and layout settle before measuring the card for a new popover.
  await page.evaluate(async () => {
    await document.fonts.ready;
    await new Promise<void>(resolve => requestAnimationFrame(() => requestAnimationFrame(() => resolve())));
  });
  if (reopen && service) await openPreviewOptions(page, service);
}

/** The photo-style gallery stays within one option topic. */
export async function showPhotoGalleryPage(page: Page, target: number) {
  await showOptionPage(page, 'photoBooth', 'photo-styles');
  const gallery = page.getByTestId('photo-booth-templates');
  await expect(gallery).toBeVisible();
  let current = Number(await gallery.getAttribute('data-gallery-page'));
  while (current !== target) {
    await page.getByTestId(target > current ? 'booth-templates-next' : 'booth-templates-previous').click();
    const next = current + (target > current ? 1 : -1);
    await expect(gallery).toHaveAttribute('data-gallery-page', String(next));
    current = next;
  }
  return gallery;
}

/** Browse the public kiosk experiences inside the existing option topic. */
export async function showKioskGalleryPage(page: Page, _number: number, target: number, lang: 'ko' | 'en') {
  // 체험은 한 페이지(kiosk-1)에서 골라 여러 기기에 나눠 담는다
  await showOptionPage(page, 'rental', 'kiosk-1');
  const gallery = page.getByTestId('kiosk-experience-gallery-1');
  await expect(gallery).toBeVisible();
  let current = Number(await gallery.getAttribute('data-gallery-page'));
  while (current !== target) {
    const name = target > current
      ? lang === 'ko' ? '다음 체험 보기' : 'Next experiences'
      : lang === 'ko' ? '이전 체험 보기' : 'Previous experiences';
    await page.getByTestId('kiosk-assignment-1').getByRole('button', { name, exact: true }).click();
    const next = current + (target > current ? 1 : -1);
    await expect(gallery).toHaveAttribute('data-gallery-page', String(next));
    current = next;
  }
  return gallery;
}

/** 한 페이지에서 체험을 고르거나 뺀다 — 여러 대면 고른 체험들로 기기를 고르게 나눈다. slug '' 는 모두 상담 후 결정 */
export async function toggleKioskExperience(page: Page, slug: string, lang: 'ko' | 'en') {
  if (!slug) {
    await showOptionPage(page, 'rental', 'kiosk-1');
    await page.getByTestId('kiosk-experience-reset-1').click();
    await expect(page.getByTestId('kiosk-experience-assignments')).toHaveAttribute('data-assignments', /^,*$/);
    return;
  }
  const index = publicKioskExperiences.findIndex(experience => experience.slug === slug);
  expect(index, `Known kiosk experience: ${slug}`).toBeGreaterThanOrEqual(0);
  await showKioskGalleryPage(page, 1, Math.floor(index / 4) + 1, lang);
  const card = page.getByTestId(`kiosk-experience-1-${slug}`);
  const before = await card.getAttribute('aria-checked');
  await card.click();
  await expect(card).toHaveAttribute('aria-checked', before === 'true' ? 'false' : 'true');
}

/** 고른 체험의 기기 수를 한 대 옮긴다 (+1: 늘리기, -1: 줄이기) */
export async function shiftKioskExperience(page: Page, slug: string, delta: 1 | -1) {
  await showOptionPage(page, 'rental', 'kiosk-1');
  await page.getByTestId(`kiosk-distribution-${delta > 0 ? 'more' : 'less'}-${slug}`).click();
}

/* ── 마지막 단계(가견적서 · 보고서 · 상담 요청) ── */

/** The fake estimate the mocked /api/quote-pdf returns. */
export const FAKE_ESTIMATE = { no: 'E2E-TEST-0001', token: 'e2e-test-only-token' } as const;

/**
 * Never let a test issue a real estimate or write an inquiry to production Firestore:
 * /api/quote-pdf answers with a fake PDF (or {no, token} for ?mode=token), Firestore
 * writes and the inquiry e-mail notification are aborted. Returns what was attempted.
 */
export async function mockQuoteSubmission(page: Page) {
  const estimates: { mode: 'pdf' | 'token'; body: { input?: unknown; lang?: string; recipient?: Record<string, string> } }[] = [];
  const blockedWrites: string[] = [];
  await page.route(url => url.hostname === 'firestore.googleapis.com' && /\/Write\/|:commit$|:batchWrite$/.test(url.pathname), route => {
    blockedWrites.push(route.request().url());
    return route.abort();
  });
  await page.route('**/api/inquiry-notify**', route => {
    blockedWrites.push(route.request().url());
    return route.abort();
  });
  await page.route('**/api/quote-pdf**', route => {
    const request = route.request();
    const mode = new URL(request.url()).searchParams.get('mode') === 'token' ? 'token' : 'pdf';
    estimates.push({ mode, body: request.postDataJSON() });
    if (mode === 'token') return route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(FAKE_ESTIMATE) });
    return route.fulfill({
      status: 200, contentType: 'application/pdf', body: '%PDF-1.4\n% e2e fake estimate\n%%EOF\n',
      headers: { 'X-Estimate-No': FAKE_ESTIMATE.no, 'X-Estimate-Token': FAKE_ESTIMATE.token },
    });
  });
  return { estimates, blockedWrites };
}

/** 「견적서 받기」 — PC 는 폼 안의 버튼, 휴대폰은 아래 막대의 주 버튼(「다음」과 같은 자리) */
export async function estimateSubmit(page: Page) {
  return await page.locator('[data-quote-bottom-bar]').count() ? page.getByTestId('quote-next') : page.getByTestId('quote-estimate-submit');
}

/** 가견적서 입력 칸 (e-mail · consent required; name · company · phone optional). */
export async function openEstimateForm(page: Page) {
  // 2026-12-01: 팝업 없이 마지막 단계 본문에 바로 있다 (11-23~30 은 썸네일 → 팝업)
  const form = page.getByTestId('quote-estimate-form');
  await expect(form).toBeVisible();
  // 휴대폰은 아래 막대의 주 버튼이 보낸다 (2026-12-31)
  await expect(await estimateSubmit(page)).toBeVisible();
  return form;
}

/** 「보고서」 tile → modal with the format choice (한글 파일 · PDF) and the contact fields. */
export async function openReportForm(page: Page) {
  await page.getByTestId('quote-final-report').click();
  const form = page.getByTestId('quote-request-modal').locator('form');
  await expect(form).toBeVisible();
  await expect(form.locator('button[type="submit"][value="report"]')).toBeVisible();
  return form;
}

/** 「상담 요청」 tile → modal with the full request form. */
export async function openRequestForm(page: Page, lang: 'ko' | 'en') {
  await page.getByTestId('quote-final-request').click();
  const modal = page.getByTestId('quote-request-modal');
  await expect(modal).toBeVisible();
  // 2026-11-23: 고르는 단계 없이 입력 칸이 바로 열린다 (전화는 같은 화면 위쪽 한 줄)
  void lang;
  const form = modal.locator('form');
  await expect(form).toBeVisible();
  await expect(form.locator('button[type="submit"][value="request"]')).toBeVisible();
  return { modal, form };
}

/**
 * Full option summaries of the 「지금까지 고른 견적」 sidebar, one string per item.
 * The sidebar shows only the first two parts plus 「외 N개」 / "+N more"; the full list
 * is in the paragraph's title attribute (2026-11-22).
 */
export async function sidebarOptionSummaries(page: Page): Promise<string[]> {
  return page.locator('aside ul > li').evaluateAll(items => items.flatMap(item => {
    const summary = item.querySelectorAll(':scope > div > p')[2];
    return summary ? [summary.getAttribute('title') ?? summary.textContent ?? ''] : [];
  }));
}
