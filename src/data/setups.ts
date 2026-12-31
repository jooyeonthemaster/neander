/* ─────────────────────────────────────────────────────────
   행사별 추천 구성 카드 (2026-12-30) — 온라인 견적 3D 그림체의 배치 그림 + 기기 · 인력 수 + 예시 금액
   그림은 구성에서 정해진다: 포토부스 2대 + 키오스크 1대 + 인력 1명 → /images/setups/booth2-kiosk1-staff1.webp
   새 구성을 쓰면 `npx tsx scripts/setups/make-setups.ts` 로 그림을 만든다 (빠진 그림은 tests/unit/setups.test.ts 가 잡는다).
   금액은 부르는 글에서 견적 카탈로그로 계산해 넘긴다.
   ───────────────────────────────────────────────────────── */

import type { Lang } from '@/lib/quote/catalog';
import type { InsightBlock } from './insights';

export type SetupKind = 'booth' | 'kiosk' | 'perfume' | 'staff';
/** [종류, 수, 이름] — 이름을 비우면 기본 이름 */
export type SetupPart = [kind: SetupKind, count: number, name?: string];

const NAME: Record<SetupKind, Record<Lang, string>> = {
  booth: { ko: 'AI 포토부스', en: 'AI photo booth' },
  kiosk: { ko: 'AI 키오스크', en: 'AI kiosk' },
  perfume: { ko: 'AI 향수 만들기', en: 'AI perfume making' },
  staff: { ko: '운영 인력', en: 'On-site staff' },
};
const countText = (kind: SetupKind, n: number, lang: Lang) => {
  if (kind === 'perfume') return lang === 'ko' ? `조향 ${n}팀(${n * 2}명)` : `${n} team (${n * 2} people)`;
  return lang === 'ko' ? `${n}${kind === 'staff' ? '명' : '대'}` : `${n}`;
};

export interface SetupInput {
  title: string;
  parts: SetupPart[];
  text?: string;
  /** 금액 하나, 또는 [기간, 금액] 여러 개 */
  price: string | [string, string][];
  /** 금액 옆 조건. 비우면 「VAT 별도 · 서울 1일」 */
  note?: string;
}

export const setupKey = (parts: SetupPart[]) => parts.map(([kind, n]) => `${kind}${n}`).join('-');

export function setups(lang: Lang, items: SetupInput[], compact = false): InsightBlock {
  return {
    type: 'setups',
    compact: compact || items.length > 3,
    items: items.map(({ title, parts, text, price, note }) => {
      const list = parts.map(([kind, n, name]) => ({ name: name ?? NAME[kind][lang], count: countText(kind, n, lang) }));
      const listed = list.map((p) => `${p.name} ${p.count}`).join(', ');
      return {
        title,
        image: { src: `/images/setups/${setupKey(parts)}.webp`, alt: lang === 'ko' ? `${title} 구성 그림 — ${listed}` : `${title} — setup illustration: ${listed}` },
        parts: list,
        text,
        prices: typeof price === 'string' ? [{ value: price }] : price.map(([label, value]) => ({ label, value })),
        note: note ?? (lang === 'ko' ? 'VAT 별도 · 서울 1일' : 'excl. VAT · Seoul, 1 day'),
      };
    }),
  };
}

/** 그림이 배치 예시임을 알리는 한 줄 */
export const SETUP_NOTE = {
  ko: '그림은 배치 예시입니다. 실제 배치와 동선은 상담 때 함께 정합니다.',
  en: 'Illustrations are layout examples; we plan the actual layout with you.',
} as const;
