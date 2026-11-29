// Engel deneylerinin karşılaştırması ve simüle oyuncuların ayırt etme gücü (saf; PDF ve markdown bunu okur).
// Bir deney = aynı tahtaların engelsiz (önce) ve engelli (sonra) zorluk ölçümü. Ajan "ayırt ediyor" demek:
// önce/sonra geçme oranı farkı eşiğin üstünde ve yönü çözücünün indeks yönüyle uyumlu.
import type { DifficultyLevel } from '../levels/difficulty';

export const AGENT_KEYS = ['greedyExit', 'noisy25', 'randomValid', 'lookahead2', 'cautious'] as const;
export const AGENT_LABELS: Record<string, string> = {
  greedyExit: 'Açgözlü',
  noisy25: 'Dalgın (%25)',
  randomValid: 'Rastgele',
  lookahead2: '2 adım ileri bakan',
  cautious: 'Temkinli',
};
/** Geçme oranı farkı bu eşiğin altındaysa ajan farkı görmemiş sayılır. */
export const DISCRIMINATION_THRESHOLD = 0.1;

export interface ExperimentPair {
  label: string;
  before: DifficultyLevel;
  after: DifficultyLevel;
}

/** Deneyin sabit kimliği: hangi kural, hangi veri alanı, hangi hücre kodu, kilidin kaynağı. */
export interface ExperimentFacts {
  obstacle: string;
  name: string;
  rule: string;
  field: string;
  cellCode: string;
  lockSource: string;
  intro: string;
}

export const EXPERIMENT_FACTS: Record<string, ExperimentFacts> = {
  counterGhost: {
    obstacle: 'counterGhost',
    name: 'Sayaçlı Ghost',
    rule: 'RULES.md §13',
    field: 'BlockDef.ghostCounter',
    cellCode: 'g1*3',
    lockSource: 'sayaç dolunca hayalet katılaşır',
    intro: 'Sayı sıfırlanınca hayalet katılaşır.',
  },
  flip: {
    obstacle: 'flip',
    name: 'Flip Door',
    rule: 'RULES.md §14',
    field: 'ExitDef.flip',
    cellCode: 'r~',
    lockSource: 'her çıkışta kapı döner (parite)',
    intro: 'Her çıkışta kapı açılır ya da kapanır.',
  },
};

export interface Experiment {
  name: string;
  obstacle: string;
  pairs: ExperimentPair[];
}

export type Verdict = 'ayırt ediyor' | 'ayırt etmiyor' | 'veri yok';

export interface AgentVerdict {
  agent: string;
  label: string;
  /** Ortalama (sonra − önce) geçme oranı; ajan verisi yoksa null. */
  deltaPass: number | null;
  /** Yön çözücüyle uyumlu mu: zorlaşınca (indeks artınca) geçme düşmeli. Fark eşiğin altındaysa null. */
  agrees: boolean | null;
  verdict: Verdict;
}

export interface ExperimentSummary {
  name: string;
  obstacle: string;
  facts: ExperimentFacts | null;
  pairs: number;
  deltaIndex: number | null;
  deltaRepositions: number | null;
  deltaLock: number | null;
  deltaNoisyPass: number | null;
  agents: AgentVerdict[];
  /** Ayırt eden ajan sayısı. */
  discriminating: number;
}

const mean = (xs: number[]): number | null => (xs.length === 0 ? null : xs.reduce((a, b) => a + b, 0) / xs.length);
const sign = (v: number): number => (v > 0 ? 1 : v < 0 ? -1 : 0);

function deltaOf(pairs: ExperimentPair[], pick: (d: DifficultyLevel) => number | null | undefined): number | null {
  const ds: number[] = [];
  for (const p of pairs) {
    const a = pick(p.after);
    const b = pick(p.before);
    if (a === null || a === undefined || b === null || b === undefined) continue;
    ds.push(a - b);
  }
  return mean(ds);
}

export function discrimination(exp: Experiment, agents: readonly string[] = AGENT_KEYS): ExperimentSummary {
  const deltaIndex = deltaOf(exp.pairs, (d) => d.index);
  const verdicts: AgentVerdict[] = agents.map((agent) => {
    const deltaPass = deltaOf(exp.pairs, (d) => d.metrics?.simPass?.[agent]);
    if (deltaPass === null) return { agent, label: AGENT_LABELS[agent] ?? agent, deltaPass: null, agrees: null, verdict: 'veri yok' };
    const sees = Math.abs(deltaPass) >= DISCRIMINATION_THRESHOLD;
    const agrees = sees && deltaIndex !== null ? sign(-deltaPass) === sign(deltaIndex) : null;
    return { agent, label: AGENT_LABELS[agent] ?? agent, deltaPass, agrees, verdict: sees ? 'ayırt ediyor' : 'ayırt etmiyor' };
  });
  return {
    name: exp.name,
    obstacle: exp.obstacle,
    facts: EXPERIMENT_FACTS[exp.obstacle] ?? null,
    pairs: exp.pairs.length,
    deltaIndex,
    deltaRepositions: deltaOf(exp.pairs, (d) => d.metrics?.repositions),
    deltaLock: deltaOf(exp.pairs, (d) => d.metrics?.lockShare),
    deltaNoisyPass: deltaOf(exp.pairs, (d) => d.metrics?.simPass?.noisy25),
    agents: verdicts,
    discriminating: verdicts.filter((v) => v.verdict === 'ayırt ediyor').length,
  };
}

