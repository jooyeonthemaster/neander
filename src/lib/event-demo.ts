/**
 * 행사 데모(/event-demo)에서 고른 행사 · 패키지 · 기능을 문의 화면으로 넘긴다.
 * 주소: /contact?demo=expo&pack=std&with=reg,vote,lost
 * 아래 표에 있는 값만 받는다. 주소에 적힌 글을 그대로 문의 칸에 넣지 않는다.
 * 이름은 데모(neander-event-template)의 src/packs.ts · src/kits.ts 와 같게 둔다.
 */
type Text = { ko: string; en: string };

const KITS: Record<string, Text> = {
  festival: { ko: '지역 축제', en: 'City festival' },
  expo: { ko: '박람회 · 전시', en: 'Trade fair' },
  campus: { ko: '대학 행사', en: 'Campus fair' },
  forum: { ko: '컨퍼런스 · 포럼', en: 'Conference' },
  popup: { ko: '브랜드 팝업', en: 'Brand pop-up' },
  music: { ko: '음악 페스티벌', en: 'Music festival' },
  market: { ko: '야시장 · 플리마켓', en: 'Night market' },
  kids: { ko: '어린이날 · 가족 행사', en: 'Children’s day' },
  run: { ko: '마라톤 · 걷기 대회', en: 'Running event' },
  gala: { ko: '송년회 · 시상식', en: 'Company gala' },
};
const PACKS: Record<string, Text> = {
  basic: { ko: '기본', en: 'Basic' },
  std: { ko: '표준', en: 'Standard' },
  full: { ko: '전체', en: 'Full' },
};
const EXTRAS: Record<string, Text> = {
  reg: { ko: '사전 신청 · QR 입장', en: 'Registration and QR entry' },
  line: { ko: '순번표 · 시간 예약', en: 'Queue tickets and timed booking' },
  card: { ko: 'AI 기념카드', en: 'AI souvenir card' },
  coupon: { ko: '가게 쿠폰', en: 'Shop coupons' },
  count: { ko: '구역별 인원 세기', en: 'Zone counts' },
  vote: { ko: '현장 투표 · 무대 화면', en: 'Live vote and stage screen' },
  crew: { ko: '부스 담당자 화면 · 현장 요청', en: 'Booth staff screen and requests' },
  en: { ko: '영어', en: 'English' },
  lost: { ko: '분실물 · 아이 찾기', en: 'Lost items and children' },
  traffic: { ko: '주차 · 셔틀 안내', en: 'Parking and shuttle' },
  photo: { ko: '현장 사진 모으기', en: 'Event photos' },
};

export interface EventDemoPick {
  /** 화면에 한 줄로 보여 줄 말 */
  label: string;
  /** 문의 내용 칸에 미리 넣는 글 */
  message: string;
}

const pick = (table: Record<string, Text>, key: unknown) =>
  typeof key === 'string' && Object.hasOwn(table, key) ? table[key] : undefined;

export function readEventDemo(
  query: { demo?: unknown; pack?: unknown; with?: unknown },
  locale: string,
): EventDemoPick | undefined {
  const kit = pick(KITS, query.demo);
  if (!kit) return undefined;
  const lang = locale === 'en' ? 'en' : 'ko';
  const pack = pick(PACKS, query.pack);
  const extras =
    query.pack === 'std' && typeof query.with === 'string'
      ? [...new Set(query.with.split(','))].filter((id) => Object.hasOwn(EXTRAS, id)).slice(0, 3)
      : [];
  const names = extras.map((id) => EXTRAS[id][lang]).join(', ');
  const url = `https://neander.co.kr/event-demo?${pack ? `pack=${query.pack}&` : ''}kit=${query.demo}${extras.length ? `&with=${extras.join(',')}` : ''}`;

  if (lang === 'en') {
    const set = pack ? `${pack.en} package${names ? ` (${names})` : ''}` : '';
    return {
      label: [kit.en, set].filter(Boolean).join(', '),
      message: `[From the event demo]\nEvent type: ${kit.en}\n${set ? `Package: ${set}\n` : ''}Demo: ${url}\n\nEvent dates: \nVenue: \nExpected visitors: \n`,
    };
  }
  const set = pack ? `${pack.ko} 패키지${names ? ` (${names})` : ''}` : '';
  return {
    label: [kit.ko, set].filter(Boolean).join(', '),
    message: `[행사 데모를 보고 문의]\n행사: ${kit.ko}\n${set ? `구성: ${set}\n` : ''}데모: ${url}\n\n행사 날짜: \n장소: \n예상 인원: \n`,
  };
}
