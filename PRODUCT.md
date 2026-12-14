# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users
- **Allenatore** (unico autore): crea e modifica gli schemi sul proprio Mac, in locale, prima degli allenamenti; li mostra anche in palestra da Mac o tablet.
- **Giocatori della prima squadra adulti** (campionato dilettanti): consultano il sito pubblico dal telefono, sia per un ripasso veloce prima della partita (spogliatoio, viaggio) sia per studiare con calma a casa gli schemi nuovi ricevuti via link.

## Product Purpose
Raccogliere in un unico posto gli schemi di gioco della Futsal Gymnica Scordia come sequenze animate, così che ogni giocatore capisca movimenti, passaggi e tiri del proprio ruolo senza bisogno della lavagnetta. Successo = i giocatori arrivano in campo sapendo già cosa fare.

## Positioning
Strumento privato della squadra, non un prodotto generico: schemi animati fase per fase con i ruoli del futsal (P, U, LS, LD, PV nell'1-2-1; anche 3-1 e 2-2) e i colori sociali, modificabili dall'allenatore in pochi secondi e consultabili da tutti senza account.

## Operating Context
- Editor solo in locale: `server.py` su `localhost:5078`, avviato dall'app "Futsal Schemi" sul Desktop; salva `schemi.json` con backup. L'editor appare solo se `/api/stato` risponde.
- Sito pubblico su GitHub Pages in sola lettura; si pubblica con `bash pubblica.sh` (git commit + push).
- Uso in palestra: schermo proiettato o tablet, letto a distanza.
- Uso giocatori: telefono, spesso di fretta e con luce variabile.

## Capabilities and Constraints
- Schema = sequenza di fasi animate (pedine e palla interpolate) con frecce movimento / passaggio / tiro.
- Moduli 1-2-1 (P, U, LS, LD, PV), 3-1 (P, US, U, UD, PV) e 2-2 (P, US, UD, PS, PD), scelti schema per schema; avversari opzionali A1–A5; metà campo o campo intero per schema; 5 categorie.
- Tecnica: HTML/CSS/JS vanilla senza build (`index.html`, `app.css`, `app.js`, `config.js`). Nome e colori squadra in `config.js`, esposti come variabili CSS.
- Campo verticale sotto i 760px di larghezza.
- Lingua: italiano.

## Brand Commitments
- Nome: Futsal Gymnica Scordia, sigla FGS (nessuno stemma ufficiale in file: si usa un marchio tipografico basato sulla sigla).
- Colori sociali: giocatori di movimento in maglia bianca, portiere in maglia azzurra.

## Evidence on Hand
- Nessuno stemma, foto o materiale ufficiale della società: non inventarne.
- Gli schemi reali li crea l'allenatore; non pubblicare schemi di prova.

## Product Principles
1. Leggibilità del campo prima di tutto: ruoli, palla e frecce si distinguono al primo sguardo, anche dal telefono e a distanza.
2. Zero attrito per i giocatori: apri il link e guardi, niente account o installazioni.
3. L'allenatore resta l'unico autore; il sito pubblico non deve mai sembrare modificabile.
4. Identità della squadra visibile ma al servizio del contenuto.

## Accessibility & Inclusion
Contrasto adeguato anche all'aperto e su schermi proiettati; ruoli distinguibili non solo per colore (sigla sulla pedina); rispetto di `prefers-reduced-motion` per le animazioni.
