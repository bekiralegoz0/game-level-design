// npm run levels:to-sheet -- girdi.json [cikti.json]
// Proje biçimindeki (levels.json gibi) level listesini Apps Script importLevels'ın okuduğu JSON'a çevirir.
// Girdi draft-1 şemasıysa (levels_draft.json) önce proje biçimine çevrilir.
import { readFileSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import type { ExitDef, Side } from '../src/core/types';
import { toSheetPayload } from '../src/levels/encode';
import { validateLevel, type LevelRecord } from '../src/levels/schema';
import { solveLevel } from '../src/solver/solve';

interface Draft {
  levelId: string; order: number; variant: string; version: number; status: string; section: string; intent: string;
  targetMedianAttempts: number | null; targetFirstTryPass: number | null; predictedIndex: number | null; timeLimitSec: number;
  width: number; height: number; walls: [number, number][];
  blocks: { id: string; color: string; cells: [number, number][]; ghost: boolean; ghostCounter?: number }[];
  doors: { side: Side; start: number; length: number; color: string; ice: number; flip?: boolean }[];
  shutters?: { cells: [number, number][]; counter: number }[];
  notes?: string;
  check?: { solvable: boolean; openingOptions: number; ghostRequired: boolean | null; repositions?: number };
}

function shutterFromCells(d: Draft, cells: [number, number][], counter: number, i: number) {
  const xs = cells.map((c) => c[0]);
  const ys = cells.map((c) => c[1]);
  const x = Math.min(...xs);
  const y = Math.min(...ys);
  const w = Math.max(...xs) - x + 1;
  const h = Math.max(...ys) - y + 1;
  if (w * h !== cells.length) throw new Error(`${d.levelId}: Shutter ${i + 1} hücreleri dikdörtgen değil`);
  return { id: `S${counter}${i > 0 ? String.fromCharCode(96 + i) : ''}`, x, y, w, h, count: counter };
}

function fromDraft(d: Draft): LevelRecord {
  const exits: ExitDef[] = d.doors.map((door, i) => {
    const e: ExitDef = {
      id: `e${i + 1}`,
      color: door.color as ExitDef['color'],
      side: door.side,
      length: door.length,
      x: door.side === 'top' || door.side === 'bottom' ? door.start : door.side === 'left' ? 0 : d.width - 1,
      y: door.side === 'left' || door.side === 'right' ? door.start : door.side === 'top' ? 0 : d.height - 1,
    };
    if (door.ice > 0) e.iceCount = door.ice;
    if (door.flip) e.flip = true;
    return e;
  });
  return {
    levelId: d.levelId,
    order: d.order,
    variant: d.variant || 'a',
    version: d.version || 1,
    status: d.status === 'live' ? 'live' : 'draft',
    width: d.width,
    height: d.height,
    walls: d.walls.map(([x, y]) => ({ x, y })),
    blocks: d.blocks.map((b) => ({ id: b.id, color: b.color as ExitDef['color'], cells: b.cells.map(([x, y]) => ({ x, y })), ...(b.ghost ? { ghost: true } : {}), ...(b.ghost && b.ghostCounter ? { ghostCounter: b.ghostCounter } : {}) })),
    exits,
    shutters: (d.shutters ?? []).map((sh, i) => shutterFromCells(d, sh.cells, sh.counter, i)),
    timeLimitSec: d.timeLimitSec,
    brief: {
      section: d.section,
      ...(d.targetMedianAttempts != null ? { targetMedianAttempts: d.targetMedianAttempts } : {}),
      ...(d.targetFirstTryPass != null ? { targetFirstTryPass: d.targetFirstTryPass } : {}),
      ...(d.predictedIndex != null ? { predictedIndex: d.predictedIndex } : {}),
      intent: d.intent,
      ...(d.notes ? { notes: d.notes } : {}),
    },
  };
}

const [inArg, outArg] = process.argv.slice(2);
if (!inArg) {
  console.error('Kullanım: npm run levels:to-sheet -- girdi.json [cikti.json]');
  process.exit(1);
}
const raw = JSON.parse(readFileSync(resolve(inArg), 'utf8')) as unknown;
let levels: LevelRecord[];
if (typeof raw === 'object' && raw !== null && (raw as { schema?: string }).schema === 'draft-1') {
  levels = (raw as { levels: Draft[] }).levels.map(fromDraft);
  console.log(`draft-1 şeması: ${levels.length} level çevrildi`);
  for (const d of (raw as { levels: Draft[] }).levels) {
    if (!d.check) continue;
    const rec = levels.find((l) => l.levelId === d.levelId && l.variant === (d.variant || 'a'))!;
    const s = solveLevel(rec, { maxStates: 300_000, timeLimitMs: 30_000 });
    const same = (s.status === 'solved') === d.check.solvable && s.openingExitable === d.check.openingOptions && (d.check.ghostRequired === null || s.ghostRequired === d.check.ghostRequired);
    const label = `${d.levelId}${d.variant ? ' ' + d.variant : ''}`;
    const repos = s.path.filter((p) => p.kind === 'move').length;
    console.log(`${label}: ${s.status}, açılış ${s.openingExitable}, ghost ${s.ghostRequired}, ${s.path.length} hamle (${repos} yer değiştirme; taslak ${d.check.repositions ?? '-'})${same ? '' : ' → FARK'}`);
    if (!same) {
      console.error(`${label}: çözücü sonucu taslaktaki check ile uyuşmuyor (bizim: ${s.status}, açılış ${s.openingExitable}, ghost ${s.ghostRequired}; taslak: ${d.check.solvable}, ${d.check.openingOptions}, ${d.check.ghostRequired}). Durduruldu.`);
      process.exit(1);
    }
  }
} else {
  levels = Array.isArray(raw) ? (raw as LevelRecord[]) : ((raw as { levels: LevelRecord[] }).levels ?? []);
}
let bad = 0;
for (const lv of levels) {
  const v = validateLevel(lv);
  for (const e of v.errors) {
    console.error(`HATA ${e}`);
    bad++;
  }
}
if (bad > 0) process.exit(1);
const payload = toSheetPayload(levels);
const out = outArg ? resolve(outArg) : resolve('levels/import.json');
writeFileSync(out, JSON.stringify(payload) + '\n');
console.log(`${levels.length} level, ${Object.keys(payload.sheets).length} sekme → ${out}`);
console.log("Sheet'te 'import' sekmesi aç, dosyanın içeriğini A1 hücresine yapıştır, Apps Script'te importLevels çalıştır.");