/** Ajan × deney sonucundan iki cümlelik özet: hepsinde ayırt edenler, hiçbirinde etmeyenler, yalnız bazısında. */
export function discriminationConclusion(summaries: ExperimentSummary[]): string[] {
  if (summaries.length === 0) return [];
  const agents = summaries[0]!.agents.map((a) => a.agent);
  const label = (a: string): string => AGENT_LABELS[a] ?? a;
  const all = agents.filter((a) => summaries.every((s) => s.agents.find((v) => v.agent === a)?.verdict === 'ayırt ediyor'));
  const none = agents.filter((a) => summaries.every((s) => s.agents.find((v) => v.agent === a)?.verdict === 'ayırt etmiyor'));
  const some = agents.filter((a) => !all.includes(a) && !none.includes(a));
  const out: string[] = [];
  const names = summaries.map((s) => s.name).join(' ve ');
  if (all.length) out.push(`${all.map(label).join(', ')}: ${names} deneylerinin ikisinde de önce/sonra farkını görüyor; engel fikri elemede bu ajanlara bakılır.`);
  if (none.length) out.push(`${none.map(label).join(', ')}: hiçbir deneyde fark görmüyor; bu ajanların geçme oranı engel kararına girdi vermez.`);
  for (const a of some) {
    const seen = summaries.filter((s) => s.agents.find((v) => v.agent === a)?.verdict === 'ayırt ediyor').map((s) => s.name);
    const missed = summaries.filter((s) => s.agents.find((v) => v.agent === a)?.verdict !== 'ayırt ediyor').map((s) => s.name);
    out.push(`${label(a)}: ${seen.join(', ')} deneyinde farkı görüyor, ${missed.join(', ')} deneyinde görmüyor; bu engeli yalnız kilit payı ve indeks ayırt ediyor.`);
  }
  return out;
}

const f1 = (v: number | null): string => (v === null ? '–' : (v >= 0 ? '+' : '') + v.toFixed(1));
const fp = (v: number | null): string => (v === null ? '–' : `${v >= 0 ? '+' : ''}${Math.round(v * 100)} puan`);

/** docs/sunum/deneyler.md için aynı tablolar markdown olarak. */
export function renderExperimentsMarkdown(summaries: ExperimentSummary[]): string {
  const L: string[] = ['# Engel deneyleri: aynı hat, iki fikir', ''];
  if (summaries.length === 0) {
    L.push('Henüz deney ölçümü yok. `npm run levels:difficulty -- --strip-counter` ve `--strip-flip` çıktıları gelince dolar.', '');
    return L.join('\n');
  }
  L.push('## Aynı hat, iki fikir', '');
  L.push(`| Adım | ${summaries.map((s) => s.name).join(' | ')} |`);
  L.push(`|---|${summaries.map(() => '---').join('|')}|`);
  const rows: [string, (s: ExperimentSummary) => string][] = [
    ['Kural', (s) => s.facts?.rule ?? '–'],
    ['Veri alanı', (s) => (s.facts ? `\`${s.facts.field}\`` : '–')],
    ['Hücre kodu', (s) => (s.facts ? `\`${s.facts.cellCode}\`` : '–')],
    ['Kilit kaynağı', (s) => s.facts?.lockSource ?? '–'],
    ['Tanıtım cümlesi', (s) => s.facts?.intro ?? '–'],
    ['Ölçülen tahta', (s) => String(s.pairs)],
    ['Δ indeks', (s) => f1(s.deltaIndex)],
    ['Δ yer değiştirme', (s) => f1(s.deltaRepositions)],
    ['Δ kilit payı', (s) => fp(s.deltaLock)],
    ['Δ dalgın geçme', (s) => fp(s.deltaNoisyPass)],
    ['Ayırt eden ajan', (s) => `${s.discriminating} / ${s.agents.length}`],
  ];
  for (const [name, fn] of rows) L.push(`| ${name} | ${summaries.map(fn).join(' | ')} |`);
  L.push('', '## Simüle oyuncular neyi ayırt ediyor', '');
  L.push(`| Ajan | ${summaries.map((s) => `${s.name}: Δ geçme | hüküm`).join(' | ')} |`);
  L.push(`|---|${summaries.map(() => '---|---').join('|')}|`);
  const agents = summaries[0]!.agents.map((a) => a.agent);
  for (const a of agents) {
    const cells = summaries.map((s) => {
      const v = s.agents.find((x) => x.agent === a)!;
      return `${fp(v.deltaPass)} | ${v.verdict}${v.agrees === false ? ' (çözücüyle ters)' : ''}`;
    });
    L.push(`| ${AGENT_LABELS[a] ?? a} | ${cells.join(' | ')} |`);
  }
  L.push('');
  for (const c of discriminationConclusion(summaries)) L.push(`- ${c}`);
  L.push('', `Eşik: |Δ geçme| ≥ ${Math.round(DISCRIMINATION_THRESHOLD * 100)} puan "ayırt ediyor". Yön çözücüyle uyum: indeks artınca geçme düşmeli.`);
  return L.join('\n') + '\n';
}
