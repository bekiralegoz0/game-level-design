import { describe, expect, it } from 'vitest';
import { CHECKS, buildCheckContext, findingStatus, hasBlocking, runChecks, type Check, type CheckContext } from '../../src/analysis/checks';
import type { LevelRecord } from '../../src/levels/schema';
import { board } from '../helpers';

const NOW = Date.parse('2026-11-24T12:00:00Z');
const BUILD = 'abc1234-2026-11-20';
const T0 = Date.parse('2026-11-22T10:00:00Z');

const level: LevelRecord = {
  ...board(['AB.', '...'], { A: 'red', B: 'blue' }, { timeLimitSec: 30 }),
  levelId: 'L01',
  order: 1,
  variant: 'a',
  version: 1,
  status: 'live',
};
const levelB: LevelRecord = { ...level, variant: 'b' };

type Raw = Record<string, unknown>;

function row(over: Raw = {}): Raw {
  return {
    ts: T0, playerId: 'player-1', sessionId: 'session-1', build: BUILD, isTest: false, experienced: true, event: 'level_end',
    levelId: 'L01', levelVersion: 1, variant: 'a', order: 1, attemptNo: 1, result: 'win', preTouchMs: 500,
    durationMs: 8000, moves: 3, timeLeftMs: 22000, blocksLeft: 0, exitTimesMs: [3000, 7000], lastGateOpenMs: null, ghostPasses: 0, device: 'd',
    receivedAt: new Date(T0 + 5000).toISOString(),
    ...over,
  };
}

/** Temiz bir oturum: session_start, level_start, kazanç. */
function cleanRows(player = 'player-1', session = 'session-1', ts = T0): Raw[] {
  return [
    row({ ts, playerId: player, sessionId: session, event: 'session_start', levelId: '', levelVersion: '', variant: '', order: '', attemptNo: '', result: '', durationMs: '', moves: '', blocksLeft: '', exitTimesMs: [] }),
    row({ ts: ts + 1, playerId: player, sessionId: session, event: 'level_start', result: '', durationMs: '', moves: '', timeLeftMs: '', blocksLeft: '', exitTimesMs: [] }),
    row({ ts: ts + 9000, playerId: player, sessionId: session }),
  ];
}

function ctxOf(raw: Raw[], levels: LevelRecord[] = [level, levelB]): CheckContext {
  return buildCheckContext(raw, levels, NOW);
}

function finding(raw: Raw[], name: string, levels?: LevelRecord[]) {
  const f = runChecks(ctxOf(raw, levels)).find((x) => x.name === name);
  if (!f) throw new Error(`kontrol yok: ${name}`);
  return f;
}

describe('temiz veri', () => {
  it('hiçbir hata ya da uyarı vermez', () => {
    const findings = runChecks(ctxOf([...cleanRows(), ...cleanRows('player-2', 'session-2', T0 + 60_000)]));
    expect(findings.map((f) => f.name)).toEqual(CHECKS.map((c) => c.name));
    expect(hasBlocking(findings)).toBe(false);
    const problems = findings.filter((f) => f.severity !== 'info' && f.count > 0);
    expect(problems).toEqual([]);
    expect(finding(cleanRows(), 'build.mix').note).toContain(BUILD);
  });
});

