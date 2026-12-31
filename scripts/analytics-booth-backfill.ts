/* ─────────────────────────────────────────────────────────
   유입 기록 소급 — 부스 QR(/booth/…) 방문의 채널을 booth 로 바꾼다 (2026-12-31)
   사용:  npx tsx scripts/analytics-booth-backfill.ts --dry      바꿀 문서 수만 본다
          npx tsx scripts/analytics-booth-backfill.ts --apply    백업을 쓰고 실제로 바꾼다
          (선택) --from 2026-12-29  한국 시간 기준 시작 날짜
   대상:  analytics_events · quote_actions 의 channel · source
          inquiries.attribution 의 channel · source · first_channel · first_source (첫 유입은 문의에만 저장된다)
   그 뒤: 저장된 일별 요약(analytics_daily) 가운데 바뀐 날짜를 원본으로 다시 계산한다. 없던 요약은 만들지 않는다
   권한:  firebase CLI 에 로그인된 nadr110619@gmail.com 토큰 (규칙을 우회하는 관리자 쓰기)
          FIRESTORE_EMULATOR_HOST 가 있으면 에뮬레이터에 쓴다
   여러 번 돌려도 결과가 같다. 이미 booth 인 문서는 건너뛴다. 되돌릴 때는 백업 파일의 before 값을 쓴다.
   ───────────────────────────────────────────────────────── */
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { DAILY_COLLECTION, EVENTS_COLLECTION, type AnalyticsEvent } from '../src/lib/analytics/aggregate';
import { QUOTE_ACTIONS_COLLECTION } from '../src/lib/analytics/quote-behavior';
import { boothSourceOf, isBoothPath } from '../src/lib/analytics/sources';
import { dayEnd, dayKeyOf, dayStart } from '../src/lib/analytics/period';

const EMULATOR = process.env.FIRESTORE_EMULATOR_HOST;
const PROJECT = EMULATOR ? process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID ?? 'demo-neander' : 'neander-4968a';
const ACCOUNT = 'nadr110619@gmail.com';
const DOCS = `projects/${PROJECT}/databases/(default)/documents`;
const API = `${EMULATOR ? `http://${EMULATOR}` : 'https://firestore.googleapis.com'}/v1/${DOCS}`;
const PAGE = 1000;
const BATCH = 200;

type Json = Record<string, unknown>;
interface Value { [kind: string]: unknown }
interface RawDoc { name: string; fields: Record<string, Value> }
interface Doc { name: string; id: string; data: Json; raw: RawDoc }
interface Change { doc: Doc; before: Json; after: Json; day: string }

function decode(v: Value | undefined): unknown {
  if (!v) return null;
  if ('mapValue' in v) {
    const fields = (v.mapValue as { fields?: Record<string, Value> }).fields ?? {};
    return Object.fromEntries(Object.entries(fields).map(([k, x]) => [k, decode(x)]));
  }
  if ('integerValue' in v) return Number(v.integerValue);
  return v.stringValue ?? v.booleanValue ?? v.doubleValue ?? v.timestampValue ?? null;
}

