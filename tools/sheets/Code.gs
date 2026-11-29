// Ghost Block prototipi: Google Sheet web uygulaması.
// doGet: ?action=levels -> index satırları ve ızgara sekmeleri (ham hücreler).
//        ?action=events -> events sekmesindeki satırlar.
// doPost: gövdedeki olay(lar)ı events sekmesine ekler. Eşzamanlı yazma için kilit kullanır.
// Dağıtım adımları README.md'de.

var INDEX_SHEET = 'index';
var EVENTS_SHEET = 'events';
var README_SHEET = 'README';

var INDEX_FIELDS = [
  'levelId', 'order', 'variant', 'version', 'status', 'sheet', 'width', 'height', 'timeLimitSec',
  'section', 'targetMedianAttempts', 'targetFirstTryPass', 'predictedIndex', 'intent', 'notes',
];

var EVENT_FIELDS = [
  'ts', 'playerId', 'sessionId', 'build', 'isTest', 'experienced', 'event', 'levelId', 'levelVersion',
  'variant', 'order', 'attemptNo', 'result', 'preTouchMs', 'durationMs', 'moves', 'timeLeftMs',
  'blocksLeft', 'exitTimesMs', 'lastGateOpenMs', 'ghostPasses', 'device', 'schemaVersion', 'moveLog', 'moveLogDropped',
  'receivedAt',
];

// Sheets hücre sınırı 50 000 karakter; uzun hamle kaydı kırpılır ve işaretlenir.
var MAX_CELL_CHARS = 49000;

function doGet(e) {
  var action = (e && e.parameter && e.parameter.action) || 'levels';
  var body;
  if (action === 'levels') body = readLevels();
  else if (action === 'events') body = readEvents();
  else body = { error: 'Bilinmeyen action: ' + action };
  return json_(body);
}

function doPost(e) {
  var lock = LockService.getScriptLock();
  lock.waitLock(15000);
  try {
    var data = JSON.parse(e.postData.contents);
    var events = Array.isArray(data) ? data : data.events ? data.events : [data];
    var sheet = ensureSheet_(EVENTS_SHEET, EVENT_FIELDS);
    // Sütun sırası sekmedeki başlıktan okunur: eski sekmelere yeni sütunlar sona eklenmiş olabilir.
    var header = sheet.getRange(1, 1, 1, sheet.getLastColumn()).getValues()[0].map(function (h) { return String(h).trim(); });
    var now = new Date().toISOString();
    var rows = events.map(function (ev) {
      return header.map(function (f) {
        if (f === 'receivedAt') return now;
        var v = ev[f];
        if (v === undefined || v === null) return '';
        if (typeof v === 'object') v = JSON.stringify(v);
        if (typeof v === 'string' && v.length > MAX_CELL_CHARS) v = v.slice(0, MAX_CELL_CHARS) + '…#truncated';
        return v;
      });
    });
    if (rows.length > 0) {
      sheet.getRange(sheet.getLastRow() + 1, 1, rows.length, header.length).setValues(rows);
    }
    return json_({ ok: true, added: rows.length });
  } catch (err) {
    return json_({ ok: false, error: String(err) });
  } finally {
    lock.releaseLock();
  }
}

function readLevels() {
  var ss = SpreadsheetApp.getActive();
  var idx = ss.getSheetByName(INDEX_SHEET);
  if (!idx) return { error: "'" + INDEX_SHEET + "' sekmesi yok. Önce setupTemplate çalıştırın." };
  var values = idx.getDataRange().getDisplayValues();
  if (values.length < 2) return { index: [], sheets: {}, fetchedAt: new Date().toISOString() };
  var header = values[0].map(function (h) { return String(h).trim(); });
  var rows = [];
  for (var i = 1; i < values.length; i++) {
    var row = values[i];
    var empty = row.every(function (v) { return String(v).trim() === ''; });
    if (empty) continue;
    var obj = {};
    header.forEach(function (h, j) { if (h) obj[h] = String(row[j] === undefined ? '' : row[j]); });
    rows.push(obj);
  }
  var sheets = {};
  rows.forEach(function (r) {
    var name = String(r.sheet || '').trim();
    if (!name || sheets[name]) return;
    var sh = ss.getSheetByName(name);
    if (sh) sheets[name] = sh.getDataRange().getDisplayValues();
  });
  return { index: rows, sheets: sheets, fetchedAt: new Date().toISOString() };
}

function readEvents() {
  var sheet = SpreadsheetApp.getActive().getSheetByName(EVENTS_SHEET);
  if (!sheet) return { events: [] };
  var values = sheet.getDataRange().getValues();
  if (values.length < 2) return { events: [] };
  var header = values[0];
  var events = [];
  for (var i = 1; i < values.length; i++) {
    var obj = {};
    header.forEach(function (h, j) { obj[h] = values[i][j]; });
    events.push(obj);
  }
  return { events: events };
}

