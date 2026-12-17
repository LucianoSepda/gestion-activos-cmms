"""Lectura de entregables/00_cifras_verificadas.json para los generadores de documentos.
Toda cifra de los entregables pasa por aquí: si no está en el JSON, se escribe [PENDIENTE]."""
import json, os

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", ".."))
DATA = json.load(open(os.path.join(ROOT, "entregables", "00_cifras_verificadas.json"), encoding="utf-8"))
_IDX = {c["id"]: c for c in DATA["cifras"]}
PEND = "[PENDIENTE]"


def raw(id_, version="base", lado="plataforma"):
    c = _IDX.get(id_)
    if not c:
        return None
    v = c[version][lado]
    return None if v in (None, "PENDIENTE") else v


def num(x, dec=None):
    """Formato es-CL: miles con punto y decimales con coma."""
    if x is None:
        return PEND
    if isinstance(x, str):
        return x
    if dec is None:
        dec = 0 if float(x).is_integer() else 6
    s = f"{x:,.{dec}f}"
    s = s.replace(",", "§").replace(".", ",").replace("§", ".")
    if "," in s and dec > 0:
        s = s.rstrip("0").rstrip(",") if dec == 6 else s
    return s


def f(id_, version="base", dec=None, lado="plataforma"):
    return num(raw(id_, version, lado), dec)


def pct(id_, version="base", dec=1):
    v = raw(id_, version)
    return PEND if v is None else num(v * 100, dec) + " %"


def estado(id_):
    c = _IDX.get(id_)
    return "—" if not c else c["base"]["estado"] if c["base"]["estado"] != "No aplica" else c["lote"]["estado"]


def cifra(id_):
    return _IDX.get(id_)


def ruta(id_):
    return next((r for r in DATA["rutasRCM"] if r["id"] == id_), None)