async function accessToken(): Promise<string> {
  if (EMULATOR) return 'owner';
  const root = path.join(os.homedir(), '.npm/_npx');
  const api = fs.readdirSync(root).map((d) => path.join(root, d, 'node_modules/firebase-tools/lib/api.js')).find((p) => fs.existsSync(p));
  if (!api) throw new Error('firebase-tools 를 찾지 못했습니다. `npx firebase-tools login` 을 한 번 실행해 주세요.');
  const code = fs.readFileSync(api, 'utf8');
  const id = code.match(/FIREBASE_CLIENT_ID",\s*"([^"]+)"/)?.[1];
  const secret = code.match(/FIREBASE_CLIENT_SECRET",\s*"([^"]+)"/)?.[1];
  const conf = JSON.parse(fs.readFileSync(path.join(os.homedir(), '.config/configstore/firebase-tools.json'), 'utf8'));
  const account = [conf, ...(conf.additionalAccounts ?? [])].find((a) => a.user?.email === ACCOUNT);
  if (!id || !secret || !account) throw new Error(`${ACCOUNT} 로그인 정보를 찾지 못했습니다.`);
  const res = await fetch('https://oauth2.googleapis.com/token', {
    method: 'POST',
    body: new URLSearchParams({ client_id: id, client_secret: secret, refresh_token: account.tokens.refresh_token, grant_type: 'refresh_token' }),
  });
  const token = await res.json();
  if (!token.access_token) throw new Error(`토큰 발급 실패: ${token.error}`);
  return token.access_token;
}

async function call(token: string, method: 'runQuery' | 'commit', body: Json) {
  const res = await fetch(`${API}:${method}`, {
    method: 'POST',
    headers: { authorization: `Bearer ${token}`, 'content-type': 'application/json' },
    body: JSON.stringify(body),
  });
  if (!res.ok) throw new Error(`${method} 실패 ${res.status}: ${(await res.text()).slice(0, 300)}`);
  return res.json();
}

/** field 가 from 이상(to 미만)인 문서를 모두 읽는다 */
async function readAll(token: string, collectionId: string, field: string, from: Value, to?: Value): Promise<Doc[]> {
  const docs: Doc[] = [];
  let cursor: Value[] | null = null;
  const filter = (op: string, value: Value) => ({ fieldFilter: { field: { fieldPath: field }, op, value } });
  for (;;) {
    const rows = (await call(token, 'runQuery', {
      structuredQuery: {
        from: [{ collectionId }],
        where: to
          ? { compositeFilter: { op: 'AND', filters: [filter('GREATER_THAN_OR_EQUAL', from), filter('LESS_THAN', to)] } }
          : filter('GREATER_THAN_OR_EQUAL', from),
        orderBy: [{ field: { fieldPath: field }, direction: 'ASCENDING' }, { field: { fieldPath: '__name__' }, direction: 'ASCENDING' }],
        limit: PAGE,
        ...(cursor ? { startAt: { values: cursor, before: false } } : {}),
      },
    })) as { document?: RawDoc }[];
    const page = rows.flatMap((r) => (r.document ? [r.document] : []));
    for (const raw of page) {
      docs.push({ name: raw.name, id: raw.name.split('/').pop()!, raw, data: Object.fromEntries(Object.entries(raw.fields ?? {}).map(([k, v]) => [k, decode(v)])) });
    }
    if (page.length < PAGE) return docs;
    const last = page[page.length - 1];
    cursor = [last.fields[field], { referenceValue: last.name }];
  }
}

const str = (v: unknown) => (typeof v === 'string' ? v : null);

/** 부스 방문인 세션(sid) → 소스. 첫 페이지가 부스면 그것을, 아니면 처음 본 부스 페이지를 따른다 */
function boothSessions(events: Doc[]) {
  const sources = new Map<string, string>();
  const byLanding = new Set<string>();
  for (const { data } of events) {
    const source = boothSourceOf(str(data.landing));
    if (source && str(data.sid)) { sources.set(data.sid as string, source); byLanding.add(data.sid as string); }
  }
  for (const { data } of events) {
    const source = boothSourceOf(str(data.path));
    if (source && str(data.sid) && !sources.has(data.sid as string)) sources.set(data.sid as string, source);
  }
  return { sources, byLanding };
}

function plan(events: Doc[], quotes: Doc[], inquiries: Doc[]) {
  const { sources, byLanding } = boothSessions(events);
  const change = (doc: Doc, source: string, day: string): Change[] =>
    doc.data.channel === 'booth' && doc.data.source === source
      ? []
      : [{ doc, before: { channel: doc.data.channel, source: doc.data.source }, after: { channel: 'booth', source }, day }];
  const tracked = (list: Doc[]) =>
    list.flatMap((doc) => {
      const source = sources.get(String(doc.data.sid)) ?? boothSourceOf(str(doc.data.landing));
      return source ? change(doc, source, dayKeyOf(new Date(String(doc.data.ts)))) : [];
    });
  const inquiryChanges = inquiries.flatMap((doc): Change[] => {
    const a = doc.data.attribution as Json | null;
    if (!a) return [];
    const current = sources.get(String(a.sid)) ?? boothSourceOf(str(a.landing));
    const first = boothSourceOf(str(a.first_landing));
    const after: Json = {
      ...(current ? { 'attribution.channel': 'booth', 'attribution.source': current } : {}),
      ...(first ? { 'attribution.first_channel': 'booth', 'attribution.first_source': first } : {}),
    };
    const valueOf = (key: string) => a[key.split('.')[1]];
    if (Object.entries(after).every(([k, v]) => valueOf(k) === v)) return [];
    return [{ doc, before: Object.fromEntries(Object.keys(after).map((k) => [k, valueOf(k)])), after, day: dayKeyOf(new Date(String(doc.data.created_at))) }];
  });
  return { events: tracked(events), quotes: tracked(quotes), inquiries: inquiryChanges, sources, byLanding };
}

function printChanges(title: string, changes: Change[]) {
  console.log(`\n[${title}] 바꿀 문서 ${changes.length}개`);
  const counts = new Map<string, number>();
  for (const { day, before } of changes) {
    const from = Object.entries(before).filter(([k]) => k.endsWith('channel')).map(([k, v]) => `${k.includes('first') ? '첫 유입 ' : ''}${v}`).join(', ');
    const key = `${day}  ${from}`;
    counts.set(key, (counts.get(key) ?? 0) + 1);
  }
  for (const [key, n] of [...counts].sort()) console.log(`  ${key} ${n} → booth`);
}

/** 날짜별 부스 세션 수 · 지금 채널 · 부스 밖 페이지로 간 세션 수 (내부 방문은 따로) */
function printSessions(events: Doc[], sources: Map<string, string>, byLanding: Set<string>) {
  const sessions = new Map<string, Doc[]>();
  for (const doc of events) {
    const sid = String(doc.data.sid);
    if (sources.has(sid)) sessions.set(sid, [...(sessions.get(sid) ?? []), doc]);
  }
  const days = new Map<string, { n: number; internal: number; crossed: number; channels: Record<string, number> }>();
  for (const list of sessions.values()) {
    const day = dayKeyOf(new Date(String(list[0].data.ts)));
    const row = days.get(day) ?? { n: 0, internal: 0, crossed: 0, channels: {} };
    row.n += 1;
    if (list.some((d) => d.data.internal === true)) row.internal += 1;
    if (list.some((d) => d.data.type === 'pageview' && !isBoothPath(str(d.data.path)))) row.crossed += 1;
    const channel = `${list[0].data.channel}/${list[0].data.source}`;
    row.channels[channel] = (row.channels[channel] ?? 0) + 1;
    days.set(day, row);
  }
  console.log('\n[부스 QR 세션] 날짜별 (한국 시간)');
  for (const [day, r] of [...days].sort()) {
    console.log(`  ${day}  ${r.n}회 · 지금 채널 ${Object.entries(r.channels).map(([k, n]) => `${k} ${n}`).join(', ')} · 부스 밖으로 ${r.crossed}회 · 내부 ${r.internal}회`);
  }
  const other = [...sources.keys()].filter((sid) => !byLanding.has(sid)).length;
  if (other) console.log(`  ※ 다른 페이지로 들어와 나중에 부스 페이지를 본 세션 ${other}개도 들어 있다 (실시간 분류는 이런 세션의 원래 채널을 유지한다)`);
}

function writeBackup(groups: Record<string, Change[]>) {
  const dir = path.join(process.cwd(), 'scripts/backups');
  fs.mkdirSync(dir, { recursive: true });
  const day = dayKeyOf(new Date());
  // 같은 날 다시 돌려도 앞서 저장한 원래 값을 덮어쓰지 않는다
  let file = path.join(dir, `analytics-booth-backup-${day}.json`);
  for (let i = 2; fs.existsSync(file); i += 1) file = path.join(dir, `analytics-booth-backup-${day}-${i}.json`);
  const body = Object.fromEntries(Object.entries(groups).map(([k, list]) => [k, list.map(({ doc, before, after }) => ({ id: doc.id, before, after }))]));
  fs.writeFileSync(file, JSON.stringify({ project: PROJECT, saved_at: new Date().toISOString(), ...body }, null, 1), { flag: 'wx' });
  return file;
}

function toFields(after: Json) {
  const fields: Record<string, Value> = {};
  for (const [key, value] of Object.entries(after)) {
    const [head, sub] = key.split('.');
    if (!sub) fields[head] = { stringValue: value };
    else {
      const map = (fields[head] ??= { mapValue: { fields: {} } }) as { mapValue: { fields: Record<string, Value> } };
      map.mapValue.fields[sub] = { stringValue: value };
    }
  }
  return fields;
}

async function apply(token: string, changes: Change[]) {
  for (let i = 0; i < changes.length; i += BATCH) {
    await call(token, 'commit', {
      writes: changes.slice(i, i + BATCH).map(({ doc, after }) => ({
        // updateMask 에 적은 필드만 바뀐다. 그 사이 들어온 체류시간(dur · scroll) 갱신은 그대로 남는다
        update: { name: doc.name, fields: toFields(after) },
        updateMask: { fieldPaths: Object.keys(after) },
        currentDocument: { exists: true },
      })),
    });
  }
}

/** 부스 방문이 있는 날짜의 저장된 일별 요약을 원본으로 다시 계산한다 */
async function recomputeDaily(token: string, days: string[]) {
  // admin.ts 는 불러올 때 Firebase 앱을 만든다 (여기서는 순수 함수만 쓴다)
  process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID ??= PROJECT;
  const { compactDay, dailyDocOf, eventFromData, summarizeDay } = await import('../src/lib/analytics/admin');
  if (!days.length) return;
  const saved = await readAll(token, DAILY_COLLECTION, 'date', { stringValue: days[0] });
  const targets = saved.filter((d) => days.includes(String(d.data.date)));
  for (const doc of targets) {
    const day = String(doc.data.date);
    const rows = await readAll(token, EVENTS_COLLECTION, 'ts', { timestampValue: dayStart(day).toISOString() }, { timestampValue: dayEnd(day).toISOString() });
    const events: AnalyticsEvent[] = rows.map((r) => eventFromData(r.id, r.data, new Date(String(r.data.ts))));
    const next = dailyDocOf(day, compactDay(summarizeDay(events)), events.length, Date.now());
    const encode = (v: unknown): Value => (typeof v === 'boolean' ? { booleanValue: v } : typeof v === 'number' ? { integerValue: String(v) } : { stringValue: v });
    await call(token, 'commit', { writes: [{ update: { name: doc.name, fields: Object.fromEntries(Object.entries(next).map(([k, v]) => [k, encode(v)])) }, currentDocument: { exists: true } }] });
  }
  console.log(`\n[일별 요약] 다시 계산 ${targets.length}일${targets.length ? ` (${targets.map((d) => d.data.date).join(', ')})` : ' — 저장된 요약이 아직 없어 관리자 화면이 처음 열릴 때 계산한다'}`);
}

async function main() {
  const args = process.argv.slice(2);
  const applying = args.includes('--apply');
  if (applying === args.includes('--dry')) throw new Error('--dry 또는 --apply 가운데 하나를 붙여 주세요.');
  const from = args.includes('--from') ? args[args.indexOf('--from') + 1] : '2026-12-29';
  if (!/^\d{4}-\d{2}-\d{2}$/.test(from ?? '')) throw new Error('--from 은 2026-12-29 형식으로 적어 주세요.');

  const token = await accessToken();
  const start = dayStart(from).toISOString();
  const load = async () => {
    const events = await readAll(token, EVENTS_COLLECTION, 'ts', { timestampValue: start });
    const quotes = await readAll(token, QUOTE_ACTIONS_COLLECTION, 'ts', { timestampValue: start });
    const inquiries = await readAll(token, 'inquiries', 'created_at', { stringValue: start });
    return { events, plan: plan(events, quotes, inquiries) };
  };

  const { events, plan: p } = await load();
  console.log(`${PROJECT} · ${from} 00:00 KST 부터 · 읽은 유입 기록 ${events.length}개 · ${applying ? '실제 반영' : '미리 보기(바꾸지 않음)'}`);
  printSessions(events, p.sources, p.byLanding);
  printChanges(EVENTS_COLLECTION, p.events);
  printChanges(QUOTE_ACTIONS_COLLECTION, p.quotes);
  printChanges('inquiries.attribution', p.inquiries);
  if (!applying) return;

  const changes = [...p.events, ...p.quotes, ...p.inquiries];
  if (changes.length) {
    console.log(`\n백업: ${writeBackup({ [EVENTS_COLLECTION]: p.events, [QUOTE_ACTIONS_COLLECTION]: p.quotes, inquiries: p.inquiries })}`);
    await apply(token, changes);
  } else console.log('\n바꿀 문서가 없다.');

  const boothDays = [...new Set(events.filter((d) => p.sources.has(String(d.data.sid))).map((d) => dayKeyOf(new Date(String(d.data.ts)))))].sort();
  await recomputeDaily(token, boothDays);

  const after = await load();
  console.log('\n── 반영 뒤 ──');
  printSessions(after.events, after.plan.sources, after.plan.byLanding);
  const left = after.plan.events.length + after.plan.quotes.length + after.plan.inquiries.length;
  console.log(`\n남은 문서 ${left}개`);
  if (left) process.exitCode = 1;
}

main().then(() => process.exit(), (error) => { console.error(error.message); process.exit(1); });
