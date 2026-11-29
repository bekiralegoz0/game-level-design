import { describe, expect, it } from 'vitest';
import { canonicalKey, generate, mutate, selectDiverse } from '../../src/generate/search';
import type { Evaluation } from '../../src/generate/evaluate';
import { buildCandidate } from '../../src/generate/place';
import { parseSpec } from '../../src/generate/spec';
import type { LevelRecord } from '../../src/levels/schema';
import { FEATURE_NAMES } from '../../src/difficulty/features';
import { mulberry32 } from '../../src/sim/rng';

// 5x6 = 30 hücre; parça başına en çok 6 hücre olduğundan 6–9 blok sığar.
const spec = parseSpec({ name: 't', section: 'normal', levelId: 'L07', order: 7, width: 5, height: 6, blocks: [8, 11], colors: [2, 3], candidates: 12, keep: 2, rounds: 1 }).spec!;
const fakeEval = async (levels: LevelRecord[]): Promise<Evaluation[]> =>
  levels.map((level, i) => ({ level, entry: null, stage: i % 3 === 0 ? 'bands' : 'kept', reasons: i % 3 === 0 ? ['yer değiştirme 4, bant [0, 2]'] : [], fitness: i % 3 === 0 ? null : i, unverified: false }));

describe('search', () => {
  it('canonicalKey kimlikten ve aynı sınıf takasından bağımsız', () => {
    const l = buildCandidate(mulberry32(1), spec)!;
    const renamed = { ...l, blocks: l.blocks.map((b) => ({ ...b, id: 'x' + b.id })) };
    expect(canonicalKey(renamed)).toBe(canonicalKey(l));
    const recolored = { ...l, blocks: l.blocks.map((b, i) => (i === 0 ? { ...b, color: b.color === 'red' ? ('blue' as const) : ('red' as const) } : b)) };
    expect(canonicalKey(recolored)).not.toBe(canonicalKey(l));
    // Süre ölçümden türetilir; aynı tahta farklı süreyle aynı anahtar.
    expect(canonicalKey({ ...l, timeLimitSec: l.timeLimitSec + 30 })).toBe(canonicalKey(l));
  });
  it('mutasyonlar geçerli level üretir ya da null', () => {
    const l = buildCandidate(mulberry32(2), spec)!;
    let changed = 0;
    for (const kind of ['recolor', 'exitShift', 'iceCount', 'ghostMove', 'split', 'merge'] as const) {
      const m = mutate(mulberry32(3), l, spec, kind);
      if (m) {
        changed++;
        expect(canonicalKey(m)).not.toBe(canonicalKey(l));
      }
    }
    expect(changed).toBeGreaterThan(0);
  });
  it('ghostCounter mutasyonu sayaç ekler, değiştirir ya da kaldırır; canonicalKey sayacı ayırır', () => {
    const cg = parseSpec({ name: 't', section: 'hard', levelId: 'L08', order: 8, width: 5, height: 6, blocks: [8, 11], colors: [2, 3], obstacles: { ghost: [1, 1], counterGhost: [0, 1] } }).spec!;
    let l = null;
    for (let s = 1; s <= 20 && !l; s++) l = buildCandidate(mulberry32(s), cg);
    expect(l).not.toBeNull();
    let changed = 0;
    for (let s = 1; s <= 10; s++) {
      const m = mutate(mulberry32(s), l!, cg, 'ghostCounter');
      if (m) {
        changed++;
        expect(canonicalKey(m)).not.toBe(canonicalKey(l!));
        expect(m.blocks.filter((b) => b.ghostCounter !== undefined).length).toBeLessThanOrEqual(1);
      }
    }
    expect(changed).toBeGreaterThan(0);
  });

  it('generate determinist, huni toplamları tutar, keep kadar döner', async () => {
    const a = await generate(spec, { evaluate: fakeEval, now: () => 0 });
    const b = await generate(spec, { evaluate: fakeEval, now: () => 0 });
    expect(a.kept.map((e) => canonicalKey(e.level))).toEqual(b.kept.map((e) => canonicalKey(e.level)));
    expect(a.kept.length).toBe(2);
    expect(a.funnel['schema']!.in).toBe(a.candidates);
    expect(a.funnel['diversity']!.in - a.funnel['diversity']!.out).toBe(2);
    expect(a.unique).toBeLessThanOrEqual(a.candidates);
    // Eleme nedenleri virgülden önceki kısımla sayılır.
    expect(a.rejections['bands']!['yer değiştirme']).toBe(a.funnel['bands']!.out);
  });
  it('hiç aday bantta kalmasa da yakın ıskalayanlar (bands, sim ya da locks) mutasyona ebeveyn olur', async () => {
    const nearMiss = async (levels: LevelRecord[]): Promise<Evaluation[]> =>
      levels.map((level, i) => ({ level, entry: null, stage: (i % 2 === 0 ? 'locks' : 'bands') as 'locks' | 'bands', reasons: ['kilit payı 0, bant [0.05, 0.3]'], fitness: 1 + (i % 5), unverified: false }));
    const r = await generate({ ...spec, rounds: 1 }, { evaluate: nearMiss, now: () => 0 });
    expect(r.kept.length).toBe(0);
    // Tur 1 koştu: huniye tur 0'dan fazla aday girdi.
    expect(r.funnel['schema']!.in).toBeGreaterThan(spec.candidates);
  });
  it('iceCount mutasyonu köprü hayaletinin çıkışına dokunmaz', () => {
    const g = parseSpec({ name: 't', section: 'hard', levelId: 'L11', order: 11, width: 6, height: 7, walls: 'bridge', blocks: [9, 12], colors: [4, 5], obstacles: { ghost: [1, 1], counterGhost: [1, 1], ice: [1, 3] } }).spec!;
    let l = null;
    for (let s = 1; s <= 20 && !l; s++) l = buildCandidate(mulberry32(s), g);
    expect(l).not.toBeNull();
    const ghost = l!.blocks.find((b) => b.ghost)!;
    const bridgeExit = l!.exits.find((e) => e.color === ghost.color && e.side === 'bottom')!;
    for (let s = 1; s <= 30; s++) {
      const m = mutate(mulberry32(s), l!, g, 'iceCount');
      if (!m) continue;
      const e = m.exits.find((x) => x.id === bridgeExit.id)!;
      expect(e.iceCount).toBe(bridgeExit.iceCount);
      // Köprü Ice Door'u banda sayılır: toplam Ice Door üst sınırı aşmaz.
      expect(m.exits.filter((x) => (x.iceCount ?? 0) > 0).length).toBeLessThanOrEqual(g.obstacles.ice[1]);
    }
  });
  it('şema ret nedenleri huni özetine yazılır', async () => {
    const tight = parseSpec({ name: 't', section: 'hard', levelId: 'L13', order: 13, width: 5, height: 6, walls: 'bridge', blocks: [8, 9], colors: [4, 5], obstacles: { ghost: [1, 1], shutter: [1, 1] }, candidates: 30, keep: 2, rounds: 0 }).spec!;
    const r = await generate(tight, { evaluate: fakeEval, now: () => 0 });
    if (r.funnel['schema']!.out > 0) expect(Object.keys(r.rejections['schema'] ?? {}).length).toBeGreaterThan(0);
  });
  it('selectDiverse en iyi fitness ile başlar', () => {
    const l = buildCandidate(mulberry32(1), spec)!;
    const mk = (f: number, v: number): Evaluation => ({ level: l, entry: { features: Object.fromEntries(FEATURE_NAMES.map((k) => [k, v])) } as never, stage: 'kept', reasons: [], fitness: f, unverified: false });
    const sel = selectDiverse([mk(2, 0.5), mk(0, 0.1), mk(1, 0.9)], 2);
    expect(sel[0]!.fitness).toBe(0);
    expect(sel[1]!.fitness).toBe(1);
  });
});

describe('flipToggle mutasyonu', () => {
  it('kapılı rengi başka renkle takas eder: kapılı renk sayısı aynı kalır, anahtar değişir', () => {
    const g = parseSpec({ name: 't', section: 'hard', levelId: 'L13', order: 13, width: 6, height: 7, walls: 'bridge', blocks: [9, 12], colors: [4, 5], obstacles: { ghost: [1, 1], flip: [1, 1] } }).spec!;
    let l = null;
    for (let s = 1; s <= 20 && !l; s++) l = buildCandidate(mulberry32(s), g);
    expect(l).not.toBeNull();
    let changed = 0;
    for (let s = 1; s <= 30; s++) {
      const m = mutate(mulberry32(s), l!, g, 'flipToggle');
      if (!m) continue;
      changed++;
      expect(canonicalKey(m)).not.toBe(canonicalKey(l!));
      const colors = [...new Set(m.exits.filter((e) => e.flip).map((e) => e.color))];
      expect(colors).toHaveLength(1);
      expect(m.exits.filter((e) => e.color === colors[0]).every((e) => e.flip && !e.iceCount)).toBe(true);
    }
    expect(changed).toBeGreaterThan(0);
  });
});

