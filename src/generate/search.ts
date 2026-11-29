// Arama: tohumlu aday üretimi → kanonik tekilleştirme → ölçüm → en iyi adaylar üstünde mutasyon turları → çeşitlilik seçimi.
// Huni sayımları her ölçümde aşamaya göre birikir; aynı tahta iki kez ölçülmez.
import type { BlockDef, Cell, Color, ExitDef } from '../core/types';
import { FEATURE_NAMES } from '../difficulty/features';
import { validateLevel, type LevelRecord } from '../levels/schema';
import { type Rng, mulberry32, pick, randInt } from '../sim/rng';
import { FUNNEL_STAGES, type Evaluation, type Stage } from './evaluate';
import { buildCandidate } from './place';
import { SHAPES } from './tiling';
import type { ResolvedSpec } from './spec';

const key = (c: Cell): string => `${c.x},${c.y}`;

function shapeSig(cells: Cell[]): string {
  const mx = Math.min(...cells.map((c) => c.x));
  const my = Math.min(...cells.map((c) => c.y));
  return cells.map((c) => `${c.x - mx},${c.y - my}`).sort().join(';');
}

/** Blok kimliklerini ve aynı sınıf (şekil+renk+ghost) blokların takasını yok sayan anahtar. */
export function canonicalKey(level: LevelRecord): string {
  const cells: string[] = [];
  for (const b of level.blocks) {
    const sig = `${b.color}/${shapeSig(b.cells)}/${b.ghost ? `g${b.ghostCounter ?? ''}` : ''}`;
    for (const c of b.cells) cells.push(`${key(c)}=${sig}`);
  }
  const walls = level.walls.map(key).sort().join(' ');
  const exits = level.exits.map((e) => `${e.side}${e.x},${e.y}+${e.length}${e.color}${e.iceCount ?? ''}${e.flip ? '~' : ''}`).sort().join(' ');
  const shutters = (level.shutters ?? []).map((s) => `${s.x},${s.y},${s.w},${s.h}:${s.count}`).sort().join(' ');
  // Süre ölçümden türetilen bir değerdir, anahtara girmez.
  return `${level.width}x${level.height}|${walls}|${cells.sort().join(' ')}|${exits}|${shutters}`;
}

export type MutationKind = 'recolor' | 'exitShift' | 'iceCount' | 'flipToggle' | 'ghostMove' | 'ghostCounter' | 'split' | 'merge';
export const MUTATION_KINDS: readonly MutationKind[] = ['recolor', 'exitShift', 'iceCount', 'flipToggle', 'ghostMove', 'ghostCounter', 'split', 'merge'];

/** Blok şekilleri sabit: birleşim paletten bir şekil olmalı (place.ts ile aynı kural). */
const PALETTE = new Set(SHAPES.map((sh) => shapeSig(sh.slice())));
const LETTER: Record<Color, string> = { red: 'r', blue: 'b', green: 'g', yellow: 'y', purple: 'p' };

function connected(cells: Cell[]): boolean {
  if (cells.length === 0) return false;
  const all = new Set(cells.map(key));
  const seen = new Set<string>([key(cells[0]!)]);
  const queue = [cells[0]!];
  while (queue.length > 0) {
    const c = queue.shift()!;
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]] as const) {
      const n = { x: c.x + dx, y: c.y + dy };
      if (all.has(key(n)) && !seen.has(key(n))) {
        seen.add(key(n));
        queue.push(n);
      }
    }
  }
  return seen.size === cells.length;
}

function adjacent(a: Cell[], b: Cell[]): boolean {
  const set = new Set(a.map(key));
  return b.some((c) => set.has(key({ x: c.x + 1, y: c.y })) || set.has(key({ x: c.x - 1, y: c.y })) || set.has(key({ x: c.x, y: c.y + 1 })) || set.has(key({ x: c.x, y: c.y - 1 })));
}

