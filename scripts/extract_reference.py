"""Extrae los valores de control y las decisiones validadas de los libros Excel del grupo.

Uso (desarrollo, no se necesita para abrir la app):
    python3 -m venv .venv && .venv/bin/pip install openpyxl
    .venv/bin/python -I scripts/extract_reference.py          # o: npm run ref:extract

Entradas (referencia de comparación, NO datos de entrada de la app):
    referencia/01_Gestion_Activos_Excel_Base.xlsx      -> tests/reference/excel_base.json
    referencia/02_Gestion_Activos_Ensayo_Lote.xlsx     -> tests/reference/excel_lote.json
    (ambos)                                            -> src/case/decisiones_excel.json

openpyxl lee los valores GUARDADOS por Excel; no recalcula fórmulas. Si el libro
cambia, ábralo en Excel, guárdelo (para actualizar los valores) y vuelva a ejecutar.
"""
import datetime as dt
import hashlib
import json
import os
import sys

import openpyxl

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
REF = os.path.join(ROOT, "referencia")
BASE = "01_Gestion_Activos_Excel_Base.xlsx"
LOTE = "02_Gestion_Activos_Ensayo_Lote.xlsx"

H, CLP, EXACT = 0.000001, 1, 0


def tol_for(unit, kind):
    if kind != "numero":
        return EXACT
    if unit in ("CLP", "CLP/año", "CLP/aviso", "CLP/h"):
        return CLP
    if unit in ("h", "h/año", "h/aviso", "avisos/modo", "fallas/1.000 h", "fracción", "semanas", "HH", "proporción"):
        return H
    return EXACT


def norm(v):
    if isinstance(v, dt.datetime):
        return v.strftime("%Y-%m-%d") if (v.hour, v.minute) == (0, 0) else v.strftime("%Y-%m-%d %H:%M")
    if isinstance(v, dt.time):
        return v.strftime("%H:%M")
    if isinstance(v, str):
        return v.strip()
    return v


class Book:
    def __init__(self, fname, etiqueta, version):
        self.path = os.path.join(REF, fname)
        self.fname, self.etiqueta, self.version = fname, etiqueta, version
        self.wb = openpyxl.load_workbook(self.path, data_only=True)
        self.items = []
        with open(self.path, "rb") as f:
            self.sha = hashlib.sha256(f.read()).hexdigest()

    def v(self, sheet, cell):
        return norm(self.wb[sheet][cell].value)

    def add(self, id, grupo, prueba, sheet, cell, unidad, poblacion, valor=None, tipo=None):
        val = self.v(sheet, cell) if valor is None else valor
        if val is None:
            raise SystemExit(f"{self.fname} {sheet}!{cell} vacío (¿libro sin valores guardados?)")
        kind = tipo or ("numero" if isinstance(val, (int, float)) and not isinstance(val, bool) else "texto")
        self.items.append(dict(id=id, grupo=grupo, prueba=prueba, libro=self.fname, etiqueta=self.etiqueta, version=self.version,
                               hoja=sheet, celda=cell, unidad=unidad, poblacion=poblacion, tipo=kind, valor=val,
                               tolerancia=tol_for(unidad, kind)))

    def column(self, sheet, col, r0, r1):
        return [norm(self.wb[sheet][f"{col}{r}"].value) for r in range(r0, r1 + 1) if self.wb[sheet][f"{col}{r}"].value not in (None, "")]

    def rows(self, sheet, r0, r1, cols):
        out = []
        for r in range(r0, r1 + 1):
            vals = {c: norm(self.wb[sheet][f"{c}{r}"].value) for c in cols}
            if vals[cols[0]] not in (None, ""):
                out.append((r, vals))
        return out

    def dump(self, out):
        data = dict(libro=self.fname, etiqueta=self.etiqueta, version=self.version, sha256=self.sha,
                    nota="Valores guardados por Excel (openpyxl, sin recalcular). Solo para pruebas y la vista Validación.",
                    controles=self.items)
        with open(out, "w", encoding="utf-8") as f:
            json.dump(data, f, ensure_ascii=False, indent=1)
        print(f"{os.path.relpath(out, ROOT)}: {len(self.items)} controles")


