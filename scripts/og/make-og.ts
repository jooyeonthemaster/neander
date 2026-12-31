/* ─────────────────────────────────────────────────────────
   공유 미리보기(카카오톡 · 메신저 · SNS) 이미지 만들기 — 2026-12-30
   체험 상세 · 상품 · 견적 · 기획사 페이지가 모두 같은 기본 사진(og-default.jpg)을 쓰고 있었다.
   링크를 받은 사람이 누르기 전에 「무엇을 · 얼마부터」를 알 수 있게
   실제 운영 사진 + 체험 이름 + 시작가를 1200×630 JPG로 굽는다. (카카오는 webp 미리보기를 보장하지 않아 JPG)

   실행:  npx tsx scripts/og/make-og.ts
   결과:  public/og/<key>.jpg  +  src/data/og-images.json (페이지 → 이미지 경로)
   가격(catalog.ts)이나 대표 사진을 바꾸면 다시 돌린다. 크롬(/Applications/Google Chrome.app)과 macOS sips 를 쓴다.
   ───────────────────────────────────────────────────────── */

import { execFileSync } from 'node:child_process';
import { mkdirSync, readFileSync, writeFileSync, rmSync, existsSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { tmpdir } from 'node:os';
import { experiences } from '@/data/experiences';
import { getExperienceImage } from '@/data/experience-images';
import { serviceForExperience, startingPrice } from '@/lib/quote/engine';
import { formatPrice } from '@/lib/quote/format';
import { coreService } from '@/data/site';
import { SERVICE_TEXT } from '@/lib/quote/catalog';

const ROOT = resolve(__dirname, '../..');
const CHROME = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const ko = JSON.parse(readFileSync(join(ROOT, 'messages/ko.json'), 'utf8'));
const tKo = (key: string): string => {
  const value = key.split('.').reduce<unknown>((o, k) => (o && typeof o === 'object' ? (o as Record<string, unknown>)[k] : undefined), ko.services);
  return typeof value === 'string' ? value : key;
};

interface Card { key: string; photo: string; position?: string; eyebrow: string; title: string; line: string; }

const from = (price: number) => (price ? `${formatPrice(price, 'ko')}부터 · VAT 별도` : '상담 후 견적');

/* 포토부스 · 키오스크 기본가에는 운영 인력이 들어 있지 않다(catalog.ts 「운영 인력 별도」). 조향은 조향사가 포함된 값이다 */
const terms = (service: string | null | undefined) => ` · 전국 출장${service === 'acscent' ? ' · 조향사 포함' : service ? ' · 운영 인력 별도' : ''}`;

const cards: Card[] = [];
for (const exp of experiences) {
  const image = getExperienceImage(exp.slug);
  if (!image) continue;
  const service = serviceForExperience(exp.slug, exp.pillar);
  cards.push({
    key: `services-${exp.slug}`,
    photo: image.src,
    eyebrow: image.kind === 'case' ? `운영 사례 · ${image.eventKo}` : 'NEANDER AI 체험',
    title: tKo(exp.nameKey),
    line: `${service ? from(startingPrice(service)) : '상담 후 견적'}${terms(service)}`,
  });
}
for (const [key, kind] of [['services-ai-kiosk', 'rental'], ['services-ai-photo-booth', 'photoBooth']] as const) {
  const s = coreService(kind);
  cards.push({ key, photo: s.image, eyebrow: s.caption.ko.startsWith('운영 사례') ? s.caption.ko : `운영 사례 · ${s.caption.ko}`, title: SERVICE_TEXT[kind].name.ko, line: `${from(startingPrice(kind))}${terms(kind)}` });
}
cards.push({ key: 'quote', photo: '/images/portfolio/archive/eunpyeong-ai-festival-2026-07.webp', eyebrow: '온라인 견적', title: '행사 체험 견적, 바로 확인', line: 'AI 조향 · AI 포토부스 · AI 키오스크 — 연락처 없이 금액 보기' });
cards.push({ key: 'partners', photo: '/images/portfolio/archive/pyeongtaek-ai-festa-2026-01.webp', eyebrow: '행사 기획사 · 대행사', title: '기획사와 함께 운영하는 AI 체험', line: '고객사에 바로 넘기는 견적서 · 제안 자료 · 현장 운영' });
cards.push({ key: 'services', photo: '/images/portfolio/archive/eunpyeong-ai-festival-2026-02.webp', eyebrow: 'NEANDER 체험 서비스', title: '행사·팝업 AI 체험 부스', line: 'AI 조향 · AI 포토부스 · AI 키오스크 — 전국 출장 운영' });

const font = (name: string) => `url('file://${join(ROOT, 'public/fonts', name)}')`;
const html = (c: Card) => `<!DOCTYPE html><html><head><meta charset="utf-8"><style>
@font-face{font-family:P;src:${font('PretendardVariable.woff2')} format('woff2');font-weight:100 900}
*{margin:0;box-sizing:border-box}
body{width:1200px;height:630px;overflow:hidden;background:#0b0c10;font-family:P,sans-serif;color:#fff}
.ph{position:absolute;inset:0;background:url('file://${join(ROOT, 'public', c.photo)}') center ${c.position ?? 'center'}/cover}
.sh{position:absolute;inset:0;background:linear-gradient(90deg,rgba(11,12,16,.92) 0%,rgba(11,12,16,.7) 48%,rgba(11,12,16,.1) 100%),linear-gradient(0deg,rgba(11,12,16,.6),transparent 45%)}
.in{position:absolute;left:64px;right:64px;bottom:60px}
.ey{font-size:24px;font-weight:600;color:#9fb0ff;letter-spacing:-.01em}
.ti{margin-top:14px;font-size:68px;font-weight:800;line-height:1.12;letter-spacing:-.035em;max-width:820px;word-break:keep-all}
.li{margin-top:22px;font-size:28px;font-weight:600;color:rgba(255,255,255,.86);letter-spacing:-.02em;word-break:keep-all;max-width:900px}
.br{position:absolute;left:64px;top:52px;font-size:24px;font-weight:800;letter-spacing:.18em}
.url{position:absolute;right:64px;top:54px;font-size:22px;font-weight:600;color:rgba(255,255,255,.7)}
</style></head><body><div class="ph"></div><div class="sh"></div>
<div class="br">NEANDER</div><div class="url">neander.co.kr</div>
<div class="in"><div class="ey">${c.eyebrow}</div><div class="ti">${c.title}</div><div class="li">${c.line}</div></div></body></html>`;

const out = join(ROOT, 'public/og');
mkdirSync(out, { recursive: true });
const tmp = join(tmpdir(), `neander-og-${process.pid}`);
mkdirSync(tmp, { recursive: true });
const manifest: Record<string, string> = {};
for (const c of cards) {
  if (!existsSync(join(ROOT, 'public', c.photo))) { console.warn('사진 없음, 건너뜀:', c.key, c.photo); continue; }
  const page = join(tmp, `${c.key}.html`);
  const png = join(tmp, `${c.key}.png`);
  writeFileSync(page, html(c));
  execFileSync(CHROME, ['--headless=new', '--disable-gpu', '--hide-scrollbars', '--allow-file-access-from-files', '--force-device-scale-factor=1',
    '--window-size=1200,630', '--virtual-time-budget=3000', `--screenshot=${png}`, `file://${page}`], { stdio: 'ignore' });
  execFileSync('sips', ['-s', 'format', 'jpeg', '-s', 'formatOptions', '82', png, '--out', join(out, `${c.key}.jpg`)], { stdio: 'ignore' });
  manifest[c.key] = `/og/${c.key}.jpg`;
}
rmSync(tmp, { recursive: true, force: true });
writeFileSync(join(ROOT, 'src/data/og-images.json'), `${JSON.stringify(manifest, null, 2)}\n`);
console.log(`공유 이미지 ${Object.keys(manifest).length}장 → public/og/`);
