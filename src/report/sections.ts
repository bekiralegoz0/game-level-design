// Sunum raporunun on bölümü (spec §8 sırası). Her bölüm `<section class="page">`; verisi yoksa "Henüz yok" kutusu.
import { beforeAfterChart, curveChart, flowChart, funnelChart } from '../analysis/charts';
import { discriminationConclusion, DISCRIMINATION_THRESHOLD, readExperiment } from './discrimination';
import { escapeHtml as esc } from './html';
import type { ReportModel } from './model';

export const SECTION_TITLES: readonly string[] = [
  'Özet',
  'Sistem',
  'Ghost neden kolay',
  'İki engel deneyi',
  'Simüle oyuncular neyi ayırt ediyor',
  'Üretici',
  'Paket',
  'Gerçek veri',
  'Otomasyon haritası ve sahiplik',
  'Sonraki adımlar',
];

/** "Henüz yok" kutusu: başlık ve verinin nasıl dolacağı. */
export function placeholder(title: string, plan: string): string {
  return `<div class="placeholder"><div class="t">Henüz yok: ${esc(title)}</div><div>${esc(plan)}</div></div>`;
}

const panel = (svg: string): string => `<div class="panel">${svg}</div>`;
const num = (v: number | null | undefined, digits = 1): string => (v === null || v === undefined ? '–' : Number.isInteger(v) ? String(v) : v.toFixed(digits));
const pct = (v: number | null | undefined): string => (v === null || v === undefined ? '–' : `${Math.round(v * 100)}%`);
const yesNo = (v: boolean | null): string => (v === null ? '–' : v ? 'evet' : 'hayır');
const section = (i: number, bodies: string | string[]): string => {
  const [first, ...rest] = Array.isArray(bodies) ? bodies : [bodies];
  const head = `<section class="page" id="b${i}">\n<h2>${i}. ${esc(SECTION_TITLES[i - 1]!)}</h2>\n${first ?? ''}\n</section>`;
  return [head, ...rest.map((b) => `<section class="page cont">\n${b}\n</section>`)].join('\n');
};
/** Kart galerisi sayfa başına bu kadar kart alır; fazlası devam sayfasına gider. */
export const CARDS_PER_PAGE = 8;
const big = (n: string, l: string): string => `<div class="big"><div class="n">${esc(n)}</div><div class="l">${esc(l)}</div></div>`;

const COMMAND_NOTES: Record<string, string> = {
  Sheet: "Level'lar tek Google Sheet'te çizilir; brief alanları aynı satırda.",
  'levels:pull': "Sheet'ten levels.json; sürüm artmadan yerleşim değişirse durur.",
  'levels:check': 'Şema doğrulaması ve çözücü; çözümsüz level yayını durdurur.',
  'levels:difficulty': 'En kısa çözüm, sıra grafiği, simüle oyuncular, zorluk indeksi.',
  'levels:cards': 'İnceleme kartları, zorluk eğrisi, anti-pattern uyarıları.',
  deploy: 'Kontrol, derleme, push; GitHub Pages yayınlar.',
  analyze: 'Olay analizi, 17 veri kalite kontrolü, istatistik, grafikler.',
};

function s1(m: ReportModel): string {
  const claim = m.automation.ownership.split('. ')[0] + '.';
  const levels = m.headline.draftLevels + m.headline.liveLevels;
  return `<p class="claim">${esc(claim)}</p>
<div class="bigs">${big(String(m.headline.candidates), 'üretilen aday')}${big(String(levels), `level (${m.headline.liveLevels} yayında)`)}${big(String(m.headline.mechanics.length), 'ölçülen mekanik')}</div>
<p>Döngü: fikir brief'e, brief adaylara, adaylar çözücü ve simülasyonla ölçüme, ölçüm karar günlüğüne. Yayından sonra gerçek veri aynı döngüye girer.</p>
${panel(flowChart('Döngü', ['Fikir', 'Üretim', 'Ölçüm', 'Karar']))}`;
}

function s2(m: ReportModel): string {
  return `${panel(flowChart('Level hattı', m.pipeline))}
<table><tr><th>Adım</th><th>Ne yapar</th></tr>${m.pipeline.map((p) => `<tr><td><code>${esc(p)}</code></td><td>${esc(COMMAND_NOTES[p] ?? '')}</td></tr>`).join('')}</table>
${panel(flowChart('Üretici döngüsü', m.generatorLoop))}
<p>Üretici kodda level tanımlamaz: brief dosyasından aday üretir, huniyle eler, <code>levels/generated/</code> altına kartlı aday yazar. Sheet'e yalnız tasarımcının seçtiği girer.</p>`;
}

