/* 추천 구성 그림 만들기 (2026-12-30) — 행사별 추천 구성을 기기 모습 그대로 놓아 본 그림
   실행:  npx tsx scripts/setups/make-setups.ts
   결과:  public/images/setups/<구성>.webp (1440×960)
   글(src/data/insights*.ts)에서 setups() 로 쓴 구성을 모두 찾아 그린다. 온라인 견적의 3D 그림(Quote3D.tsx)과 같은 그림체다. */
import http from 'node:http';
import type { AddressInfo } from 'node:net';
import { existsSync, mkdirSync, readFileSync } from 'node:fs';
import { extname, join, resolve } from 'node:path';
import { chromium } from '@playwright/test';
import sharp from 'sharp';
import { INSIGHTS } from '@/data/insights';

const ROOT = resolve(__dirname, '../..');
const OUT = join(ROOT, 'public/images/setups');
const TYPES: Record<string, string> = { '.js': 'text/javascript', '.woff2': 'font/woff2' };
const PAGE = `<!doctype html><link rel="icon" href="data:,"><script type="importmap">{"imports":{"three":"/node_modules/three/build/three.module.js"}}</script><style>@font-face{font-family:Syne;src:url(/public/fonts/Syne-Variable.woff2);font-weight:400 800}</style><script type="module" src="/scripts/setups/scene.js"></script>`;

const server = http.createServer((req, res) => {
  const path = decodeURIComponent(new URL(req.url ?? '/', 'http://x').pathname);
  if (path === '/') return res.writeHead(200, { 'content-type': 'text/html' }).end(PAGE);
  const file = join(ROOT, path);
  if (!/^\/(node_modules\/three|scripts\/setups|public\/fonts)\//.test(path) || !existsSync(file)) return res.writeHead(404).end();
  res.writeHead(200, { 'content-type': TYPES[extname(file)] ?? 'application/octet-stream' }).end(readFileSync(file));
});

async function main() {
  const names = new Set(
    INSIGHTS.flatMap((g) => [...g.ko.blocks, ...g.en.blocks]).flatMap((b) => (b.type === 'setups' ? b.items.map((i) => i.image.src.slice('/images/setups/'.length, -'.webp'.length)) : [])),
  );
  await new Promise<void>((ok) => server.listen(0, '127.0.0.1', ok));
  const browser = await chromium.launch({ executablePath: '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', args: ['--use-angle=metal', '--enable-gpu'] });
  try {
    const page = await browser.newPage();
    page.on('pageerror', (e) => console.error(e.message));
    page.on('console', (m) => m.type() === 'error' && console.error(m.text()));
    await page.goto(`http://127.0.0.1:${(server.address() as AddressInfo).port}/`);
    await page.waitForFunction('window.ready', null, { timeout: 20_000 });
    mkdirSync(OUT, { recursive: true });
    for (const name of names) {
      const url = await page.evaluate<string>(`window.renderSetup(${JSON.stringify(name)}, 1440, 960)`);
      const info = await sharp(Buffer.from(url.split(',')[1], 'base64')).webp({ quality: 90 }).toFile(join(OUT, `${name}.webp`));
      console.log(`${name}.webp ${Math.round(info.size / 1024)}KB`);
    }
  } finally {
    await browser.close();
    server.close();
  }
}
void main();
