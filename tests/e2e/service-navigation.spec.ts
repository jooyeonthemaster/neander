import { test, expect } from '@playwright/test';

test('service filter URLs survive back, forward and reload', async ({ page }) => {
  await page.goto('/services?source=e2e', { waitUntil: 'domcontentloaded' });
  const filters = page.locator('#experiences');
  const kiosk = filters.getByRole('button', { name: 'AI 키오스크', exact: true });
  const booth = filters.getByRole('button', { name: 'AI 포토부스', exact: true });
  await kiosk.click();
  await expect(page).toHaveURL(/device=kiosk/);
  await expect(kiosk).toHaveAttribute('aria-pressed', 'true');
  await booth.click();
  await expect(page).toHaveURL(/device=booth/);
  await page.goBack();
  await expect(page).toHaveURL(/device=kiosk/);
  await expect(kiosk).toHaveAttribute('aria-pressed', 'true');
  expect(new URL(page.url()).searchParams.get('source')).toBe('e2e');
  await page.goBack();
  await expect(filters.getByRole('button', { name: '전체', exact: true })).toHaveAttribute('aria-pressed', 'true');
  await page.goForward();
  await expect(kiosk).toHaveAttribute('aria-pressed', 'true');
  await page.reload();
  await expect(kiosk).toHaveAttribute('aria-pressed', 'true');
});

const serviceNames: Record<string, string> = {
  'ai-personal-color': 'AI 퍼스널 컬러 진단',
  'ai-fortune-robot': 'AI 사주',
};

for (const slug of ['ai-personal-color', 'ai-fortune-robot']) {
  test(`${slug} contact context remains selected across navigation and reload`, async ({ page }) => {
    await page.goto(`/services/${slug}`, { waitUntil: 'domcontentloaded' });
    const links = page.getByRole('link', { name: '견적 요청하기', exact: true });
    await expect(links.first()).toBeAttached();
    for (let index = 0; index < await links.count(); index++) await expect(links.nth(index)).toHaveAttribute('href', new RegExp(`service=${slug}`));
    await page.goto(`/contact?service=${slug}`, { waitUntil: 'domcontentloaded' });
    const service = page.locator('#contact-service');
    await expect(service).toHaveRole('combobox');
    await expect(service).toContainText(serviceNames[slug]);
    await expect(page.locator('#contact-tab-inquiry')).toHaveAttribute('aria-selected', 'true');
    expect(new URL(page.url()).searchParams.get('service')).toBe(slug);
    await expect(page.locator('#contact-panel-inquiry form')).toHaveCSS('opacity', '1');
    const name = page.locator('#contact-panel-inquiry input[name="name"]');
    await name.fill('E2E local test');
    const other = slug === 'ai-personal-color' ? 'ai-fortune-robot' : 'ai-personal-color';
    await service.click();
    await expect(page.getByRole('listbox')).toBeVisible();
    await page.getByRole('option', { name: serviceNames[other], exact: true }).click();
    await expect(page).toHaveURL(new RegExp(`service=${other}`));
    await expect(name).toHaveValue('E2E local test');
    await page.reload();
    await expect(service).toContainText(serviceNames[other]);
    await page.locator('#contact-tab-quote').click();
    await expect(page).toHaveURL(new RegExp(`/quote\\?service=${other}`));
    await expect(page.locator('[data-quote-step="1"]')).toBeVisible();
    // Keep the test read-only: neither contact nor quote forms are submitted.
  });
}

test('contact subject dropdown preserves required validation and selected values', async ({ page, isMobile }) => {
  const writes: string[] = [];
  await page.route('**/firestore.googleapis.com/**', async (route) => {
    writes.push(route.request().url());
    await route.abort();
  });
  await page.goto('/contact', { waitUntil: 'domcontentloaded' });
  const panel = page.locator('#contact-panel-inquiry');
  const subject = panel.getByRole('combobox', { name: '문의 유형', exact: true });
  await expect(subject).toBeVisible();
  await expect(page.locator('select')).toHaveCount(0);
  await subject.click();
  await expect(page.getByRole('listbox')).toBeVisible();
  await expect(page.getByRole('listbox')).toHaveCSS('opacity', '1');
  await expect(panel.locator('form')).toHaveCSS('opacity', '1');
  await page.evaluate(() => document.fonts.ready);
  await page.addStyleTag({ content: 'nextjs-portal { display: none !important; }' });
  await page.screenshot({ path: `output/site-controls/2026-09-27/${isMobile ? 'mobile' : 'desktop'}-contact-dropdown.png` });
  await page.keyboard.press('Escape');
  // 2026-12-12: 문의 유형은 「일반 문의」로 미리 골라져 있다 — 빈 폼을 보내도 유형은 오류가 아니고, 이름 · 이메일 · 내용만 막힌다.
  // The network guard prevents any external inquiry write.
  await expect(subject).toContainText('일반 문의');
  await panel.locator('button[type="submit"]').click();
  await expect(subject).not.toHaveAttribute('aria-invalid', 'true');
  await expect(panel.locator('textarea[name="message"]')).toHaveAttribute('aria-invalid', 'true');
  await subject.click();
  await page.getByRole('option', { name: '제휴 / 협업 문의', exact: true }).click();
  await expect(subject).toContainText('제휴 / 협업 문의');
  await expect(subject).not.toHaveAttribute('aria-invalid', 'true');
  await expect(panel.locator('input[name="name"]')).toHaveAttribute('aria-invalid', 'true');
  await subject.click();
  await page.getByRole('option', { name: '견적 문의', exact: true }).click();
  await expect(panel.getByRole('button', { name: '견적 계산하기', exact: true })).toBeVisible();
  await subject.click();
  await page.keyboard.press('Escape');
  await expect(subject).toBeFocused();
  await expect(page.getByRole('listbox')).toHaveCount(0);
  expect(writes).toEqual([]);
});

test('programs are split into all, photo booth and kiosk only', async ({ page }) => {
  await page.goto('/services', { waitUntil: 'domcontentloaded' });
  const section = page.locator('#experiences');
  const cards = (group: string) => section.locator(`[data-program-group="${group}"] li`);
  await expect(section.locator('button[aria-pressed]')).toHaveCount(3);
  await expect(cards('booth')).toHaveCount(8);
  await expect(cards('kiosk')).toHaveCount(8);
  await expect(cards('special')).toHaveCount(2);
  await section.getByRole('button', { name: 'AI 키오스크 20종 모두 보기', exact: true }).click();
  await expect(page).toHaveURL(/device=kiosk/);
  await expect(cards('kiosk')).toHaveCount(20);
  await expect(cards('booth')).toHaveCount(0);
  await expect(cards('special')).toHaveCount(0);
  await section.getByRole('button', { name: 'AI 포토부스', exact: true }).click();
  await expect(cards('booth')).toHaveCount(15);
  await expect(cards('kiosk')).toHaveCount(0);
});