def modes_block(b, sheet, r0, r1, prefix, pop, cut_cells=None):
    for r, v in b.rows(sheet, r0, r1, ["A", "B", "C", "D", "F"]):
        m = v["A"]
        b.add(f"{prefix}:{m}.avisos", "Malos actores", f"{m} · avisos", sheet, f"B{r}", "avisos", pop)
        b.add(f"{prefix}:{m}.detencion", "Malos actores", f"{m} · detención", sheet, f"C{r}", "h", pop)
        b.add(f"{prefix}:{m}.costo", "Malos actores", f"{m} · costo", sheet, f"D{r}", "CLP", pop)
        b.add(f"{prefix}:{m}.cuadrante", "Malos actores", f"{m} · cuadrante Jack Knife", sheet, f"F{r}", "cuadrante", pop)


def order_block(b, sheet, cols, r0, r1, prefix, pop):
    for crit, col in zip(("frecuencia", "detencion", "costo"), cols):
        lst = b.column(sheet, col, r0, r1)
        b.add(f"{prefix}.orden.{crit}", "Malos actores", f"Orden del Pareto por {crit}", sheet, f"{col}{r0}:{col}{r1}", "modos", pop, valor=lst, tipo="lista")


def base_book():
    b = Book(BASE, "Excel Base", "Base")
    P = "Historial CSV 00, base"
    cd = "Control_Datos"
    for id, cell, prueba, unit in [
        ("cal.recibidas", "B5", "Filas recibidas", "filas"), ("cal.tratadas", "C5", "Filas tratadas", "filas"),
        ("cal.ot_unicas", "C6", "OT únicas en la base tratada", "OT"), ("cal.avisos_unicos", "C7", "Avisos únicos en la base tratada", "avisos"),
        ("cal.duplicados", "B8", "Duplicados exactos", "filas"), ("cal.fin_invertido", "B9", "Fin anterior al inicio", "filas"),
        ("cal.det_mayor_original", "B10", "Detención > duración (original)", "filas"), ("cal.det_mayor_tratado", "C10", "Detención > duración (tratado)", "filas"),
        ("cal.correctivo_sin_dato", "B11", "Correctivos sin aviso o modo", "filas"), ("coh.pendientes", "C12", "Avisos sin cierre al corte", "avisos"),
        ("coh.avisos", "C13", "Avisos cerrados de cohorte", "avisos"), ("coh.detencion", "C14", "Detención de cohorte", "h"),
        ("coh.costo", "C15", "Costo directo de cohorte", "CLP"), ("cal.fin_igual", "C18", "Fin igual al inicio", "filas"),
        ("cal.fin_vacio", "C19", "Fin vacío", "filas"), ("coh.candidatas", "C20", "Candidatas 2025", "filas"),
    ]:
        b.add(id, "Calidad y cohorte", prueba, cd, cell, unit, P)
    for id, cell, prueba, unit in [("tab.avisos", "C5", "Tablero sin filtros · avisos", "avisos"), ("tab.detencion", "D5", "Tablero sin filtros · detención", "h"), ("tab.costo", "E5", "Tablero sin filtros · costo", "CLP")]:
        b.add(id, "Calidad y cohorte", prueba, "Tablero", cell, unit, "Cohorte 2025, todos los meses y familias")
    for r, v in b.rows("Tablero", 11, 22, ["A", "B", "C", "D"]):
        m = v["A"]
        b.add(f"mes:{m}.avisos", "Tendencia", f"{m} · avisos", "Tablero", f"B{r}", "avisos", "Cohorte por mes de creación")
        b.add(f"mes:{m}.detencion", "Tendencia", f"{m} · detención", "Tablero", f"C{r}", "h", "Cohorte por mes de creación")
        b.add(f"mes:{m}.costo", "Tendencia", f"{m} · costo", "Tablero", f"D{r}", "CLP", "Cohorte por mes de creación")
    b.add("claves.cohorte", "Claves", "Avisos de la cohorte", "Cohorte_2025", "A5:A331", "avisos", "Cohorte 2025", valor=sorted(b.column("Cohorte_2025", "A", 5, 400)), tipo="claves")
    b.add("claves.cohorte_ot", "Claves", "OT de origen de la cohorte", "Cohorte_2025", "I5:I331", "OT", "Cohorte 2025", valor=sorted(b.column("Cohorte_2025", "I", 5, 400)), tipo="claves")
    b.add("claves.exclusiones", "Claves", "OT excluidas por cronología", "Exclusiones", "A5:A110", "OT", "Fin anterior al inicio", valor=sorted(b.column("Exclusiones", "A", 5, 200)), tipo="claves")
    b.add("claves.pendientes", "Claves", "Avisos pendientes al corte", "Pendientes_corte", "B5:B59", "avisos", "Candidatos sin cierre", valor=sorted(b.column("Pendientes_corte", "B", 5, 200)), tipo="claves")
    ma = "Malos_Actores"
    for id, cell, prueba, unit in [("ma.cutN", "A5", "Corte N/Q", "avisos/modo"), ("ma.cutD", "B5", "Corte D/N", "h/aviso"), ("ma.N", "C5", "N avisos", "avisos"), ("ma.Q", "D5", "Q modos", "modos"), ("ma.D", "E5", "D horas", "h"),
                                   ("ma.lider.frecuencia", "H9", "Líder Pareto frecuencia", "modo"), ("ma.lider.detencion", "K9", "Líder Pareto detención", "modo"), ("ma.lider.costo", "N9", "Líder Pareto costo", "modo")]:
        b.add(id, "Malos actores", prueba, ma, cell, unit, "Cohorte 2025, planta")
    modes_block(b, ma, 9, 50, "modo", "Cohorte 2025, planta")
    order_block(b, ma, ("H", "K", "N"), 9, 50, "ma", "Cohorte 2025, planta")
    for id, cell, prueba, unit in [("bo.cutN", "A5", "Bombas · corte N/Q", "avisos/modo"), ("bo.cutD", "B5", "Bombas · corte D/N", "h/aviso"), ("bo.N", "C5", "Bombas · N avisos", "avisos"), ("bo.Q", "D5", "Bombas · Q modos", "modos"), ("bo.D", "E5", "Bombas · D horas", "h")]:
        b.add(id, "Bombas", prueba, "Bombas", cell, unit, "Familia Bomba centrífuga")
    modes_block(b, "Bombas", 9, 13, "bomba", "Familia Bomba centrífuga")
    order_block(b, "Bombas", ("H", "K", "N"), 9, 13, "bo", "Familia Bomba centrífuga")
    for r, v in b.rows("Modos_por_equipo", 5, 60, ["A", "B"]):
        k = f"meq:{v['A']}|{v['B']}"
        b.add(f"{k}.avisos", "Bombas", f"{v['A']} en {v['B']} · avisos", "Modos_por_equipo", f"C{r}", "avisos", "Bombas, modo y equipo")
        b.add(f"{k}.detencion", "Bombas", f"{v['A']} en {v['B']} · detención", "Modos_por_equipo", f"D{r}", "h", "Bombas, modo y equipo")
        b.add(f"{k}.costo", "Bombas", f"{v['A']} en {v['B']} · costo", "Modos_por_equipo", f"E{r}", "CLP", "Bombas, modo y equipo")
    for r, v in b.rows("Indicadores", 5, 10, ["A"]):
        e = v["A"]
        for col, f, prueba, unit in [("B", "req", "horas requeridas", "h"), ("C", "marcha", "horas de marcha", "h"), ("D", "indisp", "horas indisponibles", "h"), ("E", "eventos", "eventos confirmados", "eventos"),
                                      ("F", "tasa", "tasa de fallas", "fallas/1.000 h"), ("G", "mtbf", "MTBF", "h"), ("H", "disp", "disponibilidad", "fracción")]:
            b.add(f"piloto:{e}.{f}", "Pilotos", f"{e} · {prueba}", "Indicadores", f"{col}{r}", unit, "CSV 02 y 03, 2025")
    for r, v in b.rows("Indicadores", 16, 18, ["A"]):
        t = v["A"]
        b.add(f"tipo:{t}.ot", "Tipos", f"{t} · OT", "Indicadores", f"B{r}", "OT", "Cerradas, creadas y terminadas en 2025")
        b.add(f"tipo:{t}.hh", "Tipos", f"{t} · HH", "Indicadores", f"C{r}", "HH", "Cerradas, creadas y terminadas en 2025")
        b.add(f"tipo:{t}.costo", "Tipos", f"{t} · costo", "Indicadores", f"D{r}", "CLP", "Cerradas, creadas y terminadas en 2025")
        b.add(f"tipo:{t}.fraccion", "Tipos", f"{t} · fracción del costo", "Indicadores", f"E{r}", "proporción", "Cerradas, creadas y terminadas en 2025")
    b.add("coh.dn", "Calidad y cohorte", "Detención media por aviso", "Indicadores", "D21", "h/aviso", "Cohorte 2025")
    b.add("coh.costo_aviso", "Calidad y cohorte", "Costo por aviso", "Indicadores", "D22", "CLP/aviso", "Cohorte 2025")
    for r, v in b.rows("Criticidad_FMECA", 5, 6, ["A", "B"]):
        k = f"esc:{v['A']}"
        for col, f, prueba, unit in [("C", "abc", "A/B/C", "clase"), ("D", "frecuencia", "nivel de frecuencia", "nivel"), ("E", "seguridad", "seguridad", "nivel"), ("F", "ambiente", "ambiente", "nivel"), ("G", "produccion", "producción", "nivel"),
                                      ("H", "riesgo", "riesgo", "puntos"), ("I", "escalamiento", "escalamiento", "texto"), ("J", "eventos", "eventos confirmados 2025", "eventos"), ("K", "clase", "clase", "clase")]:
            b.add(f"{k}.{f}", "Criticidad", f"{v['A']} · {v['B']} · {prueba}", "Criticidad_FMECA", f"{col}{r}", unit, "CSV 01 y 03")
    for r, v in b.rows("Programa", 5, 7, ["A"]):
        e = v["A"]
        for col, f, prueba, unit in [("B", "pendientes", "HH pendientes", "HH"), ("C", "listas", "HH listas", "HH"), ("D", "capacidad", "capacidad semanal", "HH"), ("E", "total", "backlog total", "semanas"), ("F", "listo", "backlog listo", "semanas")]:
            b.add(f"bl:{e}.{f}", "Programa", f"{e} · {prueba}", "Programa", f"{col}{r}", unit, "Semana 05–09/01/2026")
    for r, v in b.rows("Programa", 11, 20, ["A", "D", "E", "F", "H", "I"]):
        o = v["A"]
        b.add(f"ot:{o}.estado", "Programa", f"{o} · estado", "Programa", f"I{r}", "estado", "Programa propuesto")
        if v["I"] == "Programada":
            for col, f, unit in [("D", "fecha", "fecha"), ("E", "inicio", "hora"), ("F", "fin", "hora"), ("H", "hh", "HH")]:
                b.add(f"ot:{o}.{f}", "Programa", f"{o} · {f}", "Programa", f"{col}{r}", unit, "Programa propuesto")
    for r, v in b.rows("Control_OT", 5, 8, ["A", "T"]):
        b.add(f"cot:{v['A']}.resultado", "Programa", f"{v['A']} · comprobación", "Control_OT", f"T{r}", "resultado", "Programa propuesto")
    eq = f"{b.v('Economia', 'B4')}|{b.v('Economia', 'B5')}"
    for id, cell, prueba, unit in [("H0", "B7", "H0 detención histórica", "h/año"), ("C0", "B8", "C0 costo directo histórico", "CLP/año"), ("rf", "B10", "rf", "fracción"), ("rd", "B11", "rd", "fracción"), ("s", "B12", "s", "fracción"),
                                   ("m", "B13", "m margen perdido", "CLP/h"), ("ctrat", "B14", "Costo anual del tratamiento", "CLP/año"), ("H1", "B16", "H1 detención esperada", "h/año"), ("L0", "B17", "L0 pérdida base", "CLP/año"),
                                   ("L1", "B18", "L1 pérdida con intervención", "CLP/año"), ("beneficio", "B19", "Beneficio neto anual", "CLP/año")]:
        b.add(f"eco:{eq}.{id}", "Economía", f"{eq.replace('|', ' · ')} · {prueba}", "Economia", cell, unit, "Cohorte del mismo equipo y modo; supuestos CSV 06")
    b.add(f"eco:{eq}.borde0.H1", "Economía", "Borde: sin mejoras y sin costo · H1", "Economia", "B27", "h/año", "rf = rd = 0, Ctrat = 0")
    b.add(f"eco:{eq}.borde0.beneficio", "Economía", "Borde: sin mejoras y sin costo · beneficio", "Economia", "C27", "CLP/año", "rf = rd = 0, Ctrat = 0")
    b.add(f"eco:{eq}.borde1.H1", "Economía", "Borde: sin mejoras con costo · H1", "Economia", "B28", "h/año", "rf = rd = 0")
    b.add(f"eco:{eq}.borde1.beneficio", "Economía", "Borde: sin mejoras con costo · beneficio", "Economia", "C28", "CLP/año", "rf = rd = 0")
    b.add("seg.linea_base", "Seguimiento", "Línea base del indicador de efecto", "Programa", "B26", "h/año", "Mismo equipo y modo, cohorte 2025")
    b.add("seg.meta", "Seguimiento", "Meta del indicador de efecto", "Programa", "C26", "h/año", "H1 con los supuestos del CSV 06")
    for r in (5, 6):
        i = b.v("Decision_RCM", f"A{r}")
        b.add(f"rcm:{i}.rama", "Decisiones", f"{i} · consecuencia RCM (rama del diagrama)", "Decision_RCM", f"E{r}", "texto", "Respuestas H/S/E/O de Decision_RCM recorridas en Diagrama_RCM_II.pdf")
        b.add(f"rcm:{i}.ruta", "Decisiones", f"{i} · ruta RCM", "Decision_RCM", f"G{r}", "texto", "Respuestas Sí/No de Decision_RCM recorridas en Diagrama_RCM_II.pdf")
    for r in (12, 13):
        i = b.v("Decision_RCM", f"A{r}")
        b.add(f"rcm:{i}.politica", "Decisiones", f"{i} · política (salida del diagrama)", "Decision_RCM", f"B{r}", "texto", "Respuestas Sí/No de Decision_RCM recorridas en Diagrama_RCM_II.pdf")
    return b