describe('şema kontrolleri', () => {
  it('schema.required: eksik levelId ve result', () => {
    const f = finding([...cleanRows(), row({ ts: T0 + 20_000, levelId: '', attemptNo: 2, result: '' })], 'schema.required');
    expect(f.count).toBe(1);
    expect(f.examples[0]).toContain('levelId');
    expect(f.examples[0]).toContain('result');
  });

  it('schema.enum: bilinmeyen event, result, varyant ve boole', () => {
    const f = finding([...cleanRows(), row({ ts: T0 + 20_000, event: 'level_won' }), row({ ts: T0 + 21_000, result: 'draw', variant: 'AB', isTest: 'maybe' })], 'schema.enum');
    expect(f.count).toBe(2);
    expect(f.examples[1]).toContain('result=draw');
    expect(f.examples[1]).toContain('variant=AB');
    expect(f.examples[1]).toContain('isTest=maybe');
  });

  it('schema.range: süre sınırı, blok sayısı, win/fail tutarlılığı', () => {
    const rows = [
      ...cleanRows(),
      row({ ts: T0 + 20_000, attemptNo: 2, timeLeftMs: 40_000 }),
      row({ ts: T0 + 21_000, attemptNo: 3, result: 'fail_time', timeLeftMs: 5000, blocksLeft: 7 }),
      row({ ts: T0 + 22_000, attemptNo: 4, result: 'win', blocksLeft: 1, ghostPasses: 9 }),
    ];
    const f = finding(rows, 'schema.range');
    expect(f.count).toBe(3);
    expect(f.examples[0]).toContain('timeLeftMs > süre sınırı');
    expect(f.examples[1]).toContain('fail_time ama timeLeftMs ≠ 0');
    expect(f.examples[1]).toContain('blocksLeft > blok sayısı');
    expect(f.examples[2]).toContain('win ama blocksLeft ≠ 0');
    expect(f.examples[2]).toContain('ghostPasses > moves');
  });

  it('schema.exitTimes: azalan, süreden uzun, eksik çıkış', () => {
    const rows = [
      ...cleanRows(),
      row({ ts: T0 + 20_000, attemptNo: 2, exitTimesMs: [5000, 3000] }),
      row({ ts: T0 + 21_000, attemptNo: 3, exitTimesMs: [3000, 20_000] }),
      row({ ts: T0 + 22_000, attemptNo: 4, exitTimesMs: [3000] }),
    ];
    const f = finding(rows, 'schema.exitTimes');
    expect(f.count).toBe(3);
    expect(f.examples[0]).toContain('azalan');
    expect(f.examples[1]).toContain('süreden uzun');
    expect(f.examples[2]).toContain('win ama 1/2 çıkış');
  });

  it('schema.version: desteklenenden büyük sürüm hata, eksik sürüm not', () => {
    const f = finding([...cleanRows(), row({ ts: T0 + 20_000, attemptNo: 2, schemaVersion: 9 })], 'schema.version');
    expect(f.count).toBe(1);
    expect(f.severity).toBe('error');
    expect(f.note).toContain('v1 sayıldı');
  });
});

describe('hamle kaydı kontrolü', () => {
  const log = [{ t: 1000, b: 'A', k: 'm', f: [0, 0], o: [0, 1] }, { t: 3000, b: 'A', k: 'x', f: [0, 1], o: [0, 1], e: 'ea' }, { t: 7000, b: 'B', k: 'x', f: [1, 0], o: [1, 0], e: 'eb' }];
    const ok = () => [...cleanRows().slice(0, 2), row({ ts: T0 + 9000, moves: 3, schemaVersion: 2, moveLog: JSON.stringify(log), moveLogDropped: 0 })];

  it('tutarlı kayıt temiz; v1 satırlar kontrole girmez', () => {
    expect(finding(ok(), 'movelog.consistency').count).toBe(0);
    expect(finding(cleanRows(), 'movelog.consistency').total).toBe(0);
  });

  it('hamle ve çıkış sayısı uyuşmazlığı, bozuk kayıt, azalan zaman uyarı', () => {
    const rows = [
      ...ok(),
      row({ ts: T0 + 20_000, attemptNo: 2, moves: 5, schemaVersion: 2, moveLog: JSON.stringify(log), moveLogDropped: 0 }),
      row({ ts: T0 + 21_000, attemptNo: 3, moves: 3, schemaVersion: 2, moveLog: '[{"t":1,…#truncated', moveLogDropped: 0 }),
      row({ ts: T0 + 22_000, attemptNo: 4, moves: 3, schemaVersion: 2, moveLog: JSON.stringify([log[1], log[0], log[2]]), moveLogDropped: 0 }),
      row({ ts: T0 + 23_000, attemptNo: 5, moves: 9, schemaVersion: 2, moveLog: JSON.stringify(log), moveLogDropped: 6 }),
    ];
    const f = finding(rows, 'movelog.consistency');
    expect(f.count).toBe(3);
    expect(f.total).toBe(5);
    expect(f.examples[0]).toContain('kayıtta 3 hamle, moves=5');
    expect(f.examples[1]).toContain('bozuk');
    expect(f.examples[2]).toContain('zaman azalıyor');
  });
});