function s3(m: ReportModel): string {
  if (m.ghost.length === 0) return placeholder('Ghost ölçümü', 'npm run levels:difficulty çalıştırılınca dolar.');
  return `<p>Kurallara göre Ghost kısıt <strong>kaldıran</strong> bir öğe: bloklar içinden geçer, hiçbir şey engellenmez (RULES.md §9). Ölçüm de bunu gösteriyor:</p>
<table><tr><th>Level</th><th>İndeks</th><th>Yer değiştirme</th><th>Ghost zorunlu</th><th>Dalgın geçme</th></tr>
${m.ghost.map((r) => `<tr><td>${esc(r.label)}</td><td>${num(r.index)}</td><td>${num(r.repositions)}</td><td>${yesNo(r.ghostRequired)}</td><td>${pct(r.noisyPass)}</td></tr>`).join('')}</table>
<p>Karşılaştırma: Gecko Out'taki Hollow Gecko (level ~797) aynı mekanik; geç ve başka mekaniklerin üstüne bindirilerek veriliyor. Ghost bir <strong>kombinasyon</strong> mekaniği. Çözüm iki yönlü: Ghost'un kendi varyantı (sayaçlı Ghost) ve Ghost'la etkileşen engeller.</p>`;
}

const delta1 = (v: number | null): string => (v === null ? '–' : (v >= 0 ? '+' : '') + v.toFixed(1));
const deltaPts = (v: number | null): string => (v === null ? '–' : `${v >= 0 ? '+' : ''}${Math.round(v * 100)} puan`);

function s4(m: ReportModel): string | string[] {
  if (m.experiments.length === 0) return `<p>Sayaçlı Ghost (RULES.md §13) ve Flip Door (RULES.md §14): iki bağımsız engel fikri aynı hattan geçti: kural, motor, çözücü, simülasyon, hücre kodu, görsel, üretici.</p>
${placeholder('Önce/sonra ölçümü', 'levels/difficulty-sayacsiz.json ve docs/sunum/sunum.json içindeki deney dosyaları gelince dolar: aynı tahtada engelsiz ve engelli indeks, yer değiştirme, kilit payı ve dalgın geçme.')}`;
  const panels = m.experiments
    .map(
      (x) => `<h3>${esc(x.name)}: önce / sonra (${esc(x.pairs.length > 1 ? `en çok değişen tahta, ${x.pairs.length} tahtadan` : 'tek tahta')})</h3>
${[...x.pairs]
        .sort((a, b) => Math.abs((b.after.index ?? 0) - (b.before.index ?? 0)) - Math.abs((a.after.index ?? 0) - (a.before.index ?? 0)))
        .slice(0, 1)
        .map((p) =>
          panel(
            beforeAfterChart(p.label, [
              { label: 'İndeks', before: p.before.index, after: p.after.index },
              { label: 'Yer değiştirme', before: p.before.metrics?.repositions ?? null, after: p.after.metrics?.repositions ?? null },
              { label: 'Kilit payı', before: p.before.metrics?.lockShare ?? null, after: p.after.metrics?.lockShare ?? null },
              { label: 'Dalgın geçme', before: p.before.metrics?.simPass?.noisy25 ?? null, after: p.after.metrics?.simPass?.noisy25 ?? null },
            ]),
          ),
        )
        .join('')}`,
    )
    .join('');
  const s = m.experiments.map((x) => x.summary);
  const rows: [string, (e: (typeof s)[number]) => string][] = [
    ['Kural', (e) => e.facts?.rule ?? '–'],
    ['Veri alanı', (e) => e.facts?.field ?? '–'],
    ['Sheet hücre kodu', (e) => e.facts?.cellCode ?? '–'],
    ['Kilit kaynağı', (e) => e.facts?.lockSource ?? '–'],
    ['Tanıtım cümlesi', (e) => e.facts?.intro ?? '–'],
    ['Ölçülen tahta', (e) => String(e.pairs)],
    ['Δ indeks', (e) => delta1(e.deltaIndex)],
    ['Δ yer değiştirme', (e) => delta1(e.deltaRepositions)],
    ['Δ kilit payı', (e) => deltaPts(e.deltaLock)],
    ['Δ dalgın geçme', (e) => deltaPts(e.deltaNoisyPass)],
    ['Farkı gören ajan', (e) => `${e.discriminating} / ${e.agents.length}`],
  ];
  const first = `<p>Aynı hat, iki bağımsız fikir. Her engel aynı adımlardan geçti: kural maddesi, kural motoru, hızlı ayna, çözücü ve kilit payı, simüle oyuncular, Sheet hücre kodu, görsel ve tanıtım ekranı, üretici bandı. Değişen tek şey fikrin kendisi; ölçüm aynı.</p>
${panels}`;
  const second = `<h3>Aynı hat, iki fikir</h3>
<table><tr><th>Adım</th>${s.map((e) => `<th>${esc(e.name)}</th>`).join('')}</tr>
${rows.map(([name, fn]) => `<tr><td>${esc(name)}</td>${s.map((e) => `<td>${esc(fn(e))}</td>`).join('')}</tr>`).join('')}</table>
<ul>${s.map((e) => `<li>${esc(readExperiment(e))}</li>`).join('')}</ul>`;
  return [first, second];
}

