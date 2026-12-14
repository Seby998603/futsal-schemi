#!/usr/bin/env python3
"""Server locale di Futsal Schemi.

- Serve l'app su http://localhost:5078 in modalità allenatore (editor attivo).
- Dal telefono, sullo stesso Wi-Fi: http://<nome-del-mac>.local:5078, sbloccato una volta
  con il codice allenatore (lo mostra il Mac, pulsante «Telefono» nell'elenco).
  Il codice e gli accessi stanno fuori dal repository, così non finiscono mai su GitHub.
- POST /api/salva    -> scrive schemi.json (con copia di backup in backup/)
- POST /api/pubblica -> esegue pubblica.sh (git push verso GitHub Pages)
Il sito pubblicato su GitHub Pages non ha queste API: lì l'app è in sola lettura.
"""
import ipaddress
import json
import os
import re
import secrets
import socket
import subprocess
import time
from http.cookies import SimpleCookie
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path

PORT = int(os.environ.get("FUTSAL_PORT", "5078"))
ROOT = Path(__file__).resolve().parent
DATI = Path(os.environ.get("FUTSAL_DATI", ROOT / "schemi.json"))
BACKUP = DATI.parent / "backup"
LAVAGNE = DATI.parent / "lavagne.json"   # lavagne tattiche: restano sul Mac, mai pubblicate
AVVERSARI = DATI.parent / "avversari.json"  # schede sugli avversari: restano sul Mac, mai pubblicate
PRIVATI = {"lavagne": LAVAGNE, "avversari": AVVERSARI}
ACCESSO = Path(os.environ.get("FUTSAL_ACCESSO", Path.home() / "Library/Application Support/Futsal Schemi/accesso.json"))
COOKIE = "fgs_allenatore"
TENTATIVI_MAX = 5          # codici sbagliati di fila prima del blocco
BLOCCO = 15 * 60           # secondi di blocco dopo troppi errori
errori = {}                # ip -> (quanti, da quando)
KEEP_BACKUP = 300
BACKUP_OGNI = 300  # secondi tra un backup e l'altro
MAX_BYTES = 5 * 1024 * 1024
HOST_OK = {f"localhost:{PORT}", f"127.0.0.1:{PORT}"}
# dal Wi-Fi si accetta solo l'indirizzo del Mac (nome.local o numero), mai nomi di altri siti
HOST_RETE = re.compile(rf"^([A-Za-z0-9-]+\.local|\d{{1,3}}(\.\d{{1,3}}){{3}}):{PORT}$")
STATICI = {"/": "index.html", "/index.html": "index.html", "/app.js": "app.js", "/app.css": "app.css",
           "/config.js": "config.js", "/schemi.json": "schemi.json", "/icona.svg": "icona.svg",
           "/icona.png": "icona.png", "/manifest.webmanifest": "manifest.webmanifest", "/sw.js": "sw.js",
           "/stemma.png": "stemma.png", "/icona-192.png": "icona-192.png", "/apple-touch-icon.png": "apple-touch-icon.png"}
TIPI = {".html": "text/html; charset=utf-8", ".js": "text/javascript; charset=utf-8", ".css": "text/css; charset=utf-8",
        ".json": "application/json; charset=utf-8", ".svg": "image/svg+xml", ".png": "image/png",
        ".webmanifest": "application/manifest+json", ".woff2": "font/woff2"}


def valida(dati):
    if not isinstance(dati, dict) or not isinstance(dati.get("schemi"), list):
        raise ValueError("formato non valido")
    for s in dati["schemi"]:
        if not isinstance(s, dict) or not s.get("id") or not isinstance(s.get("fasi"), list) or not s["fasi"]:
            raise ValueError("schema non valido")


