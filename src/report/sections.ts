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
  Sheet: "Tasarımcı level'ları tek bir Google Sheet'te hücre kodlarıyla çizer; brief alanları aynı satırda durur.",
  'levels:pull': "Sheet'teki level'ları projeye çeker. Bir level'ın yerleşimi sürüm numarası artmadan değişmişse komut durur ve nerede değiştiğini söyler.",
  'levels:check': 'Her level şemadan geçer ve çözücü çözümü arar. Çözümsüz bir level varsa yayın durur.',
  'levels:difficulty': 'Her level için en kısa çözümü, çıkış sırası grafiğini ve simüle oyuncuların geçme oranını hesaplar; bunlardan bir zorluk indeksi çıkarır.',
  'levels:cards': 'Her level için bir inceleme kartı, paketin zorluk eğrisi ve anti-pattern uyarıları üretir.',
  deploy: "Testleri ve derlemeyi çalıştırır, level değişikliklerini commit'ler ve push eder; GitHub Pages yayınlar.",
  analyze: 'Gerçek oyuncu olaylarını okur, on yedi veri kalite kontrolünden geçirir, istatistik ve grafikleri üretir.',
};

function s1(m: ReportModel): string {
  const claim = m.automation.ownership.split('. ')[0] + '.';
  const levels = m.headline.draftLevels + m.headline.liveLevels;
  return `<p class="claim">${esc(claim)}</p>
<div class="bigs">${big(String(m.headline.candidates), 'üretilen aday')}${big(String(levels), `level (${m.headline.liveLevels} yayında)`)}${big(String(m.headline.mechanics.length), 'ölçülen mekanik')}</div>
<p>Çalışmanın omurgası dört adımlık bir döngü. Bir fikir önce bir brief'e dönüşüyor; üretici o brief'ten aday level'lar çıkarıyor; adaylar çözücü ve simüle oyuncularla ölçülüyor; ölçüm de gerekçesiyle karar günlüğüne yazılıyor. Oyun yayına çıktıktan sonra gerçek oyuncu verisi aynı döngüye giriyor ve ayar kararlarını besliyor.</p>
${panel(flowChart('Döngü', ['Fikir', 'Üretim', 'Ölçüm', 'Karar']))}`;
}

function s2(m: ReportModel): string {
  return `${panel(flowChart('Level hattı', m.pipeline))}
<p>Hat yedi adımdan oluşuyor. Her adım tek bir komut; aşağıdaki tabloda her birinin ne yaptığını yazdım.</p>
<table><tr><th>Adım</th><th>Ne yapar</th></tr>${m.pipeline.map((p) => `<tr><td><code>${esc(p)}</code></td><td>${esc(COMMAND_NOTES[p] ?? '')}</td></tr>`).join('')}</table>
${panel(flowChart('Üretici döngüsü', m.generatorLoop))}
<p>Üretici kodun içinde level tanımlamıyor. Bir brief dosyasından aday üretiyor, bu adayları bir eleme hunisinden geçiriyor ve kalanları kartlarıyla birlikte ayrı bir klasöre yazıyor. Sheet'e yalnız tasarımcının seçtiği aday giriyor; son söz her zaman tasarımcıda.</p>`;
}

