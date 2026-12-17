"""E5 · entregables/06_Video/Guion_video.md y Tabla_aportes.xlsx (P11 de la guía).
Cifras desde 00_cifras_verificadas.json. Las voces quedan como [PENDIENTE: nombre]: el equipo las asigna."""
import os, sys
sys.path.insert(0, os.path.dirname(__file__))
from cifras import DATA, ROOT, f, raw, pct, ruta, PEND
from openpyxl import Workbook
from openpyxl.styles import Alignment, Font, PatternFill
from openpyxl.utils import get_column_letter

OUT = os.path.join(ROOT, "entregables", "06_Video")
os.makedirs(OUT, exist_ok=True)
EQ, MO = DATA["activoPriorizado"]["equipo"], DATA["activoPriorizado"]["modo"]
ECO = f"eco:{EQ}|{MO}"
cb, cl = DATA["concordancia"]["base"], DATA["concordancia"]["lote"]
K2 = ruta("K08-02")
URL = "https://lucianosepda.github.io/gestion-activos-cmms/"
V = {k: f"Voz {k} · [PENDIENTE: nombre]" for k in "ABCD"}
h = lambda i, v="base": f(i, v, 1)

TRAMOS = [
    ("0:00–1:00", "Problema, objetivo y alcance", V["A"],
     f"La planta debe decidir qué fallas investigar, qué OT programar con la capacidad disponible y cómo comprobar la mejora. Analizamos {f('cal.recibidas')} filas del CMMS 2025 y defendemos una intervención en {EQ} · {MO}.",
     "Lámina 1 (problema y alcance) → plataforma, vista Resumen.",
     f"Abrir {URL} y mostrar el encabezado: período 01/01/2025–31/12/2025, estado «Base», «Datos del caso docente».",
     "Encabezado con período, estado y origen de datos legibles; nombre del activo priorizado."),
    ("1:00–3:00", "Calidad de datos, OT de origen e indicador contra Excel", V["A"] + " (1:00–2:00) y " + V["B"] + " (2:00–3:00)",
     f"Tratamiento de calidad: {f('cal.fin_invertido')} OT con fin anterior al inicio se excluyen; quedan {f('cal.tratadas')} filas aceptadas. Indicador: detención de la cohorte = {h('coh.detencion')} h ({f('coh.avisos')} avisos cerrados), igual en Excel y en la plataforma.",
     "Excel (hoja Control_Datos y Exclusiones) → plataforma, vista Datos → Indicadores.",
     "En Datos, abrir una OT excluida y ver su fila original y tipificada. En Indicadores, abrir la tarjeta «Detención» y mostrar fórmula, numerador, denominador y registros. Comparar con Control_Datos!C14 en Excel.",
     f"Fórmula del indicador, valor {h('coh.detencion')} h en ambos, archivo y fila de la OT excluida."),
    ("3:00–5:00", "Pareto, Jack Knife, criticidad y prioridad", V["B"],
     f"Temperatura rodamiento alta lidera frecuencia ({f('modo:Temperatura rodamiento alta.avisos')} avisos) y costo; Vibración alta pasa a primera en detención ({h('modo:Vibración alta.detencion')} h). Cortes del Jack Knife: {f('ma.cutN', dec=2)} avisos/modo y {f('ma.cutD', dec=2)} h/aviso. U-600-P-009 tiene riesgo {f('esc:U-600-P-009.riesgo')}, pero {EQ} se prioriza por seguridad {f(f'esc:{EQ}.seguridad')} (escalamiento).",
     "Plataforma: Malos actores (pestañas Frecuencia/Detención/Costo, Jack Knife Planta y Bombas) → Criticidad y RCM (matriz).",
     "Cambiar el criterio del Pareto; cambiar el alcance del Jack Knife a «Bombas»; señalar U-100-K-008 en la matriz.",
     "Ejes con unidades, cortes N/Q y D/N, cuadrantes y celda de la matriz con «Escalar»."),
    ("5:00–7:00", "Un modo FMECA, su ruta RCM, acción, recursos y seguimiento", V["C"],
     f"K08-02 (falla oculta de la cadena alarma–aislamiento): ruta {K2['rutaDiagrama'] if K2 else PEND} → {K2['politicaDiagrama'] if K2 else PEND}. Acción: OT TF-06, 4 HH de instrumentación, retenida por permiso. Seguimiento: detención por {MO} con línea base {h('seg.linea_base')} h/año y meta {f('seg.meta', dec=2)} h/año (estimación).",
     "Plataforma: Criticidad y RCM (ficha K08-02 y ruta paso a paso) → Planificación (TF-06) → Economía (fichas de seguimiento).",
     "Seleccionar K08-02, recorrer la ruta H1→H4; abrir TF-06 en Planificación; mostrar la ficha de seguimiento.",
     "Preguntas H1–H4 con su respuesta y evidencia, salida «Búsqueda de fallas», criterio del pie, estado de TF-06 y meta rotulada como estimación."),
    ("7:00–10:00", "Carga base, cambio de filtro y lote", V["D"] + " (7:00–8:30) y " + V["C"] + " (8:30–10:00)",
     f"Predicción antes de cargar: el correctivo cerrado suma 1 aviso, 6 h y 1.200.000 CLP; la preventiva queda fuera; el aviso abierto suma un pendiente; el duplicado exacto se cuenta una vez. Observado: {f('coh.avisos')} → {f('coh.avisos','lote')} avisos, {h('coh.detencion')} → {h('coh.detencion','lote')} h, pendientes {f('coh.pendientes')} → {f('coh.pendientes','lote')}. La tasa de los pilotos no cambia (CSV 02 y 03).",
     "Plataforma: Cargar datos → Cargar caso; filtro Familia; Cargar datos → Aplicar lote 07; vista Datos (lote) y Validación.",
     "Cargar el caso; filtrar Familia = Bomba centrífuga y volver a Todas; aplicar el lote; mostrar la tabla «Antes y después»; reaplicar el lote y leer el aviso «ya está aplicado».",
     f"Estado «Base + lote» en el encabezado, efecto por fila del lote, Validación {cl['coincide']}/{cl['controles']} con el libro Ensayo Lote."),
    ("10:00–12:00", "Recomendación, beneficio, límite y uso de IA", V["D"],
     f"Recomendación: abrir la acción de ingeniería de K08-01 (rediseño obligatorio) y ejecutar TF-06 cuando se autorice. Beneficio neto estimado: {f(ECO+'.beneficio', dec=0)} CLP/año (estimación negativa); la decisión se sostiene por seguridad. Límite principal: TF-06 y TF-09 retenidas, sin ejecución observada. Uso de IA corregido: la verificación RCM comparaba el texto del Excel consigo mismo y se reemplazó por el recorrido del diagrama.",
     "Plataforma: Economía (cascada) → Validación (registro de IA) → lámina 9–10.",
     "Mostrar la cascada y el beneficio rotulado «Estimación»; abrir el registro de IA en Validación.",
     "Beneficio con su rótulo de estimación; registro de IA con la propuesta corregida."),
]