def fai_backup(file, prefisso, forza=False):
    """Copia file in backup/ (al massimo una ogni BACKUP_OGNI secondi, salvo forza) e tiene le ultime KEEP_BACKUP."""
    if not file.is_file():
        return
    BACKUP.mkdir(exist_ok=True)
    prec = sorted(BACKUP.glob(f"{prefisso}-*.json"))
    if not forza and prec and time.time() - prec[-1].stat().st_mtime < BACKUP_OGNI:
        return
    nome = BACKUP / time.strftime(f"{prefisso}-%Y%m%d-%H%M%S.json")
    if nome.exists():
        return
    nome.write_bytes(file.read_bytes())
    for vecchio in sorted(BACKUP.glob(f"{prefisso}-*.json"))[:-KEEP_BACKUP]:
        vecchio.unlink()


NOME_BACKUP = re.compile(r"^(schemi|lavagne|avversari)-\d{8}-\d{6}\.json$")


def pubblicato():
    """schemi.json così com'è sul sito (ultima pubblicazione su GitHub)."""
    r = subprocess.run(["git", "show", "origin/main:schemi.json"], cwd=ROOT, capture_output=True, text=True)
    if r.returncode != 0:
        return None
    try:
        return json.loads(r.stdout)
    except ValueError:
        return None


def leggi_accesso():
    try:
        a = json.loads(ACCESSO.read_text("utf-8"))
        if a.get("codice") and isinstance(a.get("chiavi"), list):
            return a
    except (OSError, ValueError):
        pass
    a = {"codice": f"{secrets.randbelow(10**6):06d}", "chiavi": []}
    scrivi_accesso(a)
    return a


def scrivi_accesso(a):
    ACCESSO.parent.mkdir(parents=True, exist_ok=True)
    tmp = ACCESSO.with_suffix(".tmp")
    tmp.write_text(json.dumps(a, indent=1), "utf-8")
    os.chmod(tmp, 0o600)
    os.replace(tmp, ACCESSO)


