"""Extrae copias PROVISIONALES de las hojas fuente del libro de referencia.

Uso (solo desarrollo, opcional):
    python -m venv .venv && .venv/bin/pip install openpyxl
    .venv/bin/python -I herramientas/extraer_vista_previa.py "<ruta al .xlsx>" public/data/vista_previa_excel

No reemplaza a los CSV originales de Adjuntos_CMMS. Solo lee hojas de datos
fuente (nunca hojas de resultados), descarta títulos, filas vacías y columnas
calculadas por fórmula, y escribe fechas de adjuntos en ISO.
"""
import csv, datetime as dt, os, sys
import openpyxl

SHEETS = [
    # hoja, archivo, columnas a conservar (letras), es_historial
    ("CMMS_Original", "00_Descarga_CMMS.csv", "BCDEFGHIJKLMNOPQRSTUVWXYZ", True),
    ("Maestro_activos", "01_Maestro_activos.csv", "ABCDEFGHIJKLM", False),
    ("Parte_operacion", "02_Parte_operacion.csv", "ABCDE", False),        # F,G = fórmulas
    ("Fallas_confirmadas", "03_Fallas_confirmadas.csv", "ABCDEF", False),  # G = fórmula
    ("Cartera_OT", "04_Cartera_OT.csv", "ABCDEFGHIJKLMNO", False),         # P,Q,R = fórmulas
    ("Capacidad_semanal", "05_Capacidad_semanal.csv", "ABCDEF", False),
    ("Tratamientos", "06_Tratamientos.csv", "ABCDEFGH", False),            # I,J = fórmulas
    ("Lote_prueba", "07_Lote_prueba.csv", "ABCDEFGHIJKLMNOPQRSTUVWXY", True),
]
HEADER_ROW = 4


def fmt(v):
    if v is None:
        return ""
    if isinstance(v, dt.datetime):
        if v.hour == 0 and v.minute == 0 and v.second == 0:
            return v.strftime("%Y-%m-%d")
        return v.strftime("%Y-%m-%d %H:%M")
    if isinstance(v, dt.time):
        return v.strftime("%H:%M")
    if isinstance(v, float):
        return str(int(v)) if v.is_integer() else repr(v)
    return str(v)


def main(src, out):
    wb = openpyxl.load_workbook(src, data_only=False)
    os.makedirs(out, exist_ok=True)
    for sheet, fname, cols, hist in SHEETS:
        ws = wb[sheet]
        idx = [openpyxl.utils.column_index_from_string(c) for c in cols]
        header = [ws.cell(HEADER_ROW, i).value for i in idx]
        rows = []
        for r in range(HEADER_ROW + 1, ws.max_row + 1):
            vals = [ws.cell(r, i).value for i in idx]
            if all(v in (None, "") for v in vals):
                continue
            for v in vals:
                if isinstance(v, str) and v.startswith("="):
                    raise SystemExit(f"{sheet}!{r}: fórmula en columna conservada")
            rows.append([fmt(v) for v in vals])
        with open(os.path.join(out, fname), "w", newline="", encoding="utf-8") as f:
            w = csv.writer(f, lineterminator="\n")
            w.writerow(header)
            w.writerows(rows)
        print(f"{fname}: {len(rows)} filas, {len(header)} columnas")


if __name__ == "__main__":
    main(sys.argv[1], sys.argv[2])
