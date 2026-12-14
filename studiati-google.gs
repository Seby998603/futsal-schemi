// Registro «Ho studiato questo schema» di Futsal Schemi.
// Va incollato in un Foglio Google: Estensioni → Apps Script, poi «Esegui il deployment» come App web
// (Esegui come: me · Chi può accedere: chiunque). L'indirizzo dell'app web va in config.js, alla voce «studiati».

const FOGLIO = 'Studiati';

function foglio() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  let sh = ss.getSheetByName(FOGLIO);
  if (!sh) {
    sh = ss.insertSheet(FOGLIO);
    sh.appendRow(['Quando', 'Giocatore', 'Schema', 'Titolo', 'Versione']);
    sh.setFrozenRows(1);
  }
  return sh;
}

function risposta(o) {
  return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON);
}

// un giocatore segna uno schema come studiato
function doPost(e) {
  let d = {};
  try { d = JSON.parse(e.postData.contents); } catch (err) { return risposta({ ok: false }); }
  const testo = (v, n) => String(v || '').trim().slice(0, n);
  const nome = testo(d.nome, 30), schema = testo(d.schema, 40);
  if (!nome || !schema) return risposta({ ok: false });
  const lock = LockService.getScriptLock();
  lock.waitLock(5000);
  try {
    // l'apostrofo tiene la versione come testo (altrimenti Fogli la trasforma in data)
    foglio().appendRow([new Date(), nome, schema, testo(d.titolo, 80), "'" + testo(d.versione, 40)]);
  } finally {
    lock.releaseLock();
  }
  return risposta({ ok: true });
}

// l'allenatore legge chi ha studiato (tutti gli schemi o uno solo: ?schema=…)
function doGet(e) {
  const schema = e && e.parameter && e.parameter.schema;
  const righe = foglio().getDataRange().getValues().slice(1)
    .filter(r => r[1] && (!schema || String(r[2]) === schema))
    .map(r => ({ quando: r[0] instanceof Date ? r[0].toISOString() : String(r[0]), nome: String(r[1]), schema: String(r[2]), versione: String(r[4]) }));
  return risposta({ ok: true, righe: righe });
}