/** Bir kez elle çalıştırılır: index, events ve README sekmelerini başlıklarıyla oluşturur. */
function setupTemplate() {
  ensureSheet_(INDEX_SHEET, INDEX_FIELDS);
  ensureSheet_(EVENTS_SHEET, EVENT_FIELDS);
  var readme = ensureSheet_(README_SHEET, ['Hücre kodları']);
  var lines = [
    ['Her level bir sekmedir (L01 … L16, L07a/L07b/L07c). Tahta B2 hücresinden başlar; A sütunu, 1. satır ve tahtanın sağındaki sütun ile altındaki satır çerçevedir.'],
    ['Genişlik ve yükseklik index sekmesindeki width/height sütunlarından okunur.'],
    [''],
    ['Kod', 'Anlam'],
    ['boş ya da .', 'zemin'],
    ['#', 'duvar'],
    ['r1 b2 g3 y1 p2', 'blok: renk harfi (r b g y p) + numara. Aynı kodlu hücreler tek bloktur'],
    ['r1*', 'ghost: blok koduna yıldız (bloğun her hücresinde)'],
    ['g1*3', 'sayaçlı ghost: yıldızdan sonra sayı (her hücrede aynı); o kadar blok çıkınca hayalet katılaşır'],
    ['r', 'çerçevede kırmızı çıkış. Bitişik aynı kodlu çerçeve hücreleri tek çıkıştır'],
    ['r3', 'Ice Door: çıkış rengi + sayı'],
    ['r~', 'Flip Door: çıkış rengi + ~. Kapalı başlar, her blok çıkışında açılır ya da kapanır'],
    ['#r>', 'iç duvarda çıkış: # + renk (+ Ice Door sayısı ya da ~) + yön oku (^ v < >, bloğun gidiş yönü)'],
    ['S2', 'Shutter: hücreye ikinci kelime olarak, örn. "g3 S2". Aynı kodlu hücreler bölgeyi oluşturur, dikdörtgen olmalı. Aynı sayılı iki örtü: S2a, S2b'],
  ];
  readme.getRange(2, 1, lines.length, 2).setValues(lines.map(function (l) { return [l[0] || '', l[1] || '']; }));
}

/**
 * Level içe aktarma. 'import' sekmesinin A1 hücresindeki JSON'u okur:
 * {"index":[{levelId,order,variant,version,status,sheet,width,height,timeLimitSec,section,...}], "sheets":{"L01":[["",...],...]}}
 * index'te aynı levelId+variant varsa satır güncellenir, yoksa eklenir. Sekme varsa içeriği silinip yeniden yazılır.
 * JSON'u 'npm run levels:to-sheet -- dosya.json' üretir. Editörden elle çalıştırılır.
 */
function importLevels() {
  var ss = SpreadsheetApp.getActive();
  var importSheet = ss.getSheetByName('import');
  if (!importSheet) throw new Error("'import' adlı sekme yok. Oluşturup JSON'u A1 hücresine yapıştırın.");
  var text = String(importSheet.getRange('A1').getValue() || '').trim();
  if (!text) throw new Error("'import' sekmesinin A1 hücresi boş.");
  var data = JSON.parse(text);
  var idx = ensureSheet_(INDEX_SHEET, INDEX_FIELDS);
  var header = idx.getRange(1, 1, 1, Math.max(idx.getLastColumn(), INDEX_FIELDS.length)).getValues()[0].map(function (h) { return String(h).trim(); });
  var rows = idx.getLastRow() > 1 ? idx.getRange(2, 1, idx.getLastRow() - 1, header.length).getValues() : [];
  var col = function (name) { return header.indexOf(name); };
  var updated = 0, added = 0;
  (data.index || []).forEach(function (row) {
    var values = header.map(function (h) { return row[h] === undefined ? '' : row[h]; });
    var found = -1;
    for (var i = 0; i < rows.length; i++) {
      if (String(rows[i][col('levelId')]) === String(row.levelId) && String(rows[i][col('variant')]) === String(row.variant)) { found = i; break; }
    }
    if (found >= 0) {
      idx.getRange(found + 2, 1, 1, header.length).setValues([values]);
      updated++;
    } else {
      idx.appendRow(values);
      rows.push(values);
      added++;
    }
  });
  var sheetsWritten = 0;
  Object.keys(data.sheets || {}).forEach(function (name) {
    var grid = data.sheets[name];
    var sheet = ss.getSheetByName(name);
    if (!sheet) sheet = ss.insertSheet(name);
    sheet.clearContents();
    var cols = Math.max.apply(null, grid.map(function (r) { return r.length; }));
    var padded = grid.map(function (r) { var c = r.slice(); while (c.length < cols) c.push(''); return c; });
    if (padded.length > 0 && cols > 0) sheet.getRange(1, 1, padded.length, cols).setValues(padded);
    sheetsWritten++;
  });
  SpreadsheetApp.flush();
  var msg = 'index: ' + updated + ' güncellendi, ' + added + ' eklendi; ' + sheetsWritten + ' sekme yazıldı.';
  Logger.log(msg);
  return msg;
}

/** Sekmeyi ve başlığı garantiler. Başlık varsa eksik sütunlar sona eklenir (elle düzeltme gerekmez). */
function ensureSheet_(name, header) {
  var ss = SpreadsheetApp.getActive();
  var sheet = ss.getSheetByName(name);
  if (!sheet) sheet = ss.insertSheet(name);
  var width = Math.max(sheet.getLastColumn(), 1);
  var first = sheet.getRange(1, 1, 1, width).getValues()[0].map(function (v) { return String(v).trim(); });
  var hasHeader = first.some(function (v) { return v !== ''; });
  if (!hasHeader) {
    sheet.getRange(1, 1, 1, header.length).setValues([header]);
    sheet.setFrozenRows(1);
    return sheet;
  }
  var existing = first.filter(function (v) { return v !== ''; });
  var missing = header.filter(function (h) { return existing.indexOf(h) < 0; });
  if (missing.length > 0) {
    sheet.getRange(1, existing.length + 1, 1, missing.length).setValues([missing]);
  }
  return sheet;
}

function json_(body) {
  return ContentService.createTextOutput(JSON.stringify(body)).setMimeType(ContentService.MimeType.JSON);
}
