"""E7 · Busca las cifras clave en todos los entregables, comprueba que cada archivo abre y lista los [PENDIENTE].
Salida: entregables/08_Revision_final/Verificacion_cifras.md (y resumen en consola).
Requisitos: python-docx, python-pptx, openpyxl, pypdf."""
import glob, os, re, sys
sys.path.insert(0, os.path.dirname(__file__))
from cifras import DATA, ROOT, f, raw, num, cifra
import docx, openpyxl, pptx, pypdf

ENT = os.path.join(ROOT, "entregables")
EQ, MO = DATA["activoPriorizado"]["equipo"], DATA["activoPriorizado"]["modo"]
ECO = f"eco:{EQ}|{MO}"

# Cifra clave: (nombre, id, texto con formato es-CL que debe aparecer)
CLAVE = [
    ("Filas recibidas", "cal.recibidas", f("cal.recibidas")),
    ("Filas tratadas", "cal.tratadas", f("cal.tratadas")),
    ("Exclusiones (fin < inicio)", "cal.fin_invertido", f("cal.fin_invertido")),
    ("Avisos de la cohorte", "coh.avisos", f("coh.avisos")),
    ("Detención de la cohorte (h)", "coh.detencion", f("coh.detencion", dec=1)),
    ("Costo de la cohorte (CLP)", "coh.costo", f("coh.costo", dec=0)),
    ("Pendientes al corte", "coh.pendientes", f("coh.pendientes")),
    ("Corte N/Q", "ma.cutN", f("ma.cutN", dec=2)),
    ("Corte D/N", "ma.cutD", f("ma.cutD", dec=2)),
    ("Líder Pareto frecuencia", "ma.lider.frecuencia", raw("ma.lider.frecuencia")),
    ("Líder Pareto detención", "ma.lider.detencion", raw("ma.lider.detencion")),
    (f"Riesgo {EQ}", f"esc:{EQ}.riesgo", f(f"esc:{EQ}.riesgo")),
    (f"Ruta K08-01", "rcm:K08-01.ruta", raw("rcm:K08-01.ruta")),
    (f"Política K08-02", "rcm:K08-02.politica", raw("rcm:K08-02.politica")),
    ("Backlog listo Instrumentación", "bl:Instrumentación.listo", f("bl:Instrumentación.listo", dec=2)),
    ("H1 (h/año)", ECO + ".H1", f(ECO + ".H1", dec=2)),
    ("Beneficio neto (CLP/año)", ECO + ".beneficio", f(ECO + ".beneficio", dec=0)),
    ("Avisos de la cohorte con lote", "coh.avisos", f("coh.avisos", "lote")),
    ("Detención con lote (h)", "coh.detencion", f("coh.detencion", "lote", dec=1)),
]


def texto_de(ruta):
    ext = os.path.splitext(ruta)[1].lower()
    if ext == ".docx":
        d = docx.Document(ruta)
        partes = [p.text for p in d.paragraphs] + [c.text for t in d.tables for r in t.rows for c in r.cells]
        return "\n".join(partes), f"DOCX · {len(d.paragraphs)} párrafos, {len(d.tables)} tablas, {len(d.inline_shapes)} imágenes"
    if ext == ".pptx":
        p = pptx.Presentation(ruta)
        partes = []
        for s in p.slides:
            for sh in s.shapes:
                if sh.has_text_frame:
                    partes.append(sh.text_frame.text)
                if sh.has_table:
                    partes += [c.text for r in sh.table.rows for c in r.cells]
            partes.append(s.notes_slide.notes_text_frame.text)
        return "\n".join(partes), f"PPTX · {len(p.slides)} láminas"
    if ext == ".pdf":
        r = pypdf.PdfReader(ruta)
        return "\n".join(pg.extract_text() or "" for pg in r.pages), f"PDF · {len(r.pages)} páginas"
    if ext == ".xlsx":
        wb = openpyxl.load_workbook(ruta, data_only=True)
        n = sum(ws.max_row for ws in wb.worksheets)
        return "", f"XLSX · {len(wb.sheetnames)} hojas, {n} filas"
    if ext in (".md", ".csv", ".json"):
        t = open(ruta, encoding="utf-8-sig").read()
        return t, f"{ext[1:].upper()} · {len(t.splitlines())} líneas"
    if ext == ".png":
        from PIL import Image
        im = Image.open(ruta); im.verify()
        return "", f"PNG · {Image.open(ruta).size[0]}×{Image.open(ruta).size[1]}"
    return "", "—"


