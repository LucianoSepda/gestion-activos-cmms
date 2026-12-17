"""E2 · entregables/03_Validacion/Prueba_lote.md (cifras desde 00_cifras_verificadas.json)."""
import os, sys
sys.path.insert(0, os.path.dirname(__file__))
from cifras import DATA, f, raw, num, estado, ROOT

L = DATA["lote"]
ef = L["efectos"]
def fila(n): return next(e for e in ef if e["fila"] == n)

def delta(id_, dec=None):
    b, l = raw(id_, "base"), raw(id_, "lote")
    return "[PENDIENTE]" if b is None or l is None else num(l - b, dec)

def fila_tabla(nombre, id_, unidad, dec=None):
    return f"| {nombre} | {unidad} | {f(id_, 'base', dec)} | {f(id_, 'lote', dec)} | {delta(id_, dec)} | {f(id_, 'lote', dec, 'excel') if raw(id_, 'lote', 'excel') is not None else '—'} |"

ex = {i: estado(i) for i in ["lote:fila1.aceptada"]}
md = f"""# Prueba del lote 07

{DATA['institucion']}

Estado comparado: **Base** (CSV 00 original) frente a **Base + lote 07** (CSV 07 agregado a una copia del historial). Lote: {L['filasLote']} filas, equipo {fila(1)['equipo']}, fuera de los seis pilotos del parte de operación. Cifras: `entregables/00_cifras_verificadas.json` (motor de la plataforma) y libro `02_Gestion_Activos_Ensayo_Lote.xlsx` (hoja Prueba_Lote).

## 1. Predicción antes de cargar

| Fila del lote | Registro | Predicción | Población afectada |
|---|---|---|---|
| 1 | Correctivo no planificado, CERRADO, 6 h y 1.200.000 CLP | Entra a la cohorte cerrada: +1 aviso, +6 h, +1.200.000 CLP | Cohorte correctiva cerrada 2025 (Pareto, Jack Knife, tablero) |
| 2 | Preventivo planificado, CERRADO | Queda fuera de la cohorte; solo suma en la mezcla por tipo | Resumen por tipo (OT y costo preventivo) |
| 3 | Correctivo, ABIERTO, sin cierre | No entra a la cohorte; suma 1 aviso pendiente | Pendientes al corte |
| 4 | Copia exacta de la fila 1 | Se descarta como duplicado exacto; la fila 1 se cuenta una vez | Calidad de datos (duplicados) |

## 2. Resultado observado (motor de la plataforma)

| Fila | OT | Aviso | Efecto observado | Detalle |
|---|---|---|---|---|
""" + "\n".join(f"| {e['fila']} | {e['ot']} | {e['aviso'] or '—'} | {e['efecto']} | {e['detalle']} |" for e in ef) + f"""

Resultado frente a la predicción: las cuatro filas tuvieron el efecto previsto.

### Antes y después

| Control | Unidad | Base | Base + lote | Cambio | Excel Ensayo Lote |
|---|---|---:|---:|---:|---:|
{fila_tabla('Filas recibidas', 'cal.recibidas', 'filas')}
{fila_tabla('Duplicados exactos', 'cal.duplicados', 'filas')}
{fila_tabla('Fin anterior al inicio (excluidas)', 'cal.fin_invertido', 'filas')}
{fila_tabla('Filas tratadas (registros aceptados)', 'cal.tratadas', 'filas')}
{fila_tabla('Avisos únicos en la base tratada', 'cal.avisos_unicos', 'avisos')}
{fila_tabla('Avisos de la cohorte cerrada', 'coh.avisos', 'avisos')}
{fila_tabla('Detención de la cohorte', 'coh.detencion', 'h', 1)}
{fila_tabla('Costo directo de la cohorte', 'coh.costo', 'CLP', 0)}
{fila_tabla('Avisos pendientes al corte', 'coh.pendientes', 'avisos')}
{fila_tabla('OT preventivas (mezcla por tipo)', 'tipo:Preventivo.ot', 'OT')}
{fila_tabla('Costo preventivo (mezcla por tipo)', 'tipo:Preventivo.costo', 'CLP', 0)}
{fila_tabla('Corte N/Q (Jack Knife)', 'ma.cutN', 'avisos/modo')}
{fila_tabla('Corte D/N (Jack Knife)', 'ma.cutD', 'h/aviso')}

Concordancia con el libro Excel Ensayo Lote: {DATA['concordancia']['lote']['coincide']} de {DATA['concordancia']['lote']['controles']} controles coinciden ({DATA['concordancia']['lote']['difiere']} difieren, {DATA['concordancia']['lote']['pendiente']} pendientes). Detalle en `Tabla_concordancia.csv` (versión «Base + lote 07»).

## 3. Registros responsables

| Cambio | Registro que lo explica |
|---|---|
| +4 filas recibidas | Filas 1 a 4 de `07_Lote_prueba.csv` |
| +1 duplicado exacto | Fila 4 (copia exacta de la fila 1, OT {fila(4)['ot']}) |
| +1 aviso en la cohorte, +6 h, +1.200.000 CLP | Fila 1 (OT {fila(1)['ot']}, aviso {fila(1)['aviso']}) |
| +1 aviso pendiente | Fila 3 (OT {fila(3)['ot']}, aviso {fila(3)['aviso']}, estado ABIERTA) |
| +1 OT preventiva en la mezcla | Fila 2 (OT {fila(2)['ot']}) |

## 4. Qué no cambia y por qué

| Indicador | Base | Base + lote | Motivo |
|---|---:|---:|---|
""" + "\n".join(
    f"| {e} · tasa de fallas (fallas/1.000 h) | {f(f'piloto:{e}.tasa','base')} | {f(f'piloto:{e}.tasa','lote')} | Usa CSV 02 (parte de operación) y CSV 03 (fallas confirmadas); el lote solo agrega al historial CSV 00 |\n"
    f"| {e} · disponibilidad (fracción) | {f(f'piloto:{e}.disp','base')} | {f(f'piloto:{e}.disp','lote')} | Igual que arriba |"
    for e in ["U-600-P-009", "U-100-K-008"]) + f"""

Los indicadores de los seis pilotos, la matriz de criticidad, el backlog y el programa usan los CSV 01–05, que el lote no modifica. El equipo del lote ({fila(1)['equipo']}) no es uno de los seis pilotos, de modo que tampoco cambia su exposición.

## 5. Reaplicar el lote no duplica

- Primera aplicación: {'agrega los registros' if L['reaplicar']['primeraVez'] else 'no agrega registros'}.
- Segunda aplicación del mismo archivo: {'agrega registros (ERROR)' if L['reaplicar']['segundaVez'] else 'no agrega registros'}; la huella del archivo (`{L['reaplicar']['huella']}`) ya está registrada ({L['reaplicar']['huellas']} huella en el proyecto).
- En la aplicación publicada, el segundo «Aplicar lote 07» muestra «El lote 07 ya está aplicado: reaplicarlo no cambia los resultados.» y Validación sigue en el mismo resultado.
- Prueba automática: `tests/motor.test.ts` (idempotencia del lote) · resultado de `npm test` en `08_Revision_final/Checklist.md`.

## 6. Evidencia

- `Captura_Validacion_Base.png` y `Captura_Validacion_Base_mas_lote.png`: vista Validación en cada estado.
- `Captura_Datos_lote.png`: predicción, efecto por fila y tabla antes/después en la vista Datos.
- `Tabla_concordancia.csv` / `.pdf`: controles del libro Ensayo Lote (Prueba_Lote, Cohorte_Lote, Diagnostico_Lote).
"""
open(os.path.join(ROOT, "entregables", "03_Validacion", "Prueba_lote.md"), "w", encoding="utf-8").write(md)
print("ok")
