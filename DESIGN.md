---
name: Futsal Schemi
description: Gli schemi di gioco della Futsal Gymnica Scordia, animati fase per fase sul parquet del palazzetto.
colors:
  navy: "#0f2a44"
  navy-2: "#163a5c"
  tabellone: "#070d14"
  filo: "#2ea3f2"
  bg: "#edf0f4"
  pannello: "#ffffff"
  pannello-2: "#e3e8ee"
  testo: "#0f1f2e"
  tenue: "#4d5f73"
  bordo: "#cfd8e2"
  enfasi: "#0f2a44"
  enfasi-hover: "#1b4066"
  enfasi-testo: "#ffffff"
  fuoco: "#b5701f"
  pericolo: "#b3261e"
  avviso: "#8a5a00"
  bg-scuro: "#06101b"
  pannello-scuro: "#0f2236"
  pannello-2-scuro: "#16304a"
  testo-scuro: "#e8eff6"
  tenue-scuro: "#9fb2c6"
  bordo-scuro: "#22405e"
  c-gioc: "#ffffff"
  c-por: "#2ea3f2"
  c-avv: "#c0392b"
  c-palla: "#f7c948"
  c-parquet: "#d9a066"
  c-parquet-venatura: "#b97a43"
  c-area: "#1d4f7a"
  c-linee: "#ffffff"
typography:
  display:
    fontFamily: "Barlow Condensed, Barlow, -apple-system, BlinkMacSystemFont, sans-serif"
    fontSize: "44px"
    fontWeight: 700
    lineHeight: 1
    letterSpacing: "0.01em"
  headline:
    fontFamily: "Barlow Condensed, Barlow, -apple-system, BlinkMacSystemFont, sans-serif"
    fontSize: "40px"
    fontWeight: 700
    lineHeight: 0.98
    letterSpacing: "0.005em"
  scoreboard:
    fontFamily: "Barlow Condensed, Barlow, -apple-system, BlinkMacSystemFont, sans-serif"
    fontSize: "36px"
    fontWeight: 700
    lineHeight: 1
    letterSpacing: "0.04em"
    fontFeature: "\"tnum\" 1"
  title:
    fontFamily: "Barlow Condensed, Barlow, -apple-system, BlinkMacSystemFont, sans-serif"
    fontSize: "21px"
    fontWeight: 700
    lineHeight: 1.05
    letterSpacing: "0.01em"
  section:
    fontFamily: "Barlow Condensed, Barlow, -apple-system, BlinkMacSystemFont, sans-serif"
    fontSize: "18px"
    fontWeight: 700
    lineHeight: 1
    letterSpacing: "0.06em"
  nota:
    fontFamily: "Barlow, -apple-system, BlinkMacSystemFont, Segoe UI, Roboto, sans-serif"
    fontSize: "19px"
    fontWeight: 500
    lineHeight: 1.35
  body:
    fontFamily: "Barlow, -apple-system, BlinkMacSystemFont, Segoe UI, Roboto, sans-serif"
    fontSize: "16px"
    fontWeight: 400
    lineHeight: 1.45
    fontFeature: "\"tnum\" 1"
  label:
    fontFamily: "Barlow, -apple-system, BlinkMacSystemFont, Segoe UI, Roboto, sans-serif"
    fontSize: "15px"
    fontWeight: 600
    lineHeight: 1
rounded:
  kbd: "4px"
  stemma: "5px"
  sm: "7px"
  md: "8px"
  toast: "9px"
  raggio: "10px"
  tondo: "50%"
spacing:
  "1": "4px"
  "2": "6px"
  "3": "8px"
  "4": "12px"
  "5": "16px"
  "6": "20px"
  "7": "24px"
  "8": "28px"