md = [f"# Guion del video (10–12 min)", "", DATA["institucion"], "", f"Plataforma: {URL} · Cifras: `entregables/00_cifras_verificadas.json` · Capturas: `05_Informe/figuras/` y `03_Validacion/`", "",
      "> **Asignación de voces:** es una propuesta de tramos. Cada voz (A–D) tiene al menos 60 s con una decisión o comprobación propia. El equipo asigna a cada integrante "
      f"({', '.join(DATA['integrantes'])}) y reemplaza [PENDIENTE: nombre]. Al intervenir, cada persona se identifica por su nombre.", "",
      "> **Reglas:** no se afirma ninguna mejora observada; el beneficio y la meta son estimaciones. La secuencia de carga y lote se graba sin cortes para que se pueda verificar qué ocurrió.", ""]
for t, tema, voz, msg, pant, acc, ev in TRAMOS:
    md += [f"## {t} · {tema}", "", f"- **Quién habla:** {voz}", f"- **Mensaje técnico:** {msg}", f"- **Pantalla o diapositiva:** {pant}", f"- **Acción en la app:** {acc}", f"- **Evidencia que debe verse legible:** {ev}", ""]
md += ["## Tiempo por voz (propuesta)", "", "| Voz | Tramos | Tiempo aprox. | Integrante |", "|---|---|---|---|",
       "| A | 0:00–2:00 | 2:00 | [PENDIENTE: nombre] |", "| B | 2:00–5:00 | 3:00 | [PENDIENTE: nombre] |", "| C | 5:00–7:00 y 8:30–10:00 | 3:30 | [PENDIENTE: nombre] |", "| D | 7:00–8:30 y 10:00–12:00 | 3:30 | [PENDIENTE: nombre] |", "",
       "## Antes de grabar", "", "- Probar audio y un fragmento con OBS u otro grabador.", "- Ventana del navegador a 1440 × 900 o más; usar «Modo presentación» para ampliar texto y gráficos.", "- Partir en estado Base y sin filtros.",
       "- Anotar el minuto real de cada intervención en `Tabla_aportes.xlsx`.", "- Archivo de video: [PENDIENTE: grabar y subir; no se versiona en git].", ""]
open(os.path.join(OUT, "Guion_video.md"), "w", encoding="utf-8").write("\n".join(md))

# ---------- Tabla de aportes ----------
wb = Workbook()
ws = wb.active
ws.title = "Aportes"
cab = ["Integrante", "Módulo o aporte", "Archivo o commit", "Prueba que explica", "Minuto del video", "Voz en el guion"]
ws.append(cab)
for n in DATA["integrantes"]:
    ws.append([n, "", "", "", "", ""])
ws2 = wb.create_sheet("Tramos del guion")
ws2.append(["Tramo", "Tema", "Voz propuesta", "Evidencia que debe verse"])
for t, tema, voz, _, _, _, ev in TRAMOS:
    ws2.append([t, tema, voz, ev])
for w in (ws, ws2):
    for c in w[1]:
        c.font = Font(bold=True, color="FFFFFF")
        c.fill = PatternFill("solid", fgColor="00609A")
    for i in range(1, w.max_column + 1):
        w.column_dimensions[get_column_letter(i)].width = 28 if w is ws else [12, 40, 40, 60][i - 1]
    for row in w.iter_rows(min_row=2):
        for c in row:
            c.alignment = Alignment(wrap_text=True, vertical="top")
ws["A8"] = "Completar: módulo o aporte, archivo o commit, prueba que explica y minuto real. Campos vacíos = el equipo los completa; no se asignaron aportes."
ws["A8"].font = Font(italic=True, color="4A5A6A")
wb.save(os.path.join(OUT, "Tabla_aportes.xlsx"))
open(os.path.join(OUT, "LEEME_video.md"), "w", encoding="utf-8").write("# Video\n\nEspacio para el archivo de video (10–12 min). El video no se versiona en git (`.gitignore`): súbanlo a la plataforma del curso o a un Release y anoten aquí el enlace.\n\nEnlace del video: [PENDIENTE: enlace]\n")
print("ok")