def norm(t):
    t = t.replace("−", "-").replace("\xa0", " ")
    return re.sub(r"\s+", " ", t)


archivos = sorted(p for p in glob.glob(os.path.join(ENT, "**", "*"), recursive=True) if os.path.isfile(p) and "08_Revision_final" not in p)
abre, textos, pend = [], {}, {}
for a in archivos:
    rel = os.path.relpath(a, ENT)
    try:
        t, info = texto_de(a)
        abre.append((rel, "Abre", info))
        textos[rel] = norm(t)
        pend[rel] = re.findall(r"\[PENDIENTE[^\]]*\]", t)
    except Exception as e:  # noqa
        abre.append((rel, "NO ABRE", str(e)[:80]))

DOCS = {"Informe": "05_Informe/Informe_final.pdf", "Síntesis": "05_Informe/Sintesis_ejecutiva.pdf", "Guion": "06_Video/Guion_video.md", "Diapositivas": "07_Diapositivas/Presentacion_ACT010-B.pptx", "Prueba lote": "03_Validacion/Prueba_lote.md", "Tabla concordancia": "03_Validacion/Tabla_concordancia.pdf"}
filas, incons = [], []
for nombre, id_, txt in CLAVE:
    c = cifra(id_)
    ver = "lote" if "con lote" in nombre else "base"
    exc, pla = c[ver]["excel"], c[ver]["plataforma"]
    est = c[ver]["estado"] if c[ver]["estado"] not in ("Sin control en el libro",) else "Sin control"
    pres = []
    for etq, rel in DOCS.items():
        t = textos.get(rel, "")
        pres.append("✓" if norm(str(txt)) in t else "—")
    filas.append([nombre, str(txt), est, *pres])
    if est not in ("Coincide", "Sin control"):
        incons.append(f"{nombre}: Excel {exc} vs plataforma {pla} ({est})")

md = ["# Verificación cruzada de cifras", "", f"Generado por `herramientas/entregables/verificar_cifras.py` sobre `entregables/` (commit de trabajo). Excel y app: `00_cifras_verificadas.json` (valor guardado del libro vs. motor). Documentos: búsqueda del valor con formato es-CL en el texto extraído (PDF del informe, síntesis y tabla; MD del guion y del lote; PPTX con notas).", "",
      "✓ = la cifra aparece con ese valor · — = el documento no la cita (no es una contradicción).", "",
      "| Cifra | Valor | Excel vs app | " + " | ".join(DOCS) + " |", "|---|---|---|" + "---|" * len(DOCS)]
md += ["| " + " | ".join(r) + " |" for r in filas]
md += ["", f"**Diferencias Excel vs app entre las cifras clave:** {'ninguna' if not incons else '; '.join(incons)}."]
# Búsqueda de contradicciones: números de cohorte con otro valor junto a «avisos»
contra = []
for rel, t in textos.items():
    for m in re.finditer(r"cohorte[^.]{0,40}?\b(\d{3})\s+avisos", t):
        if m.group(1) not in (f("coh.avisos"), f("coh.avisos", "lote")):
            contra.append(f"{rel}: «{m.group(0)}»")
md += ["", f"**Cifras de cohorte con un valor distinto al verificado:** {'ninguna' if not contra else '; '.join(contra)}.", "", "## Archivos de entregables/", "", "| Archivo | Abre | Detalle |", "|---|---|---|"]
md += [f"| {a} | {b} | {c} |" for a, b, c in abre]
md += ["", "## [PENDIENTE] sin resolver", "", "| Archivo | Cantidad | Marcas |", "|---|---:|---|"]
for rel, ps in pend.items():
    if ps:
        md.append(f"| {rel} | {len(ps)} | {', '.join(sorted(set(ps)))} |")
os.makedirs(os.path.join(ENT, "08_Revision_final"), exist_ok=True)
open(os.path.join(ENT, "08_Revision_final", "Verificacion_cifras.md"), "w", encoding="utf-8").write("\n".join(md) + "\n")
print("archivos", len(abre), "· no abren", sum(1 for x in abre if x[1] != "Abre"))
print("inconsistencias", incons, "contradicciones", contra)
for r in filas:
    print(r)
print("pendientes", {k: len(v) for k, v in pend.items() if v})
