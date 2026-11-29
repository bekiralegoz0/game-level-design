// Anti-pattern kuralları: level, zorluk raporu ve gerçek veriden uyarı üretir. Uyarılar öneri değil işarettir;
// tasarım kararı proje sahibinindir. Hiçbir kural level'ı değiştirmez.
import type { RealLevelStats } from '../analysis/csv';
import { createGame } from '../core/board';
import { exitableBlocks } from '../core/moves';
import type { BlockDef, LevelDef } from '../core/types';
import type { DifficultyLevel } from './difficulty';
import type { LevelRecord } from './schema';
import { SECTIONS, normalizeSection, sectionSpec } from './sections';

export type WarningSeverity = 'error' | 'warn' | 'info';

export interface Warning {
  code: string;
  severity: WarningSeverity;
  message: string;
}

export interface AntiPatternContext {
  difficulty?: DifficultyLevel | null;
  real?: RealLevelStats | null;
  /** Aynı levelId'nin diğer varyantları. */
  siblings?: LevelRecord[];
  /** Hamle başına saniye; gerçek veriden yoksa 2,5. */
  secPerMove?: number;
}

export const DEFAULT_SEC_PER_MOVE = 2.5;
const GHOST_WORDS = /hayalet|ghost/i;
const NOT_REQUIRED = /zorunlu değil|zorunlu degil|gerekmez|opsiyonel|isteğe bağlı/i;

const bounds = (cells: { x: number; y: number }[]) => ({
  minX: Math.min(...cells.map((c) => c.x)),
  maxX: Math.max(...cells.map((c) => c.x)),
  minY: Math.min(...cells.map((c) => c.y)),
  maxY: Math.max(...cells.map((c) => c.y)),
});

/** A bloğunun kendi rengindeki çıkışlara giden şeritleri: çıkışla örtüşen kesitte, blok ile çıkış arasındaki hücreler. */
function exitLanes(level: LevelDef, a: BlockDef): Set<string> {
  const lane = new Set<string>();
  const b = bounds(a.cells);
  for (const exit of level.exits) {
    if (exit.color !== a.color) continue;
    const span = exit.length - 1;
    if (exit.side === 'left' || exit.side === 'right') {
      const y0 = Math.max(b.minY, exit.y);
      const y1 = Math.min(b.maxY, exit.y + span);
      if (y0 > y1) continue;
      const xs = exit.side === 'left' ? [exit.x, b.minX - 1] : [b.maxX + 1, exit.x];
      for (let x = xs[0]!; x <= xs[1]!; x++) for (let y = y0; y <= y1; y++) lane.add(`${x},${y}`);
    } else {
      const x0 = Math.max(b.minX, exit.x);
      const x1 = Math.min(b.maxX, exit.x + span);
      if (x0 > x1) continue;
      const ys = exit.side === 'top' ? [exit.y, b.minY - 1] : [b.maxY + 1, exit.y];
      for (let y = ys[0]!; y <= ys[1]!; y++) for (let x = x0; x <= x1; x++) lane.add(`${x},${y}`);
    }
  }
  return lane;
}

/** Açılışta çıkabilen ve hiçbir başka bloğun çıkış şeridinde olmayan bloklar: süs blok adayları. */
export function decorativeBlocks(level: LevelDef): string[] {
  let openers: string[];
  try {
    openers = exitableBlocks(createGame(level));
  } catch {
    return [];
  }
  const lanes = level.blocks.map((b) => ({ id: b.id, lane: exitLanes(level, b) }));
  return openers.filter((id) => {
    const block = level.blocks.find((b) => b.id === id)!;
    return !lanes.some((l) => l.id !== id && block.cells.some((c) => l.lane.has(`${c.x},${c.y}`)));
  });
}

/** İki varyant yalnız ghost bayrağıyla mı ayrılıyor. */
export function variantsDifferOnlyByGhost(a: LevelDef, b: LevelDef): boolean {
  const strip = (l: LevelDef): string =>
    JSON.stringify({
      w: l.width, h: l.height, t: l.timeLimitSec,
      walls: [...l.walls].sort((p, q) => p.y - q.y || p.x - q.x),
      blocks: l.blocks.map((bl) => ({ id: bl.id, color: bl.color, cells: bl.cells })),
      exits: l.exits,
      shutters: l.shutters ?? [],
    });
  return strip(a) === strip(b);
}

