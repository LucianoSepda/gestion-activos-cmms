"""E6 · entregables/07_Diapositivas/Presentacion_ACT010-B.pptx (P12 de la guía).
10 láminas: título con el hallazgo, hasta 3 ideas, captura real de la plataforma y notas del orador.
Cifras desde 00_cifras_verificadas.json. Tipografía Arial (Inter no está instalada en el sistema); colores de la app."""
import os, sys
sys.path.insert(0, os.path.dirname(__file__))
from cifras import DATA, ROOT, f, raw, num, pct, ruta, PEND
from PIL import Image
from pptx import Presentation
from pptx.dml.color import RGBColor
from pptx.enum.shapes import MSO_SHAPE
from pptx.enum.text import PP_ALIGN, MSO_ANCHOR
from pptx.util import Emu, Inches, Pt

OUT = os.path.join(ROOT, "entregables", "07_Diapositivas")
FIG = os.path.join(ROOT, "entregables", "05_Informe", "figuras")
VAL = os.path.join(ROOT, "entregables", "03_Validacion")
TMP = sys.argv[1] if len(sys.argv) > 1 else OUT
LOGO = os.path.join(ROOT, "public", "brand", "escudo-usm.jpg")
os.makedirs(OUT, exist_ok=True)

AZUL, ORO, ROJO, TEXTO, GRIS, FONDO = "00609A", "F0A818", "D00C24", "1B2733", "4A5A6A", "F6F8FA"
FUENTE = "Arial"
EQ, MO = DATA["activoPriorizado"]["equipo"], DATA["activoPriorizado"]["modo"]
ECO = f"eco:{EQ}|{MO}"
cb, cl = DATA["concordancia"]["base"], DATA["concordancia"]["lote"]
K1, K2 = ruta("K08-01"), ruta("K08-02")
h = lambda i, v="base": f(i, v, 1)
T = DATA["textosExcel"]
progr = [x for x in T["programa"] if x["estado"] == "Programada"]
HHprog = sum(raw(f"ot:{x['ot']}.hh") or 0 for x in progr)
M = lambda i, v="base": num((raw(i, v) or 0) / 1e6, 2) + " M CLP" if raw(i, v) is not None else PEND

prs = Presentation()
prs.slide_width, prs.slide_height = Inches(13.333), Inches(7.5)
BLANK = prs.slide_layouts[6]
W, H = prs.slide_width, prs.slide_height


def rgb(x): return RGBColor.from_string(x)


def texto(sl, x, y, w, hh, runs, size=18, color=TEXTO, bold=False, align=PP_ALIGN.LEFT, anchor=MSO_ANCHOR.TOP):
    tb = sl.shapes.add_textbox(x, y, w, hh)
    tf = tb.text_frame
    tf.word_wrap = True
    tf.vertical_anchor = anchor
    tf.margin_left = tf.margin_right = Inches(0.05)
    paras = runs if isinstance(runs, list) else [runs]
    for i, p in enumerate(paras):
        par = tf.paragraphs[0] if i == 0 else tf.add_paragraph()
        par.alignment = align
        for j, seg in enumerate(p.split("**")):
            if not seg:
                continue
            r = par.add_run()
            r.text = seg
            r.font.name, r.font.size, r.font.color.rgb = FUENTE, Pt(size), rgb(color)
            r.font.bold = bold or j % 2 == 1
    return tb


def bullets(sl, x, y, w, items, size=18):
    tb = sl.shapes.add_textbox(x, y, w, Inches(4.8))
    tf = tb.text_frame
    tf.word_wrap = True
    for i, it in enumerate(items):
        par = tf.paragraphs[0] if i == 0 else tf.add_paragraph()
        par.space_after = Pt(14)
        r0 = par.add_run(); r0.text = "■  "; r0.font.size = Pt(size - 6); r0.font.color.rgb = rgb(ORO); r0.font.name = FUENTE
        for j, seg in enumerate(it.split("**")):
            if not seg:
                continue
            r = par.add_run(); r.text = seg
            r.font.name, r.font.size, r.font.color.rgb, r.font.bold = FUENTE, Pt(size), rgb(TEXTO), j % 2 == 1
    return tb


