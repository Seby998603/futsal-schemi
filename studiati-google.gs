// Registro di Futsal Schemi: «Ho studiato questo schema» e risposte alle convocazioni.
// Va incollato in un Foglio Google: Estensioni → Apps Script, poi «Esegui il deployment» come App web
// (Esegui come: me · Chi può accedere: chiunque). L'indirizzo dell'app web va in config.js, alla voce «studiati».
// Se lo script era già installato: incolla questa versione e fai «Gestisci deployment» → modifica → Nuova versione
// (così l'indirizzo resta lo stesso).

const FOGLIO = 'Studiati', PRESENZE = 'Presenze';
const RISPOSTE = ['si', 'forse', 'no'];

function foglio(nome) {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  let sh = ss.getSheetByName(nome);
  if (!sh) {
    sh = ss.insertSheet(nome);
    sh.appendRow(nome === PRESENZE
      ? ['Quando', 'Giocatore', 'Partita', 'Avversario', 'Data', 'Risposta', 'Motivo']
      : ['Quando', 'Giocatore', 'Schema', 'Titolo', 'Versione']);
    sh.setFrozenRows(1);
  }
  return sh;
}

function risposta(o) {
  return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON);
}

// un giocatore segna uno schema come studiato, oppure risponde alla convocazione
function doPost(e) {
  let d = {};
  try { d = JSON.parse(e.postData.contents); } catch (err) { return risposta({ ok: false }); }
  const testo = (v, n) => String(v || '').trim().slice(0, n);
  const nome = testo(d.nome, 30);
  let riga, sh;
  if (d.tipo === 'presenza') {
    const partita = testo(d.partita, 40), r = testo(d.risposta, 10);
    if (!nome || !partita || RISPOSTE.indexOf(r) < 0) return risposta({ ok: false });
    sh = PRESENZE;
    riga = [new Date(), nome, partita, testo(d.avversario, 60), "'" + testo(d.data, 10), r, testo(d.motivo, 80)];
  } else {
    const schema = testo(d.schema, 40);
    if (!nome || !schema) return risposta({ ok: false });
    sh = FOGLIO;
    // l'apostrofo tiene la versione come testo (altrimenti Fogli la trasforma in data)
    riga = [new Date(), nome, schema, testo(d.titolo, 80), "'" + testo(d.versione, 40)];
  }
  const lock = LockService.getScriptLock();
  lock.waitLock(5000);
  try { foglio(sh).appendRow(riga); } finally { lock.releaseLock(); }
  return risposta({ ok: true });
}

// l'allenatore legge:
//   ?partita=…  le risposte alla convocazione di una partita
//   ?schema=…   chi ha studiato uno schema (senza parametri: tutti gli schemi)
function doGet(e) {
  const p = (e && e.parameter) || {};
  // le date lette dal Foglio non sempre risultano «instanceof Date»: si riconoscono da getTime
  const quando = v => v && typeof v.getTime === 'function' ? new Date(v.getTime()).toISOString() : String(v);
  if (p.partita) {
    const righe = foglio(PRESENZE).getDataRange().getValues().slice(1)
      .filter(r => r[1] && String(r[2]) === p.partita)
      .map(r => ({ quando: quando(r[0]), nome: String(r[1]), risposta: String(r[5]), motivo: String(r[6] || '') }));
    return risposta({ ok: true, righe: righe });
  }
  const righe = foglio(FOGLIO).getDataRange().getValues().slice(1)
    .filter(r => r[1] && (!p.schema || String(r[2]) === p.schema))
    .map(r => ({ quando: quando(r[0]), nome: String(r[1]), schema: String(r[2]), versione: String(r[4]) }));
  return risposta({ ok: true, righe: righe });
}
