#!/usr/bin/env python3
"""Server locale di Futsal Schemi (solo su questo Mac).

- Serve l'app su http://localhost:5078 in modalità allenatore (editor attivo).
- POST /api/salva    -> scrive schemi.json (con copia di backup in backup/)
- POST /api/pubblica -> esegue pubblica.sh (git push verso GitHub Pages)
Il sito pubblicato su GitHub Pages non ha queste API: lì l'app è in sola lettura.
"""
import json
import os
import subprocess
import time
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path

PORT = int(os.environ.get("FUTSAL_PORT", "5078"))
ROOT = Path(__file__).resolve().parent
DATI = ROOT / "schemi.json"
BACKUP = ROOT / "backup"
KEEP_BACKUP = 300
BACKUP_OGNI = 300  # secondi tra un backup e l'altro
MAX_BYTES = 5 * 1024 * 1024
HOST_OK = {f"localhost:{PORT}", f"127.0.0.1:{PORT}"}
STATICI = {"/": "index.html", "/index.html": "index.html", "/app.js": "app.js", "/app.css": "app.css",
           "/config.js": "config.js", "/schemi.json": "schemi.json", "/icona.svg": "icona.svg",
           "/icona.png": "icona.png", "/manifest.webmanifest": "manifest.webmanifest", "/sw.js": "sw.js"}
TIPI = {".html": "text/html; charset=utf-8", ".js": "text/javascript; charset=utf-8", ".css": "text/css; charset=utf-8",
        ".json": "application/json; charset=utf-8", ".svg": "image/svg+xml", ".png": "image/png",
        ".webmanifest": "application/manifest+json", ".woff2": "font/woff2"}


def valida(dati):
    if not isinstance(dati, dict) or not isinstance(dati.get("schemi"), list):
        raise ValueError("formato non valido")
    for s in dati["schemi"]:
        if not isinstance(s, dict) or not s.get("id") or not isinstance(s.get("fasi"), list) or not s["fasi"]:
            raise ValueError("schema non valido")


class Gestore(SimpleHTTPRequestHandler):
    server_version = "FutsalSchemi"

    def log_message(self, fmt, *args):
        pass

    def risposta(self, codice, obj):
        corpo = json.dumps(obj, ensure_ascii=False).encode("utf-8")
        self.send_response(codice)
        self.send_header("Content-Type", "application/json; charset=utf-8")
        self.send_header("Content-Length", str(len(corpo)))
        self.send_header("Cache-Control", "no-store")
        self.end_headers()
        self.wfile.write(corpo)

    def host_locale(self):
        return self.headers.get("Host", "") in HOST_OK

    def do_GET(self):
        if not self.host_locale():
            return self.risposta(403, {"errore": "accesso consentito solo da questo Mac"})
        percorso = self.path.split("?", 1)[0]
        if percorso == "/api/stato":
            return self.risposta(200, {"editor": True})
        nome = STATICI.get(percorso)
        if not nome and percorso.startswith("/fonts/") and percorso.endswith(".woff2") and "/" not in percorso[7:] and ".." not in percorso:
            nome = percorso[1:]
        if not nome or not (ROOT / nome).is_file():
            return self.risposta(404, {"errore": "non trovato"})
        dati = (ROOT / nome).read_bytes()
        self.send_response(200)
        self.send_header("Content-Type", TIPI.get(Path(nome).suffix, "application/octet-stream"))
        self.send_header("Content-Length", str(len(dati)))
        self.send_header("Cache-Control", "no-store")
        self.end_headers()
        self.wfile.write(dati)

    def do_POST(self):
        # Solo dal Mac e solo dalla pagina stessa: l'intestazione X-Futsal impedisce ad altri siti di scrivere.
        if not self.host_locale() or self.headers.get("X-Futsal") != "1":
            return self.risposta(403, {"errore": "richiesta non consentita"})
        origine = self.headers.get("Origin")
        if origine and origine.split("//", 1)[-1] not in HOST_OK:
            return self.risposta(403, {"errore": "origine non consentita"})
        percorso = self.path.split("?", 1)[0]
        if percorso == "/api/salva":
            return self.salva()
        if percorso == "/api/pubblica":
            return self.pubblica()
        return self.risposta(404, {"errore": "non trovato"})

    def salva(self):
        try:
            n = int(self.headers.get("Content-Length", "0"))
            if n <= 0 or n > MAX_BYTES:
                raise ValueError("dimensione non valida")
            dati = json.loads(self.rfile.read(n).decode("utf-8"))
            valida(dati)
        except (ValueError, UnicodeDecodeError) as e:
            return self.risposta(400, {"errore": f"dati non validi: {e}"})
        BACKUP.mkdir(exist_ok=True)
        precedenti = sorted(BACKUP.glob("schemi-*.json"))
        recente = precedenti and time.time() - precedenti[-1].stat().st_mtime < BACKUP_OGNI
        if DATI.exists() and not recente:
            (BACKUP / time.strftime("schemi-%Y%m%d-%H%M%S.json")).write_bytes(DATI.read_bytes())
            for vecchio in sorted(BACKUP.glob("schemi-*.json"))[:-KEEP_BACKUP]:
                vecchio.unlink()
        tmp = DATI.with_suffix(".tmp")
        tmp.write_text(json.dumps(dati, ensure_ascii=False, indent=1), "utf-8")
        os.replace(tmp, DATI)
        return self.risposta(200, {"ok": True})

    def pubblica(self):
        try:
            r = subprocess.run(["/bin/bash", str(ROOT / "pubblica.sh")], cwd=ROOT, capture_output=True, text=True, timeout=120)
        except subprocess.TimeoutExpired:
            return self.risposta(500, {"errore": "GitHub non risponde: riprova tra poco"})
        testo = (r.stdout + r.stderr).strip().splitlines()
        ultima = testo[-1] if testo else ""
        if r.returncode == 0:
            return self.risposta(200, {"ok": True, "messaggio": ultima or "Pubblicato"})
        return self.risposta(500, {"errore": ultima or "pubblicazione non riuscita"})


if __name__ == "__main__":
    os.chdir(ROOT)
    srv = ThreadingHTTPServer(("127.0.0.1", PORT), Gestore)
    print(f"Futsal Schemi su http://localhost:{PORT}", flush=True)
    srv.serve_forever()
