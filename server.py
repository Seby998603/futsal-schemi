#!/usr/bin/env python3
"""Server locale di Futsal Schemi.

- Serve l'app su http://localhost:5078 in modalità allenatore (editor attivo).
- Dal telefono, sullo stesso Wi-Fi: http://<nome-del-mac>.local:5078, sbloccato una volta
  con il codice allenatore (lo mostra il Mac, pulsante «Telefono» nell'elenco).
  Il codice e gli accessi stanno fuori dal repository, così non finiscono mai su GitHub.
- POST /api/salva    -> scrive schemi.json (con copia di backup in backup/)
- POST /api/pubblica -> esegue pubblica.sh (git push verso GitHub Pages)
- POST /api/allenatore -> salva allenatore.json: la chiave GitHub cifrata con la password
  dell'allenatore (cifrata nella pagina: la password non arriva mai qui)
Sul sito i giocatori guardano soltanto; l'allenatore, con la password, salva direttamente su GitHub.
Ogni 90 secondi il Mac prende da GitHub le modifiche fatte dal sito e le unisce alle sue (unisci.py).
"""
import ipaddress
import json
import os
import re
import secrets
import socket
import hashlib
import subprocess
import threading
import time
from http.cookies import SimpleCookie
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path

from unisci import unisci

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
           "/stemma.png": "stemma.png", "/icona-192.png": "icona-192.png", "/apple-touch-icon.png": "apple-touch-icon.png",
           "/allenatore.json": "allenatore.json"}
ALLENATORE = DATI.parent / "allenatore.json"
SINCRONIZZA = os.environ.get("FUTSAL_SINCRONIZZA", "1") == "1" and DATI == ROOT / "schemi.json"
blocco_dati = threading.Lock()   # salvataggi e allineamento con GitHub uno alla volta
versioni = {}                     # impronta -> contenuto di schemi.json visto di recente (per unire)
stato_sinc = {"quando": 0, "errore": ""}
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


def impronta(b):
    return hashlib.sha256(b).hexdigest()[:16]


def ricorda(b):
    """Tiene le ultime versioni lette o scritte: servono a unire un salvataggio fatto su dati vecchi."""
    v = impronta(b)
    versioni[v] = b
    while len(versioni) > 40:
        versioni.pop(next(iter(versioni)))
    return v


def scrivi_dati(dati):
    tmp = DATI.with_suffix(".tmp")
    corpo = json.dumps(dati, ensure_ascii=False, indent=1).encode("utf-8")
    tmp.write_bytes(corpo)
    os.replace(tmp, DATI)
    return ricorda(corpo)


def trova_versione(v):
    """Contenuto di schemi.json con questa impronta: in memoria o, dopo un riavvio del server, tra le copie in backup/."""
    if v in versioni:
        return versioni[v]
    for f in sorted(BACKUP.glob("schemi-*.json"), reverse=True) if BACKUP.is_dir() else []:
        b = f.read_bytes()
        if impronta(b) == v:
            return b
    return None


def toglie_qualcosa(prima, dopo, chiave):
    """Vero se il salvataggio elimina elementi: in quel caso la copia in Cronologia si fa sempre."""
    try:
        vecchi = json.loads(prima).get(chiave) or []
    except (ValueError, AttributeError):
        return False
    ids = {x.get("id") for x in dopo.get(chiave) or [] if isinstance(x, dict)}
    return any(isinstance(x, dict) and x.get("id") not in ids for x in vecchi)


def git(*args, timeout=60):
    return subprocess.run(["git", *args], cwd=ROOT, capture_output=True, text=True, timeout=timeout)


def prepara_git():
    # schemi.json si unisce schema per schema anche dentro git (pubblica.sh, merge)
    git("config", "merge.schemi.name", "unione degli schemi")
    git("config", "merge.schemi.driver", f"/usr/bin/python3 {ROOT / 'unisci.py'} %O %A %B")


