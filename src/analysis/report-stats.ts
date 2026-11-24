// Raporun istatistik bölümleri: veri kalitesi tablosu ve varyant/sürüm karşılaştırma blokları (Markdown).
import { findingStatus, hasBlocking, type Finding } from './checks';
import { POLICY, type ComparisonBlock, type PairOrdinal, type SampleSizePlan } from './compare';
import type { MoveLogStats } from './movelog';
import type { Interval } from './stats';

const pct = (v: number | null | undefined): string => (v === null || v === undefined ? '–' : `${Math.round(v * 100)}%`);
const pctCi = (ci: Interval | null): string => (ci ? `[${pct(ci.lo)}, ${pct(ci.hi)}]` : '–');
const signed = (v: number): string => `${v > 0 ? '+' : ''}${Math.round(v * 100)}`;
const signedPct = (v: number | null): string => (v === null ? '–' : `${signed(v)} puan`);
const pointsCi = (ci: Interval | null): string => (ci ? `[${signed(ci.lo)}, ${signed(ci.hi)}] puan` : '–');
const num = (v: number | null, digits = 1): string => (v === null ? '–' : Number.isInteger(v) ? String(v) : v.toFixed(digits));
const sec = (v: number | null): string => (v === null ? '–' : `${(v / 1000).toFixed(1)} s`);

export function fmtP(p: number | null): string {
  if (p === null) return '–';
  if (p < 0.001) return '< 0.001';
  return p.toFixed(3);
}

const md = (s: string): string => s.replace(/\|/g, '\\|').replace(/\n/g, ' ');

/** "## Veri kalitesi" bölümü. */
export function renderChecksSection(findings: Finding[]): string[] {
  const errors = findings.filter((f) => f.severity === 'error' && f.count > 0).length;
  const warns = findings.filter((f) => f.severity === 'warn' && f.count > 0).length;
  const L: string[] = ['## Veri kalitesi', ''];
  if (errors === 0 && warns === 0) L.push('Temiz: hata ve uyarı yok.', '');
  else L.push(`${errors} hata, ${warns} uyarı.${hasBlocking(findings) ? ' `npm run analyze -- --strict` bu durumda 2 ile çıkar; hata satırları düzelene ya da ayıklanana kadar karşılaştırma bölümlerine güvenme.' : ''}`, '');
  L.push('| Kontrol | Durum | Sayı | Not ve örnekler |', '|---|---|---|---|');
  for (const f of findings) {
    const status = findingStatus(f);
    const label = status === 'HATA' ? '**HATA**' : status;
    const notes = [f.note, f.examples.length ? `örnek: ${f.examples.join('; ')}` : ''].filter(Boolean).join(' ');
    L.push(`| ${f.title} (\`${f.name}\`) | ${label} | ${f.count} / ${f.total} | ${md(notes)} |`);
  }
  L.push('', 'Önem: HATA satırları analizi bozar (şema, bilinmeyen level, test sızıntısı, varyant kayması); uyarı satırları eksik ya da şüpheli veri; bilgi satırları yalnız sayım. Örnek biçimi: oyuncu kimliğinin ilk 8 hanesi, level ve deneme, zaman damgası.', '');
  return L;
}

function groupTable(block: ComparisonBlock): string[] {
  const variant = block.kind === 'variant';
  const L = [
    `| ${variant ? 'Varyant | Sürüm' : 'Sürüm'} | Oyuncu | İlk denemede geçme | %95 GA | Medyan deneme | İlk kazançta medyan süre | İlk kazançta medyan hamle |`,
    variant ? '|---|---|---|---|---|---|---|---|' : '|---|---|---|---|---|---|---|',
  ];
  for (const g of block.groups) {
    L.push(`| ${g.label} | ${variant ? `v${g.version ?? '?'} | ` : ''}${g.players} | ${pct(g.firstTry.rate)} (${g.firstTry.k}/${g.firstTry.n}) | ${pctCi(g.firstTry.ci)} | ${num(g.medianAttempts)} | ${sec(g.medianWinDurationMs)} | ${num(g.medianWinMoves)} |`);
  }
  return L;
}

