#!/bin/bash
# Pubblica gli schemi salvati su GitHub Pages.
cd "$(dirname "$0")" || exit 1
if [ ! -d .git ] || ! git remote get-url origin >/dev/null 2>&1; then
  echo "Pubblicazione non ancora configurata: manca il collegamento a GitHub."
  exit 2
fi
git add -A
if ! git diff --cached --quiet; then
  git commit -q -m "Aggiornamento schemi $(date '+%d/%m/%Y %H:%M')" || { echo "Commit non riuscito."; exit 1; }
fi
if git push -q origin HEAD:main 2>&1; then
  echo "Pubblicato! Il sito si aggiorna entro un paio di minuti."
else
  echo "Invio a GitHub non riuscito: controlla la connessione o l'accesso a GitHub."
  exit 1
fi