def indirizzi():
    nome = subprocess.run(["/usr/sbin/scutil", "--get", "LocalHostName"], capture_output=True, text=True).stdout.strip()
    ip = ""
    for scheda in ("en0", "en1"):
        ip = subprocess.run(["/usr/sbin/ipconfig", "getifaddr", scheda], capture_output=True, text=True).stdout.strip()
        if ip:
            break
    return [x for x in (f"http://{nome}.local:{PORT}/" if nome else "", f"http://{ip}:{PORT}/" if ip else "") if x]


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
        return self.headers.get("Host", "") in HOST_OK and self.client_address[0] == "127.0.0.1"

    def dalla_rete(self):
        # telefono sulla rete di casa: indirizzo privato e Host che è il Mac stesso
        try:
            privato = ipaddress.ip_address(self.client_address[0]).is_private
        except ValueError:
            privato = False
        return privato and bool(HOST_RETE.match(self.headers.get("Host", "")))

    def sbloccato(self):
        if self.host_locale():
            return True
        c = SimpleCookie(self.headers.get("Cookie", ""))
        chiave = c[COOKIE].value if COOKIE in c else ""
        return bool(chiave) and any(secrets.compare_digest(chiave, k) for k in leggi_accesso()["chiavi"])

    def do_GET(self):
        if not (self.host_locale() or self.dalla_rete()):
            return self.risposta(403, {"errore": "accesso non consentito"})
        percorso = self.path.split("?", 1)[0]
        if percorso == "/api/stato":
            return self.risposta(200, {"editor": True} if self.sbloccato() else {"editor": False, "codice": True})
        if percorso == "/api/telefono":
            if not self.host_locale():
                return self.risposta(403, {"errore": "solo dal Mac"})
            return self.risposta(200, {"indirizzi": indirizzi(), "codice": leggi_accesso()["codice"]})
        if percorso == "/schemi.json" and not self.sbloccato():
            return self.risposta(403, {"errore": "serve il codice allenatore"})
        if percorso.startswith("/api/") and percorso not in ("/api/stato", "/api/telefono") and not self.sbloccato():
            return self.risposta(403, {"errore": "serve il codice allenatore"})
        if percorso == "/api/da-pubblicare":
            return self.da_pubblicare()
        if percorso == "/api/backup":
            return self.elenco_backup()
        if percorso.startswith("/api/backup/"):
            nome = percorso[len("/api/backup/"):]
            if not NOME_BACKUP.match(nome) or not (BACKUP / nome).is_file():
                return self.risposta(404, {"errore": "copia non trovata"})
            return self.risposta(200, json.loads((BACKUP / nome).read_text("utf-8")))
        if percorso in ("/lavagne.json", "/avversari.json"):
            if not self.sbloccato():
                return self.risposta(403, {"errore": "serve il codice allenatore"})
            chiave = percorso[1:-5]
            f = PRIVATI[chiave]
            return self.risposta(200, json.loads(f.read_text("utf-8")) if f.is_file() else {chiave: []})
        nome = STATICI.get(percorso)
        if not nome and percorso.startswith("/fonts/") and percorso.endswith(".woff2") and "/" not in percorso[7:] and ".." not in percorso:
            nome = percorso[1:]
        file = DATI if nome == "schemi.json" else ROOT / nome if nome else None
        if not file or not file.is_file():
            return self.risposta(404, {"errore": "non trovato"})
        dati = file.read_bytes()
        self.send_response(200)
        self.send_header("Content-Type", TIPI.get(Path(nome).suffix, "application/octet-stream"))
        self.send_header("Content-Length", str(len(dati)))
        self.send_header("Cache-Control", "no-store")
        self.end_headers()
        self.wfile.write(dati)

    def do_POST(self):
        # Solo dalla pagina stessa (Mac o telefono sbloccato): X-Futsal e Origin impediscono ad altri siti di scrivere.
        if not (self.host_locale() or self.dalla_rete()) or self.headers.get("X-Futsal") != "1":
            return self.risposta(403, {"errore": "richiesta non consentita"})
        origine = self.headers.get("Origin")
        if origine and origine != "http://" + self.headers.get("Host", ""):
            return self.risposta(403, {"errore": "origine non consentita"})
        percorso = self.path.split("?", 1)[0]
        if percorso == "/api/accedi":
            return self.accedi()
        if not self.sbloccato():
            return self.risposta(401, {"errore": "serve il codice allenatore: riapri la pagina e inseriscilo"})
        if percorso == "/api/salva":
            return self.salva()
        if percorso == "/api/lavagne":
            return self.salva_privato("lavagne")
        if percorso == "/api/avversari":
            return self.salva_privato("avversari")
        if percorso == "/api/ripristina":
            return self.ripristina()
        if percorso == "/api/pubblica":
            return self.pubblica()
        return self.risposta(404, {"errore": "non trovato"})

    def accedi(self):
        ip = self.client_address[0]
        quanti, da = errori.get(ip, (0, 0))
        if quanti >= TENTATIVI_MAX and time.time() - da < BLOCCO:
            return self.risposta(429, {"errore": "troppi codici sbagliati: riprova tra 15 minuti"})
        try:
            n = int(self.headers.get("Content-Length", "0"))
            codice = str(json.loads(self.rfile.read(min(max(n, 0), 1000)).decode("utf-8")).get("codice", "")).strip()
        except (ValueError, UnicodeDecodeError, AttributeError):
            codice = ""
        a = leggi_accesso()
        if not secrets.compare_digest(codice, a["codice"]):
            errori[ip] = (quanti + 1 if time.time() - da < BLOCCO else 1, time.time())
            return self.risposta(403, {"errore": "codice sbagliato"})
        errori.pop(ip, None)
        chiave = secrets.token_urlsafe(32)
        a["chiavi"] = (a["chiavi"] + [chiave])[-20:]
        scrivi_accesso(a)
        corpo = json.dumps({"ok": True}).encode("utf-8")
        self.send_response(200)
        self.send_header("Content-Type", "application/json; charset=utf-8")
        self.send_header("Content-Length", str(len(corpo)))
        self.send_header("Cache-Control", "no-store")
        self.send_header("Set-Cookie", f"{COOKIE}={chiave}; Path=/; Max-Age=31536000; HttpOnly; SameSite=Strict")
        self.end_headers()
        self.wfile.write(corpo)

    def salva(self):
        try:
            n = int(self.headers.get("Content-Length", "0"))
            if n <= 0 or n > MAX_BYTES:
                raise ValueError("dimensione non valida")
            dati = json.loads(self.rfile.read(n).decode("utf-8"))
            valida(dati)
        except (ValueError, UnicodeDecodeError) as e:
            return self.risposta(400, {"errore": f"dati non validi: {e}"})
        fai_backup(DATI, "schemi")
        tmp = DATI.with_suffix(".tmp")
        tmp.write_text(json.dumps(dati, ensure_ascii=False, indent=1), "utf-8")
        os.replace(tmp, DATI)
        return self.risposta(200, {"ok": True})

    def salva_privato(self, chiave):
        try:
            n = int(self.headers.get("Content-Length", "0"))
            if n <= 0 or n > MAX_BYTES:
                raise ValueError("dimensione non valida")
            dati = json.loads(self.rfile.read(n).decode("utf-8"))
            if not isinstance(dati, dict) or not isinstance(dati.get(chiave), list):
                raise ValueError("formato non valido")
        except (ValueError, UnicodeDecodeError) as e:
            return self.risposta(400, {"errore": f"dati non validi: {e}"})
        f = PRIVATI[chiave]
        fai_backup(f, chiave)
        tmp = f.with_suffix(".tmp")
        tmp.write_text(json.dumps(dati, ensure_ascii=False), "utf-8")
        os.replace(tmp, f)
        return self.risposta(200, {"ok": True})

    def da_pubblicare(self):
        # il confronto lo fa la pagina, che normalizza gli schemi come quando li mostra
        sito = pubblicato()
        return self.risposta(200, {"noto": sito is not None, "sito": sito})

    def elenco_backup(self):
        voci = []
        for f in sorted(BACKUP.glob("*.json"), reverse=True) if BACKUP.is_dir() else []:
            if not NOME_BACKUP.match(f.name):
                continue
            tipo, data, ora = f.stem.split("-")
            try:
                d = json.loads(f.read_text("utf-8"))
                elenco = d.get(tipo, [])
                titoli = [str(x.get("titolo") or x.get("nome") or "") for x in elenco][:40]
            except (OSError, ValueError):
                titoli = []
            voci.append({"nome": f.name, "tipo": tipo, "quando": f"{data[:4]}-{data[4:6]}-{data[6:]}T{ora[:2]}:{ora[2:4]}:{ora[4:]}", "titoli": titoli, "n": len(titoli)})
        return self.risposta(200, {"copie": voci})

    def ripristina(self):
        try:
            n = int(self.headers.get("Content-Length", "0"))
            nome = str(json.loads(self.rfile.read(min(max(n, 0), 1000)).decode("utf-8")).get("nome", ""))
        except (ValueError, UnicodeDecodeError, AttributeError):
            nome = ""
        if not NOME_BACKUP.match(nome) or not (BACKUP / nome).is_file():
            return self.risposta(404, {"errore": "copia non trovata"})
        dati = json.loads((BACKUP / nome).read_text("utf-8"))
        prefisso = nome.split("-")[0]
        destinazione = DATI if prefisso == "schemi" else PRIVATI[prefisso]
        if prefisso == "schemi":
            valida(dati)
        fai_backup(destinazione, prefisso, forza=True)  # la versione attuale resta recuperabile
        tmp = destinazione.with_suffix(".tmp")
        tmp.write_text(json.dumps(dati, ensure_ascii=False, indent=1 if prefisso == "schemi" else None), "utf-8")
        os.replace(tmp, destinazione)
        return self.risposta(200, {"ok": True, "dati": dati})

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
    leggi_accesso()
    # in ascolto anche sul Wi-Fi di casa, per modificare dal telefono (con codice)
    srv = ThreadingHTTPServer(("0.0.0.0", PORT), Gestore)
    srv.address_family = socket.AF_INET
    print(f"Futsal Schemi su http://localhost:{PORT} e, dal telefono, {' '.join(indirizzi())}", flush=True)
    srv.serve_forever()