function s3(m: ReportModel): string {
  if (m.ghost.length === 0) return placeholder('Ghost ölçümü', 'Bu bölüm zorluk raporu üretildiğinde dolacak.');
  return `<p>Paketin yeni engeli Ghost Block'tu. Kurallara bakınca Ghost'un aslında kısıt eklemediğini, tam tersine kısıt kaldırdığını fark ettim: bloklar hayaletin içinden geçiyor, hiçbir şey engellenmiyor. Ölçüm de bunu doğruladı. Aşağıdaki tabloda hayalet olan her level için zorluk indeksini, en kısa çözümdeki yer değiştirme sayısını, hayaletten geçmenin zorunlu olup olmadığını ve dalgın simüle oyuncunun geçme oranını görebilirsiniz.</p>
<table><tr><th>Level</th><th>İndeks</th><th>Yer değiştirme</th><th>Ghost zorunlu</th><th>Dalgın geçme</th></tr>
${m.ghost.map((r) => `<tr><td>${esc(r.label)}</td><td>${num(r.index)}</td><td>${num(r.repositions)}</td><td>${yesNo(r.ghostRequired)}</td><td>${pct(r.noisyPass)}</td></tr>`).join('')}</table>
<p>Gecko Out'taki Hollow Gecko aynı mekaniği kullanıyor ve onu çok geç, başka mekaniklerin üstüne bindirerek veriyor. Bu bana Ghost'un tek başına değil, bir kombinasyon mekaniği olarak çalıştığını düşündürdü. Bu yüzden iki yönde ilerledim: Ghost'un kendi varyantını tasarladım (sayaçlı Ghost) ve Ghost'la etkileşen başka engelleri hatta soktum.</p>`;
}

const delta1 = (v: number | null): string => (v === null ? '–' : (v >= 0 ? '+' : '') + v.toFixed(1));
const deltaPts = (v: number | null): string => (v === null ? '–' : `${v >= 0 ? '+' : ''}${Math.round(v * 100)} puan`);

