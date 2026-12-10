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

## Overview

**Creative North Star: "Il Palazzetto"**

L'app è il palazzetto la sera della partita. Il campo in parquet d'acero color miele, con le linee bianche e l'area di rigore dipinta in blu profondo, è l'eroe di ogni schermata: occupa tutta l'altezza disponibile, conserva le proporzioni reali 40×20 e sta dentro una cornice navy come le protezioni a muro. Tutto il resto (testata, pannello laterale, comandi) è l'arredo del palazzetto: navy, bianco, grigi freddi, mai protagonista.

La densità è quella di uno strumento: un solo schermo per leggere uno schema (titolo, tabellone, campo, comandi, nota della fase), senza scorrere su desktop. La tipografia viene dalla tribuna: Barlow Condensed maiuscolo per titoli e cifre, Barlow per tutto ciò che si legge. Il contatore delle fasi è un tabellone segnapunti, cifre bianche condensate su un pannello quasi nero. In palestra la modalità Proietta toglie la testata e porta campo e note a tutto schermo su fondo navy.

Il sistema rifiuta la "pagina con un riquadro verde" (il campo non è una foto dentro un articolo) e il look generico da app di calcio scura. Non esiste uno stemma ufficiale: il marchio è tipografico, la sigla FGS.

**Key Characteristics:**
- Campo in parquet SVG a tutta altezza, proporzioni reali, cornice navy.
- Colore come codice di gioco: ogni tinta di campo ha un solo significato.
- Barlow Condensed maiuscolo per titoli e cifre, cifre tabulari ovunque.
- Tabellone delle fasi come firma; Proietta come seconda firma.
- Superfici piatte e chiare, ombra breve e fredda solo sulle carte e sulle note.
- Chiaro e scuro automatici; in scuro l'enfasi diventa bianca.

## Colors

Una palette da palazzetto: navy delle protezioni, miele del parquet, grigi freddi dell'arredo; il resto del colore appartiene al gioco, non all'interfaccia.

### Primary
- **Navy Protezioni** (`navy`): testata, cornice del campo, fodero delle frecce di passaggio e tiro, bordo delle pedine nostre, fondo della modalità Proietta, toast. È anche il colore d'enfasi in tema chiaro (`enfasi`): bottone primario, chip attivo, play, fase attiva. Hover più chiaro (`enfasi-hover`).
- **Navy Profondo** (`navy-2`): seconda superficie navy, pannelli in Proietta.