def lote_book():
    b = Book(LOTE, "Excel Ensayo Lote", "Base + lote 07")
    pl = "Prueba_Lote"
    for r in range(5, 9):
        n = r - 4
        for col, f, prueba in [("F", "duplicado", "duplicado exacto"), ("G", "aceptada", "aceptada en la base"), ("H", "en_cohorte", "en la cohorte cerrada"), ("I", "en_mezcla", "en la mezcla de OT cerradas"), ("J", "pendiente", "pendiente al corte")]:
            b.add(f"lote:fila{n}.{f}", "Lote 07", f"Registro {n} del lote ({b.v(pl, f'A{r}')}) · {prueba}", pl, f"{col}{r}", "indicador 0/1", "CSV 07 sobre la base")
    for id, cell, prueba, unit in [("cal.tratadas", "C12", "Filas aceptadas", "filas"), ("coh.avisos", "C13", "Avisos cerrados", "avisos"), ("coh.detencion", "C14", "Detención de cohorte", "h"), ("coh.costo", "C15", "Costo directo", "CLP"),
                                   ("coh.pendientes", "C16", "Avisos pendientes", "avisos"), ("mezcla.ot", "C17", "OT de la mezcla", "OT"), ("cal.duplicados", "C18", "Duplicados exactos", "filas"), ("ma.cutN", "C19", "Corte N/Q", "avisos/modo"),
                                   ("ma.cutD", "C20", "Corte D/N", "h/aviso"), ("piloto:U-600-P-009.tasa", "C21", "Tasa U-600-P-009", "fallas/1.000 h"), ("piloto:U-600-P-009.disp", "C22", "Disponibilidad U-600-P-009", "fracción")]:
        b.add(id, "Lote 07", prueba, pl, cell, unit, "Base + lote 07")
    modes_block(b, "Diagnostico_Lote", 5, 46, "modo", "Cohorte con lote, planta")
    order_block(b, "Diagnostico_Lote", ("H", "K", "N"), 5, 46, "ma", "Cohorte con lote, planta")
    for r, v in b.rows("Diagnostico_Lote", 50, 61, ["A"]):
        m = v["A"]
        b.add(f"mes:{m}.avisos", "Tendencia", f"{m} · avisos", "Diagnostico_Lote", f"B{r}", "avisos", "Cohorte con lote por mes")
        b.add(f"mes:{m}.detencion", "Tendencia", f"{m} · detención", "Diagnostico_Lote", f"C{r}", "h", "Cohorte con lote por mes")
        b.add(f"mes:{m}.costo", "Tendencia", f"{m} · costo", "Diagnostico_Lote", f"D{r}", "CLP", "Cohorte con lote por mes")
    b.add("claves.cohorte", "Claves", "Avisos de la cohorte con lote", "Cohorte_Lote", "A5:A332", "avisos", "Cohorte con lote", valor=sorted(b.column("Cohorte_Lote", "A", 5, 400)), tipo="claves")
    return b


