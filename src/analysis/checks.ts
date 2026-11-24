// Veri kalite kontrolleri: olay satırlarını şema, sıra, saat, atama ve test sızıntısı açısından tarar.
// Her kontrol adlı, önem dereceli ve örnek verir; biri patlarsa diğerleri çalışmaya devam eder.
import type { LevelRecord } from '../levels/schema';
import { dedupeEvents, normalizeEvent, percentile, median, type AnalysisEvent, type AttemptResult, type EventName } from './metrics';

export type Severity = 'error' | 'warn' | 'info';

export interface Finding {
  name: string;
  title: string;
  /** Sayı sıfırdan büyükse ne anlama geldiği. */
  severity: Severity;
  count: number;
  total: number;
  examples: string[];
  note?: string;
}

export type Subset = 'real' | 'test' | 'all';

export interface CheckContext {
  /** Ham satırlar (Sheet'ten geldiği gibi). */
  raw: Record<string, unknown>[];
  /** Normalize edilmiş, tekilleştirme öncesi satırlar (oyuncu ve olay adı boş olanlar atılmış). */
  all: AnalysisEvent[];
  /** Tekilleştirilmiş olayların tümü; test ve gerçek birlikte (sızıntı, derleme ve yineleme kontrolleri için). */
  everything: AnalysisEvent[];
  /** Analiz edilen alt küme (gerçek ya da `--test` ile test); şema ve sıra kontrolleri bunun üstünde çalışır. */
  events: AnalysisEvent[];
  subset: Subset;
  /** levels.json ile levels/history birleşimi. */
  levels: LevelRecord[];
  /** Şimdiki zaman (ms). Saat kontrolü için. */
  now: number;
}

interface CheckOutput {
  count: number;
  total: number;
  examples?: string[];
  note?: string;
  /** Kontrol kendi önemini sayıya göre değiştirebilir (ör. tekilleştirme oranı %5 üstünde uyarı). */
  severity?: Severity;
}

export interface Check {
  name: string;
  title: string;
  severity: Severity;
  run(ctx: CheckContext): CheckOutput;
}

/** Analizörün anladığı en büyük olay şeması sürümü. Eksik alan v1 sayılır. */
export const SUPPORTED_SCHEMA_VERSION = 2;
export const MAX_EXAMPLES = 5;
const DAY_MS = 24 * 3600 * 1000;
const EVENTS: EventName[] = ['session_start', 'level_start', 'level_end'];
const RESULTS: AttemptResult[] = ['win', 'fail_time', 'skip', 'quit', 'restart'];

/** Ham satırlardan kontrol bağlamı: analiz aracıyla aynı normalizasyon ve tekilleştirme. */
export function buildCheckContext(raw: Record<string, unknown>[], levels: LevelRecord[], now = Date.now(), subset: Subset = 'all'): CheckContext {
  const all = raw.map(normalizeEvent).filter((e) => e.playerId && e.event);
  const everything = dedupeEvents(all);
  const events = subset === 'all' ? everything : everything.filter((e) => e.isTest === (subset === 'test'));
  return { raw, all, everything, events, levels, now, subset };
}

const short = (id: string): string => id.slice(0, 8);

/** Örnek biçimi: `playerId[:8] L07b#3 ts=…`. */
export function example(e: AnalysisEvent): string {
  const level = e.levelId ? ` ${e.levelId}${e.variant ?? ''}${e.attemptNo !== undefined ? `#${e.attemptNo}` : ''}` : '';
  return `${short(e.playerId)}${level} ts=${e.ts}`;
}

function levelFor(ctx: CheckContext, e: AnalysisEvent): LevelRecord | undefined {
  return ctx.levels.find((l) => l.levelId === e.levelId && l.variant === (e.variant ?? 'a') && l.version === e.levelVersion);
}

const isLevelEvent = (e: AnalysisEvent): boolean => e.event === 'level_start' || e.event === 'level_end';

function collect(events: AnalysisEvent[], bad: (e: AnalysisEvent) => string | null): CheckOutput {
  const examples: string[] = [];
  let count = 0;
  for (const e of events) {
    const why = bad(e);
    if (why === null) continue;
    count++;
    if (examples.length < MAX_EXAMPLES) examples.push(`${example(e)} (${why})`);
  }
  return { count, total: events.length, examples };
}