def sincronizza():
    """Porta sul Mac le modifiche pubblicate dall'allenatore dal sito, tenendo quelle fatte qui."""
    with blocco_dati:
        if git("fetch", "-q", "origin", "main").returncode != 0:
            stato_sinc["errore"] = "GitHub non raggiungibile"
            return False
        stato_sinc["errore"] = ""
        if git("merge-base", "--is-ancestor", "origin/main", "HEAD").returncode == 0:
            return False  # niente di nuovo sul sito
        sporco = git("status", "--porcelain", "--", "schemi.json").stdout.strip() != ""
        mio_b = DATI.read_bytes()
        fai_backup(DATI, "schemi", forza=True)
        if sporco:
            git("checkout", "--", "schemi.json")
        r = git("merge", "-q", "--no-edit", "origin/main")
        if r.returncode != 0:
            git("merge", "--abort")
            DATI.write_bytes(mio_b)
            stato_sinc["errore"] = "unione con il sito non riuscita: " + (r.stderr.strip().splitlines() or [""])[-1]
            return False
        if sporco:
            base = git("show", "HEAD@{1}:schemi.json").stdout  # com'era prima dell'unione
            try:
                unito = unisci(json.loads(base) if base else None, json.loads(mio_b), json.loads(DATI.read_text("utf-8")))
                scrivi_dati(unito)
            except ValueError:
                DATI.write_bytes(mio_b)
        ricorda(DATI.read_bytes())
        stato_sinc["quando"] = time.time()
        return True