def decisions(b):
    """Decisiones del equipo con hoja y fila de origen (no son datos de fuente)."""
    w = b.wb
    def row(sheet, r, cols):
        return {"hoja": sheet, "fila": r, **{k: norm(w[sheet][f"{c}{r}"].value) for k, c in cols.items()}}
    fm = {"equipo": "A", "funcionEstandar": "B", "fallaFuncional": "C", "modo": "D", "efecto": "E", "consecuencia": "F", "controles": "G", "evidencia": "H", "accion": "I", "id": "J"}
    rcm = {"id": "A", "equipo": "B", "modo": "C", "hseo": "D", "consecuencia": "E", "fallaMultiple": "F", "ruta": "G", "factibilidad": "H", "justificacion": "I", "datoPendiente": "J"}
    plan = {"id": "A", "politica": "B", "tarea": "C", "intervalo": "D", "baseIntervalo": "E", "responsable": "F", "recursos": "G", "aceptacion": "H", "escalamiento": "I", "estado": "J"}
    prog = {"ot": "A", "estado": "I", "fecha": "D", "inicio": "E", "fin": "F", "motivo": "J", "idFmeca": "K"}
    seg = {"indicador": "A", "lineaBase": "B", "meta": "C", "responsable": "D", "plazo": "E", "fuente": "F", "formula": "G", "unidad": "H", "frecuencia": "I", "accionDesvio": "J"}
    otd = [row("OT_Detalle", r, {"campo": "A", "desarrollo": "B", "fuente": "C"}) for r in range(5, 19)]
    data = {
        "nota": "Decisiones validadas del Excel del grupo. Editables en la app como copia; no son datos de fuente.",
        "libro": b.fname, "sha256": b.sha,
        "activo": {"equipo": b.v("Economia", "B4"), "modo": b.v("Economia", "B5"), "hoja": "Economia", "fila": 4},
        "otDetalle": {"titulo": b.v("OT_Detalle", "A1"), "subtitulo": b.v("OT_Detalle", "A2"), "filas": otd},
        "fmeca": [row("Criticidad_FMECA", r, fm) for r in (16, 17)],
        "fmecaNota": {"hoja": "Criticidad_FMECA", "fila": 18, "texto": b.v("Criticidad_FMECA", "A18")},
        "criticidadNotas": [{"hoja": "Criticidad_FMECA", "fila": r, "texto": b.v("Criticidad_FMECA", f"A{r}")} for r in (8, 9)],
        "rcm": [row("Decision_RCM", r, rcm) for r in (5, 6)],
        "plan": [row("Decision_RCM", r, plan) for r in (12, 13)],
        "programa": [row("Programa", r, prog) for r in range(11, 21)],
        "backlogNotas": [{"hoja": "Programa", "fila": r, "especialidad": b.v("Programa", f"A{r}"), "texto": b.v("Programa", f"G{r}")} for r in (5, 6, 7)],
        "seguimiento": [row("Programa", r, seg) for r in (26, 27)],
        "otReferencia": row("Programa", 31, {"ot": "A", "competencia": "B", "recursos": "C", "autorizaciones": "D", "ejecucion": "E", "aceptacion": "F"}),
        "programaNota": {"hoja": "Programa", "fila": 33, "texto": b.v("Programa", "A33")},
        "economia": {"hoja": "Economia", "registro": b.v("Economia", "B21"), "tratamiento": b.v("Economia", "B22"), "interpretacion": b.v("Economia", "B23")},
        "diagnostico": [{"hoja": "Diagnostico", "fila": r, "pregunta": b.v("Diagnostico", f"A{r}"), "respuesta": b.v("Diagnostico", f"B{r}")} for r in range(5, 13)],
        "cierre": [row("Cierre_Entrega", r, {"etapa": "A", "estado": "B", "responsable": "C", "evidencia": "D", "observacion": "E"}) for r in range(5, 15)],
    }
    out = os.path.join(ROOT, "src", "case", "decisiones_excel.json")
    os.makedirs(os.path.dirname(out), exist_ok=True)
    with open(out, "w", encoding="utf-8") as f:
        json.dump(data, f, ensure_ascii=False, indent=1)
    print(f"{os.path.relpath(out, ROOT)}: FMECA {len(data['fmeca'])}, RCM {len(data['rcm'])}, programa {len(data['programa'])}")


def main():
    outdir = os.path.join(ROOT, "tests", "reference")
    os.makedirs(outdir, exist_ok=True)
    b = base_book()
    b.dump(os.path.join(outdir, "excel_base.json"))
    decisions(b)
    l = lote_book()
    l.dump(os.path.join(outdir, "excel_lote.json"))


if __name__ == "__main__":
    sys.exit(main())
