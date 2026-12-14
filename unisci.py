#!/usr/bin/env python3
"""Unione degli schemi quando due persone li hanno cambiati in parallelo
(il Mac e l'allenatore dal sito). Stessa regola usata dalla pagina:

- uno schema cambiato da una parte sola prende quella versione;
- cambiato da entrambe: vince la modifica più recente (campo «aggiornato»);
- cancellato da una parte e cambiato dall'altra: resta quello cambiato;
- rosa: vince chi l'ha cambiata (se entrambi, quella di chi pubblica dopo);
- distinte delle partite: come gli schemi.

Usato anche da git come «merge driver» per schemi.json:
    python3 unisci.py %O %A %B   (antenato, nostra versione, loro versione)
"""
import json
import sys


def canon(x):
    return json.dumps(x, sort_keys=True, ensure_ascii=False, separators=(",", ":"))


def unisci(base, mio, loro):
    base = base or {"schemi": []}
    b = {s["id"]: s for s in base.get("schemi", [])}
    m = {s["id"]: s for s in mio.get("schemi", [])}
    l = {s["id"]: s for s in loro.get("schemi", [])}
    tenuti = {}
    for i in list(dict.fromkeys([*l, *m, *b])):
        sb, sm, sl = b.get(i), m.get(i), l.get(i)
        if canon(sm) == canon(sb):
            scelto = sl
        elif canon(sl) == canon(sb):
            scelto = sm
        elif sm is None or sl is None:
            scelto = sm or sl
        else:
            scelto = sm if str(sm.get("aggiornato", "")) >= str(sl.get("aggiornato", "")) else sl
        if scelto is not None:
            tenuti[i] = scelto
    ordine_b = [s["id"] for s in base.get("schemi", [])]
    ordine_m = [s["id"] for s in mio.get("schemi", [])]
    ordine_l = [s["id"] for s in loro.get("schemi", [])]
    # l'ordine scelto da chi l'ha cambiato; i nuovi in fondo
    primo = ordine_m if ordine_m != ordine_b and ordine_l == ordine_b else ordine_l
    ordine = [i for i in dict.fromkeys([*primo, *ordine_l, *ordine_m]) if i in tenuti]
    out = dict(loro)
    out["schemi"] = [tenuti[i] for i in ordine]
    rb, rm = canon(base.get("rosa")), canon(mio.get("rosa"))
    out["rosa"] = loro.get("rosa") if rm == rb else mio.get("rosa")
    if out["rosa"] is None:
        out.pop("rosa")
    # distinte delle partite: stessa regola degli schemi
    if "partite" in mio or "partite" in loro:
        out["partite"] = unisci({"schemi": base.get("partite", [])}, {"schemi": mio.get("partite", [])}, {"schemi": loro.get("partite", [])})["schemi"]
    return out


def leggi(p):
    try:
        with open(p, encoding="utf-8") as f:
            return json.load(f)
    except (OSError, ValueError):
        return None


if __name__ == "__main__":
    o, a, b = sys.argv[1:4]
    mio, loro = leggi(a), leggi(b)
    if mio is None or loro is None:
        sys.exit(1)  # file illeggibile: git segnala il conflitto
    with open(a, "w", encoding="utf-8") as f:
        f.write(json.dumps(unisci(leggi(o), mio, loro), ensure_ascii=False, indent=1))