function nextId(blocks: BlockDef[], color: Color): string {
  let n = 1;
  while (blocks.some((b) => b.id === `${LETTER[color]}${n}`)) n++;
  return `${LETTER[color]}${n}`;
}

const clone = (level: LevelRecord): LevelRecord => ({ ...level, walls: level.walls.slice(), blocks: level.blocks.map((b) => ({ ...b, cells: b.cells.slice() })), exits: level.exits.map((e) => ({ ...e })), shutters: (level.shutters ?? []).map((s) => ({ ...s })) });

function applyMutation(rng: Rng, level: LevelRecord, spec: ResolvedSpec, kind: MutationKind): LevelRecord | null {
  const l = clone(level);
  const n = l.blocks.length;
  switch (kind) {
    case 'recolor': {
      const i = randInt(rng, n);
      const others = l.blocks.map((_, j) => j).filter((j) => l.blocks[j]!.color !== l.blocks[i]!.color);
      if (others.length === 0) return null;
      const j = pick(rng, others);
      const ci = l.blocks[i]!.color;
      l.blocks[i]!.color = l.blocks[j]!.color;
      l.blocks[j]!.color = ci;
      return l;
    }
    case 'exitShift': {
      const e = pick(rng, l.exits);
      const horizontal = e.side === 'top' || e.side === 'bottom';
      const d = rng() < 0.5 ? -1 : 1;
      const moved: ExitDef = { ...e, x: horizontal ? e.x + d : e.x, y: horizontal ? e.y : e.y + d };
      const span = horizontal ? l.width : l.height;
      const start = horizontal ? moved.x : moved.y;
      if (start < 0 || start + moved.length > span) return null;
      const wallSet = new Set(l.walls.map(key));
      for (let i = 0; i < moved.length; i++) {
        const c = horizontal ? { x: moved.x + i, y: moved.y } : { x: moved.x, y: moved.y + i };
        if (wallSet.has(key(c))) return null;
        if (l.exits.some((o) => o.id !== e.id && o.side === e.side && (horizontal ? o.y === c.y && c.x >= o.x && c.x < o.x + o.length : o.x === c.x && c.y >= o.y && c.y < o.y + o.length))) return null;
      }
      l.exits = l.exits.map((o) => (o.id === e.id ? moved : o));
      return l;
    }
    case 'iceCount': {
      // Hayaletin kendi çıkışına (çıkış hücresinde ghost duran) dokunulmaz: köprü değişmezi (hayalet en sona kadar sıkışık) korunur.
      const ghostCells = new Set(l.blocks.filter((b) => b.ghost).flatMap((b) => b.cells.map(key)));
      const isGhostExit = (e: ExitDef): boolean => ghostCells.has(key({ x: e.x, y: e.y }));
      const ghostIced = l.exits.filter((e) => (e.iceCount ?? 0) > 0 && isGhostExit(e)).length;
      const iced = l.exits.filter((e) => (e.iceCount ?? 0) > 0 && !isGhostExit(e));
      // Hayalet çıkışındaki Ice Door banda sayılır.
      const lo = Math.max(0, spec.obstacles.ice[0] - ghostIced);
      const hi = Math.max(0, spec.obstacles.ice[1] - ghostIced);
      if (iced.length > 0 && (rng() < 0.7 || iced.length >= hi)) {
        const e = pick(rng, iced);
        const d = rng() < 0.5 ? -1 : 1;
        const v = (e.iceCount ?? 1) + d;
        if (v < 1) {
          if (iced.length - 1 < lo) return null;
          delete e.iceCount;
        } else if (v > n - 1) return null;
        else e.iceCount = v;
        return l;
      }
      const plain = l.exits.filter((e) => !(e.iceCount && e.iceCount > 0) && !isGhostExit(e) && !e.flip);
      if (plain.length === 0 || iced.length >= hi) return null;
      pick(rng, plain).iceCount = 1 + randInt(rng, Math.max(1, n - 1));
      return l;
    }
    case 'flipToggle': {
      // Flip Door rengini değiştir: bir rengin bütün kapılarını kaldır ve başka bir rengin (hayalet değil, Ice Door'suz,
      // çıkış sayısı bant içinde) bütün çıkışlarını kapı yap. place.ts ile aynı kural: kapı rengin tek çıkış türüdür.
      const ghostCells = new Set(l.blocks.filter((b) => b.ghost).flatMap((b) => b.cells.map(key)));
      const isGhostExit = (e: ExitDef): boolean => ghostCells.has(key({ x: e.x, y: e.y }));
      // Bant kapılı renk sayısıdır; burada bir kapılı renk başka bir renkle takas edilir (sayı değişmez).
      if (spec.obstacles.flip[1] === 0) return null;
      const flipColors = [...new Set(l.exits.filter((e) => e.flip).map((e) => e.color))];
      if (flipColors.length === 0) return null;
      const candidates = [...new Set(l.exits.map((e) => e.color))].filter((c) => {
        const ex = l.exits.filter((e) => e.color === c);
        return !flipColors.includes(c) && ex.every((e) => e.iceCount === undefined && !isGhostExit(e));
      });
      if (candidates.length === 0) return null;
      const next = pick(rng, candidates);
      const drop = pick(rng, flipColors);
      for (const e of l.exits) {
        if (e.color === drop) delete e.flip;
        if (e.color === next) e.flip = true;
      }
      return l;
    }
    case 'ghostMove': {
      const ghosts = l.blocks.filter((b) => b.ghost);
      const plain = l.blocks.filter((b) => !b.ghost);
      if (plain.length === 0) return null;
      if (ghosts.length === 0) {
        if (spec.obstacles.ghost[1] === 0) return null;
        pick(rng, plain).ghost = true;
        return l;
      }
      const g = pick(rng, ghosts);
      const counter = g.ghostCounter;
      delete g.ghost;
      delete g.ghostCounter;
      const target = pick(rng, plain);
      target.ghost = true;
      if (counter !== undefined) target.ghostCounter = counter;
      return l;
    }
    case 'ghostCounter': {
      // Sayaç ±1, sayaç ekle ya da kaldır; brief'teki counterGhost aralığı içinde.
      const ghosts = l.blocks.filter((b) => b.ghost);
      if (ghosts.length === 0) return null;
      const [lo, hi] = spec.obstacles.counterGhost;
      const withCounter = ghosts.filter((b) => b.ghostCounter !== undefined);
      const roll = rng();
      if (withCounter.length > 0 && roll < 0.6) {
        const g = pick(rng, withCounter);
        const v = g.ghostCounter! + (rng() < 0.5 ? -1 : 1);
        if (v < 1 || v > n - 2) return null;
        g.ghostCounter = v;
        return l;
      }
      if (withCounter.length > lo && (roll < 0.8 || withCounter.length >= hi)) {
        delete pick(rng, withCounter).ghostCounter;
        return l;
      }
      const plainGhosts = ghosts.filter((b) => b.ghostCounter === undefined);
      if (plainGhosts.length === 0 || withCounter.length >= hi) return null;
      pick(rng, plainGhosts).ghostCounter = 1 + randInt(rng, Math.max(1, n - 2));
      return l;
    }
    case 'split': {
      if (n >= spec.blocks[1]) return null;
      const big = l.blocks.filter((b) => b.cells.length >= 2);
      if (big.length === 0) return null;
      const b = pick(rng, big);
      const cells = b.cells.slice().sort((p, q) => (rng() < 0.5 ? p.y - q.y || p.x - q.x : p.x - q.x || p.y - q.y));
      for (let k = 1; k < cells.length; k++) {
        const a = cells.slice(0, k);
        const c = cells.slice(k);
        if (connected(a) && connected(c)) {
          b.cells = a;
          l.blocks.push({ id: nextId(l.blocks, b.color), color: b.color, cells: c });
          return l;
        }
      }
      return null;
    }
    case 'merge': {
      if (n <= spec.blocks[0]) return null;
      const order = l.blocks.map((_, i) => i).sort(() => rng() - 0.5);
      for (const i of order) {
        const a = l.blocks[i]!;
        const partners = l.blocks.filter((o) => o !== a && o.color === a.color && !o.ghost === !a.ghost && o.ghostCounter === a.ghostCounter && adjacent(a.cells, o.cells));
        if (partners.length === 0) continue;
        const o = pick(rng, partners);
        const union = a.cells.concat(o.cells);
        if (!PALETTE.has(shapeSig(union))) continue;
        a.cells = union.sort((p, q) => p.y - q.y || p.x - q.x);
        l.blocks = l.blocks.filter((b) => b !== o);
        return l;
      }
      return null;
    }
  }
}