function playerKey(e: AnalysisEvent): string {
  return `${e.playerId}|${e.levelId ?? ''}|${e.variant ?? ''}|${e.levelVersion ?? ''}`;
}

const parseBuildDate = (build: string): number | null => {
  const m = /(\d{4}-\d{2}-\d{2})$/.exec(build);
  if (!m) return null;
  const t = Date.parse(`${m[1]}T00:00:00Z`);
  return Number.isFinite(t) ? t : null;
};

const isBoolish = (v: unknown): boolean => typeof v === 'boolean' || (typeof v === 'string' && ['true', 'false'].includes(v.trim().toLowerCase()));

export const CHECKS: Check[] = [
  {
    name: 'schema.required',
    title: 'Zorunlu alanlar',
    severity: 'error',
    run: (ctx) =>
      collect(ctx.events, (e) => {
        const missing: string[] = [];
        if (!(e.ts > 0)) missing.push('ts');
        if (!e.sessionId) missing.push('sessionId');
        if (!e.build) missing.push('build');
        if (isLevelEvent(e)) {
          if (!e.levelId) missing.push('levelId');
          if (e.levelVersion === undefined) missing.push('levelVersion');
          if (!e.variant) missing.push('variant');
          if (e.order === undefined) missing.push('order');
          if (e.attemptNo === undefined) missing.push('attemptNo');
        }
        if (e.event === 'level_end') {
          if (!e.result) missing.push('result');
          if (e.durationMs === undefined) missing.push('durationMs');
          if (e.moves === undefined) missing.push('moves');
          if (e.blocksLeft === undefined) missing.push('blocksLeft');
        }
        return missing.length ? `eksik: ${missing.join(', ')}` : null;
      }),
  },
  {
    name: 'schema.enum',
    title: 'Sabit değer alanları',
    severity: 'error',
    run: (ctx) => {
      const examples: string[] = [];
      let count = 0;
      ctx.raw.forEach((r, i) => {
        if (ctx.subset !== 'all' && isBoolish(r.isTest) && (String(r.isTest).toLowerCase() === 'true') !== (ctx.subset === 'test')) return;
        const bad: string[] = [];
        const ev = String(r.event ?? '');
        if (!EVENTS.includes(ev as EventName)) bad.push(`event=${ev}`);
        if (ev === 'level_end' && !RESULTS.includes(String(r.result ?? '') as AttemptResult)) bad.push(`result=${String(r.result ?? '')}`);
        if ((ev === 'level_start' || ev === 'level_end') && !/^[a-z]$/.test(String(r.variant ?? ''))) bad.push(`variant=${String(r.variant ?? '')}`);
        if (r.isTest !== undefined && r.isTest !== '' && !isBoolish(r.isTest)) bad.push(`isTest=${String(r.isTest)}`);
        if (r.experienced !== undefined && r.experienced !== '' && r.experienced !== null && !isBoolish(r.experienced)) bad.push(`experienced=${String(r.experienced)}`);
        if (bad.length === 0) return;
        count++;
        if (examples.length < MAX_EXAMPLES) examples.push(`${short(String(r.playerId ?? ''))} satır ${i + 1} (${bad.join(', ')})`);
      });
      return { count, total: ctx.raw.length, examples };
    },
  },
  {
    name: 'schema.range',
    title: 'Sayısal alan aralıkları',
    severity: 'error',
    run: (ctx) =>
      collect(ctx.events.filter((e) => e.event === 'level_end'), (e) => {
        const bad: string[] = [];
        const level = levelFor(ctx, e);
        const limit = level ? level.timeLimitSec * 1000 : null;
        if ((e.attemptNo ?? 1) < 1) bad.push('attemptNo < 1');
        if ((e.moves ?? 0) < 0) bad.push('moves < 0');
        if ((e.timeLeftMs ?? 0) < 0) bad.push('timeLeftMs < 0');
        if ((e.durationMs ?? 0) < 0) bad.push('durationMs < 0');
        if ((e.blocksLeft ?? 0) < 0) bad.push('blocksLeft < 0');
        if (typeof e.preTouchMs === 'number' && e.preTouchMs < 0) bad.push('preTouchMs < 0');
        if ((e.ghostPasses ?? 0) > (e.moves ?? 0)) bad.push('ghostPasses > moves');
        if (typeof e.lastGateOpenMs === 'number' && e.lastGateOpenMs > (e.durationMs ?? 0) + 1000) bad.push('lastGateOpenMs > durationMs');
        if (limit !== null && (e.timeLeftMs ?? 0) > limit) bad.push('timeLeftMs > süre sınırı');
        if (limit !== null && (e.durationMs ?? 0) > limit + 1000) bad.push('durationMs > süre sınırı');
        if (level && (e.blocksLeft ?? 0) > level.blocks.length) bad.push('blocksLeft > blok sayısı');
        if (e.result === 'win' && (e.blocksLeft ?? 0) !== 0) bad.push('win ama blocksLeft ≠ 0');
        if (e.result === 'fail_time' && (e.timeLeftMs ?? 0) !== 0) bad.push('fail_time ama timeLeftMs ≠ 0');
        return bad.length ? bad.join(', ') : null;
      }),
  },
  {
    name: 'schema.exitTimes',
    title: 'Çıkış zamanları',
    severity: 'error',
    run: (ctx) =>
      collect(ctx.events.filter((e) => e.event === 'level_end'), (e) => {
        const t = e.exitTimesMs ?? [];
        const bad: string[] = [];
        for (let i = 1; i < t.length; i++) if (t[i]! < t[i - 1]!) bad.push('azalan');
        if (t.some((v) => v > (e.durationMs ?? 0) + 1000)) bad.push('süreden uzun');
        const level = levelFor(ctx, e);
        if (level && t.length > level.blocks.length) bad.push('blok sayısından çok');
        if (level && e.result === 'win' && t.length !== level.blocks.length) bad.push(`win ama ${t.length}/${level.blocks.length} çıkış`);
        return bad.length ? [...new Set(bad)].join(', ') : null;
      }),
  },
  {
    name: 'schema.version',
    title: 'Olay şeması sürümü',
    severity: 'error',
    run: (ctx) => {
      const out = collect(ctx.events, (e) => (e.schemaVersion !== undefined && e.schemaVersion > SUPPORTED_SCHEMA_VERSION ? `schemaVersion=${e.schemaVersion} > ${SUPPORTED_SCHEMA_VERSION}` : null));
      const legacy = ctx.events.filter((e) => e.schemaVersion === undefined).length;
      return { ...out, note: legacy > 0 ? `${legacy} satırda sürüm yok, v1 sayıldı.` : undefined };
    },
  },
  {
    name: 'movelog.consistency',
    title: 'Hamle kaydı tutarlı',
    severity: 'warn',
    run: (ctx) =>
      collect(ctx.events.filter((e) => e.event === 'level_end' && e.moveLog !== undefined), (e) => {
        const log = e.moveLog;
        if (!log) return 'kayıt bozuk ya da kırpılmış';
        const bad: string[] = [];
        for (let i = 1; i < log.length; i++) if (log[i]!.t < log[i - 1]!.t) bad.push('zaman azalıyor');
        if ((e.moveLogDropped ?? 0) === 0) {
          const moves = log.filter((m) => m.k === 'move' || m.k === 'exit').length;
          const exits = log.filter((m) => m.k === 'exit').length;
          if (e.moves !== undefined && moves !== e.moves) bad.push(`kayıtta ${moves} hamle, moves=${e.moves}`);
          if (exits !== (e.exitTimesMs?.length ?? 0)) bad.push(`kayıtta ${exits} çıkış, exitTimesMs ${e.exitTimesMs?.length ?? 0}`);
        }
        return bad.length ? [...new Set(bad)].join(', ') : null;
      }),
  },
  {
    name: 'sequence.attemptNo',
    title: 'Deneme numaraları ardışık',
    severity: 'warn',
    run: (ctx) => {
      const groups = new Map<string, AnalysisEvent[]>();
      for (const e of ctx.events) {
        if (e.event !== 'level_end' || e.attemptNo === undefined) continue;
        const k = `${e.playerId}|${e.levelId ?? ''}|${e.variant ?? ''}`;
        groups.set(k, [...(groups.get(k) ?? []), e]);
      }
      const examples: string[] = [];
      let count = 0;
      for (const list of groups.values()) {
        const nos = list.map((e) => e.attemptNo!).sort((a, b) => a - b);
        const expected = nos.map((_, i) => i + 1);
        if (nos.every((n, i) => n === expected[i])) continue;
        count++;
        if (examples.length < MAX_EXAMPLES) examples.push(`${example(list[0]!)} (sıra: ${nos.join(',')})`);
      }
      return { count, total: groups.size, examples };
    },
  },
  {
    name: 'orphan.levelEnd',
    title: 'Başlangıcı olmayan bitiş',
    severity: 'warn',
    run: (ctx) => {
      const starts = new Set(ctx.events.filter((e) => e.event === 'level_start').map((e) => `${playerKey(e)}|${e.attemptNo ?? ''}`));
      return collect(
        ctx.events.filter((e) => e.event === 'level_end' && e.result !== 'skip'),
        (e) => (starts.has(`${playerKey(e)}|${e.attemptNo ?? ''}`) ? null : 'level_start yok'),
      );
    },
  },
  {
    name: 'orphan.levelStart',
    title: 'Bitişi olmayan başlangıç',
    severity: 'info',
    run: (ctx) => {
      const ends = new Set(ctx.events.filter((e) => e.event === 'level_end').map((e) => `${playerKey(e)}|${e.attemptNo ?? ''}`));
      return {
        ...collect(ctx.events.filter((e) => e.event === 'level_start'), (e) => (ends.has(`${playerKey(e)}|${e.attemptNo ?? ''}`) ? null : 'level_end yok')),
        note: 'Sekmeyi kapatan oyuncular; çok ise beacon gönderimi incelenmeli.',
      };
    },
  },
  {
    name: 'session.noStart',
    title: 'session_start olmayan oturum',
    severity: 'info',
    run: (ctx) => {
      const started = new Set(ctx.events.filter((e) => e.event === 'session_start').map((e) => e.sessionId));
      const sessions = new Map<string, AnalysisEvent>();
      for (const e of ctx.events) if (isLevelEvent(e) && !sessions.has(e.sessionId)) sessions.set(e.sessionId, e);
      const missing = [...sessions.entries()].filter(([id]) => !started.has(id));
      return { count: missing.length, total: sessions.size, examples: missing.slice(0, MAX_EXAMPLES).map(([, e]) => example(e)) };
    },
  },
  {
    name: 'dedupe.rate',
    title: 'Yinelenen satır oranı',
    severity: 'info',
    run: (ctx) => {
      const dup = ctx.all.length - ctx.everything.length;
      const rate = ctx.all.length > 0 ? dup / ctx.all.length : 0;
      return { count: dup, total: ctx.all.length, severity: rate > 0.05 ? 'warn' : 'info', note: `%${(rate * 100).toFixed(1)}; %5 üstü yeniden gönderim sorunu demektir.` };
    },
  },
  {
    name: 'levels.unknown',
    title: 'levels.json ve history\'de olmayan level',
    severity: 'error',
    run: (ctx) =>
      collect(ctx.events.filter(isLevelEvent), (e) => (levelFor(ctx, e) ? null : `${e.levelId ?? '?'} ${e.variant ?? '?'} v${e.levelVersion ?? '?'} bilinmiyor`)),
  },
  {
    name: 'variant.sticky',
    title: 'Oyuncu başına tek varyant',
    severity: 'error',
    run: (ctx) => {
      const seen = new Map<string, Set<string>>();
      const first = new Map<string, AnalysisEvent>();
      for (const e of ctx.events) {
        if (!isLevelEvent(e) || !e.levelId || !e.variant) continue;
        const k = `${e.playerId}|${e.levelId}`;
        seen.set(k, (seen.get(k) ?? new Set()).add(e.variant));
        if (!first.has(k)) first.set(k, e);
      }
      const bad = [...seen.entries()].filter(([, v]) => v.size > 1);
      return { count: bad.length, total: seen.size, examples: bad.slice(0, MAX_EXAMPLES).map(([k, v]) => `${example(first.get(k)!)} (varyantlar: ${[...v].sort().join(',')})`) };
    },
  },
  {
    name: 'clock.sanity',
    title: 'Zaman damgaları makul',
    severity: 'warn',
    run: (ctx) => {
      let hard = false;
      const out = collect(ctx.events, (e) => {
        if (e.ts < 1e12) {
          hard = true;
          return 'ts milisaniye değil';
        }
        if (e.ts > ctx.now + 1000) return 'gelecekte';
        const built = parseBuildDate(e.build);
        if (built !== null && e.ts < built - DAY_MS) return 'build tarihinden eski';
        return null;
      });
      return { ...out, severity: hard ? 'error' : 'warn' };
    },
  },
  {
    name: 'received.lag',
    title: 'Gönderim gecikmesi',
    severity: 'info',
    run: (ctx) => {
      const lags = ctx.events.filter((e) => e.receivedAt !== undefined && e.ts >= 1e12).map((e) => e.receivedAt! - e.ts);
      if (lags.length === 0) return { count: 0, total: 0, note: 'receivedAt yok.' };
      const p95 = percentile(lags, 95) ?? 0;
      const med = median(lags) ?? 0;
      const late = lags.filter((l) => l > DAY_MS).length;
      const fmt = (ms: number): string => (ms >= DAY_MS ? `${(ms / DAY_MS).toFixed(1)} gün` : ms >= 3600_000 ? `${(ms / 3600_000).toFixed(1)} saat` : `${Math.round(ms / 1000)} s`);
      return { count: late, total: lags.length, severity: p95 > DAY_MS ? 'warn' : 'info', note: `medyan ${fmt(med)}, %95 ${fmt(p95)}; 1 günden geç gelen satır sayısı.` };
    },
  },
  {
    name: 'test.leakage',
    title: 'Hem test hem gerçek oyuncu',
    severity: 'error',
    run: (ctx) => {
      const flags = new Map<string, Set<boolean>>();
      const first = new Map<string, AnalysisEvent>();
      for (const e of ctx.everything) {
        flags.set(e.playerId, (flags.get(e.playerId) ?? new Set()).add(e.isTest));
        if (!first.has(e.playerId)) first.set(e.playerId, e);
      }
      const bad = [...flags.entries()].filter(([, v]) => v.size > 1);
      return { count: bad.length, total: flags.size, examples: bad.slice(0, MAX_EXAMPLES).map(([k]) => example(first.get(k)!)) };
    },
  },
  {
    name: 'test.devBuild',
    title: 'Geliştirme derlemesinden gerçek satır',
    severity: 'warn',
    run: (ctx) => collect(ctx.everything.filter((e) => !e.isTest), (e) => (e.build === 'dev' ? 'build=dev' : null)),
  },
  {
    name: 'build.mix',
    title: 'Derleme dağılımı',
    severity: 'info',
    run: (ctx) => {
      const builds = new Map<string, { n: number; first: number; last: number }>();
      for (const e of ctx.everything) {
        const b = builds.get(e.build) ?? { n: 0, first: e.ts, last: e.ts };
        b.n++;
        b.first = Math.min(b.first, e.ts);
        b.last = Math.max(b.last, e.ts);
        builds.set(e.build, b);
      }
      const day = (ms: number): string => new Date(ms).toISOString().slice(0, 10);
      const note = [...builds.entries()]
        .sort((a, b) => b[1].last - a[1].last)
        .map(([k, v]) => `${k || '(boş)'}: ${v.n} satır, ${day(v.first)} – ${day(v.last)}`)
        .join('; ');
      return { count: builds.size, total: ctx.everything.length, note: note || undefined };
    },
  },
];