describe('sıra ve eşleşme kontrolleri', () => {
  it('sequence.attemptNo: boşluklu deneme numarası uyarı', () => {
    const f = finding([...cleanRows(), row({ ts: T0 + 20_000, attemptNo: 3, result: 'fail_time', timeLeftMs: 0, blocksLeft: 1, exitTimesMs: [3000] })], 'sequence.attemptNo');
    expect(f.count).toBe(1);
    expect(f.severity).toBe('warn');
    expect(f.examples[0]).toContain('1,3');
  });

  it('orphan.levelEnd: level_start olmayan bitiş; skip hariç', () => {
    const rows = [
      ...cleanRows(),
      row({ ts: T0 + 20_000, playerId: 'player-9', sessionId: 'session-9', attemptNo: 1 }),
      row({ ts: T0 + 21_000, attemptNo: 2, result: 'skip', durationMs: 0, moves: 0, blocksLeft: 2, exitTimesMs: [] }),
    ];
    const f = finding(rows, 'orphan.levelEnd');
    expect(f.count).toBe(1);
    expect(f.examples[0]).toContain('player-9');
  });

  it('orphan.levelStart: bitişsiz başlangıç bilgi', () => {
    const rows = [...cleanRows(), row({ ts: T0 + 20_000, event: 'level_start', attemptNo: 2, result: '', durationMs: '', moves: '', blocksLeft: '', exitTimesMs: [] })];
    const f = finding(rows, 'orphan.levelStart');
    expect(f.count).toBe(1);
    expect(f.severity).toBe('info');
  });

  it('session.noStart: session_start olmayan oturum', () => {
    const f = finding(cleanRows().slice(1), 'session.noStart');
    expect(f.count).toBe(1);
    expect(f.total).toBe(1);
  });

  it('dedupe.rate: yinelenen satırlar sayılır, %5 üstü uyarı', () => {
    const rows = cleanRows();
    const f = finding([...rows, ...rows], 'dedupe.rate');
    expect(f.count).toBe(3);
    expect(f.total).toBe(6);
    expect(f.severity).toBe('warn');
    expect(finding(rows, 'dedupe.rate').severity).toBe('info');
  });
});

describe('level, varyant, saat ve test kontrolleri', () => {
  it('levels.unknown: bilinmeyen sürüm hata', () => {
    const f = finding([...cleanRows(), row({ ts: T0 + 20_000, attemptNo: 2, levelVersion: 5 })], 'levels.unknown');
    expect(f.count).toBe(1);
    expect(f.examples[0]).toContain('L01 a v5');
    expect(hasBlocking(runChecks(ctxOf([...cleanRows(), row({ ts: T0 + 20_000, attemptNo: 2, levelVersion: 5 })])))).toBe(true);
  });

  it('variant.sticky: aynı oyuncu iki varyant hata', () => {
    const f = finding([...cleanRows(), row({ ts: T0 + 20_000, variant: 'b', attemptNo: 2 })], 'variant.sticky');
    expect(f.count).toBe(1);
    expect(f.examples[0]).toContain('a,b');
  });

  it('clock.sanity: gelecek ve build öncesi uyarı, saniye cinsinden ts hata', () => {
    const warn = finding([...cleanRows(), row({ ts: NOW + 60_000, attemptNo: 2 }), row({ ts: T0 - 10 * 24 * 3600_000, attemptNo: 3 })], 'clock.sanity');
    expect(warn.count).toBe(2);
    expect(warn.severity).toBe('warn');
    const err = finding([...cleanRows(), row({ ts: 1_700_000_000, attemptNo: 2 })], 'clock.sanity');
    expect(err.severity).toBe('error');
    expect(err.examples[0]).toContain('milisaniye değil');
  });

  it('received.lag: 1 günden geç gelen satırlar, %95 geçse uyarı', () => {
    const base = cleanRows();
    expect(finding(base, 'received.lag').severity).toBe('info');
    const late = base.map((r) => ({ ...r, receivedAt: new Date(T0 + 3 * 24 * 3600_000).toISOString() }));
    const f = finding(late, 'received.lag');
    expect(f.count).toBe(3);
    expect(f.severity).toBe('warn');
    expect(f.note).toContain('gün');
    expect(finding(base.map((r) => ({ ...r, receivedAt: '' })), 'received.lag').note).toContain('receivedAt yok');
  });

  it('test.leakage: aynı oyuncu hem test hem gerçek', () => {
    const f = finding([...cleanRows(), row({ ts: T0 + 20_000, attemptNo: 2, isTest: true })], 'test.leakage');
    expect(f.count).toBe(1);
  });

  it('test.devBuild: gerçek satır dev derlemesinden', () => {
    const f = finding([...cleanRows(), row({ ts: T0 + 20_000, attemptNo: 2, build: 'dev' })], 'test.devBuild');
    expect(f.count).toBe(1);
    expect(finding([...cleanRows(), row({ ts: T0 + 20_000, attemptNo: 2, build: 'dev', isTest: true })], 'test.devBuild').count).toBe(0);
  });
});