function s5(m: ReportModel): string {
  const s = m.experiments.map((x) => x.summary);
  const obst = `<h3>Sıradaki engeller</h3>
<div class="obst">${m.obstacles.map((o) => `<div class="o"><div class="n">${esc(o.name)}</div><div>${esc(o.rule)}</div><div style="margin-top:8px"><span class="badge${o.inEngine ? ' on' : ''}">${o.inEngine ? 'motorda' : 'planlı'}</span></div></div>`).join('')}</div>`;
  if (s.length === 0) return `${placeholder('Ajan karşılaştırması', 'Deney ölçümleri gelince dolar: beş simüle oyuncunun her deneyde önce/sonra geçme farkı ve çözücüyle uyumu.')}
${obst}`;
  const agents = s[0]!.agents.map((a) => a.agent);
  const cell = (e: (typeof s)[number], a: string): string => {
    const v = e.agents.find((x) => x.agent === a)!;
    const cls = v.verdict === 'ayırt ediyor' ? 'mode-auto' : v.verdict === 'ayırt etmiyor' ? 'mode-manual' : '';
    return `<td>${esc(deltaPts(v.deltaPass))}</td><td class="${cls}">${esc(v.verdict)}${v.agrees === false ? ' (çözücüyle ters)' : ''}</td>`;
  };
  return `<p>Soru: bir engel fikrini elerken simüle oyunculara ne kadar güvenebiliriz? Ölçü: her ajanın engelsiz ve engelli tahtadaki geçme oranı farkı. Fark ${Math.round(DISCRIMINATION_THRESHOLD * 100)} puanın üstündeyse ajan farkı görüyor; yön çözücüyle uyumluysa (indeks artınca geçme düşer) karara girdi verir.</p>
<table><tr><th>Simüle oyuncu</th>${s.map((e) => `<th>${esc(e.name)}: Δ geçme</th><th>Hüküm</th>`).join('')}</tr>
${agents.map((a) => `<tr><td>${esc(s[0]!.agents.find((x) => x.agent === a)!.label)}</td>${s.map((e) => cell(e, a)).join('')}</tr>`).join('')}</table>
<ul>${discriminationConclusion(s).map((c) => `<li>${esc(c)}</li>`).join('')}</ul>
${obst}`;
}

function s6(m: ReportModel): string {
  if (!m.funnel) return placeholder('Üretici hunisi', 'npm run levels:generate çıktıları levels/generated/ altına gelince dolar.');
  const h = m.funnel.highlighted!;
  return `${panel(funnelChart(`${h.name} seed ${h.seed}`, m.funnel.stages, m.funnel.kept))}
<table><tr><th>Brief</th><th>Seed</th><th>Aday</th><th>Tekil</th><th>Tur</th><th>Doğrulanamayan</th><th>Süre</th></tr>
${m.funnel.summaries.map((s) => `<tr><td>${esc(s.name)}</td><td>${s.seed}</td><td>${s.candidates}</td><td>${s.unique}</td><td>${s.rounds}</td><td>${s.unverified}</td><td>${(s.elapsedMs / 1000).toFixed(1)} s</td></tr>`).join('')}</table>
<p>Aynı brief ve seed aynı adayları üretir; her seçilen aday "neden bu bantta" diyen metrik satırıyla gelir.</p>`;
}

function s7(m: ReportModel): string[] {
  const card = (c: ReportModel['pack']['cards'][number]): string =>
    `<div class="card">${c.svg}<div class="cap">${esc(`${c.level.levelId} ${c.level.variant} v${c.level.version} · ${c.sectionLabel} · indeks ${num(c.difficulty?.index)}`)}${c.level.brief?.intent ? `<div class="cap">${esc(c.level.brief.intent)}</div>` : ''}</div></div>`;
  const pages: string[] = [];
  for (let i = 0; i < m.pack.cards.length; i += CARDS_PER_PAGE) pages.push(`<div class="cards">${m.pack.cards.slice(i, i + CARDS_PER_PAGE).map(card).join('')}</div>`);
  const first = `${panel(curveChart('Zorluk eğrisi', m.pack.curve))}\n${pages[0] ?? ''}`;
  return [first, ...pages.slice(1)];
}