### Secondary
- **Parquet Miele** (`c-parquet`) con **Venatura** (`c-parquet-venatura`): solo il terreno di gioco e lo sfondo dei campioni in legenda. In scuro il parquet si abbassa appena (#cf9660 / #a96d3a), mai si spegne. Compare anche come colore della selezione testo.
- **Blu Area** (`c-area`): l'area di rigore dipinta, solo dentro il campo.

### Tertiary (colori di gioco)
- **Azzurro Portiere** (`c-por` = `filo`): la maglia del portiere. Fuori dal campo appare in un solo altro punto, il filo della testata e il bordo della sigla: è la firma sociale del palazzetto, non un colore d'interfaccia.
- **Giallo Palla** (`c-palla`): la palla e le frecce di passaggio. Nient'altro.
- **Rosso Avversario** (`c-avv`): le pedine avversarie e il loro segno nell'editor. Nient'altro.
- **Bianco Maglia** (`c-gioc`): pedine dei giocatori di movimento, linee del campo, frecce di tiro.

### Neutral
- **Grigio Palestra** (`bg`): fondo della pagina in chiaro; anche fondo dei campi di testo.
- **Bianco Pannello** (`pannello`) e **Grigio Pannello** (`pannello-2`): carte, note, bottoni secondari; il secondo per hover ghost e contenitori segmentati.
- **Inchiostro** (`testo`) e **Grigio Tenue** (`tenue`): testo principale e secondario (categorie, conteggi, didascalie).
- **Filo Grigio** (`bordo`): bordi 1px di bottoni, chip, carte, input.
- **Notte** (`tabellone`): solo il pannello del tabellone.
- Tema scuro: `bg-scuro`, `pannello-scuro`, `pannello-2-scuro`, `testo-scuro`, `tenue-scuro`, `bordo-scuro` sostituiscono i rispettivi neutri via `prefers-color-scheme`.

### Stato
- **Ambra Fuoco** (`fuoco`, scuro #e8aa5c): anello di focus da tastiera, 3px.
- **Rosso Pericolo** (`pericolo`, scuro #ff8a80): azioni distruttive e gomma nell'editor; diverso dal rosso avversario.
- **Ocra Avviso** (`avviso`, scuro #f0b45a): stato "modifiche non salvate".

### Named Rules
**The Un Colore, Un Significato Rule.** Sul campo l'azzurro è solo il portiere, il giallo solo palla e passaggi, il rosso solo gli avversari. Nessun bottone, badge, link o grafico li prende in prestito. L'enfasi dell'interfaccia è navy in chiaro e bianca in scuro e in Proietta.

**The Config Rule.** I colori di campo (`--c-*`) sono sovrascritti da `config.js` della squadra: i componenti li leggono sempre dalle variabili, mai da valori scritti a mano, tranne i fodero navy e il bianco del tiro che sono parte del vocabolario delle frecce.

## Typography

**Display Font:** Barlow Condensed 600/700 (con Barlow, poi font di sistema)
**Body Font:** Barlow 400/500/600 (con -apple-system, Segoe UI, Roboto)

**Character:** Barlow Condensed maiuscolo è la scritta del tabellone e delle maglie: stretto, sportivo, leggibile da lontano. Barlow è il commento tecnico, sobrio e regolare. Font self-hosted in `fonts/`, `font-display: swap`.

### Hierarchy
- **Display** (700, 44px, 1; 36px sotto 760px): titolo dell'elenco schemi, maiuscolo.
- **Headline** (700, 40px, 0.98; 26px su telefono): titolo dello schema sopra il campo, maiuscolo, `text-wrap: balance`.
- **Scoreboard** (700, 36px, 1, +0.04em; 24px su telefono): cifre del tabellone "02 / 03".
- **Title** (700, 21–22px, 1.05): titolo carta schema e titoli dei gruppi, maiuscolo.
- **Section** (700, 18px, +0.06em): intestazioni del pannello (Fasi, Legenda), maiuscolo.
- **Nota** (500, 19px, 1.35; 28px in Proietta, 17px su telefono): la nota della fase corrente, il testo che il giocatore legge durante il movimento.
- **Body** (400, 16px, 1.45): descrizioni; massimo circa 46ch nei messaggi vuoti.
- **Label** (600, 15px; 14px piccolo): bottoni, strumenti, etichette dei form.
- **Sigle sulle pedine**: Barlow Condensed 700, 0.86 unità campo (0.72 per due lettere).

### Named Rules
**The Cifre da Tabellone Rule.** I numeri sono sempre tabulari (`font-variant-numeric: tabular-nums` sul body) e quelli che contano (fasi, numeri avversari, contatori) vanno in Barlow Condensed 700.

**The Maiuscolo Solo Condensato Rule.** Il maiuscolo appartiene a Barlow Condensed nei titoli. Il testo corrente in Barlow resta in minuscolo normale.

## Layout

Due ampiezze: l'elenco sta in un contenitore di 1120px; scheda schema ed editor si allargano a 1480px. Padding pagina 24px/20px su desktop, 10px/16px su telefono.

La scheda schema è una griglia alta quanto lo schermo meno la testata: a sinistra il "palco" (titolo + tabellone, campo flessibile, barra comandi sotto), a destra un pannello di 320–400px (300px sotto 1100px) con descrizione, elenco fasi e legenda, scorrevole da solo. La colonna del palco prende la larghezza reale del campo (`--palco-w`) così titolo, tabellone e comandi ne seguono i bordi.

Sotto 900px la griglia diventa una colonna: il primo schermo contiene titolo, campo e comandi; nota, fasi e legenda seguono sotto. Sotto 760px il campo diventa verticale, va a filo dei bordi dello schermo, la testata scende a 54px e la barra delle fasi va a capo su una riga propria.

Ritmo di spaziatura a passi 4 / 6 / 8 / 12 / 16 / 20 / 24 / 28px; 6–8px tra controlli affiancati, 12–18px tra blocchi del pannello, 28px tra palco e pannello. Le carte dell'elenco sono una griglia `auto-fill` da minimo 260px con gap 16px.

## Elevation & Depth

Sistema quasi piatto. La profondità vera è quella del campo: un'ombra morbida navy (`drop-shadow(0 10px 18px rgba(15,42,68,.22))`) lo stacca dalla pagina come un terreno illuminato, e scompare in Proietta. Le pedine hanno una piccola ombra propria. Carte e nota della fase usano un'ombra breve e fredda; tutto il resto è distinto da bordi 1px e cambi di tono.

### Shadow Vocabulary
- **Ombra Arredo** (`0 1px 2px rgba(15,42,68,.08), 0 6px 18px -6px rgba(15,42,68,.18)`; in scuro `0 1px 2px rgba(0,0,0,.35), 0 8px 22px -8px rgba(0,0,0,.55)`): carte schema e nota della fase.
- **Ombra Campo** (`drop-shadow(0 10px 18px rgba(15,42,68,.22))`): solo il campo nella scheda schema.
- **Ombra Pedina** (`drop-shadow(0 .1px .12px rgba(0,0,0,.45))`): pedine e palla.
- **Filo Testata** (`inset 0 -3px 0 #2ea3f2`): il filo azzurro sotto la testata.
- **Cornice Tabellone** (`inset 0 0 0 2px #1d3550`): bordo interno del tabellone.
- **Toast** (`0 10px 28px rgba(0,0,0,.3)`).

### Named Rules
**The Il Campo Sta Sopra Rule.** L'ombra più profonda della schermata è quella del campo. Nessun pannello o carta deve sembrare più sollevato del terreno di gioco.

## Shapes

Angoli moderati e regolari: 8px per bottoni e input, 7px per chip, bottoni piccoli e tabellone, 10px per carte e pannelli, 5px per sigla e campioni di legenda, 4px per i tasti `kbd`. I comandi di riproduzione (play, avanti, indietro) sono cerchi pieni. Le pedine sono cerchi con la sigla del ruolo; il portiere ha un anello navy in più, la palla una cucitura a croce. La barra delle fasi è fatta di segmenti arrotondati alti 6px. Il campo è rettangolare, senza angoli arrotondati.

## Components

### Bottoni
Decisi e compatti, senza decorazioni.
- **Forma:** angoli 8px, altezza minima 42px (36px piccolo, 7px di raggio), icona SVG 18px a sinistra.
- **Primario:** fondo enfasi (navy in chiaro, bianco in scuro e Proietta), testo invertito. Uno per vista ("Modifica", "Salva").
- **Secondario:** fondo pannello, bordo 1px, testo inchiostro; in hover il bordo prende l'enfasi.
- **Ghost:** trasparente, hover su grigio pannello (es. "← Schemi").
- **Pericolo:** testo rosso pericolo, bordo rosso in hover.
- **Stato:** `:active` scende di 1px; disabilitato al 45% di opacità.

### Comandi di riproduzione
- **Play:** cerchio pieno 56px in colore enfasi, icona 28px; il bottone più grande della scheda.
- **Tondi:** cerchi 44px (40px su telefono) per inizio, indietro, avanti; bordo grigio, hover bordo enfasi.
- **Barra fasi:** un segmento per fase, alto 6px, con il numero condensato sotto; fatta = enfasi al 45%, attiva = enfasi piena.
- **Opzioni:** velocità (select) e interruttori Loop e Proietta, alti 40px; acceso = fondo enfasi.

### Chip
- **Filtro categoria:** fondo pannello, bordo 1px, raggio 7px, altezza 38px, conteggio in tenue. Acceso = fondo enfasi.
- **Ruolo (editor):** sigla in Barlow Condensed 700, bordo tratteggiato quando assente; presente = bordo pieno 2px nei colori della maglia (bianco, azzurro portiere, giallo palla).

### Carte schema
- **Angoli:** 10px. **Fondo:** pannello. **Bordo:** 1px grigio. **Ombra:** Ombra Arredo.
- In alto la miniatura del campo in parquet (rapporto 43.4/22.4), sotto titolo condensato maiuscolo e categoria in tenue.
- Hover: bordo enfasi e sollevamento di 2px (`cubic-bezier(.2,.8,.2,1)`), annullato con movimento ridotto.

### Campi di testo
- Fondo grigio palestra (più scuro del pannello che li contiene), bordo 1px, raggio 8px, padding 9px 11px, Barlow 15px.
- Hover: bordo tenue. Focus: anello ambra 3px (regola globale).

### Testata
Barra navy alta 60px (54px su telefono), fissa in alto, con filo azzurro di 3px sul bordo inferiore. A sinistra la sigla FGS (Barlow Condensed 700 navy su bianco, bordo azzurro 2px, raggio 5px) e il nome della squadra in condensato maiuscolo con "Schemi di gioco" sotto. A destra, solo in locale, il badge "Allenatore" a contorno bianco traslucido.

### Tabellone delle fasi (firma)
Pannello quasi nero (`tabellone`) con cornice interna navy di 2px e raggio 7px, in alto a destra sopra il campo. Contiene l'etichetta "FASE" (Barlow 600, 12px, maiuscolo, grigio azzurrato) e le cifre "02 / 03" in Barlow Condensed 700 36px bianche, sempre a due cifre, con la barra in navy spento. Il numero cambia appena parte l'animazione verso la fase successiva.

### Campo in parquet (firma)
SVG con unità in metri (40×20, cornice 43.4×22.4). Il parquet è un `pattern` da 7×1 unità: base miele, metà listone con venatura al 32% e giunti sottili sfalsati. Sopra: aree di rigore piene in blu area, linee bianche 0.12, porte bianche traslucide, punti di battuta. Il campo è orizzontale su desktop, verticale sotto 760px; mezzo campo o campo intero per schema.

### Pedine
- **Giocatori di movimento:** cerchio bianco raggio 0.85 con bordo navy, sigla navy (P, U, AS, AD, PV).
- **Portiere:** cerchio azzurro con bordo bianco e anello navy esterno, sigla navy.
- **Avversari:** cerchio rosso con bordo bianco, numero bianco 1–5.
- **Palla:** cerchio giallo raggio 0.42 con bordo navy e cucitura a croce, sempre disegnata sopra tutto.
- I ruoli si distinguono per sigla, non solo per colore.

### Frecce
- **Movimento senza palla:** tratto navy tratteggiato (0.5/0.34), punta piena navy.
- **Passaggio:** tratto giallo palla con fodero navy più largo sotto, punta gialla bordata navy.
- **Tiro:** tratto bianco con fodero navy, doppia punta bianca bordata navy.
- Sul campo di sola lettura i tratti sono più spessi (0.26 / fodero 0.46–0.6) per la lettura a distanza. Durante l'animazione le frecce svaniscono (opacità 0.2s) e ricompaiono a fase raggiunta. Gli stessi tre segni, in piccolo, sono le icone degli strumenti dell'editor.

### Pannello fasi e legenda
- **Voce fase:** numero condensato 22px in tenue e testo 15px; la fase attiva ha fondo pannello, bordo enfasi e testo 18px 500 come nota. Su desktop la nota non si ripete fuori dall'elenco.
- **Legenda:** griglia a due colonne; ogni voce ha un campione 30×30 (52px per le frecce) disegnato con gli stessi stili del campo su un ritaglio di parquet, raggio 5px.

### Modalità Proietta (firma)
A tutto schermo (Fullscreen API, tasto F, Esc per uscire): sparisce la testata, la scheda diventa una griglia fissa su fondo navy con padding 20/28px. I token si rimappano localmente: testo bianco, tenue #a9c4de, pannello navy-2, enfasi bianca con testo navy. La nota della fase (e la voce attiva nell'elenco fasi) sale a 28px, il campo perde l'ombra, compare il bottone "Esci" accanto al tabellone. Spazio e frecce fanno avanzare le fasi.

### Toast
Pillola navy (rosso scuro #8e1f19 per gli errori), raggio 9px, testo bianco 15px, in basso al centro; entra salendo di 16px in 0.25s.

## Do's and Don'ts

### Do:
- **Do** lasciare al campo tutta l'altezza disponibile e le proporzioni reali; i comandi stanno sotto il campo, il testo a lato.
- **Do** leggere i colori di campo solo da `--c-*`, che `config.js` può sovrascrivere.
- **Do** usare navy come enfasi in chiaro e bianco in scuro e in Proietta (`--enfasi`, `--enfasi-testo`).
- **Do** scrivere titoli e cifre in Barlow Condensed 700 maiuscolo, il resto in Barlow.
- **Do** mostrare il numero di fase sul tabellone a due cifre ("02 / 03").
- **Do** distinguere i ruoli con la sigla sulla pedina oltre che col colore.
- **Do** disegnare legenda e icone degli strumenti con gli stessi segni del campo.
- **Do** rispettare `prefers-reduced-motion`: animazione delle fasi istantanea, nessun sollevamento delle carte.

### Don't:
- **Don't** usare l'azzurro portiere, il giallo palla o il rosso avversario per bottoni, badge, link o stati dell'interfaccia; l'azzurro fuori dal campo resta solo nel filo della testata e nella sigla.
- **Don't** mettere il campo dentro una carta o un riquadro verde come una foto in un articolo: il terreno è parquet con cornice navy.
- **Don't** inventare stemmi, foto o loghi della società: il marchio è la sigla FGS tipografica.
- **Don't** dare a un pannello un'ombra più profonda di quella del campo.
- **Don't** usare il rosso pericolo per gli avversari o il rosso avversario per le azioni distruttive.
- **Don't** far sembrare modificabile il sito pubblico: comandi d'editor e badge "Allenatore" esistono solo in locale.