describe('çerçeve', () => {
  it('patlayan kontrol diğerlerini durdurmaz ve hata bulgusu olur', () => {
    const boom: Check = { name: 'boom', title: 'Patlar', severity: 'info', run: () => { throw new Error('kazara'); } };
    const findings = runChecks(ctxOf(cleanRows()), [boom, CHECKS[0]!]);
    expect(findings).toHaveLength(2);
    expect(findings[0]).toMatchObject({ name: 'boom', severity: 'error', count: 1 });
    expect(findings[0]!.note).toContain('kazara');
    expect(findings[1]!.count).toBe(0);
  });

  it('hasBlocking yalnız error sayar; durum etiketleri', () => {
    expect(hasBlocking([{ name: 'x', title: 'x', severity: 'warn', count: 5, total: 5, examples: [] }])).toBe(false);
    expect(findingStatus({ name: 'x', title: 'x', severity: 'error', count: 0, total: 5, examples: [] })).toBe('temiz');
    expect(findingStatus({ name: 'x', title: 'x', severity: 'error', count: 1, total: 5, examples: [] })).toBe('HATA');
    expect(findingStatus({ name: 'x', title: 'x', severity: 'warn', count: 1, total: 5, examples: [] })).toBe('uyarı');
    expect(findingStatus({ name: 'x', title: 'x', severity: 'info', count: 0, total: 5, examples: [] })).toBe('bilgi');
  });

  it('örnekler en fazla 5 tane', () => {
    const rows = [...cleanRows(), ...Array.from({ length: 8 }, (_, i) => row({ ts: T0 + 20_000 + i, attemptNo: 2 + i, levelVersion: 7 }))];
    expect(finding(rows, 'levels.unknown').examples).toHaveLength(5);
  });
});

describe('alt küme', () => {
  it('gerçek alt kümede test satırlarının şema sorunları sayılmaz; sızıntı ve derleme hepsine bakar', () => {
    const rows = [...cleanRows(), row({ ts: 5, playerId: 'tester', sessionId: 'st', isTest: true, attemptNo: 1 }), row({ ts: T0 + 20_000, playerId: 'player-1', isTest: true, attemptNo: 2 })];
    const real = runChecks(buildCheckContext(rows, [level, levelB], NOW, 'real'));
    expect(real.find((f) => f.name === 'clock.sanity')!.count).toBe(0);
    expect(real.find((f) => f.name === 'test.leakage')!.count).toBe(1);
    expect(real.find((f) => f.name === 'build.mix')!.total).toBe(5);
    const all = runChecks(buildCheckContext(rows, [level, levelB], NOW, 'all'));
    expect(all.find((f) => f.name === 'clock.sanity')!.count).toBe(1);
    const test = runChecks(buildCheckContext(rows, [level, levelB], NOW, 'test'));
    expect(test.find((f) => f.name === 'clock.sanity')!.count).toBe(1);
    expect(test.find((f) => f.name === 'schema.required')!.total).toBe(2);
  });
});
