'use strict';
(() => {
// ───────────────────────── costanti ─────────────────────────
const SQ = window.SQUADRA || { nome: 'La mia squadra', sigla: 'SQ', colori: {} };
const CATEGORIE = [
  { id: 'inattive', nome: 'Palle inattive offensive' },
  { id: 'sistemi', nome: 'Sistemi di gioco' },
  { id: 'pressing', nome: 'Uscita dal pressing' },
  { id: 'pdm', nome: 'Portiere di movimento' },
  { id: 'difesa', nome: 'Difesa' },
];
const nomeCat = id => (CATEGORIE.find(c => c.id === id) || { nome: 'Altro' }).nome;
// un simbolo per categoria (tratti su 24×24)
const ICONE_CAT = {
  inattive: '<path d="M6 21V3"/><path d="M6 4h11l-3 4 3 4H6"/>',
  sistemi: '<circle cx="6" cy="6" r="2.2"/><circle cx="18" cy="6" r="2.2"/><circle cx="12" cy="18" r="2.2"/><path d="M8 7l3 9M16 7l-3 9M8.2 6h7.6"/>',
  pressing: '<path d="M4 12h10M10 7l5 5-5 5"/><path d="M18 5v14"/>',
  pdm: '<circle cx="12" cy="12" r="8"/><path d="M12 8v8M8 12h8"/>',
  difesa: '<path d="M12 3l7 3v6c0 4.5-3 7.5-7 9-4-1.5-7-4.5-7-9V6z"/>',
};
const iconaCat = id => `<svg class="icona-cat" viewBox="0 0 24 24" aria-hidden="true">${ICONE_CAT[id] || ICONE_CAT.sistemi}</svg>`;
const RUOLI = [['P', 'Portiere'], ['U', 'Ultimo'], ['LS', 'Laterale sinistro'], ['LD', 'Laterale destro'], ['PV', 'Pivot'],
  ['US', 'Universale sinistro'], ['UD', 'Universale destro'], ['PS', 'Pivot sinistro'], ['PD', 'Pivot destro']];
// moduli: ogni schema ne ha uno; quello della Rosa parte già scelto negli schemi nuovi
const MODULI = {
  121: { nome: '1-2-1', ruoli: ['P', 'U', 'LS', 'LD', 'PV'], desc: 'un universale, due laterali e un pivot' },
  31: { nome: '3-1', ruoli: ['P', 'US', 'U', 'UD', 'PV'], desc: 'tre universali dietro e un pivot' },
  22: { nome: '2-2', ruoli: ['P', 'US', 'UD', 'PS', 'PD'], desc: 'due universali e due pivot' },
};
const ID_MODULI = ['121', '31', '22'];
const modulo = m => MODULI[m] ? String(m) : '121';
const moduloDa = pedine => pedine.some(p => ['PS', 'PD'].includes(p.id)) ? '22' : pedine.some(p => ['US', 'UD'].includes(p.id)) ? '31' : '121';
// vecchie sigle (ala sinistra e destra) → laterali: gli schemi salvati prima si aggiornano da soli
const SIGLA_NUOVA = { AS: 'LS', AD: 'LD' };
const sigla = id => SIGLA_NUOVA[id] || id;
const chiaviNuove = o => o && typeof o === 'object' && !Array.isArray(o) ? Object.fromEntries(Object.entries(o).map(([k, v]) => [sigla(k), v])) : {};
const AVV = ['A1', 'A2', 'A3', 'A4', 'A5'];
const ORDINE = [...RUOLI.map(r => r[0]), ...AVV, 'palla'];
const TIPI_FRECCIA = ['movimento', 'passaggio', 'tiro'];
const STRUMENTI = [
  ['sposta', 'Sposta', 'S', 'Trascina pedine e palla'],
  ['movimento', 'Movimento', 'M', 'Freccia tratteggiata: corsa senza palla'],
  ['passaggio', 'Passaggio', 'P', 'Freccia gialla: passaggio'],
  ['tiro', 'Tiro', 'T', 'Freccia bianca a doppia punta: tiro in porta'],
  ['blocco', 'Blocco', 'B', 'Clicca per mettere un blocco a T, trascina per orientarlo; con Sposta lo giri dal pallino'],
  ['zona', 'Zona', 'Z', 'Trascina sul campo per evidenziare una zona'],
  ['testo', 'Etichetta', 'E', 'Clicca sul campo per scrivere un\'etichetta'],
  ['gomma', 'Gomma', 'G', 'Clicca una freccia, una zona o un\'etichetta per cancellarla'],
];
const R_PED = 0.85, R_PALLA = 0.42;
const OFF_P = 0.62; // palla attaccata: sta ai piedi della pedina, in basso a destra
const piedi = q => [r1(q[0] + OFF_P), r1(q[1] + OFF_P)];
const BOX = { meta: [18.8, -1.6, 22.9, 24], intero: [-1.7, -1.6, 43.4, 24] };
// in verticale i nomi sotto le pedine sui lati lunghi uscirebbero dal campo: un po' di margine ai lati
const MARGINE_VERT = 1;
// posizioni di partenza (metri; campo 40×20, si attacca verso destra)
const POS0 = {
  meta: { P: [21.4, 10], U: [25, 10], LS: [30, 3.5], LD: [30, 16.5], PV: [36.5, 10], palla: [26.1, 10.7],
    A1: [39.2, 10], A2: [35, 6.5], A3: [35, 13.5], A4: [30.5, 8], A5: [30.5, 12] },
  intero: { P: [1.4, 10], U: [10, 10], LS: [18, 4], LD: [18, 16], PV: [27, 10], palla: [11.1, 10.7],
    A1: [38.6, 10], A2: [33, 7], A3: [33, 13], A4: [26, 6.5], A5: [26, 13.5] },
};
const POS_MOD = {
  31: { meta: { U: [25, 10], US: [27.5, 4.5], UD: [27.5, 15.5], PV: [36.5, 10] }, intero: { U: [8, 10], US: [13, 4.5], UD: [13, 15.5], PV: [27, 10] } },
  22: { meta: { US: [26, 6], UD: [26, 14], PS: [34.5, 5.5], PD: [34.5, 14.5], palla: [26.7, 6.7] }, intero: { US: [11, 6], UD: [11, 14], PS: [24, 5.5], PD: [24, 14.5], palla: [11.7, 6.7] } },
};
const pos0 = (m, campo, id) => [...(POS_MOD[m]?.[campo]?.[id] || POS0[campo][id] || POS0[campo].U)];
// cambio di modulo: le pedine non si spostano, cambiano solo le sigle. Prima resta la stessa sigla,
// poi lo stesso lato (LS → US → PS, LD → UD → PD); chi avanza prende la sigla libera più vicina
const STESSO_LATO = { LS: ['US', 'PS'], US: ['LS', 'PS'], PS: ['US', 'LS'], LD: ['UD', 'PD'], UD: ['LD', 'PD'], PD: ['UD', 'LD'] };
function mappaRuoli(vecchi, m, campo) {
  const nuovi = MODULI[m].ruoli.filter(x => x !== 'P'), mappa = { P: 'P' }, usati = new Set();
  const assegna = (v, n) => { mappa[v] = n; usati.add(n); };
  for (const [v] of vecchi) if (nuovi.includes(v)) assegna(v, v);
  for (const [v] of vecchi) if (!(v in mappa)) { const n = (STESSO_LATO[v] || []).find(x => nuovi.includes(x) && !usati.has(x)); if (n) assegna(v, n); }
  const coppie = [];
  for (const [v, q] of vecchi) if (!(v in mappa)) for (const n of nuovi) if (!usati.has(n)) coppie.push([dist(q, pos0(m, campo, n)), v, n]);
  coppie.sort((a, b) => a[0] - b[0]);
  for (const [, v, n] of coppie) if (!(v in mappa) && !usati.has(n)) assegna(v, n);
  return mappa;
}
const ICO = {
  play: '<svg viewBox="0 0 24 24"><path d="M8 5v14l11-7z"/></svg>',
  pausa: '<svg viewBox="0 0 24 24"><path d="M7 5h4v14H7zM13 5h4v14h-4z"/></svg>',
  inizio: '<svg viewBox="0 0 24 24"><path d="M6 5h2v14H6zM20 5v14L9 12z"/></svg>',
  indietro: '<svg viewBox="0 0 24 24"><path d="M15.5 5 8.5 12l7 7 1.5-1.5L11.5 12 17 6.5z"/></svg>',
  avanti: '<svg viewBox="0 0 24 24"><path d="M8.5 5 7 6.5l5.5 5.5L7 17.5 8.5 19l7-7z"/></svg>',
  rivedi: '<svg viewBox="0 0 24 24"><path d="M12 5V1L7 6l5 5V7a5 5 0 1 1-5 5H5a7 7 0 1 0 7-7z"/></svg>',
  gesso: '<svg viewBox="0 0 24 24"><path d="M3 5h18v12H3z" fill="none" stroke="currentColor" stroke-width="2"/><path d="M6 20h12M7 13l3-3 2 2 4-4" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  loop: '<svg viewBox="0 0 24 24"><path d="M7 7h10v3l4-4-4-4v3H5v6h2zm10 10H7v-3l-4 4 4 4v-3h12v-6h-2z"/></svg>',
  proietta: '<svg viewBox="0 0 24 24"><path d="M4 4h6v2H6v4H4zm10 0h6v6h-2V6h-4zM4 14h2v4h4v2H4zm14 0h2v6h-6v-2h4z"/></svg>',
  video: '<svg viewBox="0 0 24 24"><path d="M4 6h11a2 2 0 0 1 2 2v1.5l4-2.5v10l-4-2.5V16a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2z"/></svg>',
  chiudi: '<svg viewBox="0 0 24 24"><path d="M6.4 5 5 6.4 10.6 12 5 17.6 6.4 19l5.6-5.6 5.6 5.6 1.4-1.4-5.6-5.6L19 6.4 17.6 5 12 10.6z"/></svg>',
  altro: '<svg viewBox="0 0 24 24"><circle cx="5" cy="12" r="2"/><circle cx="12" cy="12" r="2"/><circle cx="19" cy="12" r="2"/></svg>',
  cestino: '<svg viewBox="0 0 24 24"><path d="M9 3h6l1 2h4v2H4V5h4zM6 9h12l-1 12H7zm3 2v8h2v-8zm4 0v8h2v-8z"/></svg>',
  condividi: '<svg viewBox="0 0 24 24"><path d="M12 3 7.5 7.5 8.9 8.9 11 6.8V15h2V6.8l2.1 2.1 1.4-1.4zM5 13v6a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-6h-2v6H7v-6z"/></svg>',
  indietroLista: '<svg viewBox="0 0 24 24"><path d="M20 11H7.8l5.6-5.6L12 4l-8 8 8 8 1.4-1.4L7.8 13H20z"/></svg>',
};
const NOMI_RUOLO = Object.fromEntries(RUOLI);
const nomeRuolo = (id, m) => m === '31' && id === 'U' ? 'Universale centrale' : NOMI_RUOLO[id] || id;
const ruoliDi = m => MODULI[modulo(m)].ruoli.map(id => [id, nomeRuolo(id, modulo(m))]);
// ruoli delle pedine in campo, nell'ordine del modulo dello schema (poi gli eventuali altri)
const ruoliPresenti = s => [...new Set([...MODULI[modulo(s.modulo)].ruoli, ...RUOLI.map(([r]) => r)])].filter(r => s.pedine.some(p => p.id === r)).map(r => [r]);
const ICO_STRUM = {
  sposta: '<svg viewBox="0 0 22 12" aria-hidden="true"><circle cx="11" cy="6" r="5" fill="currentColor"/></svg>',
  movimento: '<svg viewBox="0 0 22 12" aria-hidden="true"><path d="M1 6h13" stroke="currentColor" stroke-width="2" stroke-dasharray="3 2" fill="none"/><path d="M14 1.5 21 6l-7 4.5z" fill="currentColor"/></svg>',
  passaggio: '<svg viewBox="0 0 22 12" aria-hidden="true"><path d="M1 6h13" stroke="#0b1d5c" stroke-width="4.5" fill="none"/><path d="M1 6h13" stroke="#ffd21f" stroke-width="2.5" fill="none"/><path d="M13.5 1.5 21 6l-7.5 4.5z" fill="#ffd21f" stroke="#0b1d5c" stroke-width="1.2"/></svg>',
  tiro: '<svg viewBox="0 0 22 12" aria-hidden="true"><path d="M1 6h11" stroke="#0b1d5c" stroke-width="5" fill="none"/><path d="M1 6h11" stroke="#fff" stroke-width="2.6" fill="none"/><path d="M10 1.5 16 6l-6 4.5zM14 1.5 20.5 6 14 10.5z" fill="#fff" stroke="#0b1d5c" stroke-width="1.1"/></svg>',
  blocco: '<svg viewBox="0 0 22 12" aria-hidden="true"><path d="M3 6h12M15 1v10" stroke="currentColor" stroke-width="2.4" fill="none" stroke-linecap="round"/></svg>',
  zona: '<svg viewBox="0 0 22 12" aria-hidden="true"><rect x="3" y="1" width="16" height="10" rx="2.5" fill="currentColor" fill-opacity=".22" stroke="currentColor" stroke-width="1.4" stroke-dasharray="2.6 1.6"/></svg>',
  testo: '<svg viewBox="0 0 22 12" aria-hidden="true"><path d="M5 2h12M11 2v9" stroke="currentColor" stroke-width="2.2" fill="none"/></svg>',
  gomma: '<svg viewBox="0 0 22 12" aria-hidden="true"><path d="M6 10.5 2.5 7 9 .5 15.5 7l-3.5 3.5zM12 10.5h8" stroke="currentColor" stroke-width="1.6" fill="none" stroke-linejoin="round"/></svg>',
};
const riduciMoto = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

const TERRENO = `<g class="terreno">
<rect class="fondo" x="-3.5" y="-3" width="47" height="27"/>
<rect class="parquet" x="0" y="0" width="40" height="20"/>
<path class="area" d="M0 2.5A6 6 0 0 1 6 8.5V11.5A6 6 0 0 1 0 17.5ZM40 2.5A6 6 0 0 0 34 8.5V11.5A6 6 0 0 0 40 17.5Z"/>
<g class="porte"><rect x="-1" y="8.5" width="1" height="3"/><rect x="40" y="8.5" width="1" height="3"/></g>
<g class="linee">
<rect x="0" y="0" width="40" height="20"/>
<line x1="20" y1="0" x2="20" y2="20"/>
<circle cx="20" cy="10" r="3"/>
<path d="M0 2.5A6 6 0 0 1 6 8.5V11.5A6 6 0 0 1 0 17.5"/>
<path d="M40 2.5A6 6 0 0 0 34 8.5V11.5A6 6 0 0 0 40 17.5"/>
<path d="M0 .25A.25 .25 0 0 0 .25 0M39.75 0A.25 .25 0 0 0 40 .25M40 19.75A.25 .25 0 0 0 39.75 20M.25 20A.25 .25 0 0 0 0 19.75"/>
<path d="M10 19.6v.8M15 19.6v.8M25 19.6v.8M30 19.6v.8"/>
</g>
<g class="punti"><circle cx="20" cy="10" r=".13"/><circle cx="6" cy="10" r=".13"/><circle cx="34" cy="10" r=".13"/><circle cx="10" cy="10" r=".13"/><circle cx="30" cy="10" r=".13"/></g>
</g>`;

// ───────────────────────── stato ─────────────────────────
const RUOLO_KEY = 'fgs-ruolo';
const leggiRuolo = () => {
  try {
    const v = localStorage.getItem(RUOLO_KEY) || '';
    if (v.startsWith('{')) { const o = JSON.parse(v); return { nome: String(o.nome || '').slice(0, 30), ruolo: sigla(String(o.ruolo || '')) }; }
    return { nome: '', ruolo: sigla(v) };
  } catch { return { nome: '', ruolo: '' }; }
};
const scriviRuolo = () => { try { localStorage.setItem(RUOLO_KEY, JSON.stringify(st.ruolo)); } catch { /* memoria non disponibile */ } };
const NOMI_KEY = 'fgs-nomi';
const CAMPO_KEY = 'fgs-campo';
const leggiGesso = () => { try { return localStorage.getItem(CAMPO_KEY) === 'gesso'; } catch { return false; } };
// stile del campo: parquet o lavagna verde col gesso; vale per tutti i campi dell'app
function impostaGesso(on) {
  st.gesso = on; document.body.classList.toggle('gesso', on);
  try { localStorage.setItem(CAMPO_KEY, on ? 'gesso' : 'parquet'); } catch { /* niente */ }
  $$('[data-p=gesso], [data-a=gesso]').forEach(b => { b.classList.toggle('on', on); b.setAttribute('aria-pressed', on); });
}
const leggiNomi = () => { try { return localStorage.getItem(NOMI_KEY) !== '0'; } catch { return true; } };
const st = { schemi: [], partite: [], rosa: normalizzaRosa({}), nomiOn: leggiNomi(), riordina: false, editor: false, ruolo: leggiRuolo(), filtro: 'tutte', cerca: '', velocita: 1, loop: false, strumento: 'sposta', dirty: false };
const app = document.getElementById('app');
let pulisci = null, hashPrec = location.hash;

// ───────────────────────── utilità ─────────────────────────
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const clone = o => JSON.parse(JSON.stringify(o));
const uid = () => Math.random().toString(36).slice(2, 8) + Date.now().toString(36).slice(-4);
const r1 = n => Math.round(n * 10) / 10;
const dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
const verso = (p, q, d) => { const l = dist(p, q) || 1; return [r1(p[0] + (q[0] - p[0]) * d / l), r1(p[1] + (q[1] - p[1]) * d / l)]; };
const limita = (p, campo) => [r1(Math.min(40.6, Math.max(campo === 'meta' ? 19.6 : -0.6, p[0]))), r1(Math.min(20.6, Math.max(-0.6, p[1])))];
const ordinaPedine = arr => arr.sort((a, b) => ORDINE.indexOf(a.id) - ORDINE.indexOf(b.id));

let toastT;
function toast(msg, tipo = '') {
  const t = document.getElementById('toast');
  t.textContent = msg; t.className = 'vis ' + tipo;
  clearTimeout(toastT); toastT = setTimeout(() => { t.className = ''; }, tipo === 'errore' ? 6000 : 2800);
}

// finestra modale: i bottoni data-chiudi chiudono senza confermare
function finestra(html) {
  const dl = document.createElement('dialog'); dl.className = 'finestra'; dl.innerHTML = html;
  document.body.append(dl);
  dl.addEventListener('click', e => { if (e.target.closest('[data-chiudi]')) dl.close(''); });
  dl.addEventListener('close', () => setTimeout(() => dl.remove()));
  dl.showModal(); return dl;
}
const chiediTesto = (iniz = '') => new Promise(res => {
  const dl = finestra(`<form method="dialog"><h2>Etichetta sul campo</h2>
    <label class="campo-form">Testo (max 24 caratteri)<input name="t" maxlength="24" required value="${esc(iniz)}" placeholder="es. Blocco, 2 contro 1, Spazio"></label>
    <div class="finestra-azioni"><button type="button" class="btn ghost" data-chiudi>Annulla</button><button class="btn primario" value="ok">${iniz ? 'Aggiorna' : 'Aggiungi'}</button></div></form>`);
  const inp = $('input', dl); inp.select();
  dl.addEventListener('close', () => res(dl.returnValue === 'ok' ? inp.value.trim() : null));
});

async function apiPost(path, body, keepalive = false) {
  let r; const testo = JSON.stringify(body || {});
  // i browser rifiutano le richieste «keepalive» oltre 64 KB: in quel caso si manda normale
  if (keepalive && new Blob([testo]).size > 60000) keepalive = false;
  try { r = await fetch(path, { method: 'POST', keepalive, headers: { 'Content-Type': 'application/json', 'X-Futsal': '1' }, body: testo }); }
  catch { throw new Error(['localhost', '127.0.0.1'].includes(location.hostname) ? 'il server locale è spento: riapri l\'app Futsal Schemi dal Desktop' : 'il Mac non risponde: controlla che sia acceso e sullo stesso Wi-Fi'); }
  const j = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(j.errore || (r.status >= 500 ? 'il server locale ha avuto un problema, riprova' : 'richiesta rifiutata dal server locale'));
  return j;
}

function normalizza(s) {
  const pedine = (Array.isArray(s.pedine) ? s.pedine : []).map(p => ({ ...p, id: sigla(p?.id) })).filter(p => ORDINE.includes(p.id))
    .map(p => ({ id: p.id, tipo: p.id === 'palla' ? 'palla' : AVV.includes(p.id) ? 'avv' : 'noi' }));
  const fasi = (Array.isArray(s.fasi) && s.fasi.length ? s.fasi : [{}]).map(f => ({
    nota: String(f.nota || ''),
    pos: chiaviNuove(f.pos),
    frecce: (Array.isArray(f.frecce) ? f.frecce : []).filter(x => TIPI_FRECCIA.includes(x.tipo) && Array.isArray(x.da) && Array.isArray(x.a))
      .map(x => Array.isArray(x.c) ? x : (({ c, ...r }) => r)(x)),
    segni: (Array.isArray(f.segni) ? f.segni : []).filter(g => g && ((g.tipo === 'zona' && [g.x, g.y, g.w, g.h].every(Number.isFinite)) || (g.tipo === 'testo' && Array.isArray(g.p) && g.t) || (g.tipo === 'blocco' && Array.isArray(g.p) && Number.isFinite(g.a)))),
    ...(ORDINE.includes(sigla(f.palla)) && f.palla !== 'palla' ? { palla: sigla(f.palla) } : {}),
    ...(linkVideo(f.video) ? { video: linkVideo(f.video) } : {}),
  }));
  return { id: String(s.id || uid()), titolo: String(s.titolo || 'Senza titolo'), categoria: CATEGORIE.some(c => c.id === s.categoria) ? s.categoria : 'inattive',
    modulo: MODULI[s.modulo] ? String(s.modulo) : moduloDa(pedine), campo: s.campo === 'intero' ? 'intero' : 'meta', descrizione: String(s.descrizione || ''), pedine: ordinaPedine(pedine), fasi, aggiornato: s.aggiornato || '',
    nomi: Object.fromEntries(RUOLI.map(([r]) => [r, String(chiaviNuove(s.nomi)[r] || '').trim().slice(0, 30)]).filter(([, n]) => n)), evidenza: s.evidenza === true,
    ...(linkVideo(s.video) ? { video: linkVideo(s.video) } : {}) };
}
// video: link a YouTube o Google Drive (solo indirizzi https)
const linkVideo = v => { const t = String(v || '').trim(); return /^https:\/\/[^\s"<>]+$/i.test(t) ? t.slice(0, 500) : ''; };
function incorporaVideo(url) {
  let u; try { u = new URL(url); } catch { return null; }
  const h = u.hostname.replace(/^(www|m)\./, '');
  const sec = t => { if (!t) return 0; const m = String(t).match(/^(?:(\d+)h)?(?:(\d+)m)?(?:(\d+)s?)?$/); return m ? (+m[1] || 0) * 3600 + (+m[2] || 0) * 60 + (+m[3] || 0) : 0; };
  let yt = null;
  if (h === 'youtu.be') yt = u.pathname.slice(1).split('/')[0];
  else if (h.endsWith('youtube.com')) yt = u.searchParams.get('v') || (u.pathname.match(/^\/(?:shorts|embed|live)\/([\w-]{6,})/) || [])[1];
  if (yt && /^[\w-]{6,}$/.test(yt)) {
    const inizio = sec(u.searchParams.get('t') || u.searchParams.get('start'));
    return `https://www.youtube-nocookie.com/embed/${yt}?rel=0&playsinline=1${inizio ? '&start=' + inizio : ''}`;
  }
  const drive = h === 'drive.google.com' && (u.pathname.match(/\/file\/d\/([\w-]+)/) || [])[1];
  if (drive) return `https://drive.google.com/file/d/${drive}/preview`;
  return null;
}
function apriVideo(url, titolo) {
  const emb = incorporaVideo(url);
  if (!emb) { window.open(url, '_blank', 'noopener'); return; }
  const dl = document.createElement('dialog'); dl.className = 'finestra finestra-video';
  dl.innerHTML = `<div class="video-testa"><h2>${esc(titolo)}</h2><button class="btn ghost" data-a="chiudi">${ICO.chiudi}Chiudi</button></div>
    <div class="video-box"><iframe src="${esc(emb)}" title="${esc(titolo)}" allow="autoplay; encrypted-media; picture-in-picture; fullscreen" allowfullscreen referrerpolicy="strict-origin-when-cross-origin"></iframe></div>
    <p class="tenue piccolo"><a href="${esc(url)}" target="_blank" rel="noopener">Apri il video in un'altra finestra</a></p>`;
  document.body.append(dl); dl.showModal();
  $('[data-a=chiudi]', dl).addEventListener('click', () => dl.close());
  dl.addEventListener('click', e => { if (e.target === dl) dl.close(); });
  dl.addEventListener('close', () => dl.remove());
}

function normalizzaRosa(r) {
  const giocatori = [...new Set((Array.isArray(r?.giocatori) ? r.giocatori : []).map(g => String(g || '').trim().slice(0, 30)).filter(Boolean))].slice(0, 60);
  const pulisci = (q, m) => { const o = chiaviNuove(q), out = {}; for (const id of MODULI[m].ruoli) { const n = String(o[id] || '').trim(); if (n) out[id] = n.slice(0, 30); } return out; };
  const quintetti = Object.fromEntries(ID_MODULI.map(m => [m, pulisci(m === '121' ? (r?.quintetti?.['121'] || r?.quintetto) : r?.quintetti?.[m], m)]));
  // «quintetto» resta uguale all'1-2-1 per le versioni dell'app rimaste in memoria sui telefoni
  return { giocatori, modulo: modulo(r?.modulo), quintetti, quintetto: quintetti['121'] };
}
// nomi sotto le pedine: quintetto base della Rosa, sostituito dagli interpreti scelti nello schema
function nomiDi(s) {
  const out = {};
  const q = st.rosa.quintetti?.[modulo(s.modulo)] || {};
  for (const p of s.pedine) if (p.tipo === 'noi') { const n = s.nomi?.[p.id] || q[p.id]; if (n) out[p.id] = n; }
  return out;
}
// i salvataggi vanno in fila e ognuno dice solo cosa cambia («cambia» riceve i dati del momento):
// così due salvataggi ravvicinati non si cancellano a vicenda
let codaSalva = Promise.resolve(), inAttesa = 0;
function inFila(fn) {
  inAttesa++;
  const p = codaSalva.then(fn).finally(() => { inAttesa--; });
  codaSalva = p.catch(() => {});
  return p;
}
// aspetta i salvataggi in corso (al massimo un paio di secondi, se il server non risponde)
async function salvataggiFiniti(max = 2500) {
  const t0 = Date.now();
  while (inAttesa && Date.now() - t0 < max) {
    await Promise.race([codaSalva, new Promise(ok => setTimeout(ok, max - (Date.now() - t0)))]);
    await new Promise(ok => setTimeout(ok));
  }
}
function salvaDati(cambia, keepalive = false) {
  // alla chiusura della pagina non si aspetta: la richiesta deve partire subito
  return keepalive ? salvaDatiOra(cambia, true) : inFila(() => salvaDatiOra(cambia, false));
}
async function salvaDatiOra(cambia, keepalive) {
  const attuali = { schemi: st.schemi, rosa: st.rosa, partite: st.partite }, { schemi, rosa, partite } = { ...attuali, ...cambia(attuali) };
  if (st.web) { st.schemi = schemi; st.rosa = rosa; st.partite = partite; scriviLavoro(); return; }
  const r = await apiPost('api/salva', { versione: 1, squadra: SQ.nome, rosa, schemi, partite, _base: st.versione || undefined }, keepalive);
  st.schemi = schemi; st.rosa = rosa; st.partite = partite;
  if (r.versione) st.versione = r.versione;
  // nel frattempo l'allenatore ha pubblicato dal sito: il server ha unito le due versioni
  if (r.dati) { applicaDati(r.dati); toast('Aggiunte anche le modifiche arrivate dal sito'); }
}
function applicaDati(j) {
  st.schemi = (Array.isArray(j.schemi) ? j.schemi : []).map(normalizza);
  st.rosa = normalizzaRosa(j.rosa);
  st.partite = (Array.isArray(j.partite) ? j.partite : []).map(normPartita);
}
// distinta della partita: convocati, quintetti e schemi da usare (va sul sito come la rosa)
function normPartita(p) {
  const testo = (v, n) => String(v || '').trim().slice(0, n);
  const nomi = v => [...new Set((Array.isArray(v) ? v : []).map(x => testo(x, 30)).filter(Boolean))];
  return { id: String(p?.id || uid()), avversario: testo(p?.avversario, 60) || 'Avversario',
    data: /^\d{4}-\d{2}-\d{2}$/.test(p?.data) ? p.data : '', ora: /^\d{2}:\d{2}$/.test(p?.ora) ? p.ora : '', ritrovo: /^\d{2}:\d{2}$/.test(p?.ritrovo) ? p.ritrovo : '',
    luogo: testo(p?.luogo, 80), convocati: nomi(p?.convocati).slice(0, 60),
    quintetti: (Array.isArray(p?.quintetti) ? p.quintetti : []).slice(0, 4).map((q, i) => {
      const m = modulo(q?.modulo), rr = chiaviNuove(q?.ruoli);
      return { nome: testo(q?.nome, 30) || `Quintetto ${i + 1}`, modulo: m, ruoli: Object.fromEntries(MODULI[m].ruoli.map(r => [r, testo(rr[r], 30)]).filter(([, n]) => n)) };
    }),
    schemi: (Array.isArray(p?.schemi) ? p.schemi : []).map(String), note: testo(p?.note, 1500), aggiornato: p?.aggiornato || '' };
}
const fmtGiorno = d => d ? new Date(d + 'T12:00').toLocaleDateString('it-IT', { weekday: 'long', day: 'numeric', month: 'long' }) : '';
const oggiISO = () => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };
const prossimaPartita = () => st.partite.filter(p => p.data && p.data >= oggiISO()).sort((a, b) => (a.data + a.ora).localeCompare(b.data + b.ora))[0] || null;
const rigaPartita = p => [fmtGiorno(p.data), p.ora && 'ore ' + p.ora, p.luogo, p.ritrovo && 'ritrovo ' + p.ritrovo].filter(Boolean).join(' · ');

// ───────────────────────── allenatore dal sito ─────────────────────────
// Sul sito l'allenatore entra con la sua password: questa sblocca la chiave GitHub (cifrata in allenatore.json)
// e le modifiche vengono pubblicate direttamente su GitHub. Finché non pubblica restano su questo dispositivo.
const canonico = o => JSON.stringify(o, (k, v) => v && typeof v === 'object' && !Array.isArray(v) ? Object.fromEntries(Object.keys(v).sort().map(x => [x, v[x]])) : v);
// stessa regola di unisci.py sul Mac
function unisciSchemi(base, mio, loro) {
  base ||= { schemi: [] };
  const mappa = d => new Map((d.schemi || []).map(x => [x.id, x]));
  const b = mappa(base), m = mappa(mio), l = mappa(loro), tenuti = new Map();
  const c = x => x === undefined ? 'null' : canonico(x);
  for (const i of new Set([...l.keys(), ...m.keys(), ...b.keys()])) {
    const sb = b.get(i), sm = m.get(i), sl = l.get(i);
    const scelto = c(sm) === c(sb) ? sl : c(sl) === c(sb) ? sm : !sm || !sl ? sm || sl : String(sm.aggiornato || '') >= String(sl.aggiornato || '') ? sm : sl;
    if (scelto) tenuti.set(i, scelto);
  }
  const ord = d => (d.schemi || []).map(x => x.id), ob = ord(base), om = ord(mio), ol = ord(loro);
  const primo = om.join() !== ob.join() && ol.join() === ob.join() ? om : ol;
  const ordine = [...new Set([...primo, ...ol, ...om])].filter(i => tenuti.has(i));
  const out = { ...loro, schemi: ordine.map(i => tenuti.get(i)), rosa: c(mio.rosa) === c(base.rosa) ? loro.rosa : mio.rosa };
  if (mio.partite || loro.partite) out.partite = unisciSchemi({ schemi: base.partite || [] }, { schemi: mio.partite || [] }, { schemi: loro.partite || [] }).schemi;
  return out;
}
const b64 = u8 => { let t = ''; for (let i = 0; i < u8.length; i += 0x8000) t += String.fromCharCode(...u8.subarray(i, i + 0x8000)); return btoa(t); };
const daB64 = t => Uint8Array.from(atob(t.replace(/\s/g, '')), ch => ch.charCodeAt(0));
async function chiaveDaPassword(password, sale, iterazioni) {
  const k = await crypto.subtle.importKey('raw', new TextEncoder().encode(password), 'PBKDF2', false, ['deriveKey']);
  return crypto.subtle.deriveKey({ name: 'PBKDF2', salt: sale, iterations: iterazioni, hash: 'SHA-256' }, k, { name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt']);
}
async function cifraAccesso(obj, password) {
  const sale = crypto.getRandomValues(new Uint8Array(16)), iv = crypto.getRandomValues(new Uint8Array(12)), iterazioni = 600000;
  const dati = await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, await chiaveDaPassword(password, sale, iterazioni), new TextEncoder().encode(JSON.stringify(obj)));
  return { sale: b64(sale), iv: b64(iv), iterazioni, cifrato: b64(new Uint8Array(dati)) };
}
async function decifraAccesso(f, password) {
  const k = await chiaveDaPassword(password, daB64(f.sale), f.iterazioni);
  return JSON.parse(new TextDecoder().decode(await crypto.subtle.decrypt({ name: 'AES-GCM', iv: daB64(f.iv) }, k, daB64(f.cifrato))));
}
const GH_KEY = 'fgs-gh', LAVORO_KEY = 'fgs-lavoro', CHI_KEY = 'fgs-chi';
let ghToken = null;
async function gh(percorso, opz = {}, token = ghToken) {
  let r;
  try {
    r = await fetch(`${SQ.api || 'https://api.github.com'}/repos/${SQ.repo}/${percorso}`, { ...opz, cache: 'no-store',
      headers: { Authorization: `Bearer ${token}`, Accept: 'application/vnd.github+json', ...(opz.body ? { 'Content-Type': 'application/json' } : {}) } });
  } catch { throw new Error('GitHub non risponde: controlla la connessione'); }
  const j = await r.json().catch(() => ({}));
  if (r.status === 401) throw new Error('la chiave GitHub non è più valida (scaduta o revocata): rifalla dal Mac');
  if (r.status === 403 || r.status === 404) throw Object.assign(new Error('la chiave GitHub non ha il permesso di scrivere sul sito'), { stato: r.status });
  if (r.status === 409 || r.status === 422) throw Object.assign(new Error('il sito è cambiato nel frattempo'), { stato: 409 });
  if (!r.ok) throw new Error(j.message || 'GitHub ha rifiutato la richiesta');
  return j;
}
async function leggiDaGitHub(token = ghToken) {
  const j = await gh(`contents/schemi.json?ref=${encodeURIComponent(SQ.ramo || 'main')}`, {}, token);
  return { dati: JSON.parse(new TextDecoder().decode(daB64(j.content || ''))), sha: j.sha };
}
const leggiLavoro = () => { try { return JSON.parse(localStorage.getItem(LAVORO_KEY) || 'null'); } catch { return null; } };
let lavoro = null; // { base: com'è sul sito, sha, schemi, rosa }
function scriviLavoro() {
  if (!lavoro) return;
  lavoro.schemi = st.schemi; lavoro.rosa = st.rosa; lavoro.partite = st.partite; lavoro.quando = Date.now();
  try { localStorage.setItem(LAVORO_KEY, JSON.stringify(lavoro)); } catch { toast('Memoria del telefono piena: pubblica subito per non perdere le modifiche', 'errore'); }
}
// all'ingresso: si parte da com'è il sito adesso, più le modifiche non pubblicate rimaste su questo dispositivo
async function caricaComeAllenatore() {
  const { dati, sha } = await leggiDaGitHub();
  const prec = leggiLavoro();
  let attuali = dati;
  if (prec?.base && prec.schemi) {
    const mio = { ...prec.base, schemi: prec.schemi, rosa: prec.rosa, partite: prec.partite || prec.base.partite || [] };
    if (canonico(mio) !== canonico({ ...prec.base, partite: prec.base.partite || [] })) attuali = unisciSchemi(prec.base, mio, dati);
  }
  lavoro = { base: dati, sha };
  applicaDati(attuali);
  scriviLavoro();
}
async function pubblicaDalSito() {
  for (let tentativo = 0; ; tentativo++) {
    const { dati: remoto, sha } = await leggiDaGitHub();
    const mio = { versione: 1, squadra: SQ.nome, rosa: st.rosa, schemi: st.schemi, partite: st.partite };
    const inviato = canonico(mio);
    const finale = sha === lavoro.sha ? mio : unisciSchemi(lavoro.base, mio, remoto);
    const testo = JSON.stringify(finale, null, 1);
    const quando = new Date().toLocaleString('it-IT', { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' });
    try {
      const r = await gh('contents/schemi.json', { method: 'PUT', body: JSON.stringify({ message: `Aggiornamento schemi dall'allenatore ${quando}`, content: b64(new TextEncoder().encode(testo)), sha, branch: SQ.ramo || 'main' }) });
      lavoro = { base: finale, sha: r.content.sha };
      // quello che è stato cambiato mentre si pubblicava resta, da pubblicare dopo
      const adesso = { versione: 1, squadra: SQ.nome, rosa: st.rosa, schemi: st.schemi, partite: st.partite };
      applicaDati(canonico(adesso) === inviato ? finale : unisciSchemi(JSON.parse(inviato), adesso, finale));
      scriviLavoro();
      return;
    } catch (err) { if (err.stato !== 409 || tentativo >= 2) throw err; }
  }
}
// scelta all'apertura del sito: giocatore (solo guardare) o allenatore (con password)
function scegliRuolo() {
  return new Promise(fine => {
    const scelta = () => {
      app.innerHTML = `<section class="ruolo">
        <img class="ruolo-stemma" src="stemma.png" alt="" width="120" height="120">
        <h1>Chi sei?</h1>
        <div class="ruolo-scelte">
          <button class="ruolo-btn" data-r="giocatore"><strong>Giocatore</strong><span>Guarda gli schemi</span></button>
          <button class="ruolo-btn" data-r="allenatore"><strong>Allenatore</strong><span>Crea e modifica, con password</span></button>
        </div>
      </section>`;
      $('[data-r=giocatore]', app).addEventListener('click', () => { try { sessionStorage.setItem(CHI_KEY, 'giocatore'); } catch { /* niente */ } fine('giocatore'); });
      $('[data-r=allenatore]', app).addEventListener('click', password);
      $('[data-r=giocatore]', app).focus();
    };
    const password = (errore = '') => {
      app.innerHTML = `<section class="ruolo accesso">
        <h1>Allenatore</h1>
        <p class="tenue">Inserisci la password dell'allenatore.</p>
        <form class="accesso-form">
          <input name="password" type="password" autocomplete="current-password" placeholder="Password" aria-label="Password allenatore" required>
          <button class="btn primario" type="submit">Entra</button>
        </form>
        <p class="errore-accesso" role="alert"${errore ? '' : ' hidden'}>${esc(errore)}</p>
        <button class="btn ghost" data-a="indietro">← Sono un giocatore</button>
      </section>`;
      const form = $('form', app), campo = $('[name=password]', app), err = $('.errore-accesso', app);
      campo.focus();
      $('[data-a=indietro]', app).addEventListener('click', () => scelta());
      form.addEventListener('submit', async e => {
        e.preventDefault();
        const b = $('[type=submit]', form); b.disabled = true; b.textContent = 'Controllo…'; err.hidden = true;
        const mostra = t => { err.textContent = t; err.hidden = false; b.disabled = false; b.textContent = 'Entra'; campo.select(); };
        let file;
        try { const r = await fetch('allenatore.json?t=' + Date.now(), { cache: 'no-store' }); if (r.status === 404) return mostra('L\'accesso allenatore dal sito non è ancora attivo: si attiva dal Mac.'); file = await r.json(); }
        catch { return mostra('Serve la connessione a internet per entrare come allenatore.'); }
        let acc;
        try { acc = await decifraAccesso(file, campo.value); } catch { return mostra('Password sbagliata.'); }
        try { await leggiDaGitHub(acc.token); } catch (x) { return mostra('Password giusta, ma ' + x.message + '.'); }
        ghToken = acc.token;
        try { sessionStorage.setItem(CHI_KEY, 'allenatore'); sessionStorage.setItem(GH_KEY, acc.token); } catch { /* niente */ }
        fine('allenatore');
      });
    };
    scelta();
  });
}
function cambiaRuolo() {
  if (!confirm(st.web ? 'Uscire dalla modalità allenatore?' : 'Cambiare (giocatore / allenatore)?')) return;
  try { sessionStorage.removeItem(CHI_KEY); sessionStorage.removeItem(GH_KEY); } catch { /* niente */ }
  location.hash = '#/'; location.reload();
}
// sul Mac: attiva l'accesso dal sito (chiave GitHub cifrata con la password, salvata in allenatore.json)
async function finestraAccessoSito() {
  const attivo = await fetch('allenatore.json?t=' + Date.now(), { cache: 'no-store' }).then(r => r.ok).catch(() => false);
  const dl = document.createElement('dialog'); dl.className = 'finestra finestra-accesso';
  dl.innerHTML = `<form method="dialog" class="accesso-sito">
    <h2>Allenatore dal sito</h2>
    <p class="tenue">${attivo ? '<strong>Attivo.</strong> Puoi cambiare la password o la chiave qui sotto.' : 'Non ancora attivo.'} Chi apre il sito sceglie «Giocatore» (solo guardare) o «Allenatore» (con questa password: crea, modifica e pubblica come te).</p>
    <ol class="passi-telefono">
      <li>Apri <a href="https://github.com/settings/personal-access-tokens/new?name=Futsal+Schemi+allenatore&description=Pubblicazione+degli+schemi+dal+sito&target_name=${encodeURIComponent(SQ.repo.split('/')[0])}&expires_in=365&contents=write" target="_blank" rel="noopener">GitHub → nuova chiave (fine-grained token)</a>.</li>
      <li>Nome: <b>Futsal Schemi allenatore</b>. Scadenza: quella che preferisci (alla scadenza la rifai qui).</li>
      <li>Repository access: <b>Only select repositories</b> → <b>${esc(SQ.repo.split('/')[1] || SQ.repo)}</b>.</li>
      <li>Permissions → Repository permissions → <b>Contents: Read and write</b>.</li>
      <li>Generate token, copia la chiave (inizia con <code>github_pat_</code>) e incollala qui.</li>
    </ol>
    <label class="campo-form">Chiave GitHub<input name="token" type="password" autocomplete="off" spellcheck="false" placeholder="github_pat_…" required></label>
    <label class="campo-form">Password allenatore (almeno 8 caratteri)<input name="p1" type="password" autocomplete="new-password" minlength="8" required></label>
    <label class="campo-form">Ripeti la password<input name="p2" type="password" autocomplete="new-password" minlength="8" required></label>
    <p class="errore-accesso" role="alert" hidden></p>
    <p class="tenue piccolo">La password non viene salvata da nessuna parte: serve solo a cifrare la chiave. Sceglila lunga, per esempio tre parole. Se la dimentichi, ne imposti una nuova da qui.</p>
    <div class="azioni-finestra">${attivo ? '<button class="btn pericolo" value="disattiva" formnovalidate>Disattiva</button>' : ''}<span class="spazio"></span><button class="btn" value="annulla" formnovalidate>Annulla</button><button class="btn primario" value="ok">Attiva</button></div>
  </form>`;
  document.body.append(dl); dl.showModal();
  const f = $('form', dl), err = $('.errore-accesso', dl);
  f.addEventListener('submit', async e => {
    const v = e.submitter?.value;
    if (v === 'annulla') return;
    e.preventDefault();
    if (v === 'disattiva') {
      if (!confirm('Disattivare l\'accesso allenatore dal sito? Diventa effettivo dopo «Pubblica sul sito».')) return;
      try { await apiPost('api/allenatore', { dati: null }); dl.close(); toast('Disattivato. Premi «Pubblica sul sito» per toglierlo anche dal sito'); } catch (x) { err.textContent = x.message; err.hidden = false; }
      return;
    }
    const token = f.token.value.trim(), p1 = f.p1.value;
    if (p1 !== f.p2.value) { err.textContent = 'Le due password non coincidono.'; err.hidden = false; return; }
    const b = e.submitter; b.disabled = true; b.textContent = 'Controllo la chiave…'; err.hidden = true;
    try {
      await leggiDaGitHub(token);
      await apiPost('api/allenatore', { dati: await cifraAccesso({ token }, p1) });
      dl.close(); toast('Accesso allenatore pronto. Premi «Pubblica sul sito» per attivarlo sul sito');
    } catch (x) { err.textContent = 'Non riuscito: ' + x.message + '.'; err.hidden = false; b.disabled = false; b.textContent = 'Attiva'; }
  });
  dl.addEventListener('close', () => dl.remove());
}
// copia di sicurezza nel browser dello schema che stai modificando: se chiudi prima del salvataggio
// o il server è spento, alla riapertura viene recuperata e salvata
// novità per i giocatori: ogni telefono ricorda quale versione di ogni schema ha già aperto
const VISTI_KEY = 'fgs-visti';
const leggiVisti = () => { try { return JSON.parse(localStorage.getItem(VISTI_KEY) || 'null'); } catch { return null; } };
const scriviVisti = () => { try { localStorage.setItem(VISTI_KEY, JSON.stringify(st.visti)); } catch { /* memoria non disponibile */ } };
const novita = s => {
  if (st.editor || !st.visti) return '';
  const v = st.visti[s.id];
  if (v === undefined) return 'Nuovo';
  return s.aggiornato && s.aggiornato > v ? 'Aggiornato' : '';
};
const BOZZA_KEY = 'fgs-bozza';
const scriviBozza = d => { try { localStorage.setItem(BOZZA_KEY, JSON.stringify({ quando: Date.now(), d })); } catch { /* memoria piena o non disponibile */ } };
const leggiBozza = () => { try { return JSON.parse(localStorage.getItem(BOZZA_KEY) || 'null'); } catch { return null; } };
const togliBozza = id => { try { if (leggiBozza()?.d?.id === id) localStorage.removeItem(BOZZA_KEY); } catch { /* niente */ } };
const titoloSalvato = d => d.titolo.trim() || 'Schema senza titolo';
const conSchema = (schemi, s) => schemi.some(x => x.id === s.id) ? schemi.map(x => x.id === s.id ? s : x) : [...schemi, s];
async function recuperaBozza() {
  const b = leggiBozza(); if (!b?.d?.id) return;
  const s0 = st.schemi.find(s => s.id === b.d.id), salvato = s0 ? Date.parse(s0.aggiornato || 0) || 0 : 0;
  if (s0 && b.quando <= salvato + 500) { localStorage.removeItem(BOZZA_KEY); return; }
  const rec = normalizza({ ...b.d, titolo: titoloSalvato(b.d), aggiornato: new Date().toISOString() });
  try { await salvaDati(d => ({ schemi: conSchema(d.schemi, rec) })); localStorage.removeItem(BOZZA_KEY); toast(`Recuperate le ultime modifiche di «${rec.titolo}»`); }
  catch { /* server non raggiungibile: la bozza resta e si riprova alla prossima apertura */ }
}

function nuovoSchema() {
  const campo = 'meta', m = st.rosa.modulo;
  const pedine = [...MODULI[m].ruoli.map(id => ({ id, tipo: 'noi' })), { id: 'palla', tipo: 'palla' }];
  const pos = {}; pedine.forEach(p => { pos[p.id] = pos0(m, campo, p.id); });
  return { id: uid(), titolo: '', categoria: st.filtro !== 'tutte' ? st.filtro : 'inattive', modulo: m, campo, descrizione: '', pedine, fasi: [{ nota: '', pos, frecce: [], segni: [] }] };
}

// ───────────────────────── disegno SVG ─────────────────────────
// ordine di disegno: avversari sotto, poi i nostri, la palla sempre sopra
const STRATO = { avv: 0, noi: 1, palla: 2 };
const trPed = (q, k) => `translate(${q[0]} ${q[1]})${k !== 1 ? ` scale(${k})` : ''}`;
function pedineMarkup(s, pos, vert, k = 1, nomi = null) {
  const rot = vert ? ' transform="rotate(90)"' : '';
  return [...s.pedine].sort((a, b) => STRATO[a.tipo] - STRATO[b.tipo]).map(p => {
    const q = pos[p.id]; if (!q) return '';
    const tr = trPed(q, k);
    if (p.tipo === 'palla') return `<g class="pedina palla" data-id="palla" transform="${tr}"><circle class="corpo" r="${R_PALLA}"/><path class="cuciture" d="M-.42 0H.42M0 -.42V.42"/></g>`;
    const cls = p.tipo === 'avv' ? 'avv' : p.id === 'P' ? 'noi portiere' : 'noi';
    const lbl = p.tipo === 'avv' ? p.id.slice(1) : p.id;
    const anello = p.id === 'P' ? `<circle class="anello" r="${R_PED + 0.13}"/>` : '';
    const strisce = p.tipo === 'noi' && p.id !== 'P' ? STRISCE : '';
    const nome = nomi?.[p.id] ? `<text class="nome" transform="${vert ? 'rotate(90) ' : ''}translate(0 ${R_PED + 0.62})">${esc(nomi[p.id])}</text>` : '';
    return `<g class="pedina ${cls}" data-id="${p.id}" transform="${tr}">${anello}<circle class="corpo" r="${R_PED}"/>${strisce}<text class="lbl${lbl.length > 1 ? ' due' : ''}"${rot}>${lbl}</text>${nome}</g>`;
  }).join('');
}
// bordo della maglia a strisce blu e rosse, dentro un filo chiaro che la stacca dal campo
const STRISCE = `<circle class="strisce" r="${R_PED - 0.11}" pathLength="12"/>`;
// chi parte da dove inizia la freccia: per colorare il movimento dei nostri e degli avversari
function chiParte(f, pos, k = 1) {
  if (!pos) return null;
  let best = null, dmin = R_PED * k * 1.6;
  for (const [id, q] of Object.entries(pos)) { if (id === 'palla') continue; const d = dist(q, f.da); if (d < dmin) { dmin = d; best = id; } }
  return best;
}
// accorcia le frecce che partono o arrivano su una pedina, così la punta resta visibile
function accorcia(f, pos, k = 1) {
  if (!pos) return f;
  let da = f.da.map(Number), a = f.a.map(Number);
  const pedine = Object.entries(pos).filter(([id]) => id !== 'palla').map(([, q]) => q);
  const vicino = p => pedine.find(q => dist(q, p) < R_PED * k * 0.98);
  const lun = dist(da, a);
  const c = f.c ? f.c.map(Number) : null;
  const qa = vicino(a); if (qa && lun > 2.2) a = verso(a, c || da, Math.max(0, R_PED * k + 0.55 - dist(qa, a)));
  const qd = vicino(da); if (qd && lun > 2.2) da = verso(da, c || a, Math.max(0, R_PED * k + 0.05 - dist(qd, da)));
  return { ...f, da, a };
}
// curva quadratica: c è il punto di controllo; il punto a metà curva è (da + 2c + a) / 4
const qb = (p, c, q, t) => [0, 1].map(j => (1 - t) * (1 - t) * p[j] + 2 * (1 - t) * t * c[j] + t * t * q[j]);
const meta = f => f.c ? qb(f.da.map(Number), f.c.map(Number), f.a.map(Number), 0.5) : [(+f.da[0] + +f.a[0]) / 2, (+f.da[1] + +f.a[1]) / 2];
const dFreccia = f => f.c ? `M${+f.da[0]} ${+f.da[1]}Q${+f.c[0]} ${+f.c[1]} ${+f.a[0]} ${+f.a[1]}` : `M${+f.da[0]} ${+f.da[1]}L${+f.a[0]} ${+f.a[1]}`;
function frecceMarkup(frecce = [], hit = false, pos = null, k = 1) {
  return frecce.map((f0, i) => {
    if (!TIPI_FRECCIA.includes(f0.tipo)) return '';
    const f = accorcia(f0, pos, k), d = dFreccia(f);
    const fodero = f.tipo !== 'movimento' ? `<path class="fodero" d="${d}"/>` : '';
    const m = meta(f0);
    const extra = hit ? `<path class="hit" d="${dFreccia(f0)}"/><circle class="maniglia${f0.c ? ' curva' : ''}" data-i="${i}" cx="${r1(m[0] * 10) / 10}" cy="${r1(m[1] * 10) / 10}" r=".36"><title>Trascina per curvare · doppio clic per raddrizzare</title></circle>` : '';
    const loro = f.tipo === 'movimento' && AVV.includes(chiParte(f0, pos, k));
    return `<g class="freccia ${f.tipo}${loro ? ' loro' : ''}" data-i="${i}">${fodero}<path class="tratto" d="${d}" marker-end="url(#mk-${f.tipo}${loro ? '-avv' : ''})"/>${extra}</g>`;
  }).join('');
}
const rettangolo = (p, q) => ({ tipo: 'zona', x: r1(Math.min(p[0], q[0])), y: r1(Math.min(p[1], q[1])), w: r1(Math.abs(p[0] - q[0])), h: r1(Math.abs(p[1] - q[1])) });
const D_BLOCCO = 'M-1.5 0H0M0 -.85V.85';
const ASTA = 1.5;
function segniMarkup(segni = [], vert = false, hit = false) {
  const rot = vert ? ' transform="rotate(90)"' : '';
  return segni.map((g, i) => g.tipo === 'zona'
    ? `<rect class="segno zona" data-s="${i}" x="${g.x}" y="${g.y}" width="${g.w}" height="${g.h}" rx=".7"/>`
    : g.tipo === 'blocco'
      ? `<g class="segno blocco" data-s="${i}" transform="translate(${g.p[0]} ${g.p[1]}) rotate(${g.a})"><path class="fodero" d="${D_BLOCCO}"/><path class="tratto" d="${D_BLOCCO}"/>${hit ? `<path class="hit" d="${D_BLOCCO}"/><circle class="maniglia-rot" data-s="${i}" cx="${-ASTA}" cy="0" r=".34"><title>Trascina per girare il blocco</title></circle>` : ''}</g>`
      : `<g class="segno testo" data-s="${i}" transform="translate(${g.p[0]} ${g.p[1]})"><text${rot}>${esc(String(g.t).toUpperCase())}</text></g>`).join('');
}
const angolo = (da, a) => Math.round(Math.atan2(a[1] - da[1], a[0] - da[0]) * 180 / Math.PI / 5) * 5;
let nClip = 0;
function campoStatico(s, i = 0, { k = 1, cls = 'mini', nomi = null } = {}) {
  const f = s.fasi[i], [x, y, w, h] = BOX[s.campo], id = 'clip' + (++nClip);
  return `<svg class="${cls}" viewBox="${x} ${y} ${w} ${h}" aria-hidden="true"><defs><clipPath id="${id}"><rect x="${x}" y="${y}" width="${w}" height="${h}"/></clipPath></defs><g clip-path="url(#${id})">${TERRENO}<g>${segniMarkup(f.segni)}</g><g>${frecceMarkup(f.frecce, false, f.pos, k)}</g><g>${pedineMarkup(s, f.pos, false, k, nomi)}</g></g></svg>`;
}
const anteprimaSVG = s => campoStatico(s, 0, { k: 1.35 });

class Campo {
  constructor(host, opz = {}) {
    this.opz = opz; this.edit = !!opz.editabile;
    const cid = 'clip' + (++nClip);
    this.host = host;
    host.innerHTML = `<svg class="campo${this.edit ? ' editabile' : ''}" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="${esc(opz.etichetta || 'Campo da futsal')}"><defs><clipPath id="${cid}"><rect class="clip-rect"/></clipPath></defs><g class="radice"><g clip-path="url(#${cid})">${TERRENO}<g class="g-segni"></g><g class="g-frecce"></g><g class="g-temp"></g><g class="g-pedine"></g></g></g></svg>`;
    this.svg = host.firstElementChild; this.root = $('.radice', this.svg); this.clip = $('.clip-rect', this.svg);
    this.gS = $('.g-segni', this.svg); this.gF = $('.g-frecce', this.svg); this.gT = $('.g-temp', this.svg); this.gP = $('.g-pedine', this.svg);
    this.nodi = new Map(); this.vert = false; this.fv = true; this.k = 1; this.sel = new Set();
    this._rs = () => { if (!this.s) return; const v = this.calcVert(); if (v !== this.vert) { this.vert = v; this.layout(); this.ridisegna(); } };
    addEventListener('resize', this._rs);
    if (this.edit) this.ascolta();
  }
  calcVert() { return !this.edit && innerWidth < 760 && innerHeight > innerWidth; }
  imposta(s) { this.s = s; this.vert = this.calcVert(); this.layout(); }
  layout() {
    const [x, y0, w, h0] = BOX[this.s.campo] || BOX.meta;
    const m = this.vert ? MARGINE_VERT : 0, y = y0 - m, h = h0 + 2 * m;
    Object.entries({ x, y, width: w, height: h }).forEach(([k, v]) => this.clip.setAttribute(k, v));
    if (this.vert) { this.svg.setAttribute('viewBox', `${y} ${-(x + w)} ${h} ${w}`); this.root.setAttribute('transform', 'rotate(-90)'); }
    else { this.svg.setAttribute('viewBox', `${x} ${y} ${w} ${h}`); this.root.removeAttribute('transform'); }
    this.svg.classList.toggle('vert', this.vert);
    this.svg.classList.toggle('intero', this.s.campo === 'intero');
    // pedine più grandi quando il campo intero sta in verticale sul telefono
    this.k = this.vert && this.s.campo === 'intero' ? 1.3 : this.vert ? 1.1 : 1;
    // in proiezione pedine più grandi: si devono leggere dal fondo della palestra
    if (!this.edit && document.body.classList.contains('proiezione')) this.k *= 1.12;
    this.host.style.setProperty('--ar', this.vert ? w / h : h / w);
  }
  mostra(pos, frecce, fv = true, segni = []) {
    this.pos = pos; this.frecce = frecce; this.segni = segni;
    this.gS.innerHTML = segniMarkup(segni, this.vert, this.edit);
    this.gP.innerHTML = pedineMarkup(this.s, pos, this.vert, this.k, this.opz.nomi?.());
    this.nodi.clear(); $$('.pedina', this.gP).forEach(n => this.nodi.set(n.dataset.id, n));
    for (const id of this.sel) this.nodi.get(id)?.classList.add('selez');
    this.gF.innerHTML = frecceMarkup(frecce, this.edit, pos, this.k);
    this.frecceVisibili(fv);
    if (this.focus) this.applicaFocus();
  }
  ridisegna() { if (this.pos) this.mostra(this.pos, this.frecce, this.fv, this.segni); }
  // modalità Studia: il ruolo scelto resta acceso con le sue frecce, il resto si attenua
  evidenzia(ruolo) { this.focus = ruolo || null; this.applicaFocus(); }
  applicaFocus() {
    const r = this.focus && this.pos?.[this.focus] ? this.focus : null, q = r && this.pos[r];
    this.svg.classList.toggle('studio', !!r);
    for (const [id, n] of this.nodi) {
      n.classList.toggle('spento', !!r && id !== r && id !== 'palla');
      n.classList.toggle('fuoco', id === r);
      const alone = n.querySelector('.alone');
      if (id === r && !alone) {
        const c = document.createElementNS('http://www.w3.org/2000/svg', 'circle');
        c.setAttribute('class', 'alone'); c.setAttribute('r', R_PED + 0.42); n.prepend(c);
      } else if (id !== r && alone) alone.parentNode.removeChild(alone);
    }
    const palla = this.pos?.palla, conPalla = palla && q && dist(palla, q) < R_PED * this.k + 0.6;
    $$('.freccia', this.gF).forEach(g => {
      const f = this.frecce[+g.dataset.i]; if (!f) return;
      const mia = !r || dist(f.da, q) < R_PED * this.k + 0.8
        || (f.tipo !== 'movimento' && conPalla && dist(f.da, palla) < 1)
        || (f.tipo === 'passaggio' && dist(f.a, q) < R_PED * this.k + 1);
      g.classList.toggle('spenta', !mia);
    });
  }
  sposta(pos) { for (const [id, n] of this.nodi) { const q = pos[id]; if (q) n.setAttribute('transform', trPed(q, this.k)); } }
  frecceVisibili(v) { this.fv = v; this.gF.classList.toggle('nascoste', !v); this.gS.classList.toggle('nascoste', !v); }
  punto(e) { const p = new DOMPoint(e.clientX, e.clientY).matrixTransform(this.root.getScreenCTM().inverse()); return [p.x, p.y]; }
  seleziona(ids) {
    this.sel = new Set(ids);
    for (const [id, n] of this.nodi) n.classList.toggle('selez', this.sel.has(id));
    this.opz.selezione?.(this.sel.size);
  }
  distruggi() { removeEventListener('resize', this._rs); }
  ascolta() {
    const svg = this.svg, o = this.opz;
    svg.addEventListener('pointerdown', e => {
      if (e.button > 0 || o.bloccato?.()) return;
      const t = st.strumento, p = this.punto(e);
      const nodo = e.target.closest('.pedina'), fr = e.target.closest('.freccia'), sg = e.target.closest('.segno'), man = e.target.closest('.maniglia'), rotB = e.target.closest('.maniglia-rot');
      if (t === 'gomma') { if (fr) o.cancellaFreccia(+fr.dataset.i); else if (sg) o.cancellaSegno(+sg.dataset.s); return; }
      if (t === 'sposta') {
        if (nodo) {
          const id = nodo.dataset.id, q = this.pos[id];
          // ⇧ o ⌘ + clic: aggiunge o toglie dalla selezione
          if (e.shiftKey || e.metaKey || e.ctrlKey) { const s = new Set(this.sel); s.has(id) ? s.delete(id) : s.add(id); this.seleziona(s); return; }
          if (!this.sel.has(id)) this.seleziona([id]);
          const gruppo = [...this.sel].filter(x => this.pos[x]);
          this.drag = { id, gruppo, da: p, orig: Object.fromEntries(gruppo.map(x => [x, [...this.pos[x]]])), off: [q[0] - p[0], q[1] - p[1]], mosso: false };
          o.inizioModifica(); gruppo.forEach(x => this.nodi.get(x)?.classList.add('presa'));
        } else if (!man && !rotB && !sg && !fr) {
          // trascinando sul vuoto si disegna un riquadro che seleziona più pedine
          this.lasso = { da: p, a: p };
        } else if (man) {
          this.curva = { i: +man.dataset.i, mosso: false }; o.inizioModifica();
        } else if (rotB) {
          this.gira = { i: +rotB.dataset.s, mosso: false }; o.inizioModifica();
        } else if (sg) {
          const i = +sg.dataset.s, g = this.segni[i], o0 = g.tipo === 'zona' ? [g.x, g.y] : g.p;
          this.dragS = { i, off: [o0[0] - p[0], o0[1] - p[1]], mosso: false }; o.inizioModifica();
        } else return;
      } else if (t === 'testo') {
        if (sg?.classList.contains('testo')) o.modificaEtichetta(+sg.dataset.s); else o.nuovaEtichetta(limita(p, this.s.campo));
        return;
      } else if (t === 'blocco') {
        if (sg?.classList.contains('blocco')) { o.giraBlocco(+sg.dataset.s, 45); return; }
        const q = limita(p, this.s.campo); this.blocco = { tipo: 'blocco', p: q, a: 0 };
        this.gT.innerHTML = segniMarkup([this.blocco]);
      } else if (t === 'zona') {
        const q = limita(p, this.s.campo); this.zona = { da: q, a: q };
      } else {
        const da = nodo ? [...this.pos[nodo.dataset.id]] : limita(p, this.s.campo);
        this.disegno = { tipo: t, da, a: da };
      }
      svg.setPointerCapture(e.pointerId); e.preventDefault();
    });
    svg.addEventListener('pointermove', e => {
      if (this.drag && this.drag.gruppo.length > 1) {
        const p = this.punto(e), dx = p[0] - this.drag.da[0], dy = p[1] - this.drag.da[1];
        for (const x of this.drag.gruppo) { const q = limita([this.drag.orig[x][0] + dx, this.drag.orig[x][1] + dy], this.s.campo); this.pos[x] = q; this.nodi.get(x)?.setAttribute('transform', trPed(q, this.k)); }
        const chi = o.portatore?.();
        if (chi && this.drag.gruppo.includes(chi) && !this.drag.gruppo.includes('palla') && this.pos.palla) { this.pos.palla = piedi(this.pos[chi]); this.nodi.get('palla')?.setAttribute('transform', trPed(this.pos.palla, this.k)); }
        this.drag.mosso = true;
      } else if (this.drag) {
        const p = this.punto(e), q = limita([p[0] + this.drag.off[0], p[1] + this.drag.off[1]], this.s.campo);
        this.pos[this.drag.id] = q; this.drag.mosso = true;
        this.nodi.get(this.drag.id)?.setAttribute('transform', trPed(q, this.k));
        // la palla attaccata segue chi la porta
        if (this.drag.id !== 'palla' && o.portatore?.() === this.drag.id && this.pos.palla) {
          this.pos.palla = piedi(q); this.nodi.get('palla')?.setAttribute('transform', trPed(this.pos.palla, this.k));
        }
      } else if (this.lasso) {
        this.lasso.a = this.punto(e);
        const r = rettangolo(this.lasso.da, this.lasso.a);
        this.gT.innerHTML = `<rect class="lasso" x="${r.x}" y="${r.y}" width="${r.w}" height="${r.h}"/>`;
      } else if (this.curva) {
        const f = this.frecce[this.curva.i], m = this.punto(e), mid = [(+f.da[0] + +f.a[0]) / 2, (+f.da[1] + +f.a[1]) / 2];
        if (dist(m, mid) < 0.45) delete f.c; // vicino alla retta: torna dritta
        else f.c = [r1(2 * m[0] - mid[0]), r1(2 * m[1] - mid[1])];
        this.curva.mosso = true;
        this.gF.innerHTML = frecceMarkup(this.frecce, true, this.pos, this.k);
      } else if (this.dragS) {
        const g = this.segni[this.dragS.i], p = this.punto(e), q = [r1(p[0] + this.dragS.off[0]), r1(p[1] + this.dragS.off[1])];
        if (g.tipo === 'zona') { g.x = q[0]; g.y = q[1]; } else g.p = limita(q, this.s.campo);
        this.dragS.mosso = true; this.gS.innerHTML = segniMarkup(this.segni, this.vert, true);
      } else if (this.gira) {
        const g = this.segni[this.gira.i], m = this.punto(e);
        if (dist(m, g.p) > 0.3) { g.a = angolo(m, g.p); this.gira.mosso = true; this.gS.innerHTML = segniMarkup(this.segni, this.vert, true); }
      } else if (this.blocco) {
        const m = this.punto(e);
        if (dist(m, this.blocco.p) > 0.5) { this.blocco.a = angolo(this.blocco.p, m); this.gT.innerHTML = segniMarkup([this.blocco]); }
      } else if (this.zona) {
        this.zona.a = limita(this.punto(e), this.s.campo);
        this.gT.innerHTML = segniMarkup([rettangolo(this.zona.da, this.zona.a)]);
      } else if (this.disegno) {
        this.disegno.a = limita(this.punto(e), this.s.campo);
        this.gT.innerHTML = frecceMarkup([this.disegno]);
      }
    });
    const fine = () => {
      if (this.drag) {
        const { id, mosso, gruppo } = this.drag; gruppo.forEach(x => this.nodi.get(x)?.classList.remove('presa')); this.drag = null;
        o.fineModifica(mosso, gruppo.length > 1 ? null : id);
      } else if (this.lasso) {
        const r = rettangolo(this.lasso.da, this.lasso.a); this.lasso = null; this.gT.innerHTML = '';
        const dentro = Object.entries(this.pos).filter(([, q]) => q[0] >= r.x && q[0] <= r.x + r.w && q[1] >= r.y && q[1] <= r.y + r.h).map(([id]) => id);
        this.seleziona(r.w < 0.3 && r.h < 0.3 ? [] : dentro);
      }
      else if (this.curva) { const { mosso } = this.curva; this.curva = null; o.fineModifica(mosso); }
      else if (this.dragS) { const { mosso } = this.dragS; this.dragS = null; o.fineModifica(mosso); }
      else if (this.gira) { const { mosso } = this.gira; this.gira = null; o.fineModifica(mosso); }
      else if (this.blocco) { const b = this.blocco; this.blocco = null; this.gT.innerHTML = ''; o.aggiungiSegno(b, true); }
      else if (this.zona) {
        const z = rettangolo(this.zona.da, this.zona.a); this.zona = null; this.gT.innerHTML = '';
        if (z.w > 1 && z.h > 1) o.aggiungiSegno(z);
      }
      else if (this.disegno) {
        const d = this.disegno; this.disegno = null; this.gT.innerHTML = '';
        if (dist(d.da, d.a) > 0.8) o.aggiungiFreccia({ tipo: d.tipo, da: d.da, a: d.a });
      }
    };
    svg.addEventListener('pointerup', fine);
    svg.addEventListener('pointercancel', fine);
    svg.addEventListener('dblclick', e => {
      if (st.strumento !== 'sposta' || o.bloccato?.()) return;
      // con la cattura del puntatore il bersaglio del doppio clic è l'svg: si guarda cosa c'è sotto il dito
      const sotto = document.elementFromPoint(e.clientX, e.clientY) || e.target;
      const man = sotto.closest('.maniglia'), sg = sotto.closest('.segno.testo');
      if (man) o.raddrizza(+man.dataset.i); else if (sg) o.modificaEtichetta(+sg.dataset.s);
    });
  }
}

// ───────────────────────── riproduzione ─────────────────────────
function creaPlayer(campo, getS, onAgg) {
  let fase = 0, arrivo = 0, inCorso = false, occupato = false, token = 0;
  const ease = t => t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
  function mostra(i) {
    const s = getS(); fase = Math.max(0, Math.min(i, s.fasi.length - 1));
    const f = s.fasi[fase]; campo.mostra(f.pos, f.frecce, true, f.segni); onAgg(fase, inCorso);
  }
  function anima(da, a, tk) {
    return new Promise(res => {
      const s = getS(), P0 = s.fasi[da].pos, P1 = s.fasi[a].pos, D = riduciMoto() ? 1 : 1300 / st.velocita, t0 = performance.now();
      // chi ha una freccia curva tra le due fasi corre lungo la curva; la palla condotta resta ai piedi
      const lo = s.fasi[Math.min(da, a)], Plo = lo.pos, Phi = s.fasi[Math.max(da, a)].pos, curve = {};
      for (const id of Object.keys(Plo)) {
        const p = Plo[id], q = Phi[id]; if (!q || dist(p, q) < 0.6) continue;
        const tipi = id === 'palla' ? ['passaggio', 'tiro'] : ['movimento'];
        const f = lo.frecce.find(x => x.c && tipi.includes(x.tipo) && dist(x.da, p) < 1.6 && dist(x.a, q) < 1.6);
        if (f) curve[id] = f.c.map(Number);
      }
      const conduce = s.fasi[da].palla && s.fasi[da].palla === s.fasi[a].palla ? s.fasi[da].palla : null;
      // scia: chi si muove lascia una traccia che poi svanisce, così si capisce da dove arriva
      const scie = riduciMoto() ? [] : Object.keys({ ...P0, ...P1 }).filter(id => P0[id] && P1[id] && dist(P0[id], P1[id]) > 0.6);
      const tracce = Object.fromEntries(scie.map(id => [id, [P0[id]]]));
      const volo = !conduce && P0.palla && P1.palla && dist(P0.palla, P1.palla) > 0.6;
      occupato = true; arrivo = a; campo.frecceVisibili(false);
      campo.gT.classList.remove('svanisce'); campo.gT.innerHTML = '';
      onAgg(a, inCorso, true); // nota e contatore passano subito alla fase in arrivo
      const passo = now => {
        if (tk !== token) return res(false); // chi ha cambiato fase ha già sistemato lo stato
        const t = Math.min(1, (now - t0) / D), k = ease(t), pos = {};
        for (const id of Object.keys({ ...P0, ...P1 })) {
          const p = P0[id] || P1[id], q = P1[id] || P0[id];
          pos[id] = curve[id] ? qb(p, curve[id], q, k) : [p[0] + (q[0] - p[0]) * k, p[1] + (q[1] - p[1]) * k];
        }
        if (conduce && pos[conduce] && pos.palla) pos.palla = [pos[conduce][0] + OFF_P, pos[conduce][1] + OFF_P];
        campo.sposta(pos);
        if (scie.length) {
          for (const id of scie) tracce[id].push(pos[id]);
          campo.gT.innerHTML = scie.map(id => `<path class="scia${id === 'palla' ? ' scia-palla' : AVV.includes(id) ? ' scia-avv' : ''}" d="M${tracce[id].map(q => `${r1(q[0] * 10) / 10} ${r1(q[1] * 10) / 10}`).join('L')}"/>`).join('');
        }
        // la palla in volo (passaggio o tiro) si ingrandisce un po' a metà strada
        if (volo) campo.nodi.get('palla')?.setAttribute('transform', trPed(pos.palla, campo.k * (1 + 0.45 * 4 * k * (1 - k))));
        if (t < 1) requestAnimationFrame(passo);
        else {
          occupato = false; mostra(a); res(true);
          if (scie.length) {
            const g = campo.gT; g.classList.add('svanisce');
            setTimeout(() => { if (!occupato && g.classList.contains('svanisce')) { g.innerHTML = ''; } g.classList.remove('svanisce'); }, 900);
            for (const id of scie) campo.nodi.get(id)?.classList.add('arrivo');
          }
        }
      };
      requestAnimationFrame(passo);
    });
  }
  const attendi = (ms, tk) => new Promise(r => setTimeout(() => r(tk === token), ms));
  async function play() {
    if (getS().fasi.length < 2) return;
    if (occupato) fase = arrivo; // play durante un cambio di fase: si riparte da quella in arrivo
    const tk = ++token; inCorso = true; occupato = false;
    mostra(fase >= getS().fasi.length - 1 ? 0 : fase);
    for (;;) {
      if (!await attendi(1000 / st.velocita, tk)) return;
      if (!await anima(fase, fase + 1, tk)) return;
      if (fase >= getS().fasi.length - 1) {
        if (!st.loop) break;
        if (!await attendi(1500 / st.velocita, tk)) return;
        mostra(0);
      }
    }
    inCorso = false; onAgg(fase, false);
  }
  // interrompe l'animazione e toglie le scie rimaste a metà
  function ferma() { token++; inCorso = false; if (occupato) { occupato = false; campo.gT.innerHTML = ''; } }
  return {
    play,
    pausa() { ferma(); mostra(fase); },
    async passo(dir) {
      const da = occupato ? arrivo : fase, a = da + dir; if (a < 0 || a >= getS().fasi.length) return;
      const tk = ++token; inCorso = false;
      if (occupato) { ferma(); mostra(da); token = tk; } else onAgg(fase, false); // due tocchi veloci = due fasi
      await anima(fase, a, tk);
    },
    vai(i) { ferma(); mostra(i); },
    get fase() { return fase; }, get vista() { return occupato ? arrivo : fase; }, get inCorso() { return inCorso; }, get occupato() { return occupato || inCorso; },
    distruggi() { token++; },
  };
}

const controlliMarkup = (proietta = false) => `<div class="controlli">
  <div class="tasti">
    <button class="tondo" data-p="inizio" title="Prima fase" aria-label="Prima fase">${ICO.inizio}</button>
    <button class="tondo" data-p="indietro" title="Fase precedente (←)" aria-label="Fase precedente">${ICO.indietro}</button>
    <button class="tondo grande" data-p="play" title="Play / pausa (spazio)" aria-label="Play">${ICO.play}</button>
    <button class="tondo" data-p="avanti" title="Fase successiva (→)" aria-label="Fase successiva">${ICO.avanti}</button>
  </div>
  ${proietta ? '<span class="conta-fase" aria-hidden="true"></span>' : ''}
  <div class="pallini" role="group" aria-label="Fasi"></div>
  ${proietta ? '<button class="tog tu" data-a="tu" aria-expanded="false" aria-label="Evidenzia il tuo ruolo">Tutti</button>' : ''}
  <div class="opzioni">
    <select data-p="vel" aria-label="Velocità"><option value="0.5">0.5×</option><option value="1">1×</option><option value="1.5">1.5×</option><option value="2">2×</option></select>
    <button class="tog" data-p="loop" title="Ripeti in loop" aria-label="Loop" aria-pressed="false">${ICO.loop}<span>Loop</span></button>
    <button class="tog${st.gesso ? ' on' : ''}" data-p="gesso" title="Campo verde con le linee a gesso, come una lavagna" aria-label="Campo a gesso" aria-pressed="${!!st.gesso}">${ICO.gesso}<span>Gesso</span></button>
    ${proietta ? `<button class="tog" data-p="proietta" title="Campo a tutto schermo per la palestra (F)" aria-label="Proietta">${ICO.proietta}<span>Proietta</span></button>` : ''}
  </div>
  ${proietta ? `<button class="tog altro" data-a="altro" aria-expanded="false" aria-label="Velocità, loop, gesso e schermo intero">${ICO.altro}</button>` : ''}
  ${st.editor && !proietta ? '<p class="una-fase-msg">Una sola fase: aggiungi «+ Nuova fase» per animare lo schema.</p>' : ''}
</div>`;

function montaControlli(root, player, getS) {
  const box = $('.controlli', root);
  box.addEventListener('click', e => {
    const b = e.target.closest('[data-p]'); if (!b) return;
    const a = b.dataset.p;
    if (a === 'play') player.inCorso ? player.pausa() : player.play();
    else if (a === 'inizio') player.vai(0);
    else if (a === 'indietro') player.passo(-1);
    else if (a === 'avanti') player.passo(1);
    else if (a === 'gesso') impostaGesso(!st.gesso);
    else if (a === 'loop') { st.loop = !st.loop; b.classList.toggle('on', st.loop); b.setAttribute('aria-pressed', st.loop); }
    else if (a === 'punto') player.vai(+b.dataset.i);
  });
  const vel = $('[data-p=vel]', box); vel.value = String(st.velocita);
  vel.addEventListener('change', () => { st.velocita = +vel.value; });
  const lp = $('[data-p=loop]', box); lp.classList.toggle('on', st.loop); lp.setAttribute('aria-pressed', st.loop);
  const pal = $('.pallini', box);
  return (i, inCorso) => {
    const n = getS().fasi.length, bp = $('[data-p=play]', box);
    const fine = !inCorso && n > 1 && i >= n - 1;
    bp.innerHTML = inCorso ? ICO.pausa : fine ? ICO.rivedi : ICO.play;
    bp.setAttribute('aria-label', inCorso ? 'Pausa' : fine ? 'Riguarda dall\'inizio' : 'Play');
    box.classList.toggle('una-fase', n < 2);
    $('[data-p=indietro]', box).disabled = i === 0; $('[data-p=inizio]', box).disabled = i === 0;
    $('[data-p=avanti]', box).disabled = i >= n - 1;
    // i pallini si ricreano solo se cambia il numero di fasi, così il focus resta dov'è
    if (pal.children.length !== n) pal.innerHTML = Array.from({ length: n }, (_, k) => `<button class="punto" data-p="punto" data-i="${k}" aria-label="Fase ${k + 1}">${k + 1}</button>`).join('');
    [...pal.children].forEach((b, k) => { b.classList.toggle('att', k === i); b.classList.toggle('fatto', k < i); if (k === i) b.setAttribute('aria-current', 'step'); else b.removeAttribute('aria-current'); });
  };
}

function tastiPlayer(player) {
  const h = e => {
    if (e.defaultPrevented || e.target.closest('input, textarea, select, dialog') || e.metaKey || e.ctrlKey || e.altKey) return;
    if (e.key === ' ') { e.preventDefault(); player.inCorso ? player.pausa() : player.play(); }
    else if (e.key === 'ArrowRight') player.passo(1);
    else if (e.key === 'ArrowLeft') player.passo(-1);
  };
  document.addEventListener('keydown', h);
  return () => document.removeEventListener('keydown', h);
}

// legenda disegnata con gli stessi stili del campo
const camp = (contenuto, vb = '-1.02 -1.02 2.04 2.04', cls = '') => `<svg class="campo ${cls}" viewBox="${vb}" aria-hidden="true"><rect x="-5" y="-5" width="20" height="20" class="parquet-legenda" fill="url(#pat-parquet)"/>${contenuto}</svg>`;
function legendaMarkup(s) {
  const ped = (id, tipo) => pedineMarkup({ pedine: [{ id, tipo }] }, { [id]: [0, 0] }, false);
  const ruoli = ruoliPresenti(s).map(([r]) => [r, nomeRuolo(r, s.modulo)]);
  const avv = s.pedine.some(p => p.tipo === 'avv');
  const fr = tipo => camp(frecceMarkup([{ tipo, da: [-1.9, 0], a: [1.9, 0] }]), '-2.4 -0.9 4.8 1.8', 'lungo');
  const tipi = new Set(s.fasi.flatMap(f => f.frecce.map(x => x.tipo)));
  return `<ul class="legenda"><li class="largo"><h2>Legenda</h2></li>
    ${ruoli.map(([r, n]) => `<li>${camp(ped(r, 'noi'))}<span>${esc(n)}</span></li>`).join('')}
    ${avv ? `<li>${camp(ped('A1', 'avv'))}<span>Avversari</span></li>` : ''}
    ${s.pedine.some(p => p.id === 'palla') ? `<li>${camp(ped('palla', 'palla'))}<span>Palla</span></li>` : ''}
    ${['movimento', 'passaggio', 'tiro'].filter(t => tipi.has(t)).map(t => `<li class="largo">${fr(t)}<span>${{ movimento: 'Movimento senza palla', passaggio: 'Passaggio', tiro: 'Tiro in porta' }[t]}</span></li>`).join('')}
    ${s.fasi.some(f => f.segni?.some(g => g.tipo === 'blocco')) ? `<li class="largo">${camp(segniMarkup([{ tipo: 'blocco', p: [0.75, 0], a: 0 }]), '-2.4 -0.9 4.8 1.8', 'lungo')}<span>Blocco</span></li>` : ''}
  </ul>`;
}

// ───────────────────────── vista: elenco ─────────────────────────
function vistaLista() {
  const conta = id => st.schemi.filter(s => s.categoria === id).length;
  if (st.filtro !== 'tutte' && !conta(st.filtro)) st.filtro = 'tutte';
  if (!st.editor || st.schemi.length < 2) st.riordina = false;
  const chip = (id, nome, n) => `<button class="chip${st.filtro === id ? ' on' : ''}" data-filtro="${id}" aria-pressed="${st.filtro === id}">${id !== 'tutte' ? `<i class="cat cat-${id}">${iconaCat(id)}</i>` : ''}${esc(nome)} <span>${n}</span></button>`;
  const catUsate = CATEGORIE.filter(c => conta(c.id));
  app.innerHTML = `<section class="lista${st.riordina ? ' riordino' : ''}">
    <div class="lista-testa">
      <div><h1>Schemi</h1><p class="tenue">${st.schemi.length === 1 ? '1 schema' : st.schemi.length + ' schemi'}${catUsate.length > 1 ? ` in ${catUsate.length} categorie` : ''}${(n => n ? ` · <strong class="conta-novita">${n === 1 ? '1 novità' : n + ' novità'}</strong>` : '')(st.schemi.filter(novita).length)}</p></div>
      ${!st.editor ? `<div class="azioni">${st.partite.length ? '<a class="btn" href="#/partite">Partite</a>' : ''}<a class="btn" href="#/lavagna">Lavagna tattica</a></div>` : ''}
      ${st.editor ? `<div class="azioni">
        <a class="btn" href="#/lavagna">Lavagna tattica</a>
        <a class="btn ghost" href="#/partite">Partite</a>
        <a class="btn ghost" href="#/rosa">Rosa</a>
        ${st.web ? '' : `<a class="btn ghost" href="#/avversari">Avversari</a>
        <a class="btn ghost" href="#/cronologia">Cronologia</a>`}
        ${!st.web && ['localhost', '127.0.0.1'].includes(location.hostname) ? '<button class="btn ghost" data-a="telefono">Telefono</button><button class="btn ghost" data-a="accesso-sito">Allenatore dal sito</button>' : ''}
        ${st.schemi.length > 1 ? `<button class="btn ghost${st.riordina ? ' on' : ''}" data-a="riordina" aria-pressed="${st.riordina}">${st.riordina ? 'Fine riordino' : 'Riordina'}</button>` : ''}
        <button class="btn" data-a="pubblica">Pubblica sul sito</button><a class="btn primario" href="#/nuovo">+ Nuovo schema</a></div>` : ''}
    </div>
    ${st.riordina ? `<p class="avviso-riordino">Usa «Prima» e «Dopo» per cambiare l'ordine: ogni spostamento si salva subito.</p>` : ''}
    ${st.schemi.length ? `<div class="filtri-riga">${catUsate.length > 1 ? `<div class="filtri">${chip('tutte', 'Tutti', st.schemi.length)}${catUsate.map(c => chip(c.id, c.nome, conta(c.id))).join('')}</div>` : ''}
    ${st.schemi.length > 4 && !st.riordina ? `<input class="cerca" type="search" placeholder="Cerca uno schema…" value="${esc(st.cerca)}" aria-label="Cerca uno schema">` : ''}</div>` : ''}
    <div class="gruppi"></div>
  </section>`;
  const gruppi = $('.gruppi', app);
  const meta = (s, conCat) => `<div class="scheda-testo"><strong>${esc(s.titolo)}</strong>${conCat ? `<em class="cat cat-${s.categoria}">${iconaCat(s.categoria)}${esc(nomeCat(s.categoria))}</em>` : ''}<span>${s.fasi.length} ${s.fasi.length === 1 ? 'fase' : 'fasi'} · ${s.campo === 'meta' ? 'metà campo' : 'campo intero'}</span></div>`;
  const scheda = (s, conCat, i, n) => st.riordina
    ? `<div class="scheda in-riordino" data-schema="${esc(s.id)}">${anteprimaSVG(s)}${meta(s, conCat)}
        <div class="riordina-tasti"><button class="btn piccolo" data-sposta="-1" ${i === 0 ? 'disabled' : ''}>Prima</button><button class="btn piccolo" data-sposta="1" ${i === n - 1 ? 'disabled' : ''}>Dopo</button></div></div>`
    : `<a class="scheda" href="#/s/${encodeURIComponent(s.id)}">${(t => t ? `<span class="novita">${t}</span>` : '')(novita(s))}${(t => t ? `<span class="novita da-pubbl">${t}</span>` : '')(daPubblicare(s))}${anteprimaSVG(s)}${meta(s, conCat)}</a>`;
  const griglia = (lista, conCat) => `<div class="griglia">${lista.map((s, i) => scheda(s, conCat, i, lista.length)).join('')}</div>`;
  const disegna = () => {
    if (!st.schemi.length) {
      gruppi.innerHTML = st.editor
        ? `<div class="vuoto"><h2>Nessuno schema ancora</h2><p>Crea il primo: disegni le posizioni, aggiungi le fasi e le frecce, poi lo salvi e lo pubblichi per la squadra.</p><a class="btn primario" href="#/nuovo">+ Crea il primo schema</a></div>`
        : `<div class="vuoto"><h2>Nessuno schema pubblicato</h2><p>Gli schemi della squadra compariranno qui appena l'allenatore li pubblica.</p></div>`;
      return;
    }
    const q = st.riordina ? '' : st.cerca.trim().toLowerCase();
    const vis = st.schemi.filter(s => (st.filtro === 'tutte' || s.categoria === st.filtro) && (!q || `${s.titolo} ${s.descrizione}`.toLowerCase().includes(q)));
    if (!vis.length) { gruppi.innerHTML = `<div class="vuoto-piccolo"><p class="tenue">Nessuno schema corrisponde alla ricerca.</p><button class="btn" data-a="azzera">Azzera filtri</button></div>`; return; }
    // l'ordine è quello scelto dall'allenatore (posizione nel file); gli schemi in evidenza vanno in cima
    const ev = vis.filter(s => s.evidenza), resto = vis.filter(s => !s.evidenza);
    const tutte = st.filtro === 'tutte';
    // fascia novità: gli schemi nuovi o aggiornati da quando il giocatore li ha visti
    const nuovi = tutte && !q ? st.schemi.filter(novita) : [];
    const pp = tutte && !q ? prossimaPartita() : null;
    let html = pp ? `<a class="fascia-partita" href="#/partite/${encodeURIComponent(pp.id)}"><small>Prossima partita</small><strong>vs ${esc(pp.avversario)}</strong><span>${esc(rigaPartita(pp))}</span>${pp.convocati.length ? `<em>${pp.convocati.length} convocati · vedi la distinta</em>` : ''}</a><div class="presenza" hidden></div>` : '';
    html += nuovi.length ? `<section class="fascia-novita" aria-label="Novità"><h2>Novità</h2><div class="novita-lista">${nuovi.map(s => `<a class="novita-voce" href="#/s/${encodeURIComponent(s.id)}"><span class="novita">${novita(s)}</span><strong>${esc(s.titolo)}</strong><em class="cat cat-${s.categoria}">${iconaCat(s.categoria)}${esc(nomeCat(s.categoria))}</em></a>`).join('')}</div></section>` : '';
    html += ev.length ? `<section class="gruppo evidenza"><h2>In evidenza <span>${ev.length}</span></h2>${griglia(ev, tutte)}</section>` : '';
    if (resto.length) {
      if (vis.length <= 6 || !tutte) html += ev.length ? `<section class="gruppo"><h2>${tutte ? 'Tutti gli altri' : esc(nomeCat(st.filtro))} <span>${resto.length}</span></h2>${griglia(resto, tutte)}</section>` : griglia(resto, tutte);
      else html += CATEGORIE.map(c => {
        const lista = resto.filter(s => s.categoria === c.id);
        return lista.length ? `<section class="gruppo"><h2><i class="cat cat-${c.id}">${iconaCat(c.id)}</i>${esc(c.nome)} <span>${lista.length}</span></h2>${griglia(lista, false)}</section>` : '';
      }).join('');
    }
    gruppi.innerHTML = html;
    if (pp) montaPresenza($('.presenza', gruppi), pp);
  };
  disegna();
  $$('[data-filtro]', app).forEach(b => b.addEventListener('click', () => { st.filtro = b.dataset.filtro; vistaLista(); }));
  $('.cerca', app)?.addEventListener('input', e => { st.cerca = e.target.value; disegna(); });
  $('[data-a=riordina]', app)?.addEventListener('click', () => { st.riordina = !st.riordina; vistaLista(); });
  gruppi.addEventListener('click', async e => {
    if (e.target.closest('[data-a=azzera]')) { st.filtro = 'tutte'; st.cerca = ''; vistaLista(); return; }
    const b = e.target.closest('[data-sposta]'); if (!b || b.disabled) return;
    const card = b.closest('[data-schema]'), carte = [...card.parentElement.children], j = carte.indexOf(card) + +b.dataset.sposta;
    if (j < 0 || j >= carte.length) return;
    const scambia = d => {
      const nuovi = [...d.schemi], a = nuovi.findIndex(x => x.id === card.dataset.schema), c = nuovi.findIndex(x => x.id === carte[j].dataset.schema);
      if (a >= 0 && c >= 0) [nuovi[a], nuovi[c]] = [nuovi[c], nuovi[a]];
      return { schemi: nuovi };
    };
    $$('[data-sposta]', gruppi).forEach(x => { x.disabled = true; });
    try { await salvaDati(scambia); } catch (err) { toast('Ordine non salvato: ' + err.message, 'errore'); }
    disegna();
    const dove = $$('[data-schema]', gruppi).find(x => x.dataset.schema === card.dataset.schema);
    const tasto = dove && ($(`[data-sposta="${b.dataset.sposta}"]:not([disabled])`, dove) || $('[data-sposta]:not([disabled])', dove));
    tasto?.focus();
  });
  $('[data-a=pubblica]', app)?.addEventListener('click', pubblica);
  $('[data-a=telefono]', app)?.addEventListener('click', finestraTelefono);
  $('[data-a=accesso-sito]', app)?.addEventListener('click', finestraAccessoSito);
  if (st.editor) aggiornaDaPubblicare().then(cambiato => { if (cambiato && $('.lista', app)) { disegna(); segnaPubblica(); } else segnaPubblica(); });
}
// cosa è cambiato rispetto al sito: segnalato sulle schede e sul pulsante «Pubblica sul sito»
let dp = null;
const daPubblicare = s => !dp?.noto ? '' : dp.nuovi.includes(s.id) ? 'Da pubblicare: nuovo' : dp.modificati.includes(s.id) ? 'Da pubblicare' : '';
async function aggiornaDaPubblicare() {
  const prima = JSON.stringify(dp);
  try {
    const r = st.web ? { ok: !!lavoro, json: async () => ({ noto: true, sito: lavoro.base }) } : await fetch('api/da-pubblicare', { cache: 'no-store' });
    if (r.ok) {
      const j = await r.json();
      if (!j.noto) dp = { noto: false };
      else {
        const ordina = o => JSON.stringify(o, (key, v) => v && typeof v === 'object' && !Array.isArray(v) ? Object.fromEntries(Object.keys(v).sort().map(x => [x, v[x]])) : v);
        const canon = s => ordina(normalizza(s));
        const prima = new Map((j.sito.schemi || []).map(s => [s.id, canon(s)])), dopo = new Map(st.schemi.map(s => [s.id, canon(s)]));
        const comuniOra = st.schemi.map(s => s.id).filter(i => prima.has(i)), comuniSito = (j.sito.schemi || []).map(s => s.id).filter(i => dopo.has(i));
        dp = { noto: true, nuovi: [...dopo.keys()].filter(i => !prima.has(i)), modificati: [...dopo.keys()].filter(i => prima.has(i) && prima.get(i) !== dopo.get(i)),
          eliminati: [...prima.keys()].filter(i => !dopo.has(i)).length, ordine: comuniOra.join() !== comuniSito.join(),
          rosa: ordina(normalizzaRosa(j.sito.rosa)) !== ordina(st.rosa),
          partite: ordina((j.sito.partite || []).map(normPartita)) !== ordina(st.partite) };
      }
    }
  } catch { /* resta com'era */ }
  return JSON.stringify(dp) !== prima;
}
function segnaPubblica() {
  const b = $('[data-a=pubblica]', app); if (!b || !dp?.noto) return;
  const n = dp.nuovi.length + dp.modificati.length + dp.eliminati + (dp.rosa ? 1 : 0) + (dp.ordine ? 1 : 0) + (dp.partite ? 1 : 0);
  b.classList.toggle('attenzione', n > 0);
  b.textContent = n ? `Pubblica sul sito (${n})` : 'Pubblica sul sito';
  const dett = [dp.nuovi.length && `${dp.nuovi.length} ${dp.nuovi.length === 1 ? 'schema nuovo' : 'schemi nuovi'}`, dp.modificati.length && `${dp.modificati.length} ${dp.modificati.length === 1 ? 'modificato' : 'modificati'}`,
    dp.eliminati && `${dp.eliminati} ${dp.eliminati === 1 ? 'eliminato' : 'eliminati'}`, dp.rosa && 'rosa cambiata', dp.ordine && 'ordine cambiato', dp.partite && 'distinte cambiate'].filter(Boolean).join(', ');
  b.title = n ? `Non ancora sul sito: ${dett}` : 'Il sito è aggiornato';
}

// ───────────────────────── vista: rosa ─────────────────────────
function vistaRosa() {
  if (!st.editor) { location.replace('#/'); return; }
  document.title = `Rosa · ${SQ.nome}`;
  const r = st.rosa;
  app.innerHTML = `<section class="rosa">
    <div class="barra"><a class="btn ghost" href="#/">${ICO.indietroLista}Schemi</a><span class="stato-salv"></span><div class="spazio"></div><button class="btn primario" data-a="salva-rosa">Salva rosa</button></div>
    <h1>Rosa</h1>
    <p class="tenue">I nomi compaiono sotto le pedine. In ogni schema puoi cambiare chi gioca da «Chi gioca» nell'editor. Attenzione: dopo «Pubblica sul sito» i nomi sono visibili a chiunque abbia il link.</p>
    <div class="rosa-griglia">
      <label class="campo-form">Giocatori (uno per riga)<textarea name="giocatori" rows="14" placeholder="Rossi&#10;Bianchi&#10;Esposito">${esc(r.giocatori.join('\n'))}</textarea></label>
      <div class="campo-form">Quintetto base
        <div class="segmenti moduli-rosa" role="tablist" aria-label="Modulo">${ID_MODULI.map(m => `<button type="button" role="tab" data-mq="${m}" aria-selected="${m === r.modulo}" class="${m === r.modulo ? 'on' : ''}">${MODULI[m].nome}</button>`).join('')}</div>
        ${ID_MODULI.map(m => `<div class="quintetto" data-quintetto="${m}"${m === r.modulo ? '' : ' hidden'}><small class="tenue nota-campo">${MODULI[m].nome}: ${MODULI[m].desc}. Vale per gli schemi con questo modulo.</small>
          ${ruoliDi(m).map(([ruolo, nome]) => `<label><span class="sigla${ruolo === 'P' ? ' por' : ''}">${ruolo}</span><span class="tenue">${esc(nome)}</span><input name="q-${m}-${ruolo}" list="dl-rosa" maxlength="30" value="${esc(r.quintetti[m][ruolo] || '')}" placeholder="Nessun nome"></label>`).join('')}</div>`).join('')}
        <label class="campo-form modulo-rosa">Modulo per gli schemi nuovi<select name="modulo">${ID_MODULI.map(m => `<option value="${m}"${m === r.modulo ? ' selected' : ''}>${MODULI[m].nome} · ${MODULI[m].desc}</option>`).join('')}</select></label>
      </div>
    </div>
    <datalist id="dl-rosa"></datalist>
  </section>`;
  const stato = $('.stato-salv', app), dl = $('#dl-rosa', app), ta = $('[name=giocatori]', app);
  const leggi = () => normalizzaRosa({ giocatori: ta.value.split('\n'), modulo: $('[name=modulo]', app).value,
    quintetti: Object.fromEntries(ID_MODULI.map(m => [m, Object.fromEntries(MODULI[m].ruoli.map(x => [x, $(`[name=q-${m}-${x}]`, app).value]))])) });
  $('.moduli-rosa', app).addEventListener('click', e => {
    const b = e.target.closest('[data-mq]'); if (!b) return;
    $$('[data-mq]', app).forEach(x => { const on = x === b; x.classList.toggle('on', on); x.setAttribute('aria-selected', on); });
    $$('[data-quintetto]', app).forEach(x => { x.hidden = x.dataset.quintetto !== b.dataset.mq; });
  });
  const lista = () => { dl.innerHTML = leggi().giocatori.map(g => `<option value="${esc(g)}">`).join(''); };
  lista();
  let sporca = false, timer = null, attivo = true;
  const salvaRosa = async (manuale = false) => {
    clearTimeout(timer); if (!sporca && !manuale) return;
    sporca = false; const r = leggi();
    try {
      await salvaDati(() => ({ rosa: r }));
      if (attivo && !sporca) { stato.textContent = 'Salvato'; stato.className = 'stato-salv'; }
      if (manuale) toast('Rosa salvata. Per mostrarla ai giocatori: «Pubblica sul sito» dall\'elenco');
    } catch (err) {
      sporca = true;
      if (attivo) { stato.textContent = 'Non salvato: ' + err.message + '. Riprovo tra poco'; stato.className = 'stato-salv errore'; timer = setTimeout(salvaRosa, 5000); }
      else toast('Rosa non salvata: ' + err.message, 'errore');
    }
  };
  const suInput = () => {
    sporca = true; st.dirty = true; stato.textContent = 'Salvataggio…'; stato.className = 'stato-salv sporco'; lista();
    clearTimeout(timer); timer = setTimeout(salvaRosa, 1000);
  };
  app.addEventListener('input', suInput);
  $('[data-a=salva-rosa]', app).addEventListener('click', () => salvaRosa(true));
  const allaChiusura = () => { if (sporca) salvaDati(() => ({ rosa: leggi() }), true).catch(() => {}); };
  addEventListener('pagehide', allaChiusura);
  pulisci = () => { attivo = false; app.removeEventListener('input', suInput); removeEventListener('pagehide', allaChiusura); if (sporca) salvaRosa(); };
}

async function pubblica(e) {
  const b = e.currentTarget;
  if (!confirm('Pubblicare gli schemi salvati sul sito della squadra?')) return;
  b.disabled = true; const testo = b.textContent; b.textContent = 'Pubblico…';
  try {
    if (st.web) { await pubblicaDalSito(); toast('Pubblicato! I giocatori lo vedono entro un paio di minuti'); }
    else { await salvataggiFiniti(); const r = await apiPost('api/pubblica'); toast(r.messaggio || 'Pubblicato!'); }
  }
  catch (err) { toast(err.message, 'errore'); }
  finally { b.disabled = false; b.textContent = testo; }
  await aggiornaDaPubblicare(); if ($('.lista', app)) vistaLista();
}

// ───────────────────────── immagine da mandare (WhatsApp) ─────────────────────────
// il campo SVG diventa un PNG: stile e caratteri vengono incorporati, così l'immagine è identica a quella a schermo
let stilePronto = null;
const aDataUrl = blob => new Promise((ok, ko) => { const r = new FileReader(); r.onload = () => ok(r.result); r.onerror = ko; r.readAsDataURL(blob); });
function stileImmagine() {
  stilePronto ??= (async () => {
    let css = await (await fetch('app.css')).text();
    const urls = [...new Set([...css.matchAll(/url\("(fonts\/[^"]+\.woff2)"\)/g)].map(m => m[1]))];
    for (const u of urls) { try { css = css.split(`url("${u}")`).join(`url("${await aDataUrl(await (await fetch(u)).blob())}")`); } catch { /* carattere di riserva */ } }
    return css.replace(/@media \(prefers-color-scheme: dark\)/g, '@media not all');
  })();
  stilePronto.catch(() => { stilePronto = null; }); // senza rete: si riprova la prossima volta
  return stilePronto;
}
async function svgImmagine(markup, larghezza) {
  const css = await stileImmagine();
  const defs = document.querySelector('body > svg defs')?.outerHTML || '';
  const box = document.createElement('div'); box.innerHTML = markup;
  const svg = box.querySelector('svg'); const [, , w, h] = svg.getAttribute('viewBox').split(/\s+/).map(Number);
  svg.setAttribute('xmlns', 'http://www.w3.org/2000/svg');
  if (st.gesso) svg.classList.add('gesso');
  svg.setAttribute('width', larghezza); svg.setAttribute('height', Math.round(larghezza * h / w));
  // i colori di config.js prima del foglio di stile, così il campo a gesso li può sostituire
  svg.insertAdjacentHTML('afterbegin', `<style>:root{${document.documentElement.style.cssText}}${css}</style>${defs}`);
  const url = URL.createObjectURL(new Blob([new XMLSerializer().serializeToString(svg)], { type: 'image/svg+xml' }));
  try {
    const img = new Image(); img.src = url; await img.decode();
    return img;
  } finally { setTimeout(() => URL.revokeObjectURL(url), 1000); }
}
const riquadro = (ctx, x, y, w, h, raggio) => { ctx.beginPath(); if (ctx.roundRect) ctx.roundRect(x, y, w, h, raggio); else ctx.rect(x, y, w, h); ctx.fill(); };
function righe(ctx, testo, max) {
  const out = [];
  for (const par of String(testo).split('\n')) {
    let r = '';
    for (const p of par.split(/\s+/)) { const prova = r ? r + ' ' + p : p; if (ctx.measureText(prova).width > max && r) { out.push(r); r = p; } else r = prova; }
    out.push(r);
  }
  return out;
}
// quadri: [{ svg, n, nota }] in griglia; titolo e sottotitolo nella fascia in alto
async function componiImmagine({ titolo, sotto, quadri, colonne = 1, larghezza = 1600 }) {
  await document.fonts?.ready;
  const M = 40, G = 28, lq = Math.floor((larghezza - 2 * M - (colonne - 1) * G) / colonne);
  const imgs = await Promise.all(quadri.map(q => svgImmagine(q.svg, lq * 2)));
  const c = document.createElement('canvas'), ctx = c.getContext('2d');
  ctx.font = '500 26px Barlow, sans-serif';
  const note = quadri.map(q => q.nota ? righe(ctx, q.nota, lq - (q.n ? 56 : 0)) : []);
  const alt = imgs.map((im, i) => Math.round(lq * im.height / im.width) + (note[i].length ? 18 + note[i].length * 34 : 0) + (quadri[i].n && !note[i].length ? 0 : 0));
  const testa = 150, righeGriglia = [];
  for (let i = 0; i < quadri.length; i += colonne) righeGriglia.push(Math.max(...alt.slice(i, i + colonne)));
  c.width = larghezza; c.height = testa + righeGriglia.reduce((a, b) => a + b + G, 0) + M - G + 50;
  ctx.fillStyle = '#edf0f4'; ctx.fillRect(0, 0, c.width, c.height);
  ctx.fillStyle = '#0b1d5c'; ctx.fillRect(0, 0, c.width, testa - 30);
  ctx.fillStyle = '#ffd21f'; ctx.fillRect(0, testa - 34, c.width, 3);
  for (let x = 0; x < c.width; x += 56) { ctx.fillStyle = '#12398f'; ctx.fillRect(x, testa - 31, 28, 5); ctx.fillStyle = '#d62718'; ctx.fillRect(x + 28, testa - 31, 28, 5); }
  try { const st0 = new Image(); st0.src = 'stemma.png'; await st0.decode(); ctx.drawImage(st0, larghezza - M - 100, 10, 100, 100); } catch { /* senza stemma */ }
  ctx.fillStyle = '#ffffff'; ctx.font = '700 58px "Barlow Condensed", sans-serif'; ctx.textBaseline = 'alphabetic';
  ctx.fillText(String(titolo).toUpperCase(), M, 70, larghezza - 2 * M - 120);
  ctx.fillStyle = '#ffd21f'; ctx.font = '500 26px Barlow, sans-serif'; ctx.fillText(sotto, M, 104, larghezza - 2 * M - 120);
  let y = testa;
  quadri.forEach((q, i) => {
    const col = i % colonne, x = M + col * (lq + G);
    if (col === 0 && i > 0) y += righeGriglia[Math.floor(i / colonne) - 1] + G;
    const h = Math.round(lq * imgs[i].height / imgs[i].width);
    ctx.drawImage(imgs[i], x, y, lq, h);
    if (q.n) {
      ctx.fillStyle = '#0b1d5c'; riquadro(ctx, x + 12, y + 12, 50, 50, 8);
      ctx.fillStyle = '#ffffff'; ctx.font = '700 36px "Barlow Condensed", sans-serif'; ctx.textAlign = 'center'; ctx.fillText(String(q.n), x + 37, y + 50); ctx.textAlign = 'left';
    }
    ctx.fillStyle = '#0f1f2e'; ctx.font = '500 26px Barlow, sans-serif';
    note[i].forEach((r, k) => ctx.fillText(r, x, y + h + 40 + k * 34));
  });
  ctx.fillStyle = '#4d5f73'; ctx.font = '500 20px Barlow, sans-serif'; ctx.fillText(SQ.nome, M, c.height - 22);
  return new Promise(ok => c.toBlob(ok, 'image/png'));
}
// anteprima con «Condividi» (WhatsApp dal telefono) e «Salva immagine»
async function mostraImmagine(promessa, nomeFile) {
  const dl = finestra(`<h2>Immagine</h2><div class="img-anteprima"><p class="tenue">Preparo l'immagine…</p></div>
    <div class="finestra-azioni"><button type="button" class="btn ghost" data-chiudi>Chiudi</button><a class="btn" data-a="scarica" hidden>Salva immagine</a><button type="button" class="btn primario" data-a="manda" hidden>Condividi</button></div>`);
  dl.classList.add('finestra-img');
  let blob;
  try { blob = await promessa; } catch (err) { $('.img-anteprima', dl).innerHTML = `<p class="errore-accesso">Immagine non riuscita: ${esc(err.message || 'errore')}</p>`; return; }
  const url = URL.createObjectURL(blob), file = new File([blob], nomeFile, { type: 'image/png' });
  $('.img-anteprima', dl).innerHTML = `<img src="${url}" alt="Anteprima dell'immagine">`;
  const sc = $('[data-a=scarica]', dl); sc.href = url; sc.download = nomeFile; sc.hidden = false;
  const m = $('[data-a=manda]', dl);
  if (navigator.canShare?.({ files: [file] })) {
    m.hidden = false;
    m.addEventListener('click', () => navigator.share({ files: [file], title: nomeFile.replace(/\.png$/, '') }).catch(() => {}));
  }
  dl.addEventListener('close', () => setTimeout(() => URL.revokeObjectURL(url), 2000));
}
const nomeFile = t => (String(t).normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^\w]+/g, '-').replace(/^-|-$/g, '').toLowerCase() || 'schema') + '.png';

// ───────────────────────── «Ho studiato questo schema» ─────────────────────────
// momento di una riga del registro, per tenere la più recente (0 se la data non si legge)
const ora = r => Date.parse(r.quando) || 0;
// i giocatori segnano gli schemi studiati; il registro è un Foglio Google (indirizzo in config.js, voce «studiati»)
const IO_KEY = 'fgs-io', STUDIATI_KEY = 'fgs-studiati';
const leggiIo = () => { try { return localStorage.getItem(IO_KEY) || ''; } catch { return ''; } };
const leggiStudiati = () => { try { return JSON.parse(localStorage.getItem(STUDIATI_KEY) || '{}'); } catch { return {}; } };
function chiediNome() {
  return new Promise(fine => {
    const nomi = st.rosa.giocatori;
    const dl = finestra(`<h2>Chi sei?</h2><p class="tenue">Serve una volta sola: l'allenatore vedrà le tue risposte alle convocazioni e gli schemi che hai studiato, e negli schemi si accende la tua pedina.</p>
      ${nomi.length ? `<div class="scegli-nome">${nomi.map(n => `<button type="button" class="btn" data-nome="${esc(n)}">${esc(n)}</button>`).join('')}</div>` : ''}
      <form class="dist-agg"><input name="altro" maxlength="30" placeholder="${nomi.length ? 'Non sei in elenco? Scrivi il tuo nome' : 'Il tuo nome e cognome'}" aria-label="Il tuo nome"><button class="btn primario">Ok</button></form>
      <div class="finestra-azioni"><button type="button" class="btn ghost" data-chiudi>Annulla</button></div>`);
    let scelto = '';
    const ok = n => {
      scelto = n.trim().slice(0, 30); if (!scelto) return;
      // telefono passato a un altro giocatore: le conferme di prima non sono sue
      const prima = leggiIo(); if (prima && !stessoNome(prima, scelto)) try { localStorage.removeItem(STUDIATI_KEY); localStorage.removeItem(PRESENZE_KEY); } catch { /* niente */ }
      try { localStorage.setItem(IO_KEY, scelto); } catch { /* niente */ }
      st.ruolo = { ...st.ruolo, nome: scelto }; scriviRuolo(); dl.close();
    };
    dl.addEventListener('click', e => { const b = e.target.closest('[data-nome]'); if (b) ok(b.dataset.nome); });
    $('form', dl).addEventListener('submit', e => { e.preventDefault(); ok(e.target.altro.value); });
    dl.addEventListener('close', () => fine(scelto));
  });
}
async function segnaStudiato(s) {
  const nome = leggiIo() || await chiediNome(); if (!nome) return false;
  try {
    // richiesta «semplice» (testo): Google non accetta le richieste con controllo preventivo
    await fetch(SQ.studiati, { method: 'POST', mode: 'no-cors', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify({ nome, schema: s.id, titolo: s.titolo, versione: s.aggiornato || '' }) });
  } catch { toast('Non inviato: controlla la connessione e riprova', 'errore'); return false; }
  const m = leggiStudiati(); m[s.id] = s.aggiornato || ''; try { localStorage.setItem(STUDIATI_KEY, JSON.stringify(m)); } catch { /* niente */ }
  toast(`Grazie ${nome.split(/\s+/)[0]}! L'allenatore lo vede.`);
  return true;
}
function pannelloStudiato(s) {
  if (!SQ.studiati) return '';
  if (!st.editor) {
    const v = leggiStudiati()[s.id], fatto = v !== undefined && v === (s.aggiornato || ''), cambiato = v !== undefined && !fatto;
    return `<div class="studiato${fatto ? ' fatto' : ''}"><button class="btn${fatto ? '' : ' primario'}" data-a="studiato"${fatto ? ' disabled' : ''}>${fatto ? '✓ Studiato' : 'Ho studiato questo schema'}</button>
      ${cambiato ? '<small class="tenue">Lo schema è cambiato dall\'ultima volta: riguardalo e segnalo di nuovo.</small>' : fatto ? `<small class="tenue">Segnato come ${esc(leggiIo())}. <button class="link" data-a="cambia-io">Non sei tu?</button></small>` : ''}</div>`;
  }
  return '<div class="studiato-chi"><h2>Chi l\'ha studiato</h2><p class="tenue">Carico…</p></div>';
}
async function caricaStudiato(s, box) {
  let righe;
  try { const r = await fetch(`${SQ.studiati}?schema=${encodeURIComponent(s.id)}&t=${Date.now()}`); righe = (await r.json()).righe || []; }
  catch { box.innerHTML = '<h2>Chi l\'ha studiato</h2><p class="tenue">Registro non raggiungibile.</p>'; return; }
  const ultimo = new Map(); // per giocatore, la conferma più recente
  for (const r of righe) { const k = r.nome.trim().toLowerCase(), p = ultimo.get(k); if (!p || ora(r) > ora(p)) ultimo.set(k, r); }
  const attuali = [...ultimo.values()].filter(r => r.versione === (s.aggiornato || '')), vecchi = [...ultimo.values()].filter(r => r.versione !== (s.aggiornato || ''));
  const visti = new Set(attuali.map(r => r.nome.trim().toLowerCase()));
  const mancano = st.rosa.giocatori.filter(n => !visti.has(n.trim().toLowerCase()));
  const quando = t => { const d = new Date(t); return isNaN(d) ? '' : d.toLocaleDateString('it-IT', { day: 'numeric', month: 'short' }); };
  box.innerHTML = `<h2>Chi l'ha studiato <span>${attuali.length}${st.rosa.giocatori.length ? '/' + st.rosa.giocatori.length : ''}</span></h2>
    ${attuali.length ? `<ul class="chi-si">${attuali.map(r => `<li>✓ ${esc(r.nome)} <small class="tenue">${quando(r.quando)}</small></li>`).join('')}</ul>` : '<p class="tenue">Ancora nessuno.</p>'}
    ${vecchi.length ? `<p class="tenue piccolo">Avevano studiato la versione precedente: ${vecchi.map(r => esc(r.nome)).join(', ')}.</p>` : ''}
    ${mancano.length ? `<p class="chi-no"><b>Mancano:</b> ${mancano.map(esc).join(', ')}</p>` : ''}`;
}

// ───────────────────────── risposta alla convocazione ─────────────────────────
// i convocati dicono se ci sono; le risposte vanno nello stesso Foglio Google di «Ho studiato» (scheda Presenze)
const PRESENZE_KEY = 'fgs-presenze';
const RISPOSTE = { si: 'Ci sono', forse: 'Forse', no: 'Non ci sono' };
const leggiPresenze = () => { try { return JSON.parse(localStorage.getItem(PRESENZE_KEY) || '{}'); } catch { return {}; } };
const ioNome = () => leggiIo() || st.ruolo?.nome || '';
const stessoNome = (a, b) => a.trim().toLowerCase() === b.trim().toLowerCase();
const convocato = (p, nome) => !!nome && p.convocati.some(n => stessoNome(n, nome));
// riquadro per il giocatore, sotto la fascia della prossima partita e nella distinta
function montaPresenza(el, p) {
  if (!el) return;
  if (!SQ.studiati || st.editor || !p.convocati.length || (p.data && p.data < oggiISO())) { el.hidden = true; return; }
  let scelta = null; // risposta che si sta scrivendo (forse/no con il motivo)
  const disegna = () => {
    const nome = ioNome();
    if (!nome) {
      el.hidden = false;
      el.innerHTML = `<p><b>Sei tra i convocati?</b> Dimmi chi sei per rispondere all'allenatore.</p><button class="btn primario" data-p="chi">Chi sei?</button>`;
      return;
    }
    if (!convocato(p, nome)) { el.hidden = true; el.innerHTML = ''; return; }
    const mia = leggiPresenze()[p.id], att = scelta || mia?.r || '';
    el.hidden = false;
    el.innerHTML = `<p><b>${mia ? 'La tua risposta' : `Ci sei, ${esc(nome.split(/\s+/)[0])}?`}</b>${mia && !scelta ? ' <small class="tenue">puoi cambiarla fino alla partita</small>' : ''}</p>
      <div class="pres-scelte" role="group" aria-label="Risposta alla convocazione">${Object.keys(RISPOSTE).map(k => `<button type="button" class="pres-btn pres-${k}" data-p="${k}" aria-pressed="${att === k}">${{ si: '✓ Ci sono', forse: '? Forse', no: '✗ No' }[k]}</button>`).join('')}</div>
      ${scelta ? `<form class="pres-motivo"><input name="motivo" maxlength="80" placeholder="Motivo (facoltativo): lavoro, infortunio…" aria-label="Motivo" value="${esc(mia?.r === scelta ? mia.m || '' : '')}"><button class="btn primario">Invia</button></form>`
        : mia?.m ? `<small class="tenue">Motivo: ${esc(mia.m)}</small>` : ''}
      <small class="tenue">Rispondi come ${esc(nome)}. <button type="button" class="link" data-p="cambia">Non sei tu?</button></small>`;
    $('[name=motivo]', el)?.focus();
  };
  const invia = async (r, motivo = '') => {
    const nome = ioNome(); if (!nome) return;
    $$('button', el).forEach(b => { b.disabled = true; });
    try {
      // richiesta «semplice» (testo): Google non accetta le richieste con controllo preventivo
      await fetch(SQ.studiati, { method: 'POST', mode: 'no-cors', headers: { 'Content-Type': 'text/plain;charset=utf-8' },
        body: JSON.stringify({ tipo: 'presenza', nome, partita: p.id, avversario: p.avversario, data: p.data, risposta: r, motivo: motivo.trim().slice(0, 80) }) });
    } catch { toast('Non inviata: controlla la connessione e riprova', 'errore'); disegna(); return; }
    const m = leggiPresenze(); m[p.id] = { r, m: motivo.trim().slice(0, 80) };
    try { localStorage.setItem(PRESENZE_KEY, JSON.stringify(m)); } catch { /* niente */ }
    scelta = null; disegna();
    toast(r === 'si' ? `Perfetto, ${nome.split(/\s+/)[0]}: l'allenatore sa che ci sei.` : 'Risposta inviata all\'allenatore.');
  };
  el.onclick = async e => {
    const b = e.target.closest('[data-p]'); if (!b) return;
    e.preventDefault();
    const k = b.dataset.p;
    if (k === 'chi' || k === 'cambia') { await chiediNome(); scelta = null; disegna(); }
    else if (k === 'si') invia('si');
    else { scelta = scelta === k ? null : k; disegna(); }
  };
  el.onsubmit = e => { e.preventDefault(); if (scelta) invia(scelta, e.target.motivo?.value || ''); };
  disegna();
}
// riepilogo per l'allenatore nella distinta: chi c'è, chi forse, chi no e chi non ha risposto
async function caricaPresenze(p, box) {
  if (!box) return;
  let righe;
  try { const r = await fetch(`${SQ.studiati}?partita=${encodeURIComponent(p.id)}&t=${Date.now()}`); righe = (await r.json()).righe || []; }
  catch { box.innerHTML = '<h2>Risposte</h2><p class="tenue">Registro non raggiungibile.</p>'; return; }
  if (!box.isConnected) return;
  const ultima = new Map(); // per giocatore, la risposta più recente
  for (const r of righe) { if (!RISPOSTE[r.risposta]) continue; const k = r.nome.trim().toLowerCase(), q = ultima.get(k); if (!q || ora(r) > ora(q)) ultima.set(k, r); }
  const di = n => ultima.get(n.trim().toLowerCase());
  const gruppo = k => p.convocati.filter(n => di(n)?.risposta === k);
  const senza = p.convocati.filter(n => !di(n));
  const voce = n => { const r = di(n); return `<li>${esc(n)}${r?.motivo ? ` <small class="tenue">· ${esc(r.motivo)}</small>` : ''}</li>`; };
  const blocco = (k, nomi, titolo) => nomi.length ? `<div class="pres-gruppo pres-${k}"><h3>${titolo} <span>${nomi.length}</span></h3><ul>${nomi.map(voce).join('')}</ul></div>` : '';
  box.innerHTML = `<h2>Risposte <span>${p.convocati.length - senza.length}/${p.convocati.length}</span><button class="btn ghost piccolo" data-a="ricarica-presenze">Aggiorna</button></h2>
    <div class="pres-gruppi">${blocco('si', gruppo('si'), '✓ Ci sono')}${blocco('forse', gruppo('forse'), '? Forse')}${blocco('no', gruppo('no'), '✗ Non ci sono')}${blocco('nessuna', senza, '– Senza risposta')}</div>
    ${!righe.length ? '<p class="tenue piccolo">Le risposte arrivano dopo «Pubblica sul sito»: i convocati le danno dal telefono.</p>' : ''}`;
  // segno accanto ai nomi spuntati nel modulo della distinta
  $$('.dist-conv label', box.closest('.dist-pagina') || document).forEach(l => {
    const n = $('input', l)?.value || '', r = di(n);
    $('.pres-segno', l)?.remove();
    if (l.classList.contains('on')) l.insertAdjacentHTML('beforeend', `<i class="pres-segno pres-${r ? r.risposta : 'nessuna'}" title="${r ? RISPOSTE[r.risposta] : 'Senza risposta'}">${r ? { si: '✓', forse: '?', no: '✗' }[r.risposta] : '–'}</i>`);
  });
}

// ───────────────────────── vista: schema ─────────────────────────
function vistaSchema(id, faseIniz = 1) {
  const s = st.schemi.find(x => x.id === id);
  if (!s) { app.innerHTML = `<div class="vuoto"><h2>Schema non trovato</h2><p>Forse è stato rinominato o eliminato.</p><a class="btn primario" href="#/">Torna agli schemi</a></div>`; return; }
  document.title = `${s.titolo} · ${SQ.nome}`;
  if (st.visti) { st.visti[s.id] = s.aggiornato || ''; scriviVisti(); }
  const n = s.fasi.length, due = k => String(k).padStart(2, '0'), nomi = nomiDi(s);
  const chipsRuoli = `<button class="chip" data-ruolo="" aria-pressed="false">Tutti</button>
        ${ruoliPresenti(s).map(([r]) => `<button class="chip${nomi[r] ? ' con-nome' : ''}" data-ruolo="${r}" title="${esc(nomeRuolo(r, s.modulo))}${nomi[r] ? ' – ' + esc(nomi[r]) : ''}" aria-pressed="false"><b>${r}</b>${nomi[r] ? `<small>${esc(nomi[r])}</small>` : ''}</button>`).join('')}`;
  app.innerHTML = `<section class="dettaglio">
    <div class="barra"><a class="btn ghost" href="#/">${ICO.indietroLista}Schemi</a><div class="spazio"></div>
      <button class="btn ghost solo-normale solo-largo" data-a="stampa" title="Stampa o salva in PDF tutte le fasi">Stampa</button>
      ${s.video ? `<button class="btn ghost solo-normale" data-a="video" title="Guarda il video dello schema">${ICO.video}Video</button>` : ''}
      <button class="btn ghost solo-normale solo-largo" data-a="immagine" title="Immagine di tutte le fasi, da mandare su WhatsApp">Immagine</button>
      <span class="condividi-box"><button class="btn ghost solo-normale" data-a="condividi" aria-haspopup="true">${ICO.condividi}Condividi</button>
        <span class="menu-condividi" role="menu" hidden>
          <button role="menuitem" data-m="immagine">Immagine per WhatsApp</button>
          <button role="menuitem" data-m="link">Link allo schema</button>
          <button role="menuitem" data-m="stampa">Stampa o PDF</button>
        </span></span>
      ${st.editor ? `<a class="btn ghost solo-normale solo-largo" href="#/copia/${encodeURIComponent(s.id)}">Duplica</a><button class="btn ghost pericolo solo-normale elimina-schema" data-a="elimina-schema" title="Elimina questo schema" aria-label="Elimina questo schema">${ICO.cestino}<span>Elimina</span></button><a class="btn primario solo-normale" href="#/m/${encodeURIComponent(s.id)}">Modifica</a>` : ''}</div>
    <div class="palco${n > 1 ? ' con-fasi' : ''}">
      <header class="palco-testa"><div><h1>${esc(s.titolo)}</h1><span class="categoria">${esc(nomeCat(s.categoria))} · ${MODULI[s.modulo].nome} · ${s.campo === 'meta' ? 'metà campo' : 'campo intero'}</span></div>
        <button class="btn solo-proiezione" data-a="esci-proiezione">${ICO.chiudi}Esci</button>
        <div class="tabellone" aria-hidden="true"><small>Fase</small><span class="tb-n">01</span><span class="sep-t">/</span><span>${due(n)}</span></div></header>
      <div class="campo-host"></div>
      <div class="fase-info" aria-live="polite"><span class="fase-n"></span><p class="fase-nota"></p><button class="btn piccolo video-fase" data-a="video-fase" hidden>${ICO.video}Video della fase</button></div>
      <div class="controlli-palco">${controlliMarkup(true)}
        <div class="scelta-ruolo" role="group" aria-label="Evidenzia il tuo ruolo"><p>Tocca il tuo nome o il tuo ruolo</p><div class="chips">${chipsRuoli}</div></div></div>
    </div>
    <aside class="lato${n > 1 ? ' con-fasi' : ''}">
      <div class="studia"><h2>Studia il tuo ruolo</h2><div class="chips" role="group" aria-label="Evidenzia un ruolo">${chipsRuoli}</div>${Object.keys(nomi).length ? `<label class="interruttore"><input type="checkbox" name="mostra-nomi"${st.nomiOn ? ' checked' : ''}> Mostra i nomi sotto le pedine</label>` : ''}</div>
      ${s.descrizione ? `<p class="desc">${esc(s.descrizione).replace(/\n/g, '<br>')}</p>` : ''}
      ${pannelloStudiato(s)}
      ${n > 1 ? `<div class="elenco-fasi"><h2>Fasi</h2>${s.fasi.map((f, k) => `<button class="fase-voce" data-fase="${k}"><b>${k + 1}</b><span>${esc(f.nota) || 'Fase ' + (k + 1)}</span></button>`).join('')}</div>` : ''}
      ${legendaMarkup(s)}
      <p class="scorciatoie">Tastiera: <kbd>Spazio</kbd> play · <kbd>←</kbd> <kbd>→</kbd> fasi · <kbd>F</kbd> proietta</p>
    </aside>
  </section>`;
  const campo = new Campo($('.campo-host', app), { etichetta: `Campo: ${s.titolo}`, nomi: () => st.nomiOn ? nomi : null }); campo.imposta(s);
  $('[name=mostra-nomi]', app)?.addEventListener('change', e => {
    st.nomiOn = e.target.checked; try { localStorage.setItem(NOMI_KEY, st.nomiOn ? '1' : '0'); } catch { /* memoria non disponibile */ }
    campo.ridisegna();
  });
  // stampa: tutte le fasi una dopo l'altra, con le note; dal dialogo di stampa si salva anche in PDF
  $('[data-a=stampa]', app).addEventListener('click', () => {
    const el = document.createElement('div'); el.className = 'stampa';
    const nm = st.nomiOn ? nomi : null;
    el.innerHTML = `<header><h1>${esc(s.titolo)}</h1><p>${esc(SQ.nome)} · ${esc(nomeCat(s.categoria))} · ${s.campo === 'meta' ? 'metà campo' : 'campo intero'} · ${n} ${n === 1 ? 'fase' : 'fasi'}</p>
      ${s.descrizione ? `<p class="desc">${esc(s.descrizione).replace(/\n/g, '<br>')}</p>` : ''}</header>
      <div class="stampa-fasi ${s.campo}">${s.fasi.map((f, i) => `<figure>${campoStatico(s, i, { cls: 'campo stampa-campo', nomi: nm })}<figcaption><b>${i + 1}</b><span>${esc(f.nota)}</span></figcaption></figure>`).join('')}</div>
      ${legendaMarkup(s)}`;
    document.body.append(el);
    const fine = () => { el.parentNode?.removeChild(el); removeEventListener('afterprint', fine); };
    addEventListener('afterprint', fine);
    print();
  });
  $('[data-a=video]', app)?.addEventListener('click', () => apriVideo(s.video, s.titolo));
  const studBox = () => $('.studiato, .studiato-chi', app);
  const aggStudiato = () => { const b = studBox(); if (b) { b.outerHTML = pannelloStudiato(s); if (st.editor) caricaStudiato(s, studBox()); } };
  if (SQ.studiati && st.editor) caricaStudiato(s, studBox());
  $('.lato', app).addEventListener('click', async e => {
    const b = e.target.closest('[data-a=studiato], [data-a=cambia-io]'); if (!b) return;
    if (b.dataset.a === 'cambia-io') { if (await chiediNome()) { aggStudiato(); studia(); } return; }
    b.disabled = true; b.textContent = 'Invio…';
    await segnaStudiato(s); aggStudiato(); studia();
  });
  $('[data-a=video-fase]', app).addEventListener('click', () => { const i = player.fase; if (s.fasi[i].video) apriVideo(s.fasi[i].video, `${s.titolo} · fase ${i + 1}`); });
  $('[data-a=elimina-schema]', app)?.addEventListener('click', async e => {
    const btn = e.currentTarget;
    const nota = st.web ? 'Sparisce anche per i giocatori dopo «Pubblica sul sito».' : 'Se cambi idea lo ritrovi in Cronologia.';
    if (!confirm(`Eliminare lo schema «${s.titolo}»?\n${nota}`)) return;
    btn.disabled = true;
    try { await salvaDati(d => ({ schemi: d.schemi.filter(x => x.id !== s.id) })); togliBozza(s.id); toast(st.web ? 'Schema eliminato. Ricorda di pubblicare.' : 'Schema eliminato'); location.hash = '#/'; }
    catch (err) { btn.disabled = false; toast('Eliminazione non riuscita: ' + err.message, 'errore'); }
  });
  $('[data-a=immagine]', app).addEventListener('click', () => {
    const nm = st.nomiOn ? nomi : null;
    mostraImmagine(componiImmagine({
      titolo: s.titolo, sotto: `${nomeCat(s.categoria)} · ${s.campo === 'meta' ? 'metà campo' : 'campo intero'} · ${n} ${n === 1 ? 'fase' : 'fasi'}`,
      colonne: n > 1 && s.campo === 'meta' ? 2 : 1,
      quadri: s.fasi.map((f, i) => ({ svg: campoStatico(s, i, { cls: 'campo', nomi: nm }), n: n > 1 ? i + 1 : 0, nota: f.nota })),
    }), nomeFile(s.titolo));
  });
  // la colonna del palco prende la larghezza reale del campo: titolo, tabellone e comandi ne seguono i bordi
  const det = $('.dettaglio', app), host = $('.campo-host', app);
  const adatta = () => {
    det.style.removeProperty('--palco-w');
    if (innerWidth <= 900) return;
    const [, , w, h] = BOX[s.campo], larg = host.getBoundingClientRect().height * w / h;
    det.style.setProperty('--palco-w', Math.round(larg) + 'px');
  };
  const ro = new ResizeObserver(adatta); ro.observe(det); adatta();
  let agg = null;
  const voci = $$('.fase-voce', app);
  const player = creaPlayer(campo, () => s, (i, c) => {
    agg?.(i, c);
    $('.fase-n', app).textContent = `Fase ${i + 1} di ${n}`;
    $('.conta-fase', app).textContent = `${i + 1}/${n}`;
    const tb = $('.tb-n', app);
    if (tb.textContent !== due(i + 1)) { tb.textContent = due(i + 1); const tab = $('.tabellone', app); tab.classList.remove('cambio'); void tab.offsetWidth; tab.classList.add('cambio'); }
    const nota = $('.fase-nota', app), t = s.fasi[i].nota;
    if (nota.dataset.fase !== String(i)) { if (nota.dataset.fase && !riduciMoto()) nota.animate([{ opacity: 0, transform: 'translateY(4px)' }, { opacity: 1, transform: 'none' }], { duration: 260, easing: 'ease-out' }); nota.dataset.fase = i; }
    nota.textContent = t || (n > 1 ? 'Nessuna nota per questa fase.' : 'Schema a una sola fase: guarda le posizioni e le frecce.');
    $('[data-a=video-fase]', app).hidden = !s.fasi[i].video;
    nota.classList.toggle('vuota', !t);
    voci.forEach((v, k) => { v.classList.toggle('att', k === i); if (k === i) v.setAttribute('aria-current', 'step'); else v.removeAttribute('aria-current'); });
    // l'indirizzo segue la fase: «Condividi» o un link copiato portano dritti qui
    const h = `#/s/${encodeURIComponent(s.id)}${i > 0 ? '/' + (i + 1) : ''}`;
    if (location.hash !== h) { history.replaceState(null, '', h); hashPrec = location.hash; }
  });
  agg = montaControlli(app, player, () => s);
  // telefono: menu «⋯» (velocità, loop, gesso, schermo intero), scelta del ruolo e menu Condividi
  const palcoC = $('.controlli-palco', app), menuC = $('.menu-condividi', app);
  const chiudiMenu = () => {
    palcoC.classList.toggle('apri-opz', false); palcoC.classList.toggle('apri-ruolo', false); menuC.hidden = true;
    $$('[aria-expanded]', palcoC).forEach(x => x.setAttribute('aria-expanded', 'false'));
  };
  palcoC.addEventListener('click', e => {
    const b = e.target.closest('[data-a=altro], [data-a=tu]');
    if (!b) { if (e.target.closest('.opzioni [data-p=proietta]')) chiudiMenu(); return; }
    const cls = b.dataset.a === 'altro' ? 'apri-opz' : 'apri-ruolo', on = !palcoC.classList.contains(cls);
    chiudiMenu(); palcoC.classList.toggle(cls, on); b.setAttribute('aria-expanded', on);
  });
  const fuoriMenu = e => { if (!e.target.closest('.controlli-palco, .condividi-box')) chiudiMenu(); };
  document.addEventListener('click', fuoriMenu);
  // «Tu»: si cerca prima il nome del giocatore (vale in ogni modulo), poi il ruolo scelto a mano
  const ruoli = $$('[data-ruolo]', app);
  const chiSono = () => {
    const { nome, ruolo } = st.ruolo;
    const id = nome && Object.keys(nomi).find(r => stessoNome(nomi[r], nome));
    if (id) return [id, nome];
    if (ruolo && s.pedine.some(p => p.id === ruolo)) return [ruolo, ruolo];
    return ['', ''];
  };
  const studia = () => {
    const [r, etichetta] = chiSono();
    ruoli.forEach(b => { const on = b.dataset.ruolo === r; b.classList.toggle('on', on); b.setAttribute('aria-pressed', on); });
    const tu = $('[data-a=tu]', app); tu.innerHTML = r ? `<small>Tu</small>${esc(etichetta)}` : 'Tutti'; tu.title = r ? `Evidenziato: ${etichetta}` : 'Evidenzia il tuo ruolo';
    campo.evidenzia(r);
  };
  ruoli.forEach(b => b.addEventListener('click', () => {
    chiudiMenu();
    const r = b.dataset.ruolo;
    if (!r) st.ruolo = { nome: '', ruolo: '' };
    else if (nomi[r]) {
      st.ruolo = { nome: nomi[r], ruolo: r };
      if (!leggiIo()) try { localStorage.setItem(IO_KEY, nomi[r]); } catch { /* niente */ }
    } else st.ruolo = { nome: st.ruolo.nome, ruolo: r };
    scriviRuolo(); studia();
  }));
  studia();
  player.vai(Math.min(Math.max(1, faseIniz), n) - 1);
  voci.forEach(v => v.addEventListener('click', () => player.vai(+v.dataset.fase)));

  // proiezione: campo e nota a tutto schermo per la palestra
  const proietta = async on => {
    document.body.classList.toggle('proiezione', on);
    $('[data-p=proietta]', app)?.classList.toggle('on', on);
    try {
      if (on && !document.fullscreenElement) await document.documentElement.requestFullscreen?.();
      if (!on && document.fullscreenElement) await document.exitFullscreen();
    } catch { /* schermo intero non disponibile: resta la vista a pagina piena */ }
    campo.vert = campo.calcVert(); campo.layout(); campo.ridisegna();
  };
  const fsCambio = () => { if (!document.fullscreenElement && document.body.classList.contains('proiezione')) proietta(false); };
  document.addEventListener('fullscreenchange', fsCambio);
  $('[data-p=proietta]', app).addEventListener('click', () => proietta(!document.body.classList.contains('proiezione')));
  $('[data-a=esci-proiezione]', app).addEventListener('click', () => proietta(false));
  const tastiExtra = e => {
    if (e.target.closest('input, textarea, select, dialog') || e.metaKey || e.ctrlKey || e.altKey) return;
    if (e.key === 'f' || e.key === 'F') proietta(!document.body.classList.contains('proiezione'));
    else if (e.key === 'Escape' && document.body.classList.contains('proiezione')) proietta(false);
  };
  document.addEventListener('keydown', tastiExtra);

  const condividiLink = async () => {
    const url = location.href;
    try {
      const testo = `Schema: ${s.titolo}${player.fase > 0 ? ` – fase ${player.fase + 1}` : ''}`;
      if (navigator.share) await navigator.share({ title: s.titolo, text: testo, url });
      else { await navigator.clipboard.writeText(url); toast(player.fase > 0 ? `Link alla fase ${player.fase + 1} copiato: incollalo nel gruppo della squadra` : 'Link copiato: incollalo nel gruppo della squadra'); }
    } catch { /* condivisione annullata */ }
  };
  // sul telefono «Condividi» raccoglie immagine, link e stampa; sul computer quelli hanno il loro pulsante
  $('[data-a=condividi]', app).addEventListener('click', () => {
    if (innerWidth > 759) { condividiLink(); return; }
    const apri = menuC.hidden; chiudiMenu(); menuC.hidden = !apri;
  });
  menuC.addEventListener('click', e => {
    const m = e.target.closest('[data-m]')?.dataset.m; if (!m) return;
    chiudiMenu();
    if (m === 'link') condividiLink(); else $(`[data-a=${m}]`, app).click();
  });
  const viaTasti = tastiPlayer(player);
  pulisci = () => {
    player.distruggi(); campo.distruggi(); viaTasti(); ro.disconnect();
    document.removeEventListener('keydown', tastiExtra); document.removeEventListener('fullscreenchange', fsCambio); document.removeEventListener('click', fuoriMenu);
    if (document.body.classList.contains('proiezione')) { document.body.classList.remove('proiezione'); if (document.fullscreenElement) document.exitFullscreen().catch(() => {}); }
  };
}

// ───────────────────────── vista: editor ─────────────────────────
function vistaEditor(id, copia = false) {
  if (!st.editor) { location.replace('#/'); return; }
  const orig = id ? st.schemi.find(x => x.id === id) : null;
  if (id && !orig) { app.innerHTML = `<div class="vuoto"><h2>Schema non trovato</h2><a class="btn primario" href="#/">Torna agli schemi</a></div>`; return; }
  const d = orig ? clone(orig) : nuovoSchema();
  if (copia) { d.id = uid(); d.titolo = `${d.titolo} (copia)`.slice(0, 80); delete d.aggiornato; d.evidenza = false; }
  d.nomi ||= {};
  let esiste = !!orig && !copia;
  const storico = [];
  st.dirty = false; // un modulo nuovo e intatto non chiede conferma all'uscita
  document.title = `${copia ? 'Copia' : orig ? 'Modifica' : 'Nuovo schema'} · ${SQ.nome}`;

  app.innerHTML = `<section class="editor">
    <div class="barra">
      <a class="btn ghost" data-a="esci" href="${esiste ? '#/s/' + encodeURIComponent(d.id) : '#/'}">← Esci</a>
      <span class="stato-salv"></span><div class="spazio"></div>
      <button class="btn ghost" data-a="annulla" title="Annulla l'ultima modifica (⌘Z)">Annulla</button>
      <button class="btn ghost" data-a="ripeti" title="Rifà la modifica annullata (⌘⇧Z)">Ripeti</button>
      <button class="btn primario" data-a="salva" title="Salva (⌘S)">Salva</button>
    </div>
    <div class="ed-griglia">
      <div class="ed-main">
        <div class="strumenti" role="toolbar" aria-label="Strumenti">
          ${STRUMENTI.map(([k, n, t, h]) => `<button class="strum" data-strum="${k}" title="${h} (${t})" aria-keyshortcuts="${t}">${ICO_STRUM[k]}${n}<kbd>${t}</kbd></button>`).join('')}
          <span class="sep"></span>
          <button class="btn piccolo" data-a="auto" title="Disegna da sola le frecce dei movimenti verso la fase successiva">Frecce automatiche</button>
          <button class="btn piccolo ghost" data-a="pulisci-frecce">Togli frecce</button>
        </div>
        <div class="campo-host"></div>
        <p class="sel-info tenue" hidden></p>
        ${controlliMarkup()}
        <div class="fasi-box">
          <div class="fasi-testa"><strong class="fase-n"></strong>
            <div class="fasi-azioni">
              <button class="btn piccolo primario" data-a="nuova-fase" title="Copia questa fase come punto di partenza della successiva">+ Nuova fase</button>
              <button class="btn piccolo ghost" data-a="importa" title="Inserisci dopo questa fase le fasi di un altro schema">Copia fasi da…</button>
              <button class="btn piccolo ghost" data-a="copia-segni" title="Copia frecce, zone, blocchi ed etichette di questa fase (⌘C)">Copia frecce e segni</button>
              <button class="btn piccolo ghost" data-a="incolla-segni" title="Incolla in questa fase frecce e segni copiati (⌘V)">Incolla</button>
              <button class="btn piccolo ghost" data-a="fase-sx" title="Scambia questa fase con la precedente">Sposta prima</button>
              <button class="btn piccolo ghost" data-a="fase-dx" title="Scambia questa fase con la successiva">Sposta dopo</button>
              <button class="btn piccolo ghost pericolo" data-a="elimina-fase">Elimina fase</button>
            </div></div>
          <textarea class="nota" rows="2" placeholder="Cosa succede in questa fase? (es. «PV fa blocco sul primo palo, LS taglia sul secondo»)"></textarea>
          <input class="video-fase-ed" type="url" inputmode="url" placeholder="Video di questa fase: link YouTube o Google Drive (facoltativo)" aria-label="Link al video di questa fase">
        </div>
      </div>
      <aside class="ed-side">
        <label class="campo-form">Titolo<input name="titolo" maxlength="80" placeholder="es. Angolo 1 – blocco primo palo" value="${esc(d.titolo)}"></label>
        <label class="campo-form">Categoria<select name="categoria">${CATEGORIE.map(c => `<option value="${c.id}"${c.id === d.categoria ? ' selected' : ''}>${esc(c.nome)}</option>`).join('')}</select></label>
        <div class="campo-form">Campo<div class="segmenti"><button data-campo="meta">Metà campo</button><button data-campo="intero">Campo intero</button></div></div>
        <label class="campo-form">Modulo<select name="modulo">${ID_MODULI.map(m => `<option value="${m}"${m === d.modulo ? ' selected' : ''}>${MODULI[m].nome} · ${MODULI[m].desc}</option>`).join('')}</select></label>
        <label class="campo-form">Descrizione<textarea name="descrizione" rows="4" placeholder="Quando si usa, cosa cerca, varianti…">${esc(d.descrizione)}</textarea></label>
        <label class="campo-form">Video dello schema<input name="video" type="url" inputmode="url" placeholder="Link YouTube o Google Drive" value="${esc(d.video || '')}"><small class="tenue nota-campo">Su YouTube anche con il minuto (es. …&amp;t=1m20s). Su Drive il video va condiviso con «Chiunque abbia il link».</small></label>
        <div class="campo-form">In campo<div class="pedine-box"></div></div>
        <div class="campo-form">Chi gioca<div class="interpreti"></div><small class="tenue nota-campo">Vuoto = quintetto base della <a href="#/rosa">Rosa</a>.</small></div>
        <datalist id="dl-rosa">${st.rosa.giocatori.map(g => `<option value="${esc(g)}">`).join('')}</datalist>
        <label class="interruttore"><input type="checkbox" name="evidenza"${d.evidenza ? ' checked' : ''}> In evidenza in cima all'elenco</label>
        <details class="aiuto"><summary>Come si usa</summary><ol>
          <li>Posiziona pedine e palla con <b>Sposta</b>. Per spostarne più insieme trascina sul vuoto per fare un riquadro (o ⇧+clic sulle pedine), poi trascinane una. Le frecce della tastiera le spostano di poco.</li>
          <li>Premi <b>+ Nuova fase</b>: la fase viene copiata, sposta le pedine dove arrivano.</li>
          <li>Torna alla fase precedente e premi <b>Frecce automatiche</b>, oppure disegna le frecce a mano trascinando sul campo.</li>
          <li>Con <b>Sposta</b>, trascina il pallino a metà di una freccia per curvarla (doppio clic la raddrizza).</li>
          <li><b>Blocco</b> mette una T: trascina per orientarla, clicca una T per girarla di 45°; con <b>Sposta</b> la giri dal pallino in fondo all'asta.</li>
          <li>Lascia la palla su una pedina per attaccarla: la segue negli spostamenti e nell'animazione.</li>
          <li><b>Zona</b> evidenzia un'area, <b>Etichetta</b> scrive sul campo; si copiano nella fase nuova.</li>
          <li>Prova con ▶. Tutto si salva da solo mentre lavori (anche se chiudi la finestra); <b>Salva</b> salva subito. Dall'elenco, <b>Pubblica sul sito</b> per mandarlo ai giocatori.</li>
          <li><b>Copia frecce e segni</b> e poi <b>Incolla</b> riportano frecce, zone, blocchi ed etichette in un'altra fase, anche di un altro schema.</li>
        </ol><p>Scorciatoie: S M P T B Z E G per gli strumenti, spazio play, ⌘Z annulla, ⌘⇧Z ripeti, ⌘C/⌘V copia e incolla i segni, frecce per spostare le pedine scelte, Esc toglie la selezione, ⌘S salva.</p></details>
        <div class="zona-pericolo"${esiste ? '' : ' hidden'}><a class="btn piccolo ghost" data-a="duplica" href="#/copia/${encodeURIComponent(d.id)}" title="Crea una copia dell'ultima versione salvata">Duplica schema</a><button class="btn piccolo pericolo" data-a="elimina">Elimina schema</button></div>
      </aside>
    </div>
  </section>`;

  const statoSalv = $('.stato-salv', app);
  // salvataggio automatico: ogni modifica parte da sola dopo poco; il bottone Salva (⌘S) salva subito
  let sporco = false, timer = null, inCorso = null, ancora = false, attivo = true, eliminato = false;
  const mostraStato = (t, cls = '') => { statoSalv.textContent = t; statoSalv.className = 'stato-salv' + (cls ? ' ' + cls : ''); };
  const segna = (v = true) => {
    sporco = v; st.dirty = v;
    if (!v) { mostraStato('Salvato'); return; }
    scriviBozza(d); mostraStato('Salvataggio…', 'sporco');
    clearTimeout(timer); timer = setTimeout(salvaAuto, 1000);
  };
  const daSalvare = () => { const c = clone(d); c.titolo = titoloSalvato(d); c.aggiornato = new Date().toISOString(); return d0 => ({ schemi: conSchema(d0.schemi, c) }); };
  const primoSalvataggio = () => {
    if (esiste) return;
    esiste = true;
    if (!attivo) return;
    document.title = `Modifica · ${SQ.nome}`; history.replaceState(null, '', '#/m/' + encodeURIComponent(d.id)); hashPrec = location.hash;
    $('[data-a=esci]', app)?.setAttribute('href', '#/s/' + encodeURIComponent(d.id));
    const z = $('.zona-pericolo', app); if (z) z.hidden = false;
    $('[data-a=duplica]', app)?.setAttribute('href', '#/copia/' + encodeURIComponent(d.id));
  };
  function salvaAuto() {
    clearTimeout(timer);
    if (eliminato || !sporco) return inCorso || Promise.resolve();
    if (inCorso) { ancora = true; return inCorso; }
    sporco = false;
    inCorso = (async () => {
      try {
        await salvaDati(daSalvare()); primoSalvataggio();
        if (!sporco) { togliBozza(d.id); st.dirty = false; if (attivo) mostraStato(`Salvato alle ${new Date().toLocaleTimeString('it-IT', { hour: '2-digit', minute: '2-digit' })}`); }
      } catch (err) {
        sporco = true;
        if (attivo) { mostraStato('Non salvato: ' + err.message + '. Riprovo tra poco (la copia resta nel browser)', 'errore'); timer = setTimeout(salvaAuto, 5000); }
      } finally {
        inCorso = null;
        if (ancora) { ancora = false; salvaAuto(); }
      }
    })();
    return inCorso;
  }
  const futuro = [];
  let futuroPrec = [], testoPrec = '';
  const memo = () => { futuroPrec = [...futuro]; testoPrec = ''; storico.push(JSON.stringify(d)); if (storico.length > 150) storico.shift(); futuro.length = 0; };
  // anche i testi si annullano: un passo per ogni casella, non per ogni lettera
  const memoTesto = casella => { if (testoPrec !== casella) { memo(); testoPrec = casella; } };

  const campo = new Campo($('.campo-host', app), {
    editabile: true,
    nomi: () => nomiDi(d),
    bloccato: () => player.occupato,
    inizioModifica: memo,
    selezione: n => { const p = $('.sel-info', app); p.hidden = n < 2; p.textContent = `${n} pedine selezionate: trascinane una per spostarle insieme, Esc per togliere la selezione`; },
    fineModifica: (mosso, id) => {
      if (!mosso) { storico.pop(); futuro.push(...futuroPrec); return; } // un clic senza spostare non toglie «Ripeti»
      if (id === 'palla') aggancia(); else if (id && fase().palla === id) ridisegna();
      segna();
    },
    portatore: () => fase().palla,
    aggiungiFreccia: f => { memo(); fase().frecce.push(f); ridisegna(); segna(); },
    cancellaFreccia: i => { memo(); fase().frecce.splice(i, 1); ridisegna(); segna(); },
    raddrizza: i => { const f = fase().frecce[i]; if (!f?.c) return; memo(); delete f.c; ridisegna(); segna(); },
    aggiungiSegno: (g, resta = false) => { memo(); (fase().segni ||= []).push(g); ridisegna(); segna(); if (!resta) scegliStrumento('sposta'); },
    giraBlocco: (i, gradi) => { const g = fase().segni[i]; if (!g) return; memo(); g.a = ((g.a + gradi) % 360 + 360) % 360; ridisegna(); segna(); },
    cancellaSegno: i => { memo(); fase().segni.splice(i, 1); ridisegna(); segna(); },
    nuovaEtichetta: async p => {
      const t = await chiediTesto(); if (!t) return;
      memo(); (fase().segni ||= []).push({ tipo: 'testo', p, t }); ridisegna(); segna();
    },
    modificaEtichetta: async i => {
      const g = fase().segni[i]; const t = await chiediTesto(g.t); if (t === null) return;
      memo(); if (t) g.t = t; else fase().segni.splice(i, 1); ridisegna(); segna();
    },
  });
  const fase = () => d.fasi[player.fase];
  // palla lasciata su una pedina: si attacca e la segue; lasciata nel vuoto: si stacca
  const aggancia = () => {
    const f = fase(), b = f.pos.palla; let chi = null, min = R_PED + R_PALLA + 0.35;
    for (const p of d.pedine) if (p.tipo !== 'palla' && f.pos[p.id]) { const dd = dist(f.pos[p.id], b); if (dd < min) { min = dd; chi = p.id; } }
    if (chi) {
      const nuovo = f.palla !== chi; f.palla = chi; f.pos.palla = piedi(f.pos[chi]);
      if (nuovo) toast(`Palla attaccata a ${AVV.includes(chi) ? 'avversario ' + chi.slice(1) : chi}: si muove con la pedina`);
    } else if (f.palla) { delete f.palla; toast('Palla staccata'); }
    ridisegna();
  };
  let agg = null;
  const nota = $('.nota', app);
  const player = creaPlayer(campo, () => d, (i, c) => {
    agg?.(i, c);
    $('.fase-n', app).textContent = `Fase ${i + 1} di ${d.fasi.length}`;
    if (document.activeElement !== nota) nota.value = d.fasi[i].nota;
    const vf = $('.video-fase-ed', app); if (vf && document.activeElement !== vf) vf.value = d.fasi[i].video || '';
    $('[data-a=fase-sx]', app).disabled = i === 0;
    $('[data-a=fase-dx]', app).disabled = i >= d.fasi.length - 1;
    $('[data-a=elimina-fase]', app).disabled = d.fasi.length < 2;
  });
  agg = montaControlli(app, player, () => d);
  const ridisegna = () => { campo.imposta(d); player.vai(player.fase); };

  const disegnaPedine = () => {
    const ha = id => d.pedine.some(p => p.id === id);
    const nAvv = AVV.filter(ha).length;
    $('.pedine-box', app).innerHTML = `
      <div class="chips">${ruoliDi(d.modulo).map(([r, n]) => `<button class="chip ruolo${ha(r) ? ' on' : ''}${r === 'P' ? ' por' : ''}" data-ped="${r}" title="${n}">${r}</button>`).join('')}
        <button class="chip ruolo palla${ha('palla') ? ' on' : ''}" data-ped="palla" title="Palla">Palla</button></div>
      <div class="avv-riga" data-avv-riga><span>Avversari</span><button class="btn piccolo ghost" data-avv="-1" ${nAvv ? '' : 'disabled'} aria-label="Togli avversario">−</button><strong>${nAvv}</strong><button class="btn piccolo ghost" data-avv="1" ${nAvv < 5 ? '' : 'disabled'} aria-label="Aggiungi avversario">+</button></div>`;
  };
  const disegnaInterpreti = () => {
    const ruoli = ruoliPresenti(d), q = st.rosa.quintetti[d.modulo] || {};
    $('.interpreti', app).innerHTML = ruoli.length ? ruoli.map(([r]) => `<label title="${esc(nomeRuolo(r, d.modulo))}"><span class="sigla${r === 'P' ? ' por' : ''}">${r}</span><input name="nome-${r}" list="dl-rosa" maxlength="30" value="${esc(d.nomi[r] || '')}" placeholder="${esc(q[r] || 'Nessun nome')}"></label>`).join('') : '<span class="tenue">Nessun giocatore in campo</span>';
  };
  const togglePedina = pid => {
    memo();
    if (d.pedine.some(p => p.id === pid)) {
      d.pedine = d.pedine.filter(p => p.id !== pid);
      d.fasi.forEach(f => { delete f.pos[pid]; if (f.palla === pid || pid === 'palla') delete f.palla; });
    } else {
      d.pedine.push({ id: pid, tipo: pid === 'palla' ? 'palla' : AVV.includes(pid) ? 'avv' : 'noi' });
      ordinaPedine(d.pedine);
      d.fasi.forEach(f => { f.pos[pid] = pos0(d.modulo, d.campo, pid); });
    }
    disegnaPedine(); disegnaInterpreti(); ridisegna(); segna();
  };
  const impostaModulo = m => {
    if (m === d.modulo) return;
    memo();
    const f0 = d.fasi[0].pos, vecchi = d.pedine.filter(p => p.tipo === 'noi' && p.id !== 'P').map(p => [p.id, f0[p.id] || pos0(d.modulo, d.campo, p.id)]);
    const mappa = mappaRuoli(vecchi, m, d.campo), via = id => vecchi.some(([v]) => v === id) && !mappa[id], nuovo = id => mappa[id] || id;
    d.pedine = ordinaPedine(d.pedine.filter(p => !via(p.id)).map(p => ({ ...p, id: nuovo(p.id) })));
    d.fasi.forEach(f => {
      f.pos = Object.fromEntries(Object.entries(f.pos).filter(([k]) => !via(k)).map(([k, q]) => [nuovo(k), q]));
      if (f.palla) { if (via(f.palla)) delete f.palla; else f.palla = nuovo(f.palla); }
    });
    d.nomi = Object.fromEntries(Object.entries(d.nomi || {}).filter(([k]) => mappa[k]).map(([k, v]) => [mappa[k], v]));
    d.modulo = m;
    disegnaPedine(); disegnaInterpreti(); ridisegna(); segna();
    toast(`Modulo ${MODULI[m].nome}: le pedine restano dove sono e prendono le sigle nuove (↶ Annulla per tornare indietro)`);
  };
  const impostaCampo = c => {
    $$('[data-campo]', app).forEach(b => b.classList.toggle('on', b.dataset.campo === c));
    if (c === d.campo) return;
    memo(); d.campo = c;
    if (c === 'meta') {
      let spostate = false;
      d.fasi.forEach(f => { for (const k in f.pos) if (f.pos[k][0] < 19.6) { f.pos[k] = [19.6, f.pos[k][1]]; spostate = true; } });
      if (spostate) toast('Le pedine nella metà difensiva sono state portate a centrocampo (↶ Annulla per tornare indietro)');
    }
    ridisegna(); segna();
  };
  const scegliStrumento = k => {
    st.strumento = k;
    $$('[data-strum]', app).forEach(b => b.classList.toggle('on', b.dataset.strum === k));
    campo.svg.dataset.strumento = k;
  };

  // eventi
  $('[name=titolo]', app).addEventListener('input', e => { memoTesto('titolo'); d.titolo = e.target.value; segna(); });
  $('[name=categoria]', app).addEventListener('change', e => { memo(); d.categoria = e.target.value; segna(); });
  $('[name=modulo]', app).addEventListener('change', e => impostaModulo(e.target.value));
  $('[name=descrizione]', app).addEventListener('input', e => { memoTesto('descrizione'); d.descrizione = e.target.value; segna(); });
  const segnaVideo = (el, casella, imposta) => { memoTesto(casella); const v = el.value.trim(); el.setCustomValidity(v && !linkVideo(v) ? 'Serve un link che inizia con https://' : ''); imposta(linkVideo(v)); segna(); };
  $('[name=video]', app).addEventListener('input', e => segnaVideo(e.target, 'video', v => { if (v) d.video = v; else delete d.video; }));
  const videoFase = $('.video-fase-ed', app);
  videoFase.addEventListener('input', () => { fermo(); segnaVideo(videoFase, 'video' + player.fase, v => { const f = d.fasi[player.fase]; if (v) f.video = v; else delete f.video; }); });
  // si scrive sempre nella fase che si vede: l'animazione si ferma
  const fermo = () => { if (player.occupato) player.vai(player.vista); };
  for (const el of [nota, videoFase]) el.addEventListener('focus', () => { fermo(); const f = d.fasi[player.fase]; el.value = (el === nota ? f.nota : f.video) || ''; });
  nota.addEventListener('input', () => { fermo(); memoTesto('nota' + player.fase); d.fasi[player.fase].nota = nota.value; segna(); });
  $('[name=evidenza]', app).addEventListener('change', e => { memo(); d.evidenza = e.target.checked; segna(); });
  $('.interpreti', app).addEventListener('input', e => {
    const r = e.target.name?.replace('nome-', ''); if (!r) return;
    memoTesto('nome' + r);
    const v = e.target.value.trim(); if (v) d.nomi[r] = v; else delete d.nomi[r];
    campo.ridisegna(); segna();
  });
  $$('[data-campo]', app).forEach(b => b.addEventListener('click', () => impostaCampo(b.dataset.campo)));
  $$('[data-strum]', app).forEach(b => b.addEventListener('click', () => scegliStrumento(b.dataset.strum)));
  $('.pedine-box', app).addEventListener('click', e => {
    const b = e.target.closest('[data-ped]'); if (b) return togglePedina(b.dataset.ped);
    const a = e.target.closest('[data-avv]'); if (!a) return;
    if (+a.dataset.avv > 0) { const libero = AVV.find(x => !d.pedine.some(p => p.id === x)); if (libero) togglePedina(libero); }
    else { const ult = [...AVV].reverse().find(x => d.pedine.some(p => p.id === x)); if (ult) togglePedina(ult); }
  });

  const azioni = {
    salva, annulla, ripeti,
    'copia-segni': () => {
      const f = fase(); const n = f.frecce.length + (f.segni || []).length;
      if (!n) { toast('In questa fase non ci sono frecce o segni da copiare'); return; }
      st.appunti = clone({ frecce: f.frecce, segni: f.segni || [] });
      toast(`Copiati ${n === 1 ? '1 elemento' : n + ' elementi'}: vai in un'altra fase (o in un altro schema) e premi «Incolla»`);
    },
    'incolla-segni': () => {
      if (!st.appunti) { toast('Prima copia frecce e segni da una fase con «Copia frecce e segni»'); return; }
      memo(); const f = fase(), a = clone(st.appunti);
      f.frecce.push(...a.frecce); (f.segni ||= []).push(...a.segni);
      ridisegna(); segna(); toast(`Incollati ${a.frecce.length + a.segni.length} elementi nella fase ${player.fase + 1}`);
    },
    elimina: async () => {
      if (!confirm(`Eliminare definitivamente lo schema «${d.titolo || 'senza titolo'}»?`)) return;
      eliminato = true; clearTimeout(timer); await inCorso;
      try { await salvaDati(d0 => ({ schemi: d0.schemi.filter(s => s.id !== d.id) })); togliBozza(d.id); sporco = false; st.dirty = false; toast('Schema eliminato'); location.hash = '#/'; }
      catch (err) { eliminato = false; if (sporco) salvaAuto(); toast('Eliminazione non riuscita: ' + err.message, 'errore'); }
    },
    'nuova-fase': () => {
      memo(); const i = player.fase;
      const f0 = d.fasi[i];
      d.fasi.splice(i + 1, 0, { nota: '', pos: clone(f0.pos), frecce: [], segni: clone(f0.segni || []), ...(f0.palla ? { palla: f0.palla } : {}) });
      player.vai(i + 1); segna(); scegliStrumento('sposta');
      toast(`Fase ${i + 2}: sposta le pedine dove arrivano`);
    },
    'elimina-fase': () => {
      if (d.fasi.length < 2) return;
      memo(); const i = player.fase; d.fasi.splice(i, 1); player.vai(Math.min(i, d.fasi.length - 1)); segna();
    },
    'fase-sx': () => scambia(-1), 'fase-dx': () => scambia(1),
    importa: () => {
      const altri = st.schemi.filter(s => s.id !== d.id);
      const ok = altri.filter(s => s.campo === d.campo);
      if (!ok.length) { toast(altri.length ? `Nessun altro schema su ${d.campo === 'meta' ? 'metà campo' : 'campo intero'} da cui copiare` : 'Non ci sono altri schemi salvati da cui copiare'); return; }
      const dl = finestra(`<form method="dialog" class="importa"><h2>Copia fasi da un altro schema</h2>
        <label class="campo-form">Schema<select name="da">${ok.map(s => `<option value="${esc(s.id)}">${esc(s.titolo)} · ${s.fasi.length} ${s.fasi.length === 1 ? 'fase' : 'fasi'}</option>`).join('')}</select></label>
        <fieldset class="scelta-fasi"><legend>Fasi da copiare</legend><div class="voci"></div></fieldset>
        <p class="tenue">Vengono inserite dopo la fase ${player.fase + 1}. Le pedine che mancano qui vengono aggiunte.</p>
        <div class="finestra-azioni"><button type="button" class="btn ghost" data-chiudi>Annulla</button><button class="btn primario" value="ok">Copia fasi</button></div></form>`);
      const sel = $('select', dl), voci = $('.voci', dl);
      const elenco = () => { const s = ok.find(x => x.id === sel.value); voci.innerHTML = s.fasi.map((f, k) => `<label class="spunta"><input type="checkbox" value="${k}" checked><b>${k + 1}</b><span>${esc(f.nota) || 'Fase ' + (k + 1)}</span></label>`).join(''); };
      sel.addEventListener('change', elenco); elenco();
      dl.addEventListener('close', () => {
        if (dl.returnValue !== 'ok') return;
        const s = ok.find(x => x.id === sel.value), scelte = $$('input:checked', voci).map(x => s.fasi[+x.value]);
        if (!scelte.length) return;
        memo();
        // l'altro schema può avere un altro modulo: le sigle diventano quelle di questo
        const p0 = scelte[0].pos, mappa = mappaRuoli(s.pedine.filter(p => p.tipo === 'noi' && p.id !== 'P').map(p => [p.id, p0[p.id] || pos0(s.modulo, s.campo, p.id)]), d.modulo, d.campo);
        const qua = id => id === 'palla' || AVV.includes(id) ? id : mappa[id];
        const arrivate = s.pedine.filter(p => qua(p.id)).map(p => ({ ...p, id: qua(p.id) }));
        const nuove = clone(scelte).map(f => {
          f.pos = Object.fromEntries(Object.entries(f.pos).filter(([k]) => qua(k)).map(([k, q]) => [qua(k), q]));
          if (f.palla) { if (qua(f.palla)) f.palla = qua(f.palla); else delete f.palla; }
          return f;
        }), i = player.fase, qui = d.fasi[i];
        for (const p of arrivate) if (!d.pedine.some(x => x.id === p.id) && nuove.some(f => f.pos[p.id])) {
          d.pedine.push({ ...p }); const da = nuove.find(f => f.pos[p.id]).pos[p.id];
          d.fasi.forEach(f => { f.pos[p.id] = [...da]; });
        }
        ordinaPedine(d.pedine);
        nuove.forEach(f => {
          for (const p of d.pedine) if (!f.pos[p.id]) f.pos[p.id] = [...(qui.pos[p.id] || pos0(d.modulo, d.campo, p.id))];
          for (const k of Object.keys(f.pos)) if (!d.pedine.some(p => p.id === k)) delete f.pos[k];
          f.segni ||= []; f.frecce ||= [];
        });
        d.fasi.splice(i + 1, 0, ...nuove);
        disegnaPedine(); disegnaInterpreti(); campo.imposta(d); player.vai(i + 1); segna();
        toast(`${nuove.length === 1 ? 'Copiata 1 fase' : `Copiate ${nuove.length} fasi`} da «${s.titolo}»`);
      });
    },
    auto: () => {
      const i = player.fase;
      if (i >= d.fasi.length - 1) { toast('Le frecce automatiche collegano questa fase alla successiva: crea prima la fase dopo con «+ Nuova fase»', 'errore'); return; }
      const A = d.fasi[i].pos, B = d.fasi[i + 1].pos, nuove = [];
      for (const p of d.pedine) {
        const a = A[p.id], b = B[p.id]; if (!a || !b || dist(a, b) < 0.6) continue;
        if (p.tipo === 'palla' && d.fasi[i].palla && d.fasi[i].palla === d.fasi[i + 1].palla) continue; // conduzione: basta il movimento di chi la porta
        if (p.tipo === 'palla') nuove.push({ tipo: 'passaggio', da: verso(a, b, R_PALLA + 0.1), a: verso(b, a, 0.3) });
        else if (dist(a, b) > R_PED + 0.3) nuove.push({ tipo: 'movimento', da: verso(a, b, R_PED + 0.1), a: verso(b, a, 0.25) });
      }
      if (!nuove.length) { toast('Nessuna pedina si muove tra questa fase e la successiva'); return; }
      const cur = d.fasi[i].frecce;
      if (cur.length && !confirm('Sostituire le frecce di questa fase con quelle automatiche?')) return;
      memo(); d.fasi[i].frecce = nuove; ridisegna(); segna();
    },
    'pulisci-frecce': () => { if (!d.fasi[player.fase].frecce.length) return; memo(); d.fasi[player.fase].frecce = []; ridisegna(); segna(); },
  };
  function scambia(dir) {
    const i = player.fase, j = i + dir; if (j < 0 || j >= d.fasi.length) return;
    memo(); [d.fasi[i], d.fasi[j]] = [d.fasi[j], d.fasi[i]]; player.vai(j); segna();
  }
  function annulla() {
    if (!storico.length) { toast('Niente da annullare'); return; }
    futuro.push(JSON.stringify(d));
    applica(JSON.parse(storico.pop()));
  }
  function ripeti() {
    if (!futuro.length) { toast('Niente da ripetere'); return; }
    storico.push(JSON.stringify(d));
    applica(JSON.parse(futuro.pop()));
  }
  function applica(snap) {
    testoPrec = '';
    for (const k of Object.keys(d)) delete d[k];
    Object.assign(d, snap);
    $('[name=titolo]', app).value = d.titolo; $('[name=categoria]', app).value = d.categoria; $('[name=modulo]', app).value = d.modulo; $('[name=descrizione]', app).value = d.descrizione; $('[name=video]', app).value = d.video || '';
    $('[name=evidenza]', app).checked = !!d.evidenza; d.nomi ||= {}; disegnaInterpreti();
    $$('[data-campo]', app).forEach(b => b.classList.toggle('on', b.dataset.campo === d.campo));
    disegnaPedine(); campo.imposta(d); player.vai(Math.min(player.fase, d.fasi.length - 1));
    const f = fase(); nota.value = f.nota; videoFase.value = f.video || ''; segna();
  }
  async function salva() {
    sporco = true; await inCorso; await salvaAuto();
    if (!sporco) toast('Schema salvato. Per mandarlo ai giocatori: «Pubblica sul sito» dall\'elenco');
  }
  const clic = e => {
    const b = e.target.closest('button[data-a]'); if (b && azioni[b.dataset.a]) azioni[b.dataset.a]();
  };
  app.addEventListener('click', clic);

  const tasti = e => {
    const mod = e.metaKey || e.ctrlKey;
    if (mod && e.key.toLowerCase() === 's') { e.preventDefault(); salva(); return; }
    if (e.target.closest('input, textarea, select, dialog')) return;
    if (mod && e.key.toLowerCase() === 'z') { e.preventDefault(); e.shiftKey ? ripeti() : annulla(); return; }
    if (mod && e.key.toLowerCase() === 'y') { e.preventDefault(); ripeti(); return; }
    if (mod && e.key.toLowerCase() === 'c' && !getSelection()?.toString()) { e.preventDefault(); azioni['copia-segni'](); return; }
    if (mod && e.key.toLowerCase() === 'v') { e.preventDefault(); azioni['incolla-segni'](); return; }
    if (mod) return;
    if (e.key === 'Escape' && campo.sel.size) { campo.seleziona([]); return; }
    // frecce della tastiera: spostano le pedine selezionate (⇧ = di più)
    const dir = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key];
    if (dir && campo.sel.size && st.strumento === 'sposta' && !player.occupato) {
      e.preventDefault(); memo(); const passo = e.shiftKey ? 1 : 0.2, f = fase();
      for (const id of campo.sel) if (f.pos[id]) f.pos[id] = limita([r1(f.pos[id][0] + dir[0] * passo), r1(f.pos[id][1] + dir[1] * passo)], d.campo);
      if (f.palla && campo.sel.has(f.palla) && !campo.sel.has('palla')) f.pos.palla = piedi(f.pos[f.palla]);
      ridisegna(); segna(); return;
    }
    const s = STRUMENTI.find(x => x[2].toLowerCase() === e.key.toLowerCase());
    if (s) scegliStrumento(s[0]);
  };
  document.addEventListener('keydown', tasti);
  const viaTasti = tastiPlayer(player);
  // chiudendo la finestra: ultimo invio al server (la copia nel browser resta comunque)
  const primaDiUscire = () => { if (sporco && !eliminato) { scriviBozza(d); salvaDati(daSalvare(), true).then(() => togliBozza(d.id), () => {}); } };
  addEventListener('pagehide', primaDiUscire);

  disegnaPedine(); disegnaInterpreti(); impostaCampo(d.campo); scegliStrumento(st.strumento === 'gomma' ? 'sposta' : st.strumento);
  campo.imposta(d); player.vai(0); segna(false);
  if (copia) { segna(true); setTimeout(() => $('[name=titolo]', app).select(), 50); }
  else if (!orig) { mostraStato('Nuovo schema: si salva da solo appena lo modifichi'); setTimeout(() => $('[name=titolo]', app).focus(), 50); }
  pulisci = () => {
    attivo = false; clearTimeout(timer); if (sporco) salvaAuto();
    player.distruggi(); campo.distruggi(); viaTasti(); app.removeEventListener('click', clic); document.removeEventListener('keydown', tasti); removeEventListener('pagehide', primaDiUscire);
  };
}

// ───────────────────────── navigazione e avvio ─────────────────────────
// ───────────────────────── vista: lavagna tattica ─────────────────────────
// lavagna libera: pedine, palla e coni da spostare, penna a mano libera, frecce e scritte.
// Sul Mac (e dal telefono sbloccato) si salva nel file lavagne.json, che non va mai sul sito;
// sul sito pubblico resta salvata solo su quel telefono.
const LAV_KEY = 'fgs-lavagne';
const COLORI_LAV = [['#ffffff', 'Bianco'], ['#0b1d5c', 'Blu notte'], ['#ffd21f', 'Giallo'], ['#e04848', 'Rosso'], ['#3bb273', 'Verde']];
const STRUM_LAV = [
  ['sposta', 'Sposta', 'Trascina pedine, palla, coni e scritte'],
  ['penna', 'Penna', 'Disegna a mano libera'],
  ['freccia', 'Freccia', 'Trascina per tracciare una freccia'],
  ['testo', 'Scritta', 'Tocca il campo per scrivere'],
  ['gomma', 'Gomma', 'Tocca o passa sopra a ciò che vuoi cancellare'],
];
const ICO_LAV = {
  penna: '<svg viewBox="0 0 22 12" aria-hidden="true"><path d="M2 10c3-6 6 2 9-3s5-4 9-5" stroke="currentColor" stroke-width="2" fill="none" stroke-linecap="round"/></svg>',
  freccia: '<svg viewBox="0 0 22 12" aria-hidden="true"><path d="M1 6h13" stroke="currentColor" stroke-width="2" fill="none"/><path d="M14 1.5 21 6l-7 4.5z" fill="currentColor"/></svg>',
};
let lavMemo = null;
const leggiLavLocali = () => { try { const a = JSON.parse(localStorage.getItem(LAV_KEY) || '[]'); return Array.isArray(a) ? a : []; } catch { return []; } };
const scriviLavLocali = l => { try { localStorage.setItem(LAV_KEY, JSON.stringify(l)); } catch { /* memoria piena */ } };
function unisciLavagne(a, b) {
  const m = new Map();
  for (const x of [...a, ...b]) { const y = m.get(x.id); if (!y || (x.aggiornato || '') > (y.aggiornato || '')) m.set(x.id, x); }
  return [...m.values()].sort((x, y) => (y.aggiornato || '').localeCompare(x.aggiornato || ''));
}
// lavagne cambiate qui e non ancora arrivate al Mac: solo queste si aggiungono a quelle del server
// (altrimenti una lavagna eliminata sul Mac tornerebbe dalla memoria del telefono)
const LAV_SOSPESE_KEY = 'fgs-lavagne-sospese';
const leggiSospese = () => { try { const a = JSON.parse(localStorage.getItem(LAV_SOSPESE_KEY) || 'null'); return Array.isArray(a) ? a : null; } catch { return null; } };
const scriviSospese = a => { try { localStorage.setItem(LAV_SOSPESE_KEY, JSON.stringify(a)); } catch { /* niente */ } };
const sospendi = id => scriviSospese([...new Set([...(leggiSospese() || []), id])]);
async function leggiPrivato(chiave) {
  const r = await fetch(`${chiave}.json?t=${Date.now()}`, { cache: 'no-store' });
  if (!r.ok) throw new Error('lettura non riuscita');
  return (await r.json())[chiave] || [];
}
async function caricaLavagne() {
  if (!st.editor || st.web) { lavMemo ||= unisciLavagne([], leggiLavLocali()).map(normLavagna); return lavMemo; }
  const server = await leggiPrivato('lavagne'), sospese = leggiSospese();
  lavMemo = unisciLavagne(server, leggiLavLocali().filter(l => !sospese || sospese.includes(l.id))).map(normLavagna);
  return lavMemo;
}
async function salvaLavagne(keepalive = false) {
  const lista = lavMemo; scriviLavLocali(lista);
  if (!st.editor || st.web) return;
  const manda = () => apiPost('api/lavagne', { versione: 1, lavagne: lista }, keepalive);
  await (keepalive ? manda() : inFila(manda));
}
// il Mac non risponde: meglio dirlo che lavorare su un elenco vuoto e poi sovrascrivere quello vero
function nonRaggiungibile(cosa) {
  app.innerHTML = `<div class="vuoto"><h2>${cosa} non raggiungibili</h2><p>Il Mac non risponde: controlla che sia acceso, poi riprova.</p><button class="btn primario" data-a="riprova">Riprova</button> <a class="btn ghost" href="#/">Schemi</a></div>`;
  $('[data-a=riprova]', app).addEventListener('click', route);
}
const pezzo = (tipo, lbl, p) => ({ id: uid(), tipo, lbl, p });
function pezziIniziali(campo) {
  const P = POS0[campo];
  return [...MODULI['121'].ruoli.map(id => pezzo(id === 'P' ? 'por' : 'noi', id, [...P[id]])), ...AVV.map(id => pezzo('avv', id.slice(1), [...P[id]])), pezzo('palla', '', [...P.palla])];
}
const nuovaLavagna = (n = 1) => ({ id: uid(), titolo: 'Lavagna ' + n, campo: 'intero', aggiornato: new Date().toISOString(), pezzi: pezziIniziali('intero'), tratti: [] });
function normLavagna(l) {
  return { id: String(l.id || uid()), titolo: String(l.titolo || 'Lavagna'), campo: l.campo === 'meta' ? 'meta' : 'intero', aggiornato: l.aggiornato || '',
    pezzi: Array.isArray(l.pezzi) ? l.pezzi.filter(p => p && Array.isArray(p.p)).map(p => ({ ...p, lbl: sigla(p.lbl) })) : [], tratti: Array.isArray(l.tratti) ? l.tratti.filter(t => t && t.tipo) : [] };
}
const ptsD = pts => pts.length === 1 ? `M${pts[0][0]} ${pts[0][1]}h.01` : 'M' + pts.map(q => `${q[0]} ${q[1]}`).join('L');
function trattiMarkup(tratti, vert = false) {
  return tratti.map((t, i) => {
    if (t.tipo === 'penna') return `<g class="lav-penna" data-t="${i}"><path class="lav-alone" d="${ptsD(t.punti)}" stroke-width="${r1((t.w + 0.14) * 100) / 100}"/><path class="lav-tratto" d="${ptsD(t.punti)}" stroke="${esc(t.c)}" stroke-width="${t.w}"/><path class="lav-hit" d="${ptsD(t.punti)}"/></g>`;
    if (t.tipo === 'freccia') {
      const [a, b] = [t.da, t.a], ang = Math.atan2(b[1] - a[1], b[0] - a[0]), L = 0.5 + t.w * 2.2, W = 0.32 + t.w * 1.3;
      const base = [b[0] - L * Math.cos(ang), b[1] - L * Math.sin(ang)], n = [-Math.sin(ang) * W, Math.cos(ang) * W];
      const punta = `M${r1(b[0] * 100) / 100} ${r1(b[1] * 100) / 100}L${r1((base[0] + n[0]) * 100) / 100} ${r1((base[1] + n[1]) * 100) / 100}L${r1((base[0] - n[0]) * 100) / 100} ${r1((base[1] - n[1]) * 100) / 100}Z`;
      const d = `M${a[0]} ${a[1]}L${r1(base[0] * 100) / 100} ${r1(base[1] * 100) / 100}`;
      return `<g class="lav-freccia" data-t="${i}">${t.tratteggio ? '' : `<path class="lav-alone" d="${d}" stroke-width="${r1((t.w + 0.14) * 100) / 100}"/>`}<path class="lav-tratto" d="${d}" stroke="${esc(t.c)}" stroke-width="${t.w}"${t.tratteggio ? ` stroke-dasharray="${t.w * 2.6} ${t.w * 2}"` : ''}/><path d="${punta}" fill="${esc(t.c)}" stroke="${esc(t.c)}" stroke-width="${t.w * 0.4}" stroke-linejoin="round"/><path class="lav-hit" d="M${a[0]} ${a[1]}L${b[0]} ${b[1]}"/></g>`;
    }
    if (t.tipo === 'testo') return `<text class="lav-testo" data-t="${i}" x="${t.p[0]}" y="${t.p[1]}"${vert ? ` transform="rotate(90 ${t.p[0]} ${t.p[1]})"` : ''} fill="${esc(t.c)}"${t.c === '#ffffff' || t.c === '#ffd21f' ? '' : ' data-chiaro="1"'}>${esc(t.t)}</text>`;
    return '';
  }).join('');
}
function pezziMarkup(pezzi, vert = false, nomi = null) {
  const ordine = { cono: 0, avv: 1, noi: 2, por: 2, palla: 3 };
  return pezzi.map((p, i) => [p, i]).sort((a, b) => ordine[a[0].tipo] - ordine[b[0].tipo]).map(([p, i]) => {
    const tr = `translate(${p.p[0]} ${p.p[1]})`;
    if (p.tipo === 'palla') return `<g class="pedina palla lav-pezzo" data-p="${i}" transform="${tr}"><circle class="corpo" r="${R_PALLA}"/><path class="cuciture" d="M-.42 0H.42M0 -.42V.42"/></g>`;
    if (p.tipo === 'cono') return `<g class="lav-cono lav-pezzo" data-p="${i}" transform="${tr}${vert ? ' rotate(90)' : ''}"><path d="M0 -.62L.55 .45H-.55Z"/><rect x="-.7" y=".38" width="1.4" height=".2" rx=".08"/></g>`;
    const cls = p.tipo === 'avv' ? 'avv' : p.tipo === 'por' ? 'noi portiere' : 'noi';
    const strisce = p.tipo === 'noi' ? STRISCE : '';
    const anello = p.tipo === 'por' ? `<circle class="anello" r="${R_PED + 0.13}"/>` : '';
    return `<g class="pedina ${cls} lav-pezzo" data-p="${i}" transform="${tr}">${anello}<circle class="corpo" r="${R_PED}"/>${strisce}<text class="lbl${String(p.lbl).length > 1 ? ' due' : ''}"${vert ? ' transform="rotate(90)"' : ''}>${esc(p.lbl)}</text>${p.tipo !== 'avv' && nomi?.[p.lbl] ? `<text class="nome" transform="${vert ? 'rotate(90) ' : ''}translate(0 ${R_PED + 0.62})">${esc(nomi[p.lbl])}</text>` : ''}</g>`;
  }).join('');
}

// lavagna → schema: pedine dei ruoli, primi 5 avversari, palla, frecce (gialla = passaggio, altre = movimento) e scritte
function lavagnaInSchema(L) {
  const pedine = [], pos = {}; let persi = 0, nAvv = 0;
  for (const p of L.pezzi) {
    const id = p.tipo === 'palla' ? 'palla' : p.tipo === 'avv' ? (nAvv < 5 ? AVV[nAvv++] : null) : RUOLI.some(r => r[0] === p.lbl) ? p.lbl : null;
    if (!id || pos[id]) { persi++; continue; }
    pedine.push({ id, tipo: id === 'palla' ? 'palla' : AVV.includes(id) ? 'avv' : 'noi' }); pos[id] = [r1(p.p[0]), r1(p.p[1])];
  }
  const frecce = [], segni = [];
  for (const t of L.tratti) {
    if (t.tipo === 'freccia') frecce.push({ tipo: !t.tratteggio && ['#ffd21f', '#f7c948'].includes(t.c) ? 'passaggio' : 'movimento', da: t.da.map(r1), a: t.a.map(r1) });
    else if (t.tipo === 'testo') segni.push({ tipo: 'testo', p: t.p.map(r1), t: String(t.t).slice(0, 24) });
    else persi++;
  }
  const s = normalizza({ id: uid(), titolo: L.titolo, categoria: 'sistemi', campo: L.campo, descrizione: '', pedine: ordinaPedine(pedine), aggiornato: new Date().toISOString(), fasi: [{ nota: '', pos, frecce, segni }] });
  return { s, persi };
}

async function vistaLavagna(id) {
  document.title = `Lavagna · ${SQ.nome}`;
  app.innerHTML = '<p class="tenue" style="padding:24px">Carico la lavagna…</p>';
  const g = giro; let lista;
  try { lista = await caricaLavagne(); } catch { if (g === giro) nonRaggiungibile('Lavagne'); return; }
  if (g !== giro) return; // nel frattempo si è passati a un'altra pagina
  const appena = !lista.length;
  if (appena) lista.push(nuovaLavagna(1));
  let L = lista.find(l => l.id === id) || lista[0];
  if (L.id !== id) history.replaceState(null, '', '#/lavagna/' + encodeURIComponent(L.id));
  hashPrec = location.hash;
  let strumento = 'penna', colore = '#ffffff', spessore = 0.22, tratteggio = false;
  const passato = [], futuro = [];
  let timer = null, sporca = false, attivo = true;

  app.innerHTML = `<section class="lavagna">
    <div class="lav-testa">
      <a class="btn ghost piccolo indietro" href="#/" aria-label="Torna agli schemi">${ICO.indietroLista}<span>Schemi</span></a>
      <label class="lav-scelta"><span class="vh">Lavagna</span><select name="lavagna"></select></label>
      <button class="btn ghost piccolo" data-a="nuova">+ Nuova</button>
      <button class="btn ghost piccolo" data-a="rinomina">Rinomina</button>
      <button class="btn ghost piccolo pericolo" data-a="elimina-lav">Elimina</button>
      <span class="stato-salv lav-stato" aria-live="polite"></span>
    </div>
    <div class="lav-barra" role="toolbar" aria-label="Strumenti lavagna"><div class="lav-riga">
      <div class="lav-gruppo">${STRUM_LAV.map(([k, n, h]) => `<button class="strum" data-strum="${k}" title="${h}">${ICO_LAV[k] || ICO_STRUM[k === 'sposta' ? 'sposta' : k === 'gomma' ? 'gomma' : 'testo']}${n}</button>`).join('')}</div>
      <div class="lav-gruppo colori" aria-label="Colore">${COLORI_LAV.map(([c, n]) => `<button class="lav-colore" data-colore="${c}" style="--c:${c}" title="${n}" aria-label="${n}"></button>`).join('')}</div>
      <div class="lav-gruppo">
        <button class="strum" data-a="spessore" title="Spessore del tratto">Tratto <b class="lav-spess">medio</b></button>
        <button class="strum" data-a="tratteggio" title="Freccia tratteggiata (corsa senza palla)">Tratteggio</button>
      </div></div><div class="lav-riga">
      <div class="lav-gruppo">
        <button class="strum" data-agg="noi" title="Aggiungi un nostro giocatore">+ Nostro</button>
        <button class="strum" data-agg="avv" title="Aggiungi un avversario">+ Avversario</button>
        <button class="strum" data-agg="palla" title="Aggiungi una palla">+ Palla</button>
        <button class="strum" data-agg="cono" title="Aggiungi un cono">+ Cono</button>
      </div>
      <div class="lav-gruppo">
        <button class="strum" data-a="annulla" title="Annulla (⌘Z)">↶ Annulla</button>
        <button class="strum" data-a="ripeti" title="Ripeti (⌘⇧Z)">↷ Ripeti</button>
        <button class="strum" data-a="campo" title="Campo intero o metà campo"></button>
        <button class="strum${st.gesso ? ' on' : ''}" data-a="gesso" title="Campo verde con le linee a gesso" aria-pressed="${!!st.gesso}">Gesso</button>
        <button class="strum" data-a="pulisci" title="Cancella tutti i disegni, le pedine restano">Cancella disegni</button>
        <button class="strum" data-a="posizioni" title="Rimette le 10 pedine e la palla al loro posto">Pedine a posto</button>
        <button class="strum" data-a="schermo" title="Lavagna a tutto schermo">${ICO.proietta}<span>Schermo intero</span></button>
        <button class="strum" data-a="immagine" title="Salva o manda la lavagna come immagine (WhatsApp)">Immagine</button>
        ${Object.keys(st.rosa.quintetto).length ? `<button class="strum" data-a="nomi" title="Nomi del quintetto della Rosa sotto le pedine P, U, LS, LD, PV">Nomi</button>` : ''}
        ${st.editor ? `<button class="strum" data-a="a-schema" title="Crea uno schema nuovo partendo da questa lavagna">Crea schema</button>` : ''}
      </div>
    </div></div>
    <div class="lav-host"><svg class="campo lav-campo" aria-label="Lavagna tattica"></svg></div>
  </section>`;
  const sez = $('.lavagna', app), svg = $('.lav-campo', app), sel = $('[name=lavagna]', app), stato = $('.lav-stato', app);

  const riempiScelta = () => { sel.innerHTML = lista.map(l => `<option value="${esc(l.id)}"${l.id === L.id ? ' selected' : ''}>${esc(l.titolo)}</option>`).join(''); };
  const mqVert = matchMedia('(max-width: 759px) and (orientation: portrait)');
  let vert = mqVert.matches;
  const disegna = () => {
    const [x, y0, w, h0] = BOX[L.campo];
    const m = vert ? MARGINE_VERT : 0, y = y0 - m, h = h0 + 2 * m;
    svg.setAttribute('viewBox', vert ? `${y} ${-(x + w)} ${h} ${w}` : `${x} ${y} ${w} ${h}`);
    svg.classList.toggle('vert', vert);
    svg.dataset.strumento = strumento;
    svg.innerHTML = `<g class="g-ruota"${vert ? ' transform="rotate(-90)"' : ''}>${TERRENO}<g class="g-tratti">${trattiMarkup(L.tratti, vert)}</g><g class="g-pezzi">${pezziMarkup(L.pezzi, vert, st.nomiOn ? st.rosa.quintetto : null)}</g><g class="g-temp"></g></g>`;
    $('[data-a=campo]', sez).textContent = L.campo === 'intero' ? 'Metà campo' : 'Campo intero';
  };
  const aggiornaBarra = () => {
    $$('[data-strum]', sez).forEach(b => b.classList.toggle('on', b.dataset.strum === strumento));
    $$('[data-colore]', sez).forEach(b => b.classList.toggle('on', b.dataset.colore === colore));
    $('.lav-spess', sez).textContent = spessore < 0.2 ? 'sottile' : spessore < 0.3 ? 'medio' : 'spesso';
    $('[data-a=tratteggio]', sez).classList.toggle('on', tratteggio);
    $('[data-a=nomi]', sez)?.classList.toggle('on', st.nomiOn);
    $('[data-a=annulla]', sez).disabled = !passato.length; $('[data-a=ripeti]', sez).disabled = !futuro.length;
    svg.dataset.strumento = strumento;
  };
  const salvaPresto = () => {
    sporca = true; L.aggiornato = new Date().toISOString(); sospendi(L.id); scriviLavLocali(lista);
    stato.textContent = 'Salvataggio…'; stato.className = 'stato-salv lav-stato sporco';
    clearTimeout(timer); timer = setTimeout(salvaOra, 900);
  };
  async function salvaOra() {
    clearTimeout(timer); if (!sporca) return; sporca = false;
    try { await salvaLavagne(); if (!sporca && st.editor && !st.web) scriviSospese([]); if (attivo && !sporca) { stato.textContent = st.editor ? 'Salvata' : 'Salvata su questo telefono'; stato.className = 'stato-salv lav-stato'; } }
    catch (err) { sporca = true; if (attivo) { stato.textContent = 'Non salvata: ' + err.message; stato.className = 'stato-salv lav-stato errore'; timer = setTimeout(salvaOra, 5000); } else toast('Lavagna non salvata: ' + err.message, 'errore'); }
  }
  const prima = () => { passato.push(JSON.stringify({ pezzi: L.pezzi, tratti: L.tratti, campo: L.campo })); if (passato.length > 80) passato.shift(); };
  const cambia = fn => { prima(); futuro.length = 0; fn(); disegna(); aggiornaBarra(); salvaPresto(); };
  const ripristina = (da, verso) => { if (!da.length) return; verso.push(JSON.stringify({ pezzi: L.pezzi, tratti: L.tratti, campo: L.campo })); Object.assign(L, JSON.parse(da.pop())); disegna(); aggiornaBarra(); salvaPresto(); };

  const punto = e => { const m = $('.g-ruota', svg).getScreenCTM().inverse(), p = new DOMPoint(e.clientX, e.clientY).matrixTransform(m); return [Math.round(p.x * 100) / 100, Math.round(p.y * 100) / 100]; };
  const dentro = q => { const [x, y, w, h] = BOX[L.campo]; return [Math.min(x + w - 0.3, Math.max(x + 0.3, q[0])), Math.min(y + h - 0.3, Math.max(y + 0.3, q[1]))]; };
  const cancellaSotto = e => {
    const el = document.elementFromPoint(e.clientX, e.clientY); if (!el || !svg.contains(el)) return false;
    const t = el.closest('[data-t]'), p = el.closest('[data-p]');
    if (t) { L.tratti.splice(+t.dataset.t, 1); disegna(); return true; }
    if (p) { L.pezzi.splice(+p.dataset.p, 1); disegna(); return true; }
    return false;
  };
  let azione = null;
  svg.addEventListener('pointerdown', e => {
    if (e.button > 0) return;
    e.preventDefault(); const q = punto(e);
    if (strumento === 'sposta') {
      const p = e.target.closest('[data-p]'), t = e.target.closest('.lav-testo');
      if (p) { prima(); azione = { tipo: 'pezzo', i: +p.dataset.p, el: p, off: [L.pezzi[+p.dataset.p].p[0] - q[0], L.pezzi[+p.dataset.p].p[1] - q[1]], mosso: false }; p.classList.add('presa'); }
      else if (t) { prima(); const g = L.tratti[+t.dataset.t]; azione = { tipo: 'testo', g, el: t, off: [g.p[0] - q[0], g.p[1] - q[1]], mosso: false }; }
    } else if (strumento === 'penna') {
      const g = { tipo: 'penna', c: colore, w: spessore, punti: [q] };
      azione = { tipo: 'penna', g, el: null };
      $('.g-temp', svg).innerHTML = `<path class="lav-tratto" d="${ptsD(g.punti)}" stroke="${esc(colore)}" stroke-width="${spessore}"/>`;
      azione.el = $('.g-temp path', svg);
    } else if (strumento === 'freccia') {
      azione = { tipo: 'freccia', g: { tipo: 'freccia', c: colore, w: spessore, tratteggio, da: q, a: q } };
    } else if (strumento === 'gomma') {
      prima(); azione = { tipo: 'gomma', tolti: cancellaSotto(e) };
    } else if (strumento === 'testo') {
      const t = e.target.closest('.lav-testo');
      chiediTesto(t ? L.tratti[+t.dataset.t].t : '').then(v => {
        if (v === null) return;
        cambia(() => { if (t) { if (v) L.tratti[+t.dataset.t].t = v; else L.tratti.splice(+t.dataset.t, 1); } else if (v) L.tratti.push({ tipo: 'testo', c: colore, p: q, t: v }); });
      });
      return;
    }
    if (azione) svg.setPointerCapture?.(e.pointerId);
  });
  svg.addEventListener('pointermove', e => {
    if (!azione) return;
    const q = punto(e);
    if (azione.tipo === 'pezzo') { const p = L.pezzi[azione.i]; p.p = dentro([q[0] + azione.off[0], q[1] + azione.off[1]]).map(v => Math.round(v * 100) / 100); azione.el.setAttribute('transform', `translate(${p.p[0]} ${p.p[1]})`); azione.mosso = true; }
    else if (azione.tipo === 'testo') { azione.g.p = dentro([q[0] + azione.off[0], q[1] + azione.off[1]]); azione.el.setAttribute('x', azione.g.p[0]); azione.el.setAttribute('y', azione.g.p[1]); azione.mosso = true; }
    else if (azione.tipo === 'penna') { const pts = azione.g.punti; if (dist(pts[pts.length - 1], q) > 0.12) { pts.push(q); azione.el.setAttribute('d', ptsD(pts)); } }
    else if (azione.tipo === 'freccia') { azione.g.a = q; $('.g-temp', svg).innerHTML = trattiMarkup([azione.g], vert); }
    else if (azione.tipo === 'gomma') { svg.releasePointerCapture?.(e.pointerId); if (cancellaSotto(e)) azione.tolti = true; }
  });
  const fine = () => {
    if (!azione) return;
    const a = azione; azione = null;
    if (a.tipo === 'pezzo' || a.tipo === 'testo') { a.el.classList?.remove('presa'); if (a.mosso) { futuro.length = 0; aggiornaBarra(); salvaPresto(); } else passato.pop(); }
    else if (a.tipo === 'penna') { cambia(() => L.tratti.push(a.g)); }
    else if (a.tipo === 'freccia') { if (dist(a.g.da, a.g.a) > 0.6) cambia(() => L.tratti.push(a.g)); else $('.g-temp', svg).innerHTML = ''; }
    else if (a.tipo === 'gomma') { if (a.tolti) { futuro.length = 0; aggiornaBarra(); salvaPresto(); } else passato.pop(); }
  };
  svg.addEventListener('pointerup', fine); svg.addEventListener('pointercancel', fine);

  const conta = tipo => L.pezzi.filter(p => p.tipo === tipo).length;
  const clic = async e => {
    const b = e.target.closest('button'); if (!b || !sez.contains(b)) return;
    if (b.dataset.strum) { strumento = b.dataset.strum; aggiornaBarra(); return; }
    if (b.dataset.colore) { colore = b.dataset.colore; if (strumento === 'sposta' || strumento === 'gomma') strumento = 'penna'; aggiornaBarra(); return; }
    if (b.dataset.agg) {
      const t = b.dataset.agg, [x, y, w, h] = BOX[L.campo], c = [x + w / 2, y + h / 2], sp = (L.pezzi.length % 6) * 0.9;
      const lbl = t === 'noi' ? String(conta('noi') + conta('por') + 1) : t === 'avv' ? String(conta('avv') + 1) : '';
      cambia(() => L.pezzi.push(pezzo(t, lbl, [r1(c[0] - 2.5 + sp), r1(c[1] - 2 + sp * 0.6)])));
      strumento = 'sposta'; aggiornaBarra(); return;
    }
    const a = b.dataset.a;
    if (a === 'annulla') ripristina(passato, futuro);
    else if (a === 'ripeti') ripristina(futuro, passato);
    else if (a === 'spessore') { spessore = spessore < 0.2 ? 0.22 : spessore < 0.3 ? 0.38 : 0.13; aggiornaBarra(); }
    else if (a === 'tratteggio') { tratteggio = !tratteggio; if (strumento !== 'freccia') strumento = 'freccia'; aggiornaBarra(); }
    else if (a === 'gesso') impostaGesso(!st.gesso);
    else if (a === 'campo') cambia(() => { L.campo = L.campo === 'intero' ? 'meta' : 'intero'; L.pezzi = L.pezzi.map(p => ({ ...p, p: dentro(p.p) })); });
    else if (a === 'pulisci') { if (L.tratti.length && confirm('Cancellare tutti i disegni di questa lavagna? Le pedine restano. Puoi sempre annullare.')) cambia(() => { L.tratti = []; }); }
    else if (a === 'posizioni') cambia(() => { L.pezzi = pezziIniziali(L.campo); });
    else if (a === 'nomi') { st.nomiOn = !st.nomiOn; try { localStorage.setItem(NOMI_KEY, st.nomiOn ? '1' : '0'); } catch { /* niente */ } disegna(); aggiornaBarra(); }
    else if (a === 'a-schema') {
      const { s: nuovo, persi } = lavagnaInSchema(L);
      if (persi && !confirm(`Nello schema passano pedine, palla, frecce e scritte. ${persi} non ${persi === 1 ? 'passa' : 'passano'} (disegni a mano, coni o pedine in più). Creare lo schema?`)) return;
      try { await salvaDati(d => ({ schemi: [...d.schemi, nuovo] })); toast('Schema creato dalla lavagna: ora puoi aggiungere le fasi'); location.hash = '#/m/' + encodeURIComponent(nuovo.id); }
      catch (err) { toast('Schema non creato: ' + err.message, 'errore'); }
    }
    else if (a === 'immagine') {
      const copia = svg.cloneNode(true); $('.g-temp', copia)?.remove();
      mostraImmagine(componiImmagine({ titolo: L.titolo, sotto: 'Lavagna tattica', larghezza: vert ? 1080 : 1600, quadri: [{ svg: copia.outerHTML, n: 0, nota: '' }] }), nomeFile(L.titolo));
    }
    else if (a === 'schermo') { sez.classList.toggle('piena'); document.body.classList.toggle('lav-piena', sez.classList.contains('piena')); $('[data-a=schermo] span', sez).textContent = sez.classList.contains('piena') ? 'Esci' : 'Schermo intero'; }
    else if (a === 'nuova') { await salvaOra(); const n = nuovaLavagna(lista.length + 1); lista.unshift(n); sospendi(n.id); scriviLavLocali(lista); sporca = true; await salvaOra(); location.hash = '#/lavagna/' + encodeURIComponent(n.id); }
    else if (a === 'rinomina') {
      const dl = finestra(`<form method="dialog"><h2>Nome della lavagna</h2><label class="campo-form">Nome<input name="t" maxlength="40" required value="${esc(L.titolo)}"></label><div class="finestra-azioni"><button type="button" class="btn ghost" data-chiudi>Annulla</button><button class="btn primario" value="ok">Salva</button></div></form>`);
      const inp = $('input', dl); inp.select();
      dl.addEventListener('close', () => { const v = inp.value.trim(); if (dl.returnValue === 'ok' && v) { L.titolo = v; riempiScelta(); salvaPresto(); } });
    } else if (a === 'elimina-lav') {
      if (!confirm(`Eliminare la lavagna «${L.titolo}»? Non si può annullare.`)) return;
      lista.splice(lista.indexOf(L), 1); if (!lista.length) lista.push(nuovaLavagna(1));
      sporca = true; await salvaOra(); location.hash = '#/lavagna/' + encodeURIComponent(lista[0].id);
    }
  };
  app.addEventListener('click', clic);
  sel.addEventListener('change', async () => { await salvaOra(); location.hash = '#/lavagna/' + encodeURIComponent(sel.value); });
  const tasti = e => {
    if (e.target.closest('input, textarea, select, dialog')) return;
    if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'z') { e.preventDefault(); e.shiftKey ? ripristina(futuro, passato) : ripristina(passato, futuro); }
    else if (e.key === 'Escape' && sez.classList.contains('piena')) $('[data-a=schermo]', sez).click();
  };
  document.addEventListener('keydown', tasti);
  const allaChiusura = () => { if (sporca) { scriviLavLocali(lista); salvaLavagne(true).catch(() => {}); } };
  addEventListener('pagehide', allaChiusura);
  const suGiro = () => { vert = mqVert.matches; disegna(); };
  mqVert.addEventListener('change', suGiro);
  pulisci = () => {
    attivo = false; if (sporca) salvaOra(); mqVert.removeEventListener('change', suGiro);
    app.removeEventListener('click', clic); document.removeEventListener('keydown', tasti); removeEventListener('pagehide', allaChiusura);
    document.body.classList.remove('lav-piena');
  };
  riempiScelta(); disegna(); aggiornaBarra();
  stato.textContent = st.editor ? '' : 'Si salva su questo telefono';
  if (appena) { sporca = true; sospendi(L.id); salvaOra(); }
}

// ───────────────────────── vista: avversari ─────────────────────────
// schede sugli avversari: note di scouting e schemi da usare contro di loro. Restano sul Mac (avversari.json), mai sul sito.
let avvMemo = null, avvSospeso = false;
const normAvversario = v => ({ ...v, id: String(v?.id || uid()), nome: String(v?.nome || 'Avversario'), partita: String(v?.partita || ''), note: v?.note && typeof v.note === 'object' ? v.note : {}, schemi: Array.isArray(v?.schemi) ? v.schemi : [] });
const contaSchemi = v => { const n = v.schemi.filter(i => st.schemi.some(s => s.id === i)).length; return `${n} ${n === 1 ? 'schema' : 'schemi'}`; };
const CAMPI_AVV = [
  ['gioco', 'Come giocano', 'Sistema, uscita palla, pressing, ritmo…'],
  ['forza', 'Punti di forza', 'Cosa fanno bene, da dove arrivano i loro gol…'],
  ['deboli', 'Punti deboli', 'Dove possiamo colpirli…'],
  ['chiave', 'Giocatori chiave', 'Numero, ruolo, piede, caratteristiche…'],
  ['inattive', 'Palle inattive', 'Come battono e come difendono angoli e punizioni…'],
  ['piano', 'Il nostro piano', 'Cosa vogliamo fare noi in questa partita…'],
];
const nuovoAvversario = () => ({ id: uid(), nome: 'Nuovo avversario', partita: '', aggiornato: new Date().toISOString(), note: {}, schemi: [] });
async function vistaAvversari(id) {
  document.title = `Avversari · ${SQ.nome}`;
  if (!st.editor || st.web) { location.hash = '#/'; return; }
  const g = giro;
  // si rilegge ogni volta (può averle cambiate il telefono o il Mac), salvo modifiche non ancora arrivate al server
  if (!avvMemo || !avvSospeso) {
    if (!avvMemo) app.innerHTML = '<p class="tenue" style="padding:24px">Carico le schede…</p>';
    try { const l = (await leggiPrivato('avversari')).map(normAvversario); if (g !== giro) return; avvMemo = l; }
    catch { if (g === giro) nonRaggiungibile('Schede avversari'); return; }
  }
  const lista = avvMemo;
  const V = lista.find(v => v.id === id) || null;
  let timer = null, sporca = false, attivo = true;
  const stato = () => $('.avv-stato', app);
  async function salvaOra() {
    clearTimeout(timer); if (!sporca) return; sporca = false;
    avvSospeso = true;
    try { await inFila(() => apiPost('api/avversari', { versione: 1, avversari: lista })); if (!sporca) avvSospeso = false; if (attivo && !sporca && stato()) { stato().textContent = 'Salvato'; stato().className = 'stato-salv avv-stato'; } }
    catch (err) { sporca = true; if (attivo && stato()) { stato().textContent = 'Non salvato: ' + err.message; stato().className = 'stato-salv avv-stato errore'; timer = setTimeout(salvaOra, 5000); } }
  }
  const salvaPresto = () => {
    sporca = true; if (V) V.aggiornato = new Date().toISOString();
    if (stato()) { stato().textContent = 'Salvataggio…'; stato().className = 'stato-salv avv-stato sporco'; }
    clearTimeout(timer); timer = setTimeout(salvaOra, 900);
  };
  const ordinati = [...lista].sort((a, b) => (a.partita || '9999').localeCompare(b.partita || '9999') || a.nome.localeCompare(b.nome));
  const fmtData = d => d ? new Date(d + 'T12:00').toLocaleDateString('it-IT', { weekday: 'short', day: 'numeric', month: 'short' }) : '';
  app.innerHTML = `<section class="avversari${V ? ' con-scheda' : ''}">
    <aside class="avv-elenco">
      <a class="btn ghost piccolo" href="#/">${ICO.indietroLista}Schemi</a>
      <h1>Avversari</h1>
      <button class="btn primario" data-a="nuovo-avv">+ Nuovo avversario</button>
      ${ordinati.length ? `<nav class="avv-voci">${ordinati.map(v => `<a class="avv-voce${V && v.id === V.id ? ' att' : ''}" href="#/avversari/${encodeURIComponent(v.id)}"><strong>${esc(v.nome)}</strong><span class="tenue">${v.partita ? fmtData(v.partita) + ' · ' : ''}${contaSchemi(v)}</span></a>`).join('')}</nav>`
        : '<p class="tenue">Nessuna scheda ancora. Crea la prima per la prossima partita.</p>'}
      <p class="tenue piccolo">Le schede restano sul Mac: non vanno mai sul sito della squadra.</p>
    </aside>
    ${V ? `<div class="avv-scheda">
      <div class="avv-testa"><a class="btn ghost piccolo solo-stretto" href="#/avversari">${ICO.indietroLista}Elenco</a><span class="stato-salv avv-stato" aria-live="polite"></span><button class="btn ghost piccolo pericolo" data-a="elimina-avv">Elimina</button></div>
      <label class="campo-form">Squadra<input name="nome" value="${esc(V.nome)}" maxlength="60"></label>
      <label class="campo-form">Partita<input name="partita" type="date" value="${esc(V.partita)}"></label>
      ${CAMPI_AVV.map(([k, n, ph]) => `<label class="campo-form">${n}<textarea name="${k}" rows="3" placeholder="${esc(ph)}">${esc(V.note[k] || '')}</textarea></label>`).join('')}
      <div class="campo-form avv-schemi">Schemi da usare contro di loro
        ${st.schemi.length ? `<div class="avv-scelte">${st.schemi.map(s => `<label class="avv-scelta${V.schemi.includes(s.id) ? ' on' : ''}"><input type="checkbox" value="${esc(s.id)}"${V.schemi.includes(s.id) ? ' checked' : ''}>${anteprimaSVG(s)}<span>${esc(s.titolo)}</span></label>`).join('')}</div>` : '<p class="tenue">Ancora nessuno schema.</p>'}
      </div>
      ${V.schemi.length ? `<div class="avv-apri"><span class="tenue">Apri:</span> ${V.schemi.map(i => st.schemi.find(s => s.id === i)).filter(Boolean).map(s => `<a href="#/s/${encodeURIComponent(s.id)}">${esc(s.titolo)}</a>`).join(' · ')}</div>` : ''}
    </div>` : `<div class="avv-scheda avv-vuota solo-largo"><p class="tenue">Scegli un avversario dall'elenco o creane uno nuovo.</p></div>`}
  </section>`;
  const clic = e => {
    const b = e.target.closest('[data-a]'); if (!b) return;
    if (b.dataset.a === 'nuovo-avv') { const v = nuovoAvversario(); lista.push(v); sporca = true; salvaOra(); location.hash = '#/avversari/' + encodeURIComponent(v.id); }
    else if (b.dataset.a === 'elimina-avv' && V) {
      if (!confirm(`Eliminare la scheda «${V.nome}»? La trovi comunque nella Cronologia.`)) return;
      lista.splice(lista.indexOf(V), 1); sporca = true; salvaOra().then(() => { location.hash = '#/avversari'; });
    }
  };
  const input = e => {
    if (!V) return;
    const t = e.target;
    if (t.name === 'nome') V.nome = t.value.trim() || 'Avversario';
    else if (t.name === 'partita') V.partita = t.value;
    else if (CAMPI_AVV.some(([k]) => k === t.name)) V.note[t.name] = t.value;
    else if (t.type === 'checkbox') { V.schemi = $$('.avv-scelte input:checked', app).map(x => x.value); t.closest('.avv-scelta').classList.toggle('on', t.checked); }
    else return;
    // l'elenco a sinistra segue subito nome, data e schemi
    const voce = $('.avv-voce.att', app);
    if (voce) voce.innerHTML = `<strong>${esc(V.nome)}</strong><span class="tenue">${V.partita ? fmtData(V.partita) + ' · ' : ''}${contaSchemi(V)}</span>`;
    salvaPresto();
  };
  app.addEventListener('click', clic); app.addEventListener('input', input); app.addEventListener('change', input);
  const allaChiusura = () => { if (sporca) apiPost('api/avversari', { versione: 1, avversari: lista }, true).catch(() => {}); };
  addEventListener('pagehide', allaChiusura);
  pulisci = () => { attivo = false; if (sporca) salvaOra(); app.removeEventListener('click', clic); app.removeEventListener('input', input); app.removeEventListener('change', input); removeEventListener('pagehide', allaChiusura); };
}

// ───────────────────────── vista: partite (distinta) ─────────────────────────
function distintaMarkup(p) {
  const schemi = p.schemi.map(i => st.schemi.find(s => s.id === i)).filter(Boolean);
  return `<div class="distinta">
    <header class="dist-testa"><small>${esc(SQ.nome)}</small><h2>vs ${esc(p.avversario)}</h2><p>${esc(rigaPartita(p)) || 'Data da decidere'}</p></header>
    ${p.convocati.length ? `<section><h3>Convocati <span>${p.convocati.length}</span></h3><ol class="dist-convocati">${p.convocati.map(n => `<li>${esc(n)}</li>`).join('')}</ol></section>` : ''}
    ${p.quintetti.some(q => Object.keys(q.ruoli).length) ? `<section><h3>Quintetti</h3><div class="dist-quintetti">${p.quintetti.filter(q => Object.keys(q.ruoli).length).map(q => `<div class="dist-q"><strong>${esc(q.nome)} <small>${MODULI[q.modulo].nome}</small></strong><ul>${ruoliDi(q.modulo).filter(([r]) => q.ruoli[r]).map(([r, nome]) => `<li><span class="sigla${r === 'P' ? ' por' : ''}" title="${esc(nome)}">${r}</span>${esc(q.ruoli[r])}</li>`).join('')}</ul></div>`).join('')}</div></section>` : ''}
    ${schemi.length ? `<section><h3>Schemi da usare <span>${schemi.length}</span></h3><div class="dist-schemi">${schemi.map(s => `<a href="#/s/${encodeURIComponent(s.id)}">${anteprimaSVG(s)}<span>${esc(s.titolo)}</span></a>`).join('')}</div></section>` : ''}
    ${p.note ? `<section><h3>Note</h3><p class="dist-note">${esc(p.note).replace(/\n/g, '<br>')}</p></section>` : ''}
  </div>`;
}
async function immagineDistinta(p) {
  await document.fonts?.ready;
  const L = 1600, M = 56, testa = 150, schemi = p.schemi.map(i => st.schemi.find(s => s.id === i)).filter(Boolean);
  const lq = Math.floor((L - 2 * M - 2 * 24) / 3);
  const miniature = await Promise.all(schemi.map(s => svgImmagine(campoStatico(s, 0, { cls: 'campo' }), lq * 2)));
  const c = document.createElement('canvas'), ctx = c.getContext('2d');
  const qs = p.quintetti.filter(q => Object.keys(q.ruoli).length);
  ctx.font = '500 28px Barlow, sans-serif';
  const note = p.note ? righe(ctx, p.note, L - 2 * M) : [];
  const colConv = 3, rConv = Math.ceil(p.convocati.length / colConv);
  const hConv = p.convocati.length ? 70 + rConv * 44 + 30 : 0;
  const hQ = qs.length ? 70 + Math.ceil(qs.length / 2) * (5 * 42 + 60) + 10 : 0;
  const altMini = miniature.map(im => Math.round(lq * im.height / im.width) + 44);
  const righeMini = []; for (let i = 0; i < altMini.length; i += 3) righeMini.push(Math.max(...altMini.slice(i, i + 3)));
  const hS = schemi.length ? 70 + righeMini.reduce((a, b) => a + b + 20, 0) + 10 : 0;
  const hN = note.length ? 70 + note.length * 38 + 20 : 0;
  c.width = L; c.height = testa + 30 + hConv + hQ + hS + hN + 60;
  ctx.fillStyle = '#eef1f7'; ctx.fillRect(0, 0, L, c.height);
  ctx.fillStyle = '#0b1d5c'; ctx.fillRect(0, 0, L, testa - 30);
  ctx.fillStyle = '#ffd21f'; ctx.fillRect(0, testa - 34, L, 3);
  for (let x = 0; x < L; x += 56) { ctx.fillStyle = '#12398f'; ctx.fillRect(x, testa - 31, 28, 5); ctx.fillStyle = '#d62718'; ctx.fillRect(x + 28, testa - 31, 28, 5); }
  try { const im = new Image(); im.src = 'stemma.png'; await im.decode(); ctx.drawImage(im, L - M - 100, 10, 100, 100); } catch { /* senza stemma */ }
  ctx.fillStyle = '#fff'; ctx.font = '700 58px "Barlow Condensed", sans-serif'; ctx.fillText(('vs ' + p.avversario).toUpperCase(), M, 70, L - 2 * M - 120);
  ctx.fillStyle = '#ffd21f'; ctx.font = '500 27px Barlow, sans-serif'; ctx.fillText(rigaPartita(p) || 'Data da decidere', M, 104, L - 2 * M - 120);
  let y = testa + 30;
  const titolo = (t, n) => { ctx.fillStyle = '#0b1d5c'; ctx.font = '700 38px "Barlow Condensed", sans-serif'; ctx.fillText(t.toUpperCase(), M, y + 38); if (n) { const w = ctx.measureText(t.toUpperCase()).width; ctx.fillStyle = '#4a5778'; ctx.font = '500 26px Barlow, sans-serif'; ctx.fillText(String(n), M + w + 14, y + 37); } ctx.fillStyle = '#ffd21f'; ctx.fillRect(M, y + 50, 60, 4); y += 70; };
  if (p.convocati.length) {
    titolo('Convocati', p.convocati.length);
    const lc = (L - 2 * M) / colConv;
    p.convocati.forEach((n, i) => { const x = M + Math.floor(i / rConv) * lc, yy = y + (i % rConv) * 44 + 30;
      ctx.fillStyle = '#12398f'; ctx.font = '700 28px "Barlow Condensed", sans-serif'; ctx.fillText(String(i + 1).padStart(2, '0'), x, yy);
      ctx.fillStyle = '#0b1638'; ctx.font = '600 29px Barlow, sans-serif'; ctx.fillText(n, x + 46, yy, lc - 60); });
    y += rConv * 44 + 30;
  }
  if (qs.length) {
    titolo('Quintetti');
    const lw = (L - 2 * M - 30) / 2;
    qs.forEach((q, i) => {
      const x = M + (i % 2) * (lw + 30), y0 = y + Math.floor(i / 2) * (5 * 42 + 60);
      ctx.fillStyle = '#ffffff'; riquadro(ctx, x, y0, lw, 5 * 42 + 44, 12);
      ctx.fillStyle = '#0b1d5c'; ctx.font = '700 28px "Barlow Condensed", sans-serif'; ctx.fillText(`${q.nome.toUpperCase()} · ${MODULI[q.modulo].nome}`, x + 18, y0 + 34);
      ruoliDi(q.modulo).forEach(([r], k) => { const yy = y0 + 70 + k * 42;
        ctx.fillStyle = r === 'P' ? '#2ea3f2' : '#0b1d5c'; ctx.beginPath(); ctx.arc(x + 36, yy - 9, 16, 0, 7); ctx.fill();
        ctx.fillStyle = '#fff'; ctx.font = '700 17px "Barlow Condensed", sans-serif'; ctx.textAlign = 'center'; ctx.fillText(r, x + 36, yy - 3); ctx.textAlign = 'left';
        ctx.fillStyle = q.ruoli[r] ? '#0b1638' : '#9aa5c0'; ctx.font = '600 27px Barlow, sans-serif'; ctx.fillText(q.ruoli[r] || '—', x + 66, yy, lw - 90); });
    });
    y += Math.ceil(qs.length / 2) * (5 * 42 + 60) + 10;
  }
  if (schemi.length) {
    titolo('Schemi da usare', schemi.length);
    let yr = y;
    miniature.forEach((im, i) => {
      if (i % 3 === 0 && i > 0) yr += righeMini[i / 3 - 1] + 20;
      const x = M + (i % 3) * (lq + 24), h = Math.round(lq * im.height / im.width);
      ctx.drawImage(im, x, yr, lq, h);
      ctx.fillStyle = '#0b1638'; ctx.font = '700 28px "Barlow Condensed", sans-serif'; ctx.fillText(schemi[i].titolo.toUpperCase(), x, yr + h + 34, lq);
    });
    y += righeMini.reduce((a, b) => a + b + 20, 0) + 10;
  }
  if (note.length) {
    titolo('Note');
    ctx.fillStyle = '#0b1638'; ctx.font = '500 28px Barlow, sans-serif';
    note.forEach((r, k) => ctx.fillText(r, M, y + 20 + k * 38));
  }
  ctx.fillStyle = '#4a5778'; ctx.font = '500 20px Barlow, sans-serif'; ctx.fillText(SQ.nome, M, c.height - 22);
  return new Promise(ok => c.toBlob(ok, 'image/png'));
}
function nuovaPartita() {
  const m = st.rosa.modulo, q = st.rosa.quintetti[m];
  return normPartita({ id: uid(), avversario: '', data: '', quintetti: [{ nome: 'Quintetto 1', modulo: m, ruoli: { ...q } }, { nome: 'Quintetto 2', modulo: m, ruoli: {} }], aggiornato: new Date().toISOString() });
}
function vistaPartite(id, corrente = null, daSalvare = false) {
  document.title = `Partite · ${SQ.nome}`;
  const lista = st.partite, P = corrente || clone(lista.find(p => p.id === id) || null);
  if (id && !P) { location.replace('#/partite'); return; }
  const oggi = oggiISO();
  const ordinate = [...lista].sort((a, b) => { const fa = !a.data || a.data >= oggi, fb = !b.data || b.data >= oggi; return fa !== fb ? (fa ? -1 : 1) : fa ? (a.data || '9').localeCompare(b.data || '9') : b.data.localeCompare(a.data); });
  const fmt = d => d ? new Date(d + 'T12:00').toLocaleDateString('it-IT', { weekday: 'short', day: 'numeric', month: 'short' }) : 'Data da decidere';
  const ed = st.editor;
  let timer = null, sporca = false, attivo = true;
  const stato = () => $('.avv-stato', app);
  async function salvaOra() {
    clearTimeout(timer); if (!sporca) return; sporca = false;
    try { await salvaDati(d => ({ partite: conPartita(d.partite, clone(P)) })); if (attivo && !sporca && stato()) { stato().textContent = st.web ? 'Salvato sul telefono' : 'Salvato'; stato().className = 'stato-salv avv-stato'; } }
    catch (err) { sporca = true; if (attivo && stato()) { stato().textContent = 'Non salvato: ' + err.message; stato().className = 'stato-salv avv-stato errore'; timer = setTimeout(salvaOra, 5000); } else if (!attivo) toast('Distinta non salvata: ' + err.message, 'errore'); }
  }
  // solo questa distinta (o quella nuova/eliminata): le altre restano come sono adesso
  const conPartita = (l, p) => l.some(x => x.id === p.id) ? l.map(x => x.id === p.id ? p : x) : [p, ...l];
  const salvaPresto = () => {
    sporca = true; st.dirty = true; if (P) P.aggiornato = new Date().toISOString();
    if (stato()) { stato().textContent = 'Salvataggio…'; stato().className = 'stato-salv avv-stato sporco'; }
    clearTimeout(timer); timer = setTimeout(salvaOra, 900);
  };
  // ridisegna la pagina togliendo prima gli ascoltatori di questa (altrimenti ogni clic conterebbe due volte)
  const ridisegna = () => { if (!attivo) return; const s = sporca; sporca = false; clearTimeout(timer); pulisci?.(); pulisci = null; vistaPartite(P.id, P, s); };
  const rosa = st.rosa.giocatori, conv = P ? [...new Set([...rosa, ...P.convocati])] : [];
  app.innerHTML = `<section class="avversari partite${P ? ' con-scheda' : ''}">
    <aside class="avv-elenco">
      <a class="btn ghost piccolo" href="#/">${ICO.indietroLista}Schemi</a>
      <h1>Partite</h1>
      ${ed ? '<button class="btn primario" data-a="nuova-partita">+ Nuova distinta</button>' : ''}
      ${ordinate.length ? `<nav class="avv-voci">${ordinate.map(p => `<a class="avv-voce${P && p.id === P.id ? ' att' : ''}${p.data && p.data < oggi ? ' passata' : ''}" href="#/partite/${encodeURIComponent(p.id)}"><strong>vs ${esc(p.avversario)}</strong><span class="tenue">${fmt(p.data)}${p.ora ? ' · ' + p.ora : ''} · ${p.convocati.length} convocati</span></a>`).join('')}</nav>`
        : `<p class="tenue">${ed ? 'Nessuna distinta ancora. Creane una per la prossima partita.' : 'Nessuna partita pubblicata.'}</p>`}
      ${ed ? '<p class="tenue piccolo">Dopo «Pubblica sul sito» la distinta (convocati compresi) è visibile a chi ha il link, come la rosa.</p>' : ''}
    </aside>
    ${P ? `<div class="avv-scheda dist-pagina">
      <div class="avv-testa"><a class="btn ghost piccolo solo-stretto" href="#/partite">${ICO.indietroLista}Elenco</a>${ed ? '<span class="stato-salv avv-stato" aria-live="polite"></span>' : '<span class="spazio"></span>'}
        <button class="btn ghost piccolo solo-largo" data-a="stampa-partita">Stampa</button><button class="btn piccolo" data-a="immagine-partita">Immagine</button>${ed ? '<button class="btn ghost piccolo pericolo" data-a="elimina-partita">Elimina</button>' : ''}</div>
      ${ed && SQ.studiati && P.convocati.length ? '<section class="pres-riepilogo"><h2>Risposte</h2><p class="tenue">Carico…</p></section>' : ''}
      ${ed ? `<div class="dist-form">
        <label class="campo-form dist-avv">Avversario<input name="avversario" value="${esc(P.avversario)}" maxlength="60" list="dl-avversari"></label>
        <datalist id="dl-avversari">${(avvMemo || []).map(v => `<option value="${esc(v.nome)}">`).join('')}</datalist>
        <div class="dist-riga">
          <label class="campo-form">Data<input name="data" type="date" value="${esc(P.data)}"></label>
          <label class="campo-form">Ora<input name="ora" type="time" value="${esc(P.ora)}"></label>
          <label class="campo-form">Ritrovo<input name="ritrovo" type="time" value="${esc(P.ritrovo)}"></label>
        </div>
        <label class="campo-form">Luogo<input name="luogo" value="${esc(P.luogo)}" maxlength="80" placeholder="es. Palazzetto di Scordia"></label>
        <div class="campo-form">Convocati <span class="tenue conta-conv">${P.convocati.length}</span>
          ${conv.length ? `<div class="dist-conv">${conv.map(n => `<label class="${P.convocati.includes(n) ? 'on' : ''}"><input type="checkbox" name="conv" value="${esc(n)}"${P.convocati.includes(n) ? ' checked' : ''}>${esc(n)}</label>`).join('')}</div>` : ''}
          <div class="dist-agg"><input name="nuovo-conv" maxlength="30" placeholder="Aggiungi un nome che non è nella Rosa"><button class="btn piccolo" data-a="agg-conv">Aggiungi</button></div>
          ${!rosa.length ? '<small class="tenue nota-campo">Scrivi i giocatori nella <a href="#/rosa">Rosa</a> per sceglierli con un tocco.</small>' : ''}
        </div>
        <div class="campo-form">Quintetti
          <div class="dist-quintetti-ed">${P.quintetti.map((q, k) => `<fieldset data-q="${k}"><legend><input name="q-nome" value="${esc(q.nome)}" maxlength="30" aria-label="Nome del quintetto"><select name="q-modulo" aria-label="Modulo del quintetto">${ID_MODULI.map(m => `<option value="${m}"${m === q.modulo ? ' selected' : ''}>${MODULI[m].nome}</option>`).join('')}</select></legend>
            ${ruoliDi(q.modulo).map(([r, nome]) => `<label><span class="sigla${r === 'P' ? ' por' : ''}" title="${esc(nome)}">${r}</span><input name="q-${r}" list="dl-conv" maxlength="30" value="${esc(q.ruoli[r] || '')}" placeholder="${esc(nome)}"></label>`).join('')}</fieldset>`).join('')}</div>
          <datalist id="dl-conv">${(P.convocati.length ? P.convocati : rosa).map(n => `<option value="${esc(n)}">`).join('')}</datalist>
          ${P.quintetti.length < 4 ? '<button class="btn piccolo ghost dist-piu" data-a="agg-quintetto">+ Quintetto</button>' : ''}
        </div>
        <div class="campo-form avv-schemi">Schemi da usare
          ${st.schemi.length ? `<div class="avv-scelte">${st.schemi.map(s => `<label class="avv-scelta${P.schemi.includes(s.id) ? ' on' : ''}"><input type="checkbox" name="schema" value="${esc(s.id)}"${P.schemi.includes(s.id) ? ' checked' : ''}>${anteprimaSVG(s)}<span>${esc(s.titolo)}</span></label>`).join('')}</div>` : '<p class="tenue">Ancora nessuno schema.</p>'}
        </div>
        <label class="campo-form">Note<textarea name="note" rows="3" maxlength="1500" placeholder="Divisa, trasferta, cose da ricordare…">${esc(P.note)}</textarea></label>
      </div>` : `<div class="presenza" hidden></div>${distintaMarkup(P)}`}
    </div>` : `<div class="avv-scheda avv-vuota solo-largo"><p class="tenue">${ordinate.length ? 'Scegli una partita dall\'elenco.' : ''}</p></div>`}
  </section>`;
  const clic = e => {
    const b = e.target.closest('[data-a]'); if (!b) return;
    const a = b.dataset.a;
    if (a === 'nuova-partita') { const p = nuovaPartita(); b.disabled = true; salvaDati(d => ({ partite: conPartita(d.partite, p) })).then(() => { location.hash = '#/partite/' + encodeURIComponent(p.id); }, err => { b.disabled = false; toast('Distinta non creata: ' + err.message, 'errore'); }); }
    else if (a === 'elimina-partita' && P) {
      if (!confirm(`Eliminare la distinta contro «${P.avversario}»?`)) return;
      clearTimeout(timer); sporca = false; b.disabled = true;
      salvaDati(d => ({ partite: d.partite.filter(x => x.id !== P.id) })).then(() => { sporca = false; location.hash = '#/partite'; }, err => { b.disabled = false; toast('Eliminazione non riuscita: ' + err.message, 'errore'); });
    } else if (a === 'agg-conv' && P) {
      e.preventDefault(); const inp = $('[name=nuovo-conv]', app), n = inp.value.trim().slice(0, 30); if (!n) return;
      const inRosa = rosa.find(x => stessoNome(x, n)) || n; if (!P.convocati.some(x => stessoNome(x, n))) P.convocati.push(inRosa); salvaPresto(); salvaOra().then(ridisegna);
    } else if (a === 'agg-quintetto' && P) { P.quintetti.push({ nome: `Quintetto ${P.quintetti.length + 1}`, modulo: st.rosa.modulo, ruoli: {} }); salvaPresto(); salvaOra().then(ridisegna); }
    else if (a === 'ricarica-presenze' && P) { $('.pres-riepilogo', app).innerHTML = '<h2>Risposte</h2><p class="tenue">Carico…</p>'; caricaPresenze(P, $('.pres-riepilogo', app)); }
    else if (a === 'immagine-partita' && P) mostraImmagine(immagineDistinta(P), nomeFile('distinta ' + P.avversario + ' ' + (P.data || '')));
    else if (a === 'stampa-partita' && P) {
      const el = document.createElement('div'); el.className = 'stampa stampa-distinta'; el.innerHTML = distintaMarkup(P);
      document.body.append(el);
      const fine = () => { el.remove(); removeEventListener('afterprint', fine); };
      addEventListener('afterprint', fine); print();
    }
  };
  const input = e => {
    if (!P || !ed) return;
    const t = e.target, q = t.closest('[data-q]');
    if (['avversario', 'luogo', 'note'].includes(t.name)) P[t.name] = t.name === 'note' ? t.value : t.value.trim() || (t.name === 'avversario' ? 'Avversario' : '');
    else if (['data', 'ora', 'ritrovo'].includes(t.name)) P[t.name] = t.value;
    else if (t.name === 'conv') { P.convocati = $$('[name=conv]:checked', app).map(x => x.value); t.closest('label').classList.toggle('on', t.checked); if (!t.checked) $('.pres-segno', t.closest('label'))?.remove(); $('.conta-conv', app).textContent = P.convocati.length; $('#dl-conv', app).innerHTML = P.convocati.map(n => `<option value="${esc(n)}">`).join(''); }
    else if (t.name === 'schema') { P.schemi = $$('[name=schema]:checked', app).map(x => x.value); t.closest('.avv-scelta').classList.toggle('on', t.checked); }
    else if (q && t.name === 'q-nome') P.quintetti[+q.dataset.q].nome = t.value.trim() || `Quintetto ${+q.dataset.q + 1}`;
    else if (q && t.name === 'q-modulo') {
      if (e.type !== 'change') return;
      const Q = P.quintetti[+q.dataset.q], da = Q.modulo, m = t.value;
      const mappa = mappaRuoli(MODULI[da].ruoli.filter(x => x !== 'P').map(x => [x, pos0(da, 'meta', x)]), m, 'meta');
      Q.ruoli = Object.fromEntries(Object.entries(Q.ruoli).filter(([k]) => mappa[k]).map(([k, v]) => [mappa[k], v])); Q.modulo = m;
      salvaPresto(); salvaOra().then(ridisegna); return;
    }
    else if (q && t.name.startsWith('q-')) { const r = t.name.slice(2), v = t.value.trim(); if (v) P.quintetti[+q.dataset.q].ruoli[r] = v; else delete P.quintetti[+q.dataset.q].ruoli[r]; }
    else return;
    const voce = $('.avv-voce.att', app);
    if (voce) voce.innerHTML = `<strong>vs ${esc(P.avversario)}</strong><span class="tenue">${fmt(P.data)}${P.ora ? ' · ' + P.ora : ''} · ${P.convocati.length} convocati</span>`;
    salvaPresto();
  };
  const invio = e => { if (e.key === 'Enter' && e.target.name === 'nuovo-conv') { e.preventDefault(); $('[data-a=agg-conv]', app).click(); } };
  app.addEventListener('click', clic); app.addEventListener('input', input); app.addEventListener('change', input); app.addEventListener('keydown', invio);
  if (P) { montaPresenza($('.presenza', app), P); if (ed && SQ.studiati && P.convocati.length) caricaPresenze(P, $('.pres-riepilogo', app)); }
  const allaChiusura = () => { if (sporca) salvaDati(d => ({ partite: conPartita(d.partite, clone(P)) }), true).catch(() => {}); };
  addEventListener('pagehide', allaChiusura);
  if (daSalvare) salvaPresto();
  pulisci = () => { attivo = false; if (sporca) salvaOra(); app.removeEventListener('click', clic); app.removeEventListener('input', input); app.removeEventListener('change', input); app.removeEventListener('keydown', invio); removeEventListener('pagehide', allaChiusura); };
}

// ───────────────────────── vista: cronologia ─────────────────────────
// le copie automatiche (al massimo una ogni 5 minuti) di schemi e lavagne, con anteprima e ripristino
async function vistaCronologia() {
  document.title = `Cronologia · ${SQ.nome}`;
  if (!st.editor || st.web) { location.hash = '#/'; return; }
  app.innerHTML = '<p class="tenue" style="padding:24px">Carico le copie…</p>';
  const g = giro; let copie = [];
  try { copie = (await (await fetch('api/backup', { cache: 'no-store' })).json()).copie || []; } catch { /* nessuna */ }
  if (g !== giro) return;
  let tipo = 'schemi';
  const fmt = q => new Date(q).toLocaleString('it-IT', { weekday: 'short', day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });
  const disegna = () => {
    const vis = copie.filter(c => c.tipo === tipo);
    app.innerHTML = `<section class="cronologia">
      <a class="btn ghost piccolo" href="#/">${ICO.indietroLista}Schemi</a>
      <h1>Cronologia</h1>
      <p class="tenue">Ogni modifica viene copiata da sola, al massimo una volta ogni 5 minuti. Se qualcosa è andato storto, apri una copia e ripristinala: la versione attuale non si perde, finisce anche lei nella cronologia.</p>
      <div class="filtri"><button class="chip${tipo === 'schemi' ? ' on' : ''}" data-tipo="schemi">Schemi <span>${copie.filter(c => c.tipo === 'schemi').length}</span></button><button class="chip${tipo === 'lavagne' ? ' on' : ''}" data-tipo="lavagne">Lavagne <span>${copie.filter(c => c.tipo === 'lavagne').length}</span></button><button class="chip${tipo === 'avversari' ? ' on' : ''}" data-tipo="avversari">Avversari <span>${copie.filter(c => c.tipo === 'avversari').length}</span></button></div>
      ${vis.length ? `<ol class="copie">${vis.map(c => `<li class="copia" data-nome="${esc(c.nome)}">
        <div class="copia-testa"><div><strong>${esc(fmt(c.quando))}</strong><span class="tenue">${c.n} ${tipo === 'schemi' ? (c.n === 1 ? 'schema' : 'schemi') : tipo === 'lavagne' ? (c.n === 1 ? 'lavagna' : 'lavagne') : (c.n === 1 ? 'avversario' : 'avversari')}${c.titoli.length ? ': ' + esc(c.titoli.slice(0, 6).join(', ')) + (c.titoli.length > 6 ? '…' : '') : ''}</span></div>
        <div class="copia-azioni"><button class="btn piccolo" data-a="guarda">Anteprima</button><button class="btn piccolo" data-a="ripristina">Ripristina</button></div></div>
        <div class="copia-anteprima" hidden></div></li>`).join('')}</ol>`
        : `<div class="vuoto-piccolo"><p class="tenue">Ancora nessuna copia: arriveranno con le prossime modifiche.</p></div>`}
    </section>`;
  };
  disegna();
  const clic = async e => {
    const t = e.target.closest('[data-tipo]'); if (t) { tipo = t.dataset.tipo; disegna(); return; }
    const b = e.target.closest('[data-a]'), li = e.target.closest('.copia'); if (!b || !li) return;
    const nome = li.dataset.nome, c = copie.find(x => x.nome === nome);
    if (b.dataset.a === 'guarda') {
      const box = $('.copia-anteprima', li);
      if (!box.hidden) { box.hidden = true; b.textContent = 'Anteprima'; return; }
      let d;
      try { const r = await fetch('api/backup/' + encodeURIComponent(nome), { cache: 'no-store' }); if (!r.ok) throw new Error(); d = await r.json(); }
      catch { toast('Copia non raggiungibile: riprova', 'errore'); return; }
      box.innerHTML = c.tipo === 'schemi'
        ? `<div class="griglia mini-griglia">${(d.schemi || []).map(normalizza).map(s => `<div class="scheda">${anteprimaSVG(s)}<div class="scheda-testo"><strong>${esc(s.titolo)}</strong><span>${s.fasi.length} ${s.fasi.length === 1 ? 'fase' : 'fasi'}</span></div></div>`).join('') || '<p class="tenue">Nessuno schema in questa copia.</p>'}</div>`
        : c.tipo === 'lavagne' ? `<ul class="elenco-semplice">${(d.lavagne || []).map(l => `<li>${esc(l.titolo)} · ${(l.tratti || []).length} disegni, ${(l.pezzi || []).length} pezzi</li>`).join('') || '<li class="tenue">Nessuna lavagna.</li>'}</ul>`
        : `<ul class="elenco-semplice">${(d.avversari || []).map(v => `<li>${esc(v.nome)}${v.partita ? ' · ' + esc(v.partita) : ''}</li>`).join('') || '<li class="tenue">Nessun avversario.</li>'}</ul>`;
      box.hidden = false; b.textContent = 'Chiudi';
    } else if (b.dataset.a === 'ripristina') {
      if (!confirm(`Ripristinare ${c.tipo === 'schemi' ? 'gli schemi, la rosa e le distinte' : c.tipo === 'lavagne' ? 'le lavagne' : 'le schede avversari'} com'erano ${fmt(c.quando)}? La versione attuale resta nella cronologia.`)) return;
      b.disabled = true;
      try {
        const r = await inFila(() => apiPost('api/ripristina', { nome }));
        if (c.tipo === 'schemi') { applicaDati(r.dati); if (r.versione) st.versione = r.versione; }
        else if (c.tipo === 'lavagne') { lavMemo = null; scriviLavLocali(r.dati.lavagne || []); scriviSospese([]); }
        else { avvMemo = null; avvSospeso = false; }
        toast(c.tipo === 'schemi' ? 'Ripristinato. Ricorda di pubblicare se vuoi mandarlo ai giocatori' : 'Ripristinato');
        location.hash = c.tipo === 'schemi' ? '#/' : c.tipo === 'lavagne' ? '#/lavagna' : '#/avversari';
      } catch (err) { toast('Ripristino non riuscito: ' + err.message, 'errore'); b.disabled = false; }
    }
  };
  app.addEventListener('click', clic);
  pulisci = () => app.removeEventListener('click', clic);
}

let paginaPrec = '', giro = 0;
async function route() {
  const g = ++giro;
  pulisci?.(); pulisci = null; hashPrec = location.hash; // uscendo, l'editor e la rosa salvano da soli
  // la pagina nuova deve mostrare anche l'ultima modifica: si aspetta che sia salvata
  if (inAttesa) { await salvataggiFiniti(); if (g !== giro) return; }
  st.dirty = false;
  document.title = `Schemi · ${SQ.nome}`;
  const [v, id, extra] = location.hash.replace(/^#\/?/, '').split('/');
  let dec = null; try { dec = id ? decodeURIComponent(id) : null; } catch { dec = id; } // indirizzo copiato male
  scrollTo(0, 0);
  // entrata breve della pagina, solo quando si cambia pagina (non cambiando fase)
  const pagina = `${v}/${dec}`, nuovaPagina = pagina !== paginaPrec; paginaPrec = pagina;
  if (nuovaPagina && !riduciMoto()) requestAnimationFrame(() => app.animate([{ opacity: 0, transform: 'translateY(8px)' }, { opacity: 1, transform: 'none' }], { duration: 220, easing: 'cubic-bezier(.2, .8, .2, 1)' }));
  if (v === 's' && dec) vistaSchema(dec, parseInt(extra, 10) || 1);
  else if (v === 'm' && dec) vistaEditor(dec);
  else if (v === 'nuovo') vistaEditor(null);
  else if (v === 'copia' && dec) vistaEditor(dec, true);
  else if (v === 'rosa') vistaRosa();
  else if (v === 'lavagna') vistaLavagna(dec);
  else if (v === 'cronologia') vistaCronologia();
  else if (v === 'avversari') vistaAvversari(dec);
  else if (v === 'partite') vistaPartite(dec);
  else vistaLista();
}

// telefono sul Wi-Fi di casa: la prima volta si sblocca con il codice allenatore che mostra il Mac
async function chiediCodice(errore = '') {
  app.innerHTML = `<section class="accesso">
    <h1>Modalità allenatore</h1>
    <p class="tenue">Inserisci il codice che trovi sul Mac: elenco degli schemi, pulsante <b>Telefono</b>. Serve solo la prima volta.</p>
    <form class="accesso-form">
      <input name="codice" inputmode="numeric" autocomplete="one-time-code" maxlength="6" pattern="[0-9]{6}" placeholder="6 cifre" aria-label="Codice allenatore" required>
      <button class="btn primario" type="submit">Entra</button>
    </form>
    ${errore ? `<p class="errore-accesso" role="alert">${esc(errore)}</p>` : ''}
    <p class="tenue piccolo">Per guardare gli schemi senza modificarli usa il sito della squadra.</p>
  </section>`;
  const f = $('.accesso-form', app), campo = $('[name=codice]', f);
  campo.focus();
  f.addEventListener('submit', async e => {
    e.preventDefault();
    try { await apiPost('api/accedi', { codice: campo.value.trim() }); location.reload(); }
    catch (err) { chiediCodice(err.message.replace(/^./, c => c.toUpperCase())); }
  });
}

async function finestraTelefono() {
  let t;
  try { t = await (await fetch('api/telefono', { cache: 'no-store' })).json(); }
  catch { toast('Non riesco a leggere l\'indirizzo del Mac', 'errore'); return; }
  const d = finestra(`<h2>Modifica dal telefono</h2>
    <ol class="passi-telefono">
      <li>Telefono sullo <b>stesso Wi-Fi</b> del Mac, e il Mac acceso.</li>
      <li>Apri Safari e vai a<br>${t.indirizzi.map(u => `<code>${esc(u)}</code>`).join('<br>oppure ')}</li>
      <li>Condividi → <b>Aggiungi alla schermata Home</b>, poi apri l'app da lì.</li>
      <li>Inserisci il codice: <strong class="codice-grande">${esc(t.codice)}</strong></li>
    </ol>
    <p class="tenue">Quello che modifichi dal telefono si salva sul Mac e lo vedi subito anche qui. Per mandarlo ai giocatori premi comunque «Pubblica sul sito», dal Mac o dal telefono.</p>
    <div class="finestra-azioni"><button class="btn primario" data-chiudi>Ho capito</button></div>`);
  return d;
}

async function avvio() {
  const c = SQ.colori || {}, rs = document.documentElement.style;
  const varsColori = { giocatore: '--c-gioc', bordoGiocatore: '--c-gioc-bordo', testoGiocatore: '--c-gioc-testo', portiere: '--c-por', testoPortiere: '--c-por-testo',
    strisceGiocatore: '--c-gioc-strisce', avversario: '--c-avv', testoAvversario: '--c-avv-testo', palla: '--c-palla', parquet: '--c-parquet', bordoCampo: '--c-bordo-campo' };
  for (const [k, v] of Object.entries(varsColori)) if (c[k]) rs.setProperty(v, c[k]);
  document.getElementById('nome-squadra').textContent = SQ.nome;
  impostaGesso(leggiGesso());
  const stemma = document.getElementById('stemma');
  if (!stemma.querySelector('img')) stemma.textContent = SQ.sigla || SQ.nome.split(/\s+/).map(w => w[0]).join('').slice(0, 3);
  // schermata d'avvio con lo stemma: si vede bene solo alla prima apertura, poi sparisce subito
  const avvioEl = document.getElementById('avvio'), t0 = performance.now();
  let giaVisto = false; try { giaVisto = sessionStorage.getItem('fgs-avvio') === '1'; sessionStorage.setItem('fgs-avvio', '1'); } catch { /* niente */ }
  const togliAvvio = () => { if (!avvioEl) return; setTimeout(() => { avvioEl.classList.add('via'); setTimeout(() => avvioEl.remove(), 400); }, giaVisto ? 0 : Math.max(0, 900 - (performance.now() - t0))); };

  // locale = l'app servita dal Mac (sul Mac stesso o dal telefono sul Wi-Fi di casa), non il sito pubblico
  const locale = location.protocol === 'http:' && !location.hostname.endsWith('github.io');
  const sulMac = ['localhost', '127.0.0.1'].includes(location.hostname);
  let serveCodice = false;
  const statoServer = async () => { try { const r = await fetch('api/stato', { cache: 'no-store' }); if (!r.ok) return false; const j = await r.json(); serveCodice = j.codice === true; return j.editor === true; } catch { return false; } };
  if (locale) {
    st.editor = await statoServer();
    if (!st.editor && serveCodice) { togliAvvio(); await chiediCodice(); return; }
    // sul Mac senza server (es. appena acceso, mentre parte): lo si dice chiaramente e si riprova da soli
    if (!st.editor) {
      const av = document.createElement('div'); av.className = 'avviso-server'; av.setAttribute('role', 'alert');
      av.innerHTML = sulMac ? '<strong>Il server dell\'allenatore non risponde ancora.</strong> Riprovo da solo: appena parte si apre la modalità allenatore. Se dopo un minuto non succede niente, riapri «Futsal Schemi» dal Desktop.'
        : '<strong>Il Mac non risponde.</strong> Controlla che sia acceso e che il telefono sia sullo stesso Wi-Fi. Riprovo da solo.';
      document.querySelector('.testata').after(av);
      const prova = setInterval(async () => { if (await statoServer()) { clearInterval(prova); location.reload(); } }, 2000);
    }
  }
  // sito pubblico: all'apertura si sceglie giocatore o allenatore (con password)
  if (!locale && location.protocol !== 'file:' && SQ.repo) {
    let ruolo = null;
    try { ruolo = sessionStorage.getItem(CHI_KEY); ghToken = sessionStorage.getItem(GH_KEY); } catch { /* niente */ }
    if (ruolo !== 'giocatore' && !(ruolo === 'allenatore' && ghToken)) { togliAvvio(); ruolo = await scegliRuolo(); }
    if (ruolo === 'allenatore') { st.editor = true; st.web = true; }
    const m = document.getElementById('modalita');
    m.textContent = st.web ? 'Allenatore' : 'Giocatore'; m.hidden = false;
    m.setAttribute('role', 'button'); m.tabIndex = 0; m.title = 'Cambia: giocatore o allenatore'; m.classList.add('cliccabile');
    m.addEventListener('click', cambiaRuolo); m.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); cambiaRuolo(); } });
  } else document.getElementById('modalita').hidden = !st.editor;
  const segnaRete = () => { document.getElementById('offline').hidden = navigator.onLine; };
  addEventListener('online', segnaRete); addEventListener('offline', segnaRete); segnaRete();
  // la copia offline serve ai giocatori sul sito; sul Mac dell'allenatore si lavora sempre sui file veri
  if ('serviceWorker' in navigator) {
    if (!locale && location.protocol !== 'file:') navigator.serviceWorker.register('sw.js').catch(() => { /* niente offline, il sito funziona lo stesso */ });
    else navigator.serviceWorker.getRegistrations().then(rs => rs.forEach(r => r.unregister())).catch(() => {});
  }
  if (locale && 'caches' in window) caches.keys().then(k => k.forEach(n => caches.delete(n))).catch(() => {});
  document.body.classList.toggle('allenatore', st.editor);
  try {
    if (st.web) await caricaComeAllenatore();
    else {
      const r = await fetch('schemi.json?t=' + Date.now(), { cache: 'no-store' });
      if (!r.ok) throw new Error('dati non disponibili');
      const j = await r.json();
      st.versione = r.headers.get('X-Versione') || '';
      applicaDati(j);
    }
    if (st.editor) await recuperaBozza();
    else {
      st.visti = leggiVisti();
      if (!st.visti) { st.visti = Object.fromEntries(st.schemi.map(s => [s.id, s.aggiornato || ''])); scriviVisti(); }
    }
  } catch (err) {
    app.innerHTML = `<div class="vuoto"><h2>Impossibile caricare gli schemi</h2><p>${st.web ? esc(err.message) + '. ' : ''}Controlla la connessione a internet, poi riprova.</p><button class="btn primario" data-a="riprova">Riprova</button></div>`;
    $('[data-a=riprova]', app).addEventListener('click', () => location.reload());
    togliAvvio();
    return;
  }
  addEventListener('hashchange', route);
  route();
  togliAvvio();
  if (locale && st.editor) {
    const ricontrolla = async () => {
      if (document.hidden || location.hash.replace(/^#\/?/, '') !== '') return;
      try {
        const cambiato = await inFila(async () => {
          const v = (await (await fetch('api/stato', { cache: 'no-store' })).json()).versione;
          if (!v || v === st.versione) return false;
          const r = await fetch('schemi.json?t=' + Date.now(), { cache: 'no-store' }); if (!r.ok) return false;
          const j = await r.json(); st.versione = r.headers.get('X-Versione') || v; applicaDati(j); return true;
        });
        if (cambiato && location.hash.replace(/^#\/?/, '') === '') vistaLista();
      } catch { /* si riprova al prossimo ritorno */ }
    };
    addEventListener('focus', ricontrolla); document.addEventListener('visibilitychange', ricontrolla); setInterval(ricontrolla, 60000);
  }
}
avvio();
})();