/** Bir mutasyon uygular; sonuç validateLevel'dan geçmezse ya da değişmediyse null. */
export function mutate(rng: Rng, level: LevelRecord, spec: ResolvedSpec, kind: MutationKind = pick(rng, MUTATION_KINDS)): LevelRecord | null {
  const m = applyMutation(rng, level, spec, kind);
  if (!m) return null;
  if (validateLevel(m).errors.length > 0) return null;
  return canonicalKey(m) === canonicalKey(level) ? null : m;
}

function featureVector(e: Evaluation): number[] {
  const f = e.entry?.features ?? null;
  return FEATURE_NAMES.map((k) => (f ? f[k] : 0));
}

const dist = (a: number[], b: number[]): number => Math.sqrt(a.reduce((s, v, i) => s + (v - b[i]!) ** 2, 0));

/** En uzak nokta seçimi: en iyi fitness ile başlar, özellik uzayında seçilenlere en uzak olanı ekler. */
export function selectDiverse(kept: Evaluation[], k: number): Evaluation[] {
  const sorted = kept.slice().sort((a, b) => (a.fitness ?? Infinity) - (b.fitness ?? Infinity));
  if (sorted.length === 0 || k <= 0) return [];
  const chosen: Evaluation[] = [sorted[0]!];
  const vectors = new Map(sorted.map((e) => [e, featureVector(e)] as const));
  while (chosen.length < k && chosen.length < sorted.length) {
    let best: Evaluation | null = null;
    let bestD = -1;
    for (const e of sorted) {
      if (chosen.includes(e)) continue;
      const d = Math.min(...chosen.map((c) => dist(vectors.get(e)!, vectors.get(c)!)));
      if (d > bestD) {
        bestD = d;
        best = e;
      }
    }
    if (!best) break;
    chosen.push(best);
  }
  return chosen;
}