components:
  button-primario:
    backgroundColor: "{colors.enfasi}"
    textColor: "{colors.enfasi-testo}"
    typography: "{typography.label}"
    rounded: "{rounded.md}"
    padding: "0 16px"
    height: "42px"
  button-primario-hover:
    backgroundColor: "{colors.enfasi-hover}"
  button-secondario:
    backgroundColor: "{colors.pannello}"
    textColor: "{colors.testo}"
    typography: "{typography.label}"
    rounded: "{rounded.md}"
    padding: "0 16px"
    height: "42px"
  button-ghost-hover:
    backgroundColor: "{colors.pannello-2}"
  button-piccolo:
    rounded: "{rounded.sm}"
    padding: "0 12px"
    height: "36px"
  play-grande:
    backgroundColor: "{colors.enfasi}"
    textColor: "{colors.enfasi-testo}"
    rounded: "{rounded.tondo}"
    size: "56px"
  tondo:
    backgroundColor: "{colors.pannello}"
    textColor: "{colors.testo}"
    rounded: "{rounded.tondo}"
    size: "44px"
  chip:
    backgroundColor: "{colors.pannello}"
    textColor: "{colors.testo}"
    rounded: "{rounded.sm}"
    padding: "0 12px"
    height: "38px"
  chip-on:
    backgroundColor: "{colors.enfasi}"
    textColor: "{colors.enfasi-testo}"
  tabellone:
    backgroundColor: "{colors.tabellone}"
    textColor: "{colors.c-linee}"
    typography: "{typography.scoreboard}"
    rounded: "{rounded.sm}"
    padding: "6px 12px 6px 10px"
  scheda:
    backgroundColor: "{colors.pannello}"
    textColor: "{colors.testo}"
    rounded: "{rounded.raggio}"
    padding: "12px 14px 14px"
  input:
    backgroundColor: "{colors.bg}"
    textColor: "{colors.testo}"
    rounded: "{rounded.md}"
    padding: "9px 11px"
  testata:
    backgroundColor: "{colors.navy}"
    textColor: "{colors.c-linee}"
    height: "60px"
    padding: "0 20px"
  fase-voce-attiva:
    backgroundColor: "{colors.pannello}"
    textColor: "{colors.testo}"
    rounded: "{rounded.md}"
    padding: "8px 10px"
---

# Design System: Futsal Schemi

<!-- impeccable:design-map -->
Name: Futsal Schemi
Colors: primary: navy #0f2a44; secondary: c-parquet #d9a066; tertiary: filo #2ea3f2; neutral: tabellone #070d14; status: fuoco #b5701f; primary: navy-2 #163a5c; primary: enfasi #0f2a44 (+23 more in the sidecar)
Fonts: Barlow Condensed (display, headline, scoreboard, title, section); Barlow (nota, body, label)
Spacing: 1 4px, 2 6px, 3 8px, 4 12px, 5 16px, 6 20px, 7 24px, 8 28px
Radius: kbd 4px, stemma 5px, sm 7px, md 8px, toast 9px, raggio 10px, tondo 50%
North Star: "Il Palazzetto"
Rules:
- The Un Colore, Un Significato Rule. Sul campo i nostri sono blu notte con il bordo a strisce rosse, il portiere azzurro con il bordo giallo, gli avversari grigio scuro (anche le loro frecce di movimento), il giallo solo palla e passaggi.
- The Config Rule. I colori di campo (`--c-*`) sono sovrascritti da `config.js` della squadra: i componenti li leggono sempre dalle variabili, mai da valori scritti a mano, tranne i fodero navy e il bianco del tiro che sono parte del vocabolario delle frecce.
- The Cifre da Tabellone Rule. I numeri sono sempre tabulari (`font-variant-numeric: tabular-nums` sul body) e quelli che contano (fasi, numeri avversari, contatori) vanno in Barlow Condensed 700.
- The Maiuscolo Solo Condensato Rule. Il maiuscolo appartiene a Barlow Condensed nei titoli.
- (+1 more)
Elevation:
- Ombra Arredo: 0 1px 2px rgba(15,42,68,.08), 0 6px 18px -6px rgba(15,42,68,.18)
- Ombra Campo: drop-shadow(0 10px 18px rgba(15,42,68,.22))
- Ombra Pedina: drop-shadow(0 .1px .12px rgba(0,0,0,.45))
- Filo Testata: inset 0 -3px 0 #2ea3f2
- Cornice Tabellone: inset 0 0 0 2px #1d3550
- Toast: 0 10px 28px rgba(0,0,0,.3)
Don't:
- Don't usare l'azzurro portiere, il giallo palla o il grigio avversario per bottoni, badge, link o stati dell'interfaccia; l'azzurro fuori dal campo resta solo nel filo della testata e nella sigla.
- Don't mettere il campo dentro una carta o un riquadro verde come una foto in un articolo: il terreno è parquet con cornice navy.
- Don't inventare stemmi, foto o loghi della società: il marchio è la sigla FGS tipografica.
- Don't dare a un pannello un'ombra più profonda di quella del campo.
- Don't usare il rosso pericolo per le pedine: il rosso sul campo è solo nelle strisce della nostra maglia.
- Don't far sembrare modificabile il sito pubblico: comandi d'editor e badge "Allenatore" esistono solo in locale.
Map: config.js
Map: fonts/
Full: .impeccable/design-full.md (read a section when you need its detail)