function ordinalRow(p: PairOrdinal, isDuration: boolean): string {
  const f = (v: number | null): string => (isDuration ? sec(v) : num(v));
  const hl = p.hl === null ? '–' : `${f(p.hl)}${p.hlCi ? ` [${f(p.hlCi.lo)}, ${f(p.hlCi.hi)}]` : ''}`;
  return `| ${p.a} – ${p.b} | ${p.n1} / ${p.n2} | ${f(p.medianA)} / ${f(p.medianB)} | ${f(p.medianDiff)} | ${hl} | ${p.A === null ? '–' : p.A.toFixed(2)} | ${fmtP(p.p)} | ${fmtP(p.pAdj)} |`;
}

function sampleSizeLine(s: SampleSizePlan): string {
  const needed = s.needed.map((x) => `${Math.round(x.diff * 100)} puan için ${x.n}`).join(', ');
  const detectable = s.detectableDiff === null ? 'bugünkü oyuncu sayısı 1 puanlık farkı bile saptamaz' : `bugünkü ${s.perGroupNow} oyuncuyla saptanabilir en küçük fark ±${Math.round(s.detectableDiff * 100)} puan`;
  const target = s.target ? `; brief hedefi ${pct(s.target.rate)} için ${s.target.n}` : '';
  return `Gerekli oyuncu sayısı (grup başına; taban ${pct(s.baselineRate)} ilk denemede geçme, α ${POLICY.alpha}, güç ${POLICY.power}): ${detectable}; ${needed}${target}.`;
}

/** Tek bir varyant ya da sürüm karşılaştırma bloğu. */
export function renderComparisonBlock(block: ComparisonBlock, opts: { heading?: boolean } = {}): string[] {
  const L: string[] = [];
  if (opts.heading !== false) {
    const who = block.groups.map((g) => g.label).join(', ');
    L.push(`### ${block.levelId}${block.variant ? ` ${block.variant}` : ''}${block.order !== null ? ` (sıra ${block.order})` : ''}: ${who} — katman: ${block.tierLabel}`, '');
  } else L.push(`Katman: ${block.tierLabel}.`, '');
  L.push(...groupTable(block), '');
  if (block.omnibus) {
    const o = block.omnibus;
    L.push(
      o.test === 'fisher'
        ? `İlk denemede geçme, gruplar arası: Fisher kesin testi p = ${fmtP(o.p)}.`
        : `İlk denemede geçme, gruplar arası: ki-kare sd ${o.df}, p = ${fmtP(o.p)}, Cramér V ${o.cramerV === null ? '–' : o.cramerV.toFixed(2)}${o.lowExpected ? ' (beklenen hücre 5 altında)' : ''}.`,
      '',
    );
  }
  if (block.pairs.length > 0) {
    L.push('| Çift | Fark (ilk denemede geçme) | %95 GA (Newcombe) | p (Fisher) | p (Holm) |', '|---|---|---|---|---|');
    for (const p of block.pairs) L.push(`| ${p.a} – ${p.b} | ${signedPct(p.diff)} | ${pointsCi(p.ci)} | ${fmtP(p.p)} | ${fmtP(p.pAdj)} |`);
    L.push('');
  }
  for (const o of block.ordinal) {
    if (o.pairs.every((p) => p.n1 === 0 && p.n2 === 0)) continue;
    L.push(`**${o.label}** (Mann-Whitney; A = ilk grubun ikinciden büyük olma olasılığı, HL = Hodges-Lehmann farkı):`, '');
    L.push('| Çift | n | Medyan | Medyan farkı | HL [%95 GA] | A | p | p (Holm) |', '|---|---|---|---|---|---|---|---|');
    for (const p of o.pairs) L.push(ordinalRow(p, o.metric === 'durationMs'));
    L.push('');
  }
  if (block.srm) {
    const s = block.srm;
    L.push(`Atama dengesi: ${block.groups.map((g) => `${g.label} ${g.players}`).join(', ')} oyuncu; ki-kare ${s.chi2.toFixed(2)}, p = ${fmtP(s.p)} (${s.flagged ? '**bozuk**' : 'dengeli'}). Atama oyuncu kimliğinin özetinden eşit paylarla yapılır; bozuksa kayıt hattında kayıp vardır.`, '');
  }
  if (block.sampleSize) L.push(sampleSizeLine(block.sampleSize), '');
  for (const w of block.warnings) L.push(`> ${w}`, '');
  L.push('> Sıralı bakma uyarısı: her rapor koşusu yeni bir test sayılır; p değeri 0.05 altına ilk düştüğünde durmak yanlış pozitif oranını yükseltir. Kararı önceden belirlenen oyuncu sayısına ulaşınca ver.', '');
  return L;
}