function s4(m: ReportModel): string | string[] {
  if (m.experiments.length === 0) return `<p>İki bağımsız engel fikrini, sayaçlı Ghost'u ve Flip Door'u, aynı hattan geçirdim: kural maddesi, kural motoru, çözücü, simülasyon, hücre kodu, görsel ve üretici.</p>
${placeholder('Önce/sonra ölçümü', 'Bu bölüm, aynı tahtaların engelsiz ve engelli ölçümleri üretildiğinde dolacak.')}`;
  const panels = m.experiments
    .map(
      (x) => `<h3>${esc(x.name)}: aynı tahta, engelsiz ve engelli</h3>
<p>${esc(x.pairs.length > 1 ? `${x.pairs.length} tahta ölçüldü; aşağıda en çok değişen tahtayı gösteriyorum.` : 'Tek tahta ölçüldü.')}</p>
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
    ['Kuralın yazıldığı bölüm', (e) => e.facts?.rule ?? '–'],
    ['Level verisindeki alan', (e) => e.facts?.field ?? '–'],
    ["Sheet'teki hücre kodu", (e) => e.facts?.cellCode ?? '–'],
    ['Oyunu kilitleyebilen durum', (e) => e.facts?.lockSource ?? '–'],
    ['Tanıtım ekranındaki cümle', (e) => e.facts?.intro ?? '–'],
    ['Ölçülen tahta sayısı', (e) => String(e.pairs)],
    ['Zorluk indeksindeki değişim', (e) => delta1(e.deltaIndex)],
    ['Yer değiştirme sayısındaki değişim', (e) => delta1(e.deltaRepositions)],
    ['Kilit payındaki değişim', (e) => deltaPts(e.deltaLock)],
    ['Dalgın oyuncunun geçme oranındaki değişim', (e) => deltaPts(e.deltaNoisyPass)],
    ['Farkı gören simüle oyuncu', (e) => `${e.discriminating} / ${e.agents.length}`],
  ];
  const first = `<p>İki bağımsız engel fikrini aynı hattan geçirdim. Her ikisi de aynı adımlardan geçti: önce kural maddesi yazıldı, sonra kural motoru ve onun hızlı aynası değişti, çözücü kilit payını ölçmeye başladı, simüle oyuncular koştu, Sheet'e bir hücre kodu, oyuna bir görsel ve tanıtım ekranı, üreticiye bir bant eklendi. Değişen tek şey fikrin kendisiydi; ölçüm yöntemi ikisinde de aynıydı. Aşağıdaki grafiklerde aynı tahtanın engelsiz ve engelli halini karşılaştırıyorum.</p>
${panels}`;
  const second = `<h3>İki deney yan yana</h3>
<p>Aşağıdaki tablo iki deneyi adım adım karşılaştırıyor. İlk beş satır her engelin hatta nasıl girdiğini, sonraki satırlar engelin tahtaya ne eklediğini gösteriyor.</p>
<table><tr><th>Adım</th>${s.map((e) => `<th>${esc(e.name)}</th>`).join('')}</tr>
${rows.map(([name, fn]) => `<tr><td>${esc(name)}</td>${s.map((e) => `<td>${esc(fn(e))}</td>`).join('')}</tr>`).join('')}</table>
<ul>${s.map((e) => `<li>${esc(readExperiment(e))}</li>`).join('')}</ul>`;
  return [first, second];
}

function s5(m: ReportModel): string {
  const s = m.experiments.map((x) => x.summary);
  const obst = `<h3>Sıradaki engeller</h3>
<p>Flip Door motora girdi; aşağıdaki diğer üç engel planlı ve her biri aynı hattan geçecek.</p>
<div class="obst">${m.obstacles.map((o) => `<div class="o"><div class="n">${esc(o.name)}</div><div>${esc(o.rule)}</div><div style="margin-top:8px"><span class="badge${o.inEngine ? ' on' : ''}">${o.inEngine ? 'motorda' : 'planlı'}</span></div></div>`).join('')}</div>`;
  if (s.length === 0) return `${placeholder('Simüle oyuncu karşılaştırması', 'Bu bölüm deney ölçümleri üretildiğinde dolacak.')}
${obst}`;
  const agents = s[0]!.agents.map((a) => a.agent);
  const cell = (e: (typeof s)[number], a: string): string => {
    const v = e.agents.find((x) => x.agent === a)!;
    const cls = v.verdict === 'ayırt ediyor' ? 'mode-auto' : v.verdict === 'ayırt etmiyor' ? 'mode-manual' : '';
    return `<td>${esc(deltaPts(v.deltaPass))}</td><td class="${cls}">${esc(v.verdict)}${v.agrees === false ? ' (çözücüyle ters)' : ''}</td>`;
  };
  return `<p>Bu bölümde şu soruya cevap arıyorum: bir engel fikrini elerken simüle oyunculara ne kadar güvenebilirim? Ölçüm basit. Her simüle oyuncunun engelsiz ve engelli tahtadaki geçme oranını karşılaştırıyorum. Fark ${Math.round(DISCRIMINATION_THRESHOLD * 100)} puanın üstündeyse o oyuncu engeli fark ediyor demektir; farkın yönü çözücünün indeksiyle aynıysa, yani engel zorlaştırınca geçme düşüyorsa, o oyuncunun sonucu karara girebilir.</p>
<table><tr><th>Simüle oyuncu</th>${s.map((e) => `<th>${esc(e.name)}: geçme oranı değişimi</th><th>Sonuç</th>`).join('')}</tr>
${agents.map((a) => `<tr><td>${esc(s[0]!.agents.find((x) => x.agent === a)!.label)}</td>${s.map((e) => cell(e, a)).join('')}</tr>`).join('')}</table>
<ul>${discriminationConclusion(s).map((c) => `<li>${esc(c)}</li>`).join('')}</ul>
${obst}`;
}

function s6(m: ReportModel): string {
  if (!m.funnel) return placeholder('Üretici hunisi', 'Bu bölüm üretici en az bir brief için çalıştığında dolacak.');
  const h = m.funnel.highlighted!;
  return `<p>Üretici bir brief dosyasından yüzlerce aday üretiyor ve her adayı yedi aşamalı bir huniden geçiriyor: şema, çözülebilirlik, en kısa çözüm, kilit, zorluk bantları, simülasyon ve çeşitlilik. Aşağıdaki huni en kalabalık brief'in sayılarını gösteriyor; tablo ise her brief için kaç aday üretildiğini, kaçının tekil olduğunu ve ne kadar sürdüğünü listeliyor.</p>
${panel(funnelChart(`${h.name} seed ${h.seed}`, m.funnel.stages, m.funnel.kept))}
<table><tr><th>Brief</th><th>Seed</th><th>Aday</th><th>Tekil</th><th>Tur</th><th>Doğrulanamayan</th><th>Süre</th></tr>
${m.funnel.summaries.map((s) => `<tr><td>${esc(s.name)}</td><td>${s.seed}</td><td>${s.candidates}</td><td>${s.unique}</td><td>${s.rounds}</td><td>${s.unverified}</td><td>${(s.elapsedMs / 1000).toFixed(1)} s</td></tr>`).join('')}</table>
<p>Aynı brief ve aynı tohum her seferinde aynı adayları üretiyor; böylece bir sonuç tekrar edilebiliyor. Seçilen her aday, hangi bantta neden kaldığını söyleyen bir metrik satırıyla geliyor.</p>`;
}

function s7(m: ReportModel): string[] {
  const card = (c: ReportModel['pack']['cards'][number]): string =>
    `<div class="card">${c.svg}<div class="cap">${esc(`${c.level.levelId} ${c.level.variant} v${c.level.version} · ${c.sectionLabel} · indeks ${num(c.difficulty?.index)}`)}${c.level.brief?.intent ? `<div class="cap">${esc(c.level.brief.intent)}</div>` : ''}</div></div>`;
  const pages: string[] = [];
  for (let i = 0; i < m.pack.cards.length; i += CARDS_PER_PAGE) pages.push(`<div class="cards">${m.pack.cards.slice(i, i + CARDS_PER_PAGE).map(card).join('')}</div>`);
  const first = `<p>Paketteki her level'ın kartı aşağıda: tahta resmi, bölümü ve tahmini zorluk indeksi. İlk grafik paketin zorluk eğrisini gösteriyor; sırayla hangi level'ın ne kadar zor olduğunu ve bölüm hedeflerinden nerede ayrıştığını buradan okuyabilirsiniz.</p>\n${panel(curveChart('Zorluk eğrisi', m.pack.curve))}\n${pages[0] ?? ''}`;
  return [first, ...pages.slice(1)];
}

function s8(m: ReportModel): string {
  if (!m.real) return placeholder('Gerçek veri', 'Henüz gerçek oyuncu verisi yok. Veri gelince her level için medyan deneme sayısı, ilk denemede geçme oranı ve "az kaldı" kayıpları burada görünecek; on oyuncuda ön sonuç, otuz oyuncuda tam sonuç sayacağım.');
  return `<p>Şu ana kadar ${m.real.players} oyuncu oynadı; bu örneklemi "${esc(m.real.label)}" katmanında sayıyorum. Tablo her level için oyuncu ve deneme sayısını, medyan denemeyi ve ilk denemede geçme oranını gösteriyor.</p>
<table><tr><th>Level</th><th>Oyuncu</th><th>Deneme</th><th>Medyan deneme</th><th>İlk denemede geçme</th></tr>
${m.real.rows.map((r) => `<tr><td>${esc(`${r.levelId} ${r.variant} v${r.version}`)}</td><td>${r.players}</td><td>${r.attempts}</td><td>${num(r.medianAttempts)}</td><td>${pct(r.firstTryPass)}</td></tr>`).join('')}</table>
${m.real.tier === 'descriptive' ? '<p>Bu örneklemle karşılaştırma cümlesi kurmuyorum; sayılar yalnız durumu betimliyor. On oyuncuda ön sonuç, otuz oyuncuda tam sonuç diyeceğim.</p>' : ''}`;
}

function s9(m: ReportModel): string[] {
  const a = m.automation;
  const first = `<div class="bigs">${a.big.map((b) => big(b.value, b.label)).join('')}</div>
<p>Bu bölümde hattın hangi adımlarının bugün otomatik koştuğunu, hangilerinin elle yapıldığını ve canlıda nelerin otomatikleşebileceğini anlatıyorum.</p>
<h3>Bugün otomatik olan ve elle yapılan adımlar</h3>
<table><tr><th>Adım</th><th>Nasıl</th><th>Komut</th></tr>
${a.rows.map((r) => `<tr><td>${esc(r.step)}</td><td class="${r.mode === 'otomatik' ? 'mode-auto' : 'mode-manual'}">${r.mode}</td><td>${r.command ? `<code>${esc(r.command)}</code>` : ''}</td></tr>`).join('')}</table>
<h3>Döngü ne kadar sürüyor</h3>
<ul>${a.cycle.map((c) => `<li>${esc(c)}</li>`).join('')}</ul>`;
  const second = `<h3>Bir problemin çözüm zinciri</h3>
<p>Ghost bulgusu bu hattın nasıl çalıştığını en iyi anlatan örnek. Ölçümden teşhise, teşhisten tasarıma ve yan etkilerine kadar her adım bir kayda dayanıyor.</p>
${panel(flowChart('Ghost bulgusu', a.chain.map((c) => c.title)))}
<ul>${a.chain.map((c) => `<li><strong>${esc(c.title)}.</strong> ${esc(c.evidence)}</li>`).join('')}</ul>
<p class="evidence">${esc(a.secondExample)}</p>
<h3>Yapılanlar ve iterasyonlar</h3>
<p>Aşağıdaki tablo çalışmanın adımlarını sırayla anlatıyor: her adıma neden ihtiyaç duyduğumu ve sonunda ne çıktığını.</p>
<table><tr><th>Adım</th><th>Neden gerekti</th><th>Ne çıktı</th></tr>
${a.iterations.map((i) => `<tr><td><strong>${esc(i.title)}</strong></td><td>${esc(i.why)}</td><td>${esc(i.result)}</td></tr>`).join('')}</table>
<h3>Canlıda otomasyon haritası</h3>
<p>Bu tablo, aynı hat canlı bir oyunda çalışsaydı nelerin kendiliğinden koşabileceğini gösteriyor. Her satırda otomasyonu neyin tetiklediğini, bugün nasıl yapıldığını, canlıda nasıl çalışacağını ve başarısının neyle ölçüleceğini yazdım.</p>
<table><tr><th>Otomasyon</th><th>Neyle tetiklenir</th><th>Bugün nasıl yapılıyor</th><th>Canlıda nasıl çalışır</th><th>Neyle ölçülür</th></tr>
${a.production.map((p) => `<tr><td><strong>${esc(p.title)}</strong></td><td>${esc(p.trigger)}</td><td>${esc(p.today)}</td><td>${esc(p.live)}</td><td>${esc(p.measure)}</td></tr>`).join('')}</table>
<h3>Sıradaki üç otomasyon</h3>
<div class="nexts">${a.next.map((n) => `<div class="x"><div class="t">${esc(n.title)}</div><div>${esc(n.basis)}</div><div style="margin-top:4px">${esc(n.measures)}</div></div>`).join('')}</div>
<div class="own">${esc(a.ownership)}</div>
<h3>Bu çalışmanın sınırları</h3>
<ul>${a.limits.map((c) => `<li>${esc(c)}</li>`).join('')}</ul>`;
  return [first, second];
}

function s10(m: ReportModel): string {
  const remaining = m.obstacles.filter((o) => !o.inEngine).map((o) => o.name);
  return `<p>Buradan sonra üç şey yapmak istiyorum.</p>
<ul>
<li>${esc(remaining.length ? `Planlı engelleri (${remaining.join(', ')}) sırayla aynı hattan geçirmek: önce kural, sonra motor, çözücü, simülasyon, görsel ve üretici.` : 'Planlı engel kalmadı; sıradaki fikirler aynı hattan geçecek.')}</li>
<li>Gerçek oyuncu verisi gelince zorluk indeksinin ağırlıklarını gerçek medyan denemeyle kalibre etmek. Komut hazır (<code>npm run levels:difficulty -- --calibrate</code>); otuz oyuncuda tam uyum bekliyorum.</li>
<li>Yedinci level'daki varyant testini yürütmek. Varyant karşılaştırması ve dağılım kontrolü analiz komutunun içinde hazır; on oyuncuda ön sonuç, otuz oyuncuda karar vereceğim.</li>
</ul>`;
}

export function renderSections(m: ReportModel): string[] {
  return [s1, s2, s3, s4, s5, s6, s7, s8, s9, s10].map((f, i) => section(i + 1, f(m)));
}