/** Tüm kontrolleri sırayla çalıştırır; patlayan kontrol hata bulgusu olarak yazılır, diğerleri sürer. */
export function runChecks(ctx: CheckContext, checks: Check[] = CHECKS): Finding[] {
  return checks.map((c) => {
    try {
      const out = c.run(ctx);
      return { name: c.name, title: c.title, severity: out.severity ?? c.severity, count: out.count, total: out.total, examples: out.examples ?? [], note: out.note };
    } catch (err) {
      return { name: c.name, title: c.title, severity: 'error', count: 1, total: 1, examples: [], note: `Kontrol çalışmadı: ${err instanceof Error ? err.message : String(err)}` };
    }
  });
}

/** Yalnız `error` önemli ve sayısı sıfırdan büyük bulgu engeller. */
export function hasBlocking(findings: Finding[]): boolean {
  return findings.some((f) => f.severity === 'error' && f.count > 0);
}

/** Bulgunun durumu: temiz, bilgi, uyarı ya da hata. */
export function findingStatus(f: Finding): 'temiz' | 'bilgi' | 'uyarı' | 'HATA' {
  if (f.severity === 'info') return 'bilgi';
  if (f.count === 0) return 'temiz';
  return f.severity === 'error' ? 'HATA' : 'uyarı';
}