/** "## Hamle günlüğü" bölümü; anahtar grup etiketi (ör. "L07 b v1"). */
export function renderMoveLogSection(groups: { label: string; stats: MoveLogStats | null }[]): string[] {
  const L: string[] = ['## Hamle günlüğü', ''];
  L.push('Hamle kaydı olan denemelerden (olay şeması v2). Boşa hamle = yerinde bırakma, çıkıştan uzaklaşan hamle ve daha önce durulan hücreye dönüş / tüm girişler; yanal hamle nötr. Hamle / en kısa = kazananlarda (hamle + çıkış) / en kısa çözüm. Takılma noktası = kayıplarda bir bloğu bıraktıktan sonraki uzun bekleme; "(son)" süre bitene kadar bekleme. Dondu = son beklemesi sürenin dörtte birini aşan kayıplar.', '');
  const withLogs = groups.filter((g) => g.stats !== null);
  if (withLogs.length === 0) {
    L.push('Hamle kaydı olan deneme yok (Apps Script dağıtımı ve istemci sürümü v2 olmalı).', '');
    return L;
  }
  for (const { label, stats: s } of withLogs) {
    const st = s!;
    L.push(`### ${label}`, '');
    L.push(`Kayıtlı deneme ${st.attempts} (tam ${st.complete}, kırpılmış ${st.truncated}${st.shed ? `, kota yüzünden silinmiş ${st.shed}` : ''}). Açılışta çıkabilen: ${st.openers.join(', ') || '–'}.`, '');
    if (st.firstTouch.length > 0) {
      L.push('| İlk dokunulan blok | Deneme | Pay | Açıcı |', '|---|---|---|---|');
      for (const f of st.firstTouch) L.push(`| ${f.block} | ${f.count} | ${pct(f.share)} | ${f.opener ? 'evet' : 'hayır'} |`);
      L.push('');
    }
    L.push(`Boşa hamle: kazananlarda ${pct(st.wastedWin)}, kaybedenlerde ${pct(st.wastedLoss)}. Hamle / en kısa: ${st.excessMoves === null ? '–' : st.excessMoves.toFixed(2)}; fazla yer değiştirme: ${num(st.repositionExcess)}. İlk çıkışa kadar: ${sec(st.timeToFirstExitMs)}, ${num(st.movesBeforeFirstExit)} yer değiştirme.`, '');
    if (st.stuckPoints.length > 0) {
      L.push(`Takılma noktaları (kayıplar; dondu payı ${pct(st.frozenShare)}):`, '', '| Nokta | Kayıp | Medyan bekleme |', '|---|---|---|');
      for (const p of st.stuckPoints) L.push(`| ${p.key} | ${p.count} | ${sec(p.medianWaitMs)} |`);
      L.push('');
    }
    const heat = Object.entries(st.touchHeat).sort((a, b) => b[1] - a[1]).map(([b, v]) => `${b} ${v.toFixed(1)}`).join(', ');
    if (heat) L.push(`Dokunuş / deneme: ${heat}.`, '');
  }
  return L;
}