export function detectAntiPatterns(level: LevelRecord, ctx: AntiPatternContext = {}): Warning[] {
  const out: Warning[] = [];
  const brief = level.brief ?? {};
  const section = normalizeSection(brief.section);
  const spec = sectionSpec(brief.section);
  const d = ctx.difficulty ?? null;
  const m = d?.metrics ?? null;
  const intro = section === 'isinma' || section === 'tanitim' || section === 'nefes';
  const isReference = section === 'reference';

  // brief
  if (!isReference) {
    const missing: string[] = [];
    if (!brief.section) missing.push('section');
    else if (!section) missing.push(`section tanınmadı: "${brief.section}"`);
    if (brief.targetMedianAttempts === undefined) missing.push('targetMedianAttempts');
    if (!brief.intent) missing.push('intent');
    if (missing.length) out.push({ code: 'brief.missing', severity: 'info', message: `Brief eksik: ${missing.join(', ')}.` });
    if (spec?.targetAttempts && brief.targetMedianAttempts !== undefined) {
      const [lo, hi] = spec.targetAttempts;
      if (brief.targetMedianAttempts < lo || brief.targetMedianAttempts > hi) {
        out.push({ code: 'brief.inconsistent', severity: 'warn', message: `Hedef medyan deneme ${brief.targetMedianAttempts}, ${spec.label} bölümü bandı ${lo}–${hi}.` });
      }
    }
  }

  // çözücü
  if (d) {
    if (d.flags.some((f) => f.startsWith('HATALI'))) out.push({ code: 'solver.invalid', severity: 'error', message: `Zorluk raporu hata işaretli: ${d.flags.join('; ')}.` });
    else if (m === null || m.optimalMoves === null || m.locksStatus === 'partial' || d.flags.some((f) => f.includes('doğrulanamadı') || f.includes('tarama eksik'))) {
      out.push({ code: 'solver.unverified', severity: 'warn', message: `En kısa çözüm doğrulanamadı${m?.lowerBound ? ` (en az ${m.lowerBound} hamle)` : ''}; raporu daha yüksek bütçeyle yenile.` });
    }
    if (m && m.solvable === false) out.push({ code: 'solver.unsolvable', severity: 'error', message: 'Çözücü çözüm bulamadı.' });
  }

  // kapılar
  const gates = d?.gates?.gates ?? [];
  for (const g of gates) {
    if (g.count > level.blocks.length) {
      out.push({ code: 'door.unreachable', severity: 'error', message: `${g.id} sayacı ${g.count}, tahtada ${level.blocks.length} blok var: kapı hiç açılamaz.` });
    } else if (g.debt > 0 && !g.reachable) {
      out.push({ code: 'door.unreachable', severity: 'error', message: `${g.id} sayacı ${g.count}, bölgeden ${g.regionSupply.length} blok çıkabiliyor ve başka yoldan yetecek çıkış yok: kapı açılamaz.` });
    } else if (g.debt > 0) {
      out.push({ code: 'gate.debt', severity: 'info', message: `Borçlu kapı ${g.id}: sayaç ${g.count}, bölgeden ${g.regionSupply.length} blok; açılması için ${g.debt} çıkış başka bölmeden gelmeli (ardında: ${g.blocksBehind.join(', ') || '–'}).` });
    }
  }
  // Flip Door (RULES §14): parite kilidi bilgi notu
  if (level.exits.some((e) => e.flip) && m && m.lockShare !== null && m.lockShare !== undefined && m.lockShare > 0) {
    out.push({ code: 'flip.lock', severity: 'info', message: `Flip Door var: yanlış paritede kalan blok kilitlenir; dikkatsiz sıraların %${Math.round(m.lockShare * 100)}'i kilitleniyor.` });
  }
  // kilit payı (RULES §5): bölüm bandının üstünde ise uyarı
  if (m && m.lockShare !== null && m.lockShare !== undefined && (m.locksStatus === 'complete' || m.locksStatus === 'estimated') && spec?.lockBand) {
    const [, hi] = spec.lockBand;
    if (m.lockShare > hi) out.push({ code: 'lock.offBand', severity: 'warn', message: `Kilit payı %${Math.round(m.lockShare * 100)}; ${spec.label} için en çok %${Math.round(hi * 100)}. Yanlış sırada oyuncu kilitlenir ve yeniden başlar.` });
  }
  if (m && m.deadEnds > 0) out.push({ code: 'order.deadEnd', severity: 'warn', message: `${m.deadEnds} ölü uç: bazı çıkış sıraları taramada izin verilenden çok yer değiştirme istiyor.` });

  // ghost
  const ghosts = level.blocks.filter((b) => b.ghost).length;
  if (ghosts > 0 && m && m.ghostRequired === false && GHOST_WORDS.test(`${brief.intent ?? ''}`) && !NOT_REQUIRED.test(`${brief.notes ?? ''} ${brief.intent ?? ''}`)) {
    out.push({ code: 'ghost.unpinned', severity: 'warn', message: 'Brief hayaletten söz ediyor ama level hayalet olmadan da çözülüyor; hayalet yana çekilebiliyor ya da geçiş gerekmiyor. Niyet buysa notlara "geçiş zorunlu değil" yaz.' });
  }

  // açıcılar ve süs bloklar
  const openers = m?.openers ?? (() => {
    try {
      return exitableBlocks(createGame(level)).length;
    } catch {
      return null;
    }
  })();
  if (spec?.maxOpeners !== null && spec?.maxOpeners !== undefined && openers !== null && openers > spec.maxOpeners) {
    out.push({ code: 'openers.tooMany', severity: 'warn', message: `Açılışta ${openers} blok çıkabiliyor; ${spec.label} için üst sınır ${spec.maxOpeners}.` });
  }
  if (!intro && !isReference) {
    const deco = decorativeBlocks(level);
    if (deco.length > 0) out.push({ code: 'block.decorative', severity: 'info', message: `Süs blok adayı: ${deco.join(', ')} (açılışta çıkabiliyor ve hiçbir bloğun çıkış şeridinde değil).` });
  }

  // süre bütçesi
  if (spec?.timeBand && m?.optimalMoves) {
    const secPerMove = ctx.secPerMove ?? DEFAULT_SEC_PER_MOVE;
    const ratio = level.timeLimitSec / (m.optimalMoves * secPerMove);
    const [lo, hi] = spec.timeBand;
    if (ratio < lo || ratio > hi) {
      out.push({ code: 'time.budget', severity: 'warn', message: `Süre ${level.timeLimitSec} s, en kısa çözüm ${m.optimalMoves} hamle × ${secPerMove} s = ${(m.optimalMoves * secPerMove).toFixed(0)} s; oran ${ratio.toFixed(1)}×, ${spec.label} bandı ${lo}–${hi}×.` });
    }
  }

  // varyantlar
  for (const sib of ctx.siblings ?? []) {
    if (sib.levelId !== level.levelId || sib.variant === level.variant) continue;
    if (!variantsDifferOnlyByGhost(level, sib)) {
      out.push({ code: 'variant.diff', severity: 'warn', message: `Varyant ${sib.variant} ile fark yalnız ghost bayrağı değil; karşılaştırma konum testini aşar.` });
    }
  }

  // gerçek veri
  const real = ctx.real ?? null;
  if (real && !real.smallSample && real.medianAttempts !== null && spec?.targetAttempts) {
    const [lo, hi] = spec.targetAttempts;
    if (real.medianAttempts < lo || real.medianAttempts > hi) {
      out.push({ code: 'real.offTarget', severity: 'warn', message: `Gerçek medyan deneme ${real.medianAttempts} (${real.players} oyuncu), ${spec.label} bandı ${lo}–${hi}.` });
    }
  }

  return out;
}

export const SECTION_LABELS = Object.fromEntries(Object.values(SECTIONS).map((s) => [s.key, s.label])) as Record<string, string>;