function s8(m: ReportModel): string {
  if (!m.real) return placeholder('Gerçek veri', 'Henüz yok. Ölçüm planı: medyan deneme, ilk denemede geçme, "az kaldı" kayıpları; 10 oyuncuda ön sonuç, 30 oyuncuda tam.');
  return `<p><span class="badge">${esc(m.real.label)}</span> &nbsp; ${m.real.players} oyuncu.</p>
<table><tr><th>Level</th><th>Oyuncu</th><th>Deneme</th><th>Medyan deneme</th><th>İlk denemede geçme</th></tr>
${m.real.rows.map((r) => `<tr><td>${esc(`${r.levelId} ${r.variant} v${r.version}`)}</td><td>${r.players}</td><td>${r.attempts}</td><td>${num(r.medianAttempts)}</td><td>${pct(r.firstTryPass)}</td></tr>`).join('')}</table>
${m.real.tier === 'descriptive' ? '<p>Bu katmanda karşılaştırma cümlesi kurulmaz; sayılar yalnız betimler. 10 oyuncuda ön sonuç, 30 oyuncuda tam.</p>' : ''}`;
}

function s9(m: ReportModel): string[] {
  const a = m.automation;
  const first = `<div class="bigs">${a.big.map((b) => big(b.value, b.label)).join('')}</div>
<h3>Bugün otomatik, bugün elle</h3>
<table><tr><th>Adım</th><th></th><th>Komut</th></tr>
${a.rows.map((r) => `<tr><td>${esc(r.step)}</td><td class="${r.mode === 'otomatik' ? 'mode-auto' : 'mode-manual'}">${r.mode}</td><td>${r.command ? `<code>${esc(r.command)}</code>` : ''}</td></tr>`).join('')}</table>
<h3>Döngü süresi</h3>
<ul>${a.cycle.map((c) => `<li>${esc(c)}</li>`).join('')}</ul>`;
  const second = `<h3>Bir problem çözme zinciri</h3>
${panel(flowChart('Ghost bulgusu', a.chain.map((c) => c.title)))}
<ul>${a.chain.map((c) => `<li><strong>${esc(c.title)}:</strong> <span class="evidence">${esc(c.evidence)}</span></li>`).join('')}</ul>
<p class="evidence">${esc(a.secondExample)}</p>
<h3>Yapılanlar ve iterasyonlar</h3>
<table><tr><th>Adım</th><th>Neden</th><th>Sonuç</th></tr>
${a.iterations.map((i) => `<tr><td><strong>${esc(i.title)}</strong></td><td>${esc(i.why)}</td><td>${esc(i.result)}</td></tr>`).join('')}</table>
<h3>Canlıda otomasyon haritası</h3>
<table><tr><th>Otomasyon</th><th>Tetik</th><th>Bugün</th><th>Canlıda</th><th>Ölçüt</th></tr>
${a.production.map((p) => `<tr><td><strong>${esc(p.title)}</strong></td><td>${esc(p.trigger)}</td><td>${esc(p.today)}</td><td>${esc(p.live)}</td><td>${esc(p.measure)}</td></tr>`).join('')}</table>
<h3>Sıradaki üç otomasyon</h3>
<div class="nexts">${a.next.map((n) => `<div class="x"><div class="t">${esc(n.title)}</div><div>Neye dayanır: ${esc(n.basis)}</div><div>Neyi ölçer: ${esc(n.measures)}</div></div>`).join('')}</div>
<div class="own">${esc(a.ownership)}</div>
<h3>Dürüst sınırlar</h3>
<ul>${a.limits.map((c) => `<li>${esc(c)}</li>`).join('')}</ul>`;
  return [first, second];
}

function s10(m: ReportModel): string {
  const remaining = m.obstacles.filter((o) => !o.inEngine).map((o) => o.name);
  return `<ul>
<li><strong>Kalan engeller:</strong> ${esc(remaining.length ? remaining.join(', ') : 'yok')}; her biri kural → motor → çözücü → simülasyon → görsel → üretici zinciriyle.</li>
<li><strong>Kalibrasyon:</strong> gerçek medyan denemeyle zorluk ağırlıkları (<code>npm run levels:difficulty -- --calibrate</code>); 30 oyuncuda tam uyum.</li>
<li><strong>A/B planı:</strong> L07 varyant testi ve SRM kontrolü <code>npm run analyze</code> içinde hazır; 10 oyuncuda ön sonuç, 30 oyuncuda karar.</li>
</ul>`;
}

export function renderSections(m: ReportModel): string[] {
  return [s1, s2, s3, s4, s5, s6, s7, s8, s9, s10].map((f, i) => section(i + 1, f(m)));
}