export type Evaluator = (levels: LevelRecord[]) => Promise<Evaluation[]>;
export type FunnelCounts = Record<Stage, { in: number; out: number }>;

export interface GenerationResult {
  spec: ResolvedSpec;
  /** Huniye giren aday sayısı (geçersiz kurulumlar dahil, yinelenenler hariç). */
  candidates: number;
  /** Ölçülen tekil aday. */
  unique: number;
  duplicates: number;
  rounds: number;
  funnel: FunnelCounts;
  unverified: number;
  /** Aşama → neden (virgülden önceki kısım) → sayı. */
  rejections: Record<string, Record<string, number>>;
  /** selectDiverse sonucu, fitness artan. */
  kept: Evaluation[];
  elapsedMs: number;
}

export interface GenerateOptions {
  evaluate: Evaluator;
  now?: () => number;
  log?: (line: string) => void;
}

const PARENT_FACTOR = 4;
const MUTATIONS_PER_PARENT = 3;
/** Bantta kalan yoksa ebeveyn olacak yakın ıskalayan (bands/sim aşaması) havuzu. */
const NEAR_MISS_POOL = 200;

export async function generate(spec: ResolvedSpec, opts: GenerateOptions): Promise<GenerationResult> {
  const now = opts.now ?? Date.now;
  const t0 = now();
  const rng = mulberry32(spec.seed);
  const funnel = Object.fromEntries(FUNNEL_STAGES.map((s) => [s, { in: 0, out: 0 }])) as FunnelCounts;
  const seen = new Set<string>();
  const keptAll: Evaluation[] = [];
  let nearMisses: Evaluation[] = [];
  let candidates = 0;
  let unique = 0;
  let duplicates = 0;
  let unverified = 0;
  const rejections: Record<string, Record<string, number>> = {};
  const STAGES_BEFORE_DIVERSITY = FUNNEL_STAGES.filter((s) => s !== 'diversity');

  const tally = (e: Evaluation): void => {
    for (const s of STAGES_BEFORE_DIVERSITY) {
      funnel[s].in++;
      if (e.stage === s) {
        funnel[s].out++;
        return;
      }
    }
  };
  const run = async (levels: LevelRecord[], label: string): Promise<void> => {
    const fresh: LevelRecord[] = [];
    for (const l of levels) {
      const k = canonicalKey(l);
      if (seen.has(k)) {
        duplicates++;
        continue;
      }
      seen.add(k);
      fresh.push(l);
    }
    candidates += fresh.length;
    unique += fresh.length;
    const evals = fresh.length > 0 ? await opts.evaluate(fresh) : [];
    for (const e of evals) {
      tally(e);
      if (e.stage !== 'kept') {
        const bucket = (rejections[e.stage] ??= {});
        for (const r of e.reasons) {
          const k = r.split(',')[0]!.replace(/\s+[\d.–-]+$/, '').trim();
          bucket[k] = (bucket[k] ?? 0) + 1;
        }
      }
      if (e.unverified) unverified++;
      if (e.stage === 'kept') keptAll.push(e);
      else if ((e.stage === 'bands' || e.stage === 'sim' || e.stage === 'locks') && e.fitness !== null) nearMisses.push(e);
    }
    nearMisses = nearMisses.sort((a, b) => a.fitness! - b.fitness!).slice(0, NEAR_MISS_POOL);
    opts.log?.(`${label}: ${fresh.length} aday ölçüldü, toplam ${keptAll.length} bantta, ${nearMisses.length} yakın`);
  };

  const initial: LevelRecord[] = [];
  for (let i = 0; i < spec.candidates; i++) {
    const why: string[] = [];
    const l = buildCandidate(rng, spec, 'a', why);
    if (!l) {
      candidates++;
      funnel.schema.in++;
      funnel.schema.out++;
      const bucket = (rejections['schema'] ??= {});
      const k = (why[0] ?? 'kurulum').split(':')[0]!.trim();
      bucket[k] = (bucket[k] ?? 0) + 1;
      continue;
    }
    initial.push(l);
  }
  await run(initial, 'tur 0');
  for (let r = 1; r <= spec.rounds; r++) {
    const want = spec.keep * PARENT_FACTOR;
    const parents = keptAll.slice().sort((a, b) => (a.fitness ?? Infinity) - (b.fitness ?? Infinity)).slice(0, want);
    // Bantta kalan azsa en yakın ıskalayanlar ebeveyn olur: arama banda doğru tırmanır.
    for (const e of nearMisses) {
      if (parents.length >= want) break;
      parents.push(e);
    }
    if (parents.length === 0) break;
    const children: LevelRecord[] = [];
    for (const p of parents) for (let m = 0; m < MUTATIONS_PER_PARENT; m++) {
      const c = mutate(rng, p.level, spec);
      if (c) children.push(c);
    }
    await run(children, `tur ${r}`);
  }
  const kept = selectDiverse(keptAll, spec.keep);
  funnel.diversity.in = keptAll.length;
  funnel.diversity.out = keptAll.length - kept.length;
  return { spec, candidates, unique, duplicates, rounds: spec.rounds, funnel, unverified, rejections, kept, elapsedMs: now() - t0 };
}