def ciclo_sincronizza():
    while True:
        try:
            sincronizza()
        except Exception as e:  # mai fermare il server per questo
            stato_sinc["errore"] = str(e)
        time.sleep(int(os.environ.get("FUTSAL_SINC_OGNI", "90")))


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
            if not self.sbloccato():
                return self.risposta(200, {"editor": False, "codice": True})
            return self.risposta(200, {"editor": True, "versione": impronta(DATI.read_bytes()) if DATI.is_file() else "",
                                       "sinc": stato_sinc["errore"]})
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
        file = DATI if nome == "schemi.json" else ALLENATORE if nome == "allenatore.json" else ROOT / nome if nome else None
        if not file or not file.is_file():
            return self.risposta(404, {"errore": "non trovato"})
        dati = file.read_bytes()
        self.send_response(200)
        if file == DATI:
            self.send_header("X-Versione", ricorda(dati))
        self.send_header("Content-Type", TIPI.get(Path(nome).suffix, "application/octet-stream"))
        self.send_header("Content-Length", str(len(dati)))
        self.send_header("Cache-Control", "no-store")
        self.end_headers()
        self.wfile.write(dati)

    def do_HEAD(self):
        self.risposta(404, {"errore": "non trovato"})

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
        if percorso == "/api/allenatore":
            if not self.host_locale():
                return self.risposta(403, {"errore": "si imposta solo dal Mac"})
            return self.allenatore()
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
            base = dati.pop("_base", None) if isinstance(dati, dict) else None
            valida(dati)
        except (ValueError, UnicodeDecodeError) as e:
            return self.risposta(400, {"errore": f"dati non validi: {e}"})
        with blocco_dati:
            ora = DATI.read_bytes() if DATI.is_file() else b""
            unito = False
            # la pagina lavorava su una versione vecchia (es. nel frattempo sono arrivate modifiche dal sito): si unisce
            vecchia = trova_versione(base) if base and ora and base != impronta(ora) else None
            if vecchia:
                try:
                    dati = unisci(json.loads(vecchia), dati, json.loads(ora))
                    unito = True
                except ValueError:
                    pass
            fai_backup(DATI, "schemi", forza=bool(ora) and (toglie_qualcosa(ora, dati, "schemi") or toglie_qualcosa(ora, dati, "partite")))
            v = scrivi_dati(dati)
        return self.risposta(200, {"ok": True, "versione": v, **({"dati": dati} if unito else {})})

    def allenatore(self):
        try:
            n = int(self.headers.get("Content-Length", "0"))
            dati = json.loads(self.rfile.read(min(max(n, 0), 20000)).decode("utf-8")).get("dati")
            if dati is not None:
                if not isinstance(dati, dict) or not all(isinstance(dati.get(k), str) and dati[k] for k in ("sale", "iv", "cifrato")) \
                        or not isinstance(dati.get("iterazioni"), int) or dati["iterazioni"] < 100000:
                    raise ValueError("formato non valido")
                dati = {"versione": 1, "sale": dati["sale"], "iv": dati["iv"], "iterazioni": dati["iterazioni"], "cifrato": dati["cifrato"]}
        except (ValueError, UnicodeDecodeError, AttributeError) as e:
            return self.risposta(400, {"errore": f"dati non validi: {e}"})
        if dati is None:
            ALLENATORE.unlink(missing_ok=True)
        else:
            ALLENATORE.write_text(json.dumps(dati, indent=1), "utf-8")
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
        with blocco_dati:
            fai_backup(f, chiave, forza=f.is_file() and toglie_qualcosa(f.read_bytes(), dati, chiave))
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
                titoli = [str(x.get("titolo") or x.get("nome") or "") for x in elenco]
            except (OSError, ValueError):
                titoli = []
            voci.append({"nome": f.name, "tipo": tipo, "quando": f"{data[:4]}-{data[4:6]}-{data[6:]}T{ora[:2]}:{ora[2:4]}:{ora[4:]}", "titoli": titoli[:40], "n": len(titoli)})
        return self.risposta(200, {"copie": voci})

    def ripristina(self):
        try:
            n = int(self.headers.get("Content-Length", "0"))
            nome = str(json.loads(self.rfile.read(min(max(n, 0), 1000)).decode("utf-8")).get("nome", ""))
        except (ValueError, UnicodeDecodeError, AttributeError):
            nome = ""
        if not NOME_BACKUP.match(nome) or not (BACKUP / nome).is_file():
            return self.risposta(404, {"errore": "copia non trovata"})
        prefisso = nome.split("-")[0]
        destinazione = DATI if prefisso == "schemi" else PRIVATI[prefisso]
        try:
            dati = json.loads((BACKUP / nome).read_text("utf-8"))
            if prefisso == "schemi":
                valida(dati)
        except (OSError, ValueError):
            return self.risposta(400, {"errore": "questa copia è rovinata"})
        with blocco_dati:
            if prefisso == "schemi" and "partite" not in dati and DATI.is_file():
                # copia di prima che esistessero le distinte: restano quelle di adesso
                dati["partite"] = json.loads(DATI.read_text("utf-8")).get("partite", [])
            fai_backup(destinazione, prefisso, forza=True)  # la versione attuale resta recuperabile
            if prefisso == "schemi":
                versione = scrivi_dati(dati)
            else:
                versione = ""
                tmp = destinazione.with_suffix(".tmp")
                tmp.write_text(json.dumps(dati, ensure_ascii=False), "utf-8")
                os.replace(tmp, destinazione)
        return self.risposta(200, {"ok": True, "dati": dati, "versione": versione})

    def pubblica(self):
        try:
            sincronizza()  # prima si prendono le modifiche fatte dal sito, poi si pubblica
            with blocco_dati:  # niente salvataggi a metà mentre git raccoglie i file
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
    if SINCRONIZZA:
        prepara_git()
        threading.Thread(target=ciclo_sincronizza, daemon=True).start()
    # in ascolto anche sul Wi-Fi di casa, per modificare dal telefono (con codice)
    srv = ThreadingHTTPServer(("0.0.0.0", PORT), Gestore)
    srv.address_family = socket.AF_INET
    print(f"Futsal Schemi su http://localhost:{PORT} e, dal telefono, {' '.join(indirizzi())}", flush=True)
    srv.serve_forever()