def imagen(sl, ruta_img, x, y, maxw, maxh, recorte=None):
    im = Image.open(ruta_img)
    if recorte:
        l, t, r, b = recorte
        im = im.crop((int(im.width * l), int(im.height * t), int(im.width * r), int(im.height * b)))
        ruta_img = os.path.join(TMP, "rec_" + os.path.basename(ruta_img))
        im.save(ruta_img)
    ratio = im.width / im.height
    w, hh = maxw, int(maxw / ratio)
    if hh > maxh:
        hh, w = maxh, int(maxh * ratio)
    pic = sl.shapes.add_picture(ruta_img, x + (maxw - w) // 2, y, w, hh)
    pic.line.color.rgb = rgb("C9D3DD"); pic.line.width = Pt(0.75)
    return pic


def lamina(n, titulo, notas, fuente="Fuente: entregables/00_cifras_verificadas.json · cohorte 2025 · plataforma " "lucianosepda.github.io/gestion-activos-cmms"):
    sl = prs.slides.add_slide(BLANK)
    bg = sl.background.fill; bg.solid(); bg.fore_color.rgb = rgb("FFFFFF")
    bar = sl.shapes.add_shape(MSO_SHAPE.RECTANGLE, 0, 0, W, Inches(0.12)); bar.fill.solid(); bar.fill.fore_color.rgb = rgb(AZUL); bar.line.fill.background()
    texto(sl, Inches(0.6), Inches(0.35), Inches(12.1), Inches(1.1), titulo, size=28, color=AZUL, bold=True, anchor=MSO_ANCHOR.MIDDLE)
    texto(sl, Inches(0.6), Inches(7.0), Inches(10.5), Inches(0.35), fuente, size=10, color=GRIS)
    texto(sl, Inches(11.4), Inches(7.0), Inches(1.4), Inches(0.35), f"ACT010-B · {n}/10", size=10, color=GRIS, align=PP_ALIGN.RIGHT)
    sl.notes_slide.notes_text_frame.text = notas
    return sl


L, TOP, COLW = Inches(0.6), Inches(1.6), Inches(4.9)
RX, RW, RH = Inches(5.8), Inches(7.0), Inches(5.2)

# 1 · Problema, objetivo y alcance (portada)
sl = prs.slides.add_slide(BLANK)
bg = sl.background.fill; bg.solid(); bg.fore_color.rgb = rgb("FFFFFF")
bar = sl.shapes.add_shape(MSO_SHAPE.RECTANGLE, 0, 0, W, Inches(0.12)); bar.fill.solid(); bar.fill.fore_color.rgb = rgb(AZUL); bar.line.fill.background()
sl.shapes.add_picture(LOGO, Inches(0.6), Inches(0.4), height=Inches(1.5))
texto(sl, Inches(2.3), Inches(0.45), Inches(10.4), Inches(1.4), ["Universidad Técnica Federico Santa María · Sede Viña del Mar", "Ingeniería en Mantenimiento Industrial · Gestión de Activos ACT010-B"], size=16, color=GRIS, anchor=MSO_ANCHOR.MIDDLE)
texto(sl, Inches(0.6), Inches(2.1), Inches(12.1), Inches(1.2), f"Priorizamos {EQ} · {MO}: la consecuencia de seguridad pesa más que la frecuencia", size=30, color=AZUL, bold=True)
bullets(sl, L, Inches(3.5), Inches(6.2), [
    "**Problema:** qué fallas investigar, qué OT programar con la capacidad disponible y cómo comprobar la mejora.",
    f"**Alcance:** {f('cal.recibidas')} filas del CMMS 2025 (corte 31/12/2025), 6 pilotos, 10 OT de la semana 05–09/01/2026 y lote 07.",
    "**Objetivo:** defender una intervención con cálculos reproducidos en Excel y en la plataforma.",
], size=17)
imagen(sl, os.path.join(FIG, "app_resumen.png"), Inches(7.1), Inches(3.4), Inches(5.6), Inches(3.4))
texto(sl, Inches(0.6), Inches(6.75), Inches(12.1), Inches(0.6), f"Trabajo final «Del CMMS simulado a una plataforma de gestión de activos» · {', '.join(DATA['integrantes'])} · 17/12/2026", size=12, color=GRIS)
sl.notes_slide.notes_text_frame.text = (f"Presentar el problema y el alcance. La plataforma está en https://lucianosepda.github.io/gestion-activos-cmms/. "
                                        f"Adelantar la decisión: {EQ} · {MO}, por consecuencia de seguridad. Cifras: 00_cifras_verificadas.json.")

# 2 · Archivos, calidad y población
sl = lamina(2, f"De {f('cal.recibidas')} filas a una cohorte de {f('coh.avisos')} avisos correctivos cerrados en 2025",
            f"Explicar cada tratamiento: {f('cal.fin_invertido')} exclusiones por fin anterior al inicio, sin duplicados en la base, {f('cal.fin_igual')} con fin igual y {f('cal.fin_vacio')} con fin vacío se conservan. "
            f"Población de Pareto y Jack Knife: correctivos no planificados, creados en 2025 y cerrados al 31/12/2025 con aviso válido. Pendientes ({f('coh.pendientes')}) se muestran aparte. "
            "La exposición de los pilotos usa fallas confirmadas del CSV 03, aunque su restauración siga pendiente.")
bullets(sl, L, TOP, COLW, [
    f"**{f('cal.fin_invertido')} OT excluidas** por fin anterior al inicio; {f('cal.tratadas')} filas aceptadas y 0 duplicados exactos.",
    f"**Cohorte:** {f('coh.avisos')} avisos, {h('coh.detencion')} h y {M('coh.costo')}; {f('coh.pendientes')} avisos sin cierre al corte, aparte.",
    "**Exposición** de los 6 pilotos con fallas confirmadas (CSV 03) y parte de operación (CSV 02), no con avisos cerrados.",
])
tbl = sl.shapes.add_table(7, 2, RX, TOP, RW, Inches(3.6)).table
for i, (a, b) in enumerate([("Control (CSV 00, 2025)", "Valor"), ("Filas recibidas", f("cal.recibidas")), ("Fin anterior al inicio (excluidas)", f("cal.fin_invertido")), ("Filas tratadas", f("cal.tratadas")),
                            ("Candidatas a la cohorte", f("coh.candidatas")), ("Avisos de la cohorte cerrada", f("coh.avisos")), ("Avisos pendientes al corte", f("coh.pendientes"))]):
    for j, v in enumerate((a, b)):
        c = tbl.cell(i, j); c.text = v
        p = c.text_frame.paragraphs[0]; p.runs[0].font.size = Pt(16); p.runs[0].font.name = FUENTE; p.runs[0].font.bold = i == 0
        p.alignment = PP_ALIGN.RIGHT if j == 1 else PP_ALIGN.LEFT
        c.fill.solid(); c.fill.fore_color.rgb = rgb("E6F0F7" if i == 0 else "FFFFFF")
        p.runs[0].font.color.rgb = rgb(TEXTO)
tbl.columns[0].width, tbl.columns[1].width = Inches(5.0), Inches(2.0)
texto(sl, RX, Inches(5.4), RW, Inches(0.8), "Valores iguales en Excel (Control_Datos) y en la plataforma.", size=13, color=GRIS)

# 3 · Indicadores
sl = lamina(3, f"El correctivo explica el {pct('tipo:Correctivo.fraccion', dec=1)} del costo; {EQ} tuvo {f(f'piloto:{EQ}.eventos')} fallas confirmadas en {f(f'piloto:{EQ}.marcha', dec=0)} h de marcha",
            f"Fórmulas: tasa = 1.000·N/T marcha; MTBF = T marcha/N; disponibilidad = (T requerido − T indisponible)/T requerido. "
            f"{EQ}: tasa {f(f'piloto:{EQ}.tasa', dec=3)} fallas/1.000 h, MTBF {f(f'piloto:{EQ}.mtbf', dec=1)} h, disponibilidad {pct(f'piloto:{EQ}.disp', dec=2)}. "
            f"Detención media de la cohorte: {f('coh.dn', dec=2)} h/aviso. Tendencia por mes de creación de la OT: de mayo a junio bajan los avisos y suben las horas (diagnóstico del Excel).")
bullets(sl, L, TOP, COLW, [
    f"**Costo por tipo 2025:** correctivo {pct('tipo:Correctivo.fraccion', dec=1)}, preventivo {pct('tipo:Preventivo.fraccion', dec=1)} y predictivo {pct('tipo:Predictivo.fraccion', dec=1)}.",
    f"**{EQ}:** {f(f'piloto:{EQ}.tasa', dec=3)} fallas/1.000 h, MTBF {f(f'piloto:{EQ}.mtbf', dec=1)} h y disponibilidad {pct(f'piloto:{EQ}.disp', dec=2)}.",
    f"**Detención media:** {f('coh.dn', dec=2)} h/aviso en la cohorte cerrada 2025.",
])
imagen(sl, os.path.join(FIG, "tendencia.png"), RX, TOP, RW, RH)
texto(sl, RX, Inches(5.65), RW, Inches(0.5), "Tendencia mensual de la cohorte por mes de creación de la OT (avisos y h).", size=12, color=GRIS)

# 4 · Malos actores, Jack Knife y criticidad
sl = lamina(4, f"Vibración alta lidera la detención, pero el riesgo de seguridad pone primero a {EQ}",
            f"Pareto: Temperatura rodamiento alta lidera frecuencia ({f('modo:Temperatura rodamiento alta.avisos')} avisos) y costo; Vibración alta es 3.ª en frecuencia y 1.ª en detención ({h('modo:Vibración alta.detencion')} h). "
            f"Jack Knife: cortes N/Q = {f('ma.cutN', dec=2)} avisos/modo y D/N = {f('ma.cutD', dec=2)} h/aviso; la igualdad va al grupo alto. "
            f"Matriz: U-600-P-009 riesgo {f('esc:U-600-P-009.riesgo')} ({f('esc:U-600-P-009.clase')}) por frecuencia; {EQ} riesgo {f(f'esc:{EQ}.riesgo')} con seguridad {f(f'esc:{EQ}.seguridad')} → escalar a revisión técnica.")
bullets(sl, L, TOP, COLW, [
    f"**Pareto:** Vibración alta pasa de 3.ª en frecuencia a 1.ª en detención ({h('modo:Vibración alta.detencion')} h).",
    f"**Jack Knife:** cortes {f('ma.cutN', dec=2)} avisos/modo y {f('ma.cutD', dec=2)} h/aviso; {MO} es {raw(f'modo:{MO}.cuadrante') or PEND}.",
    f"**Criticidad:** {EQ} = riesgo {f(f'esc:{EQ}.riesgo')} con seguridad {f(f'esc:{EQ}.seguridad')} → escalar, aunque U-600-P-009 sume {f('esc:U-600-P-009.riesgo')}.",
], size=17)
imagen(sl, os.path.join(FIG, "jk_planta.png"), RX, TOP, Inches(4.6), Inches(3.0))
imagen(sl, os.path.join(FIG, "matriz.png"), Inches(10.5), TOP, Inches(2.3), Inches(3.0))
imagen(sl, os.path.join(FIG, "pareto_detencion.png"), RX, Inches(4.35), Inches(7.0), Inches(2.5))

# 5 · FMECA y ruta RCM de un modo
sl = lamina(5, "K08-02, la protección oculta del sello, lleva a búsqueda de fallas provisional (H4)",
            f"FMECA K08-02: {T['fmeca'][1]['fallaFuncional']} Efecto: {T['fmeca'][1]['efecto']} La demanda de la protección es una fuga del sello. "
            f"Ruta en el diagrama RCM II: {K2['respuestasHSEO']} Rama H: {K2['rutaDiagrama']} Criterio: {' '.join(K2['criterios'])} "
            f"K08-01 (falla del sello, rama S/E): {K1['rutaDiagrama']} → {K1['politicaDiagrama']}.", fuente="Fuente: Decision_RCM y Criticidad_FMECA del Excel del grupo · Diagrama_RCM_II.pdf · plataforma, vista Criticidad y RCM")
bullets(sl, L, TOP, COLW, [
    "**Falla oculta:** la cadena alarma–aislamiento puede estar inactiva y solo se revela cuando una fuga la demanda.",
    "**Ruta:** H No → H1, H2, H3 No → H4 Sí (provisional) → búsqueda de fallas; si H4 resulta No, H5 Sí → rediseño.",
    f"**K08-01** (fuga del sello, rama S/E): S1–S4 No → **{K1['politicaDiagrama']}**.",
], size=17)
pasos = [("H", "¿Pérdida evidente?", "No")] + [(p.split(" ")[0], {"H1": "¿Tarea a condición?", "H2": "¿Reacondicionar?", "H3": "¿Sustituir?", "H4": "¿Prueba periódica?"}[p.split(" ")[0]], " ".join(p.split(" ")[1:]))
                                                for p in K2["rutaDiagrama"].split(".")[0].split(" → ")]
y = TOP
for i, (cod, preg, resp) in enumerate(pasos):
    box = sl.shapes.add_shape(MSO_SHAPE.ROUNDED_RECTANGLE, RX, y, Inches(4.6), Inches(0.62))
    box.fill.solid(); box.fill.fore_color.rgb = rgb("FFFFFF"); box.line.color.rgb = rgb(AZUL if cod.startswith("H") else GRIS); box.line.width = Pt(1.5)
    tf = box.text_frame; tf.margin_left = Inches(0.15); p = tf.paragraphs[0]
    for t, b, c in ((f"{cod}  ", True, AZUL), (preg + "  ", False, TEXTO), (resp, True, ORO if resp.startswith("Sí") else GRIS)):
        r = p.add_run(); r.text = t; r.font.bold = b; r.font.size = Pt(15); r.font.name = FUENTE; r.font.color.rgb = rgb(c)
    if i < len(pasos) - 1:
        ar = sl.shapes.add_shape(MSO_SHAPE.DOWN_ARROW, RX + Inches(2.15), y + Inches(0.64), Inches(0.3), Inches(0.18)); ar.fill.solid(); ar.fill.fore_color.rgb = rgb(GRIS); ar.line.fill.background()
    y += Inches(0.84)
out = sl.shapes.add_shape(MSO_SHAPE.ROUNDED_RECTANGLE, Inches(10.6), y - Inches(0.84), Inches(2.2), Inches(0.62))
out.fill.solid(); out.fill.fore_color.rgb = rgb("FAEACF"); out.line.color.rgb = rgb(ORO)
tf = out.text_frame; p = tf.paragraphs[0]; p.alignment = PP_ALIGN.CENTER
r = p.add_run(); r.text = K2["politicaDiagrama"]; r.font.bold = True; r.font.size = Pt(14); r.font.name = FUENTE; r.font.color.rgb = rgb(TEXTO)
ar = sl.shapes.add_shape(MSO_SHAPE.RIGHT_ARROW, Inches(10.45), y - Inches(0.6), Inches(0.15), Inches(0.16)); ar.fill.solid(); ar.fill.fore_color.rgb = rgb(GRIS); ar.line.fill.background()
texto(sl, RX, y, Inches(7.0), Inches(0.9), f"Criterio del diagrama: {K2['criterios'][0] if K2['criterios'] else PEND} Ruta válida en el diagrama; coincide con Decision_RCM!G6.", size=13, color=GRIS)

# 6 · OT, recursos y restricciones
OTD = {x["campo"]: x["desarrollo"] for x in T["otDetalle"]["filas"]}
sl = lamina(6, f"TF-06 necesita {OTD.get('HH instrumentación', PEND)} HH de instrumentación, pero sigue retenida por permiso",
            f"OT detallada TF-06 (K08-02). Alcance: {OTD.get('Alcance', PEND)} Recursos: {OTD.get('Recursos', PEND)} Aceptación: {OTD.get('Aceptación', PEND)} "
            f"Restricción: {next(x['motivo'] for x in T['programa'] if x['ot'] == 'TF-06')} TF-09 (K08-01) retenida: {next(x['motivo'] for x in T['programa'] if x['ot'] == 'TF-09')}",
            fuente="Fuente: OT_Detalle y Programa del Excel del grupo · 00_cifras_verificadas.json (backlog) · semana 05–09/01/2026")
bullets(sl, L, TOP, COLW, [
    f"**Alcance:** probar detección, señal, lógica y aislamiento ante demanda simulada; {OTD.get('Personas y duración', PEND).split('.')[0].lower()}.",
    f"**Restricción:** permiso pendiente; escalar a Operaciones y acordar control temporal y nueva ventana.",
    f"**Backlog listo Instrumentación:** {f('bl:Instrumentación.listo', dec=2)} semanas ({f('bl:Instrumentación.listas')} de {f('bl:Instrumentación.pendientes')} HH listas).",
], size=17)
imagen(sl, os.path.join(FIG, "backlog.png"), RX, TOP, RW, Inches(3.0))
texto(sl, RX, Inches(4.4), RW, Inches(1.8), [f"**Aceptación:** {OTD.get('Aceptación', PEND)}", f"**Si la prueba falla:** {OTD.get('Si la prueba falla', PEND)}"], size=13)

# 7 · Programa, economía y seguimiento
sl = lamina(7, f"La semana programa {len(progr)} OT ({num(HHprog)} HH); el beneficio estimado de tratar {MO} es negativo",
            f"Programa 05–09/01/2026: {', '.join(x['ot'] for x in progr)} programadas; todas cumplen ventana, plazo, HH y técnicos simultáneos. Diferidas o retenidas: TF-02, TF-03, TF-04, TF-06, TF-08 y TF-09. "
            f"Economía (estimación con supuestos del CSV 06): H0 = {h(ECO+'.H0')} h/año → H1 = {f(ECO+'.H1', dec=2)} h/año; L0 = {M(ECO+'.L0')}, L1 = {M(ECO+'.L1')}, Ctrat = {M(ECO+'.ctrat')}; B neto = {f(ECO+'.beneficio', dec=0)} CLP/año. "
            f"Seguimiento: detención por {MO} (línea base {h('seg.linea_base')} h/año, meta {f('seg.meta', dec=2)} h/año) y pruebas TF-06 aprobadas por ventana.")
bullets(sl, L, TOP, COLW, [
    f"**Programa:** {', '.join(x['ot'] for x in progr)} cumplen ventana, plazo, HH y simultaneidad; 6 OT quedan fuera con su motivo.",
    f"**Estimación:** B neto = {f(ECO+'.beneficio', dec=0)} CLP/año (H1 = {f(ECO+'.H1', dec=2)} h/año); la decisión se sostiene por seguridad.",
    f"**Seguimiento:** detención por {MO} de {h('seg.linea_base')} a {f('seg.meta', dec=2)} h/año (meta estimada) y pruebas TF-06 aprobadas.",
], size=17)
imagen(sl, os.path.join(FIG, "programa.png"), RX, TOP, RW, Inches(2.9), recorte=(0, 0, 1, 0.47))
imagen(sl, os.path.join(FIG, "cascada.png"), RX, Inches(4.6), RW, Inches(2.2))

# 8 · Plataforma, concordancia y lote
sl = lamina(8, f"La plataforma coincide con el Excel en {cb['coincide']}/{cb['controles']} (Base) y {cl['coincide']}/{cl['controles']} (Base + lote) controles",
            f"Comparación antes de formatear, con mismo filtro, población y unidad. Tolerancias: exacta en conteos y textos; 0,000001 en horas, cortes, tasas y fracciones; 1 CLP en montos. "
            f"Única diferencia: orden manual del empate Cavitación/Bajo caudal en el Pareto por frecuencia (22 avisos cada uno); el primer modo coincide. "
            f"Lote 07: el correctivo cerrado suma 1 aviso, 6 h y 1.200.000 CLP; la preventiva queda fuera; el aviso abierto suma un pendiente; el duplicado se cuenta una vez. Reaplicar no duplica.",
            fuente="Fuente: entregables/03_Validacion (Tabla_concordancia, Prueba_lote) · plataforma, vista Validación")
bullets(sl, L, TOP, COLW, [
    "**Recalcula** indicadores, Pareto y Jack Knife al cambiar filtros o incorporar datos; cada cifra lleva a sus registros.",
    f"**Lote 07:** cohorte {f('coh.avisos')} → {f('coh.avisos','lote')} avisos y {h('coh.detencion')} → {h('coh.detencion','lote')} h; pendientes {f('coh.pendientes')} → {f('coh.pendientes','lote')}; duplicado descartado.",
    "**Única diferencia:** orden manual de un empate del Pareto en el Excel; documentada, sin cambiar el valor esperado.",
], size=17)
imagen(sl, os.path.join(VAL, "Captura_Validacion_Base_mas_lote.png"), RX, TOP, RW, RH, recorte=(0.165, 0.0, 1, 0.62))

# 9 · Recomendación y límites
sl = lamina(9, "Recomendamos escalar K08-01 a ingeniería y autorizar TF-06; la mejora aún no está observada",
            f"Recomendación: abrir la acción de ingeniería de K08-01 (rediseño obligatorio, TF-09) y autorizar TF-06 para probar la protección (K08-02). "
            f"Supuestos: reducciones rf = {f(ECO+'.rf')} y rd = {f(ECO+'.rd')} del CSV 06 y costo directo constante por evento. "
            "Límites: TF-06 y TF-09 retenidas, sin registros de ejecución; datos del caso docente; .exe sin probar en Windows; orden del empate del Pareto por decidir.")
bullets(sl, L, TOP, Inches(6.0), [
    "**Acción:** abrir la acción de ingeniería de K08-01 (rediseño obligatorio) y autorizar TF-06 con permiso y ventana.",
    f"**Fundamento:** seguridad {f(f'esc:{EQ}.seguridad')} y riesgo {f(f'esc:{EQ}.riesgo')}; el beneficio económico estimado ({f(ECO+'.beneficio', dec=0)} CLP/año) no elimina el escalamiento.",
    "**Límites:** no hay ejecución observada de TF-06 ni TF-09; la meta de detención es una estimación con supuestos del CSV 06.",
], size=18)
imagen(sl, os.path.join(FIG, "seguimiento.png"), Inches(6.9), TOP, Inches(5.9), Inches(4.9))

# 10 · Uso de IA y aportes
sl = lamina(10, "La IA aceleró el desarrollo; el equipo comprobó y corrigió sus propuestas con pruebas",
            "Ejemplo corregido: la verificación RCM comparaba el texto del Excel consigo mismo; se reemplazó por el recorrido del Diagrama RCM II con 18 pruebas. "
            "Otro: el nombre del paquete con «ó» cerraba la app de escritorio. Descartado: el aviso de concordancia pendiente. Pendiente: desempate del Pareto. "
            "Aportes individuales: completar con cada integrante (módulo, commit, prueba y minuto del video).",
            fuente="Fuente: entregables/04_Registro_IA · entregables/06_Video/Tabla_aportes.xlsx · historial de git")
bullets(sl, L, TOP, Inches(6.2), [
    "**Corregida:** la verificación RCM comparaba el texto del Excel consigo mismo → recorrido del diagrama con 18 pruebas.",
    "**Corregida y descartada:** nombre con «ó» que cerraba la app de escritorio; aviso de «concordancia pendiente».",
    "**Revisión:** cada interacción tiene solicitud, propuesta, comprobación y decisión; responsable [PENDIENTE: nombre].",
], size=17)
tbl = sl.shapes.add_table(len(DATA["integrantes"]) + 1, 3, Inches(7.1), TOP, Inches(5.7), Inches(2.6)).table
for j, c in enumerate(["Integrante", "Aporte verificable", "Minuto"]):
    tbl.cell(0, j).text = c
for i, n in enumerate(DATA["integrantes"], start=1):
    for j, v in enumerate([n, "[PENDIENTE]", "[PENDIENTE]"]):
        tbl.cell(i, j).text = v
for row in tbl.rows:
    for c in row.cells:
        for p in c.text_frame.paragraphs:
            for r in p.runs:
                r.font.size = Pt(14); r.font.name = FUENTE; r.font.color.rgb = rgb(TEXTO)
        c.fill.solid(); c.fill.fore_color.rgb = rgb("FFFFFF")
for c in tbl.rows[0].cells:
    c.fill.fore_color.rgb = rgb("E6F0F7")
    c.text_frame.paragraphs[0].runs[0].font.bold = True
tbl.columns[0].width, tbl.columns[1].width, tbl.columns[2].width = Inches(2.3), Inches(1.9), Inches(1.5)

prs.core_properties.title = "Gestión de Activos ACT010-B · Presentación"
prs.core_properties.author = "Grupo ACT010-B"
prs.save(os.path.join(OUT, "Presentacion_ACT010-B.pptx"))
print("ok", len(prs.slides), "láminas")
