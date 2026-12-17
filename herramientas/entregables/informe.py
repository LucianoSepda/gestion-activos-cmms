"""E4 · Informe final y síntesis ejecutiva (DOCX + HTML para PDF).
Todas las cifras vienen de entregables/00_cifras_verificadas.json (módulo cifras). Textos de decisión: Excel del grupo."""
import os, sys
sys.path.insert(0, os.path.dirname(__file__))
from cifras import DATA, ROOT, f, raw, num, pct, ruta, cifra, PEND
from doc import Doc

OUT = os.path.join(ROOT, "entregables", "05_Informe")
FIG = os.path.join(OUT, "figuras")
VAL = os.path.join(ROOT, "entregables", "03_Validacion")
LOGO = os.path.join(ROOT, "public", "brand", "escudo-usm.jpg")
HTML_DIR = sys.argv[1] if len(sys.argv) > 1 else OUT
T = DATA["textosExcel"]
cb, cl = DATA["concordancia"]["base"], DATA["concordancia"]["lote"]
EQ, MO = DATA["activoPriorizado"]["equipo"], DATA["activoPriorizado"]["modo"]
ECO = f"eco:{EQ}|{MO}"
K1, K2 = ruta("K08-01"), ruta("K08-02")
FM = {x["id"]: x for x in T["fmeca"]}
OTD = {x["campo"]: x["desarrollo"] for x in T["otDetalle"]["filas"]}
DG = {x["pregunta"]: x["respuesta"] for x in T["diagnostico"]}
URL = "https://lucianosepda.github.io/gestion-activos-cmms/"
REPO = "https://github.com/LucianoSepda/gestion-activos-cmms"
INTEG = ", ".join(DATA["integrantes"][:-1]) + " y " + DATA["integrantes"][-1]
h = lambda i, v="base": f(i, v, 1)
clp = lambda i, v="base": f(i, v, 0) + " CLP"
pos = lambda lista, modo: (lista.index(modo) + 1) if lista and modo in lista else PEND
of, od, oc = raw("ma.orden.frecuencia"), raw("ma.orden.detencion"), raw("ma.orden.costo")
prog = [x for x in T["programa"]]
progr = [x for x in prog if x["estado"] == "Programada"]
HHprog = sum(raw(f"ot:{x['ot']}.hh") or 0 for x in progr)


def portada(d, titulo):
    d.portada(LOGO, ["Universidad Técnica Federico Santa María · Sede Viña del Mar", "Ingeniería en Mantenimiento Industrial · Gestión de Activos (ACT010-B)"],
              titulo, "Trabajo final «Del CMMS simulado a una plataforma de gestión de activos»",
              [("Integrantes", INTEG), ("Plataforma", URL), ("Repositorio", REPO), ("Fecha", "17/12/2026")])


# ======================= INFORME =======================
d = Doc("Informe final · Gestión de Activos ACT010-B", base=11)
portada(d, "Informe final")

d.h1("1. Problema y alcance")
d.p(f"La planta necesita identificar qué fallas investigar, qué órdenes puede programar con la capacidad disponible y cómo comprobará la mejora. El trabajo analiza la exportación del CMMS simulado ({f('cal.recibidas')} filas, CSV 00) y sus adjuntos 01–07, y defiende una intervención sobre el compresor **{EQ} · {MO}**.")
d.p(f"Alcance: historial 2025 con corte al 31/12/2025; seis activos piloto del maestro (CSV 01) para exposición y criticidad; cartera de 10 OT y capacidad de la semana del 05 al 09/01/2026; seis tratamientos (CSV 06) para la evaluación económica; y el lote de prueba 07 para verificar la actualización. Los cálculos se hicieron en Excel (`01_Excel/`) y se reprodujeron en una plataforma web ({URL}) que procesa los datos en el navegador.")
d.nota("Convención: «observado» = resultado calculado con los datos del caso; «estimación» = resultado que depende de supuestos (CSV 06). Fuente de todas las cifras: entregables/00_cifras_verificadas.json. Lo que falta se marca [PENDIENTE].")

d.h1("2. Datos y calidad")
d.p("Se importó el historial en una hoja de datos originales, conservando OT, aviso y equipo como texto. En una copia tipificada se retiró solo el apóstrofo inicial y se convirtieron fechas (DD-MM-AAAA HH:mm, sin zona horaria) y números; vacío no es cero.")
d.tabla(["Control", "Valor", "Tratamiento"], [
    ["Filas recibidas", f("cal.recibidas"), "Se conservan con archivo y fila de origen"],
    ["Duplicados exactos (25 campos)", f("cal.duplicados"), "Se contaría una vez; en el lote aparece 1"],
    ["Fin anterior al inicio", f("cal.fin_invertido"), "Excluidas: cronología imposible"],
    ["Filas tratadas (registros aceptados)", f("cal.tratadas"), f"OT únicas {f('cal.ot_unicas')}; avisos únicos {f('cal.avisos_unicos')}"],
    ["Fin igual al inicio / fin vacío", f"{f('cal.fin_igual')} / {f('cal.fin_vacio')}", "Se conservan; fin vacío no acredita cierre"],
    ["Detención > duración de la OT", f"{f('cal.det_mayor_original')} originales · {f('cal.det_mayor_tratado')} tratadas", "Se mantiene la detención registrada y se marca el caso"],
], [6, 4, 8])
d.p(f"**Población de los Pareto y el Jack Knife (cohorte):** correctivos no planificados, creados en 2025, cerrados al 31/12/2025, con aviso válido; se cuentan avisos únicos. De {f('coh.candidatas')} filas candidatas, la cohorte tiene **{f('coh.avisos')} avisos**, **{h('coh.detencion')} h** de detención y **{clp('coh.costo')}** de costo directo. Quedan **{f('coh.pendientes')} avisos sin cierre al corte**, que se muestran por separado.")
d.p(f"**Población de exposición:** las fallas confirmadas del CSV 03 cuentan por fecha de ocurrencia, aunque su restauración siga pendiente; por eso no coinciden con los avisos cerrados del CSV 00. Al corte: {DG.get('¿Qué hace falta al corte?', PEND)}")

d.h1("3. Indicadores")
d.tabla(["Indicador", "Fórmula", "Resultado (2025)", "Unidad"], [
    ["Detención correctiva", "Σ horas registradas de la cohorte", h("coh.detencion"), "h"],
    ["Detención media por falla", "Detención / avisos cerrados que aportan", f("coh.dn", dec=2), "h/aviso"],
    ["Costo por falla", "Costo directo / avisos de la cohorte", clp("coh.costo_aviso").replace(" CLP", ""), "CLP/aviso"],
    ["Costo correctivo en la mezcla", "Costo correctivo / costo de OT 2025 de todos los tipos", pct("tipo:Correctivo.fraccion"), "%"],
    ["Mezcla por tipo (OT)", "OT creadas y cerradas en 2025 con dato válido", f"Correctivo {f('tipo:Correctivo.ot')} · Preventivo {f('tipo:Preventivo.ot')} · Predictivo {f('tipo:Predictivo.ot')}", "OT"],
    [f"Tasa de fallas {EQ}", "1.000·N / T marcha", f(f"piloto:{EQ}.tasa", dec=3), "fallas/1.000 h"],
    [f"MTBF {EQ}", "T marcha / N (no estimable si N = 0)", f(f"piloto:{EQ}.mtbf", dec=1), "h"],
    [f"Disponibilidad {EQ}", "(T requerido − T indisp.) / T requerido", pct(f"piloto:{EQ}.disp", dec=2), "%"],
], [5, 7, 5, 3])
d.p(f"Exposición del piloto {EQ}: {f(f'piloto:{EQ}.req')} h requeridas, {f(f'piloto:{EQ}.marcha', dec=1)} h de marcha y {f(f'piloto:{EQ}.eventos')} fallas confirmadas en 2025. Para U-600-P-009: tasa {f('piloto:U-600-P-009.tasa', dec=3)} fallas/1.000 h, MTBF {f('piloto:U-600-P-009.mtbf', dec=1)} h y disponibilidad {pct('piloto:U-600-P-009.disp', dec=2)}. Los seis pilotos están en `00_cifras_verificadas`.")
d.img(os.path.join(FIG, "tendencia.png"), 13, "Tendencia mensual de la cohorte por mes de creación de la OT (captura de la plataforma).")
d.p(f"**Interpretación de la tendencia (Excel del grupo):** {DG.get('¿Qué explica junio?', PEND)}")

d.h1("4. Diagnóstico: Pareto, Jack Knife y bombas")
d.p(f"Los tres Pareto ordenan los {f('ma.Q')} modos de la cohorte de forma descendente con su porcentaje acumulado. **Temperatura rodamiento alta** lidera frecuencia ({f('modo:Temperatura rodamiento alta.avisos')} avisos) y costo ({clp('modo:Temperatura rodamiento alta.costo')}). **Vibración alta cambia de posición:** es {pos(of, 'Vibración alta')}.ª en frecuencia ({f('modo:Vibración alta.avisos')} avisos) y {pos(od, 'Vibración alta')}.ª en detención ({h('modo:Vibración alta.detencion')} h). Consecuencia: si se prioriza el tiempo perdido, la selección cambia.")
d.img(os.path.join(FIG, "pareto_frecuencia.png"), 14, "Pareto por frecuencia, cohorte 2025, planta (avisos y % acumulado).")
d.img(os.path.join(FIG, "pareto_detencion.png"), 14, "Pareto por detención, cohorte 2025, planta (h y % acumulado).")
d.p(f"**Jack Knife** (ejes logarítmicos): X = avisos por modo, Y = detención media. Cortes N/Q = {f('ma.N')}/{f('ma.Q')} = **{f('ma.cutN', dec=2)} avisos/modo** y D/N = **{f('ma.cutD', dec=2)} h/aviso**; la igualdad pertenece al grupo alto. Temperatura rodamiento alta es {raw('modo:Temperatura rodamiento alta.cuadrante') or PEND}; {MO} es {raw(f'modo:{MO}.cuadrante') or PEND} ({f(f'modo:{MO}.avisos')} avisos y {h(f'modo:{MO}.detencion')} h de detención en total). Los modos sin avisos no se grafican en escala logarítmica.")
d.img(os.path.join(FIG, "jk_planta.png"), 14, "Jack Knife de planta con cortes y cuadrantes (captura de la plataforma).")
d.p(f"**Bombas centrífugas:** {f('bo.N')} avisos, {h('bo.D')} h y {f('bo.Q')} modos; cortes {f('bo.cutN', dec=2)} avisos/modo y {f('bo.cutD', dec=2)} h/aviso. {DG.get('¿Qué dos modos investigar?', PEND)}")
d.img(os.path.join(FIG, "jk_bombas.png"), 12, "Jack Knife de la familia Bomba centrífuga.")
d.nota("Diferencia con el Excel: en el Pareto por frecuencia, Cavitación y Bajo caudal empatan con 22 avisos; el libro los ordena a mano y la plataforma desempata por nombre. El primer modo de cada Pareto coincide. Ver 03_Validacion.")

d.h1("5. Criticidad")
d.p("Matriz 5 × 5: frecuencia = fallas confirmadas 2025 del equipo y modo (niveles 1–5 para 0, 1, 2, 3–4 y 5 o más); severidad = máximo de seguridad, ambiente y producción; riesgo = frecuencia × severidad (1–4 bajo, 5–9 medio, 10–15 alto, 16–25 crítico). Seguridad o ambiente = 5 escala a revisión técnica.")
d.tabla(["Escenario", "A/B/C", "Eventos 2025", "Frecuencia", "S / A / P", "Riesgo", "Clase", "Escalamiento"], [
    [f"{e} · {cifra(f'esc:{e}.abc')['prueba'].split(' · ')[1]}", f(f"esc:{e}.abc"), f(f"esc:{e}.eventos"), f(f"esc:{e}.frecuencia"), f"{f(f'esc:{e}.seguridad')} / {f(f'esc:{e}.ambiente')} / {f(f'esc:{e}.produccion')}", f(f"esc:{e}.riesgo"), f(f"esc:{e}.clase"), f(f"esc:{e}.escalamiento")]
    for e in ["U-600-P-009", EQ]], [6, 2, 2, 2, 3, 2, 2, 4], peq=True)
d.img(os.path.join(FIG, "matriz.png"), 7, "Matriz de riesgo con los seis escenarios piloto (plataforma).")
for n in T["criticidadNotas"]:
    d.p(n["texto"])
d.p(f"Contraste: U-600-P-009 tiene más riesgo ({f('esc:U-600-P-009.riesgo')}) por frecuencia, pero {EQ} se prioriza por consecuencia: seguridad {f(f'esc:{EQ}.seguridad')} obliga a escalar aunque su recuento histórico ({f(f'esc:{EQ}.eventos')} eventos) y su clase A/B/C no lo destaquen.")

d.h1("6. FMECA de los dos modos")
d.p(f"Activo piloto **{EQ}**. Función y estándar: {FM['K08-01']['funcionEstandar']}")
d.tabla(["Campo", "K08-01", "K08-02"], [[c, FM["K08-01"][k], FM["K08-02"][k]] for c, k in [("Modo de falla", "modo"), ("Falla funcional", "fallaFuncional"), ("Efecto", "efecto"), ("Consecuencia", "consecuencia"), ("Controles", "controles"), ("Evidencia / hipótesis", "evidencia"), ("Acción", "accion")]], [3, 7, 7], peq=True)
d.nota("Fuente: Criticidad_FMECA filas 16–17 del Excel del grupo. La evidencia marcada como hipótesis queda por comprobar.")

d.h1("7. Decisiones RCM II")
d.p("Cada modo se recorrió en el Diagrama RCM II del curso (entrada H → S → E → O; ramas H1–H5, S1–S4, O1–O3 y N1–N3). La plataforma toma las respuestas Sí/No del Excel y reconstruye rama, códigos y salida con el diagrama; ambos modos calzan con una rama válida.")
for r in (K1, K2):
    d.tabla(["Campo", f"{r['id']} · {r['modo']}"], [
        ["Respuestas H/S/E/O", r["respuestasHSEO"]], ["Rama", r["rama"]], ["Ruta", r["rutaDiagrama"]], ["Salida (política)", r["politicaDiagrama"]],
        ["Criterio del diagrama", " ".join(r["criterios"]) or "—"], ["Conformidad con el diagrama", "Válida" if not r["problemasConElDiagrama"] else " ".join(r["problemasConElDiagrama"])],
    ], [4, 12])
d.p(f"En la falla oculta K08-02, la **demanda** de la función de protección es una fuga del sello: {FM['K08-02']['efecto']}")

d.h1("8. Plan, OT y programa")
d.tabla(["ID", "Tarea / acción", "Intervalo o disparador", "Base del intervalo", "Responsable (Excel)", "Recursos y HH", "Aceptación"],
        [[r["id"], r["tarea"], r["intervalo"], r["baseIntervalo"], r["responsableExcel"], r["recursos"], r["aceptacion"]] for r in (K1, K2)], [2, 5, 4, 5, 3, 4, 4], peq=True)
d.p(f"**Dato pendiente:** K08-01: {K1['datoPendiente']} K08-02: {K2['datoPendiente']}")
d.p(f"**OT detallada {OTD.get('OT y equipo', PEND)}** (vinculada a {OTD.get('ID y política', PEND)}). Objetivo: {OTD.get('Objetivo', PEND)} Alcance: {OTD.get('Alcance', PEND)} Personas y duración: {OTD.get('Personas y duración', PEND)} Recursos: {OTD.get('Recursos', PEND)} Aceptación: {OTD.get('Aceptación', PEND)} Estado: {OTD.get('Ventana y estado', PEND)}. Si la prueba falla: {OTD.get('Si la prueba falla', PEND)}")
d.p("**Backlog** = HH pendientes (o listas) / HH semanales programables de la misma especialidad. Una OT está lista si alcance, materiales y permisos están listos.")
d.tabla(["Especialidad", "HH pendientes", "HH listas", "Capacidad semanal (HH)", "Backlog total (sem.)", "Backlog listo (sem.)"],
        [[e, f(f"bl:{e}.pendientes"), f(f"bl:{e}.listas"), f(f"bl:{e}.capacidad"), f(f"bl:{e}.total", dec=2), f(f"bl:{e}.listo", dec=2)] for e in ["Mecánica", "Eléctrica", "Instrumentación"]], [4, 3, 3, 3, 3, 3])
d.p(f"**Programa 05–09/01/2026:** {len(progr)} OT programadas con {num(HHprog)} HH; todas cumplen ventana, plazo, capacidad diaria y simultaneidad. Quedan fuera:")
d.tabla(["OT", "Fecha y hora / estado", "Motivo y tratamiento"], [[x["ot"], (f"{f('ot:'+x['ot']+'.fecha')} {f('ot:'+x['ot']+'.inicio')}–{f('ot:'+x['ot']+'.fin')} · {f('ot:'+x['ot']+'.hh')} HH" if x["estado"] == "Programada" else x["estado"]), x["motivo"]] for x in prog], [2, 5, 11], peq=True)
d.img(os.path.join(FIG, "programa.png"), 14, "Programa semanal en la plataforma.")

d.h1("9. Evaluación económica")
d.p(f"Caso del CSV 06: **{EQ} · {MO}** ({DATA['economia']['tratamiento']}). De la cohorte anual del mismo equipo y modo: C0 = {clp(ECO+'.C0')} y H0 = {h(ECO+'.H0')} h. Supuestos del CSV 06: s = {f(ECO+'.s')}, m = {f(ECO+'.m', dec=0)} CLP/h, rf = {f(ECO+'.rf')}, rd = {f(ECO+'.rd')} y Ctrat = {clp(ECO+'.ctrat')}/año. Costo directo por evento constante.")
d.tabla(["Término", "Fórmula", "Resultado (estimación)"], [
    ["H1", "H0 (1 − rf)(1 − rd)", f"{f(ECO+'.H1', dec=2)} h/año"],
    ["L0", "C0 + s·H0·m", f"{clp(ECO+'.L0')}/año"],
    ["L1", "C0 (1 − rf) + s·H1·m", f"{f(ECO+'.L1', dec=0)} CLP/año"],
    ["B neto", "L0 − L1 − Ctrat", f"{f(ECO+'.beneficio', dec=0)} CLP/año"],
    ["Borde rf = rd = 0, Ctrat = 0", "—", f"{f(ECO+'.borde0.beneficio', dec=0)} CLP/año"],
    ["Borde rf = rd = 0", "—", f"{f(ECO+'.borde1.beneficio', dec=0)} CLP/año"],
], [4, 6, 6])
d.img(os.path.join(FIG, "cascada.png"), 12, "Cascada de pérdidas L0 → L1 → beneficio neto (estimación).")
d.p(f"**Interpretación:** {DATA['economia']['interpretacion']}")

d.h1("10. Seguimiento")
d.tabla(["Indicador", "Fórmula", "Línea base", "Meta", "Responsable (Excel)", "Plazo"], [
    [s["indicador"], s["formula"], (num(s["lineaBase"], 2) + " " + s["unidad"]) if isinstance(s["lineaBase"], (int, float)) else f"{PEND} {s['lineaBase']}", (num(s["meta"], 2) + " " + s["unidad"]) if isinstance(s["meta"], (int, float)) else s["meta"], s["responsable"], s["plazo"]]
    for s in DATA["seguimientoExcel"]], [4, 5, 3, 3, 3, 3], peq=True)
d.p(f"La meta del indicador de efecto es H1 = {f('seg.meta', dec=2)} h/año, una **estimación** con los supuestos del CSV 06, no una mejora observada. {T['programaNota']['texto']}")

d.h1("11. Plataforma y validación")
d.p(f"Plataforma: {URL} (código en {REPO}). Carga los ocho archivos, conserva identificadores, informa registros válidos, duplicados y exclusiones, y recalcula indicadores, Pareto y Jack Knife al cambiar filtros o incorporar el lote. Cada indicador muestra fórmula, período, población y registros de origen.")
d.p(f"**Prueba contra Excel** (mismo filtro, misma población y unidad; comparación antes de formatear): Base **{cb['coincide']} de {cb['controles']}** controles coinciden y Base + lote **{cl['coincide']} de {cl['controles']}**. La única diferencia es el orden manual de un empate del Pareto (sección 4). Tolerancias: exacta en conteos, claves y textos; 0,000001 en horas, cortes, tasas y fracciones; 1 CLP en montos.")
d.p(f"**Lote 07:** {DATA['lote']['filasLote']} filas de un equipo fuera de los pilotos. Se predijo y observó: el correctivo cerrado entra a la cohorte ({f('coh.avisos')} → {f('coh.avisos','lote')} avisos; {h('coh.detencion')} → {h('coh.detencion','lote')} h; {clp('coh.costo')} → {clp('coh.costo','lote')}), la preventiva queda fuera, el aviso abierto suma un pendiente ({f('coh.pendientes')} → {f('coh.pendientes','lote')}) y el duplicado exacto se descarta. Tasa y disponibilidad de los pilotos no cambian (usan CSV 02 y 03). Reaplicar el lote no duplica registros.")
d.img(os.path.join(VAL, "Captura_Validacion_Base.png"), 13, "Vista Validación: concordancia con los dos libros Excel.")

d.h1("12. Uso de IA")
d.p("La plataforma se desarrolló y revisó con Claude Code. El registro completo está en 04_Registro_IA. Resumen:")
d.ul(["**Corregida:** la verificación RCM comparaba el texto del Excel consigo mismo; se reemplazó por el recorrido del diagrama RCM II, con 18 pruebas nuevas.",
      "**Corregida:** el nombre de la app de escritorio con «ó» cerraba Electron al iniciar; se usó un nombre sin tilde para el paquete.",
      "**Descartada:** el aviso de «concordancia pendiente con CSV originales», reemplazado por la etiqueta «Datos del caso docente».",
      "**Pendiente:** el desempate del Pareto por nombre frente al orden manual del Excel."])
d.p("Responsable de la revisión de cada interacción: [PENDIENTE: nombre].")

d.h1("13. Límites y datos pendientes")
d.ul([
    "Los datos que usa la plataforma son los del caso docente extraídos de las hojas fuente del libro; la carga de los ocho CSV originales de Adjuntos_CMMS con «Cargar mis CSV» no se ha probado. [PENDIENTE]",
    f"K08-01: {K1['datoPendiente']}",
    f"K08-02: {K2['datoPendiente']}",
    "TF-06 y TF-09 siguen retenidas (permiso y alcance); no hay registros de ejecución, así que no hay mejora observada.",
    "El beneficio económico es una estimación negativa; el escalamiento por seguridad se mantiene por consecuencia, no por economía.",
    "Línea base del indicador de ejecución: no disponible en el Excel. [PENDIENTE]",
    "Orden del empate Cavitación/Bajo caudal: el equipo decide si corrige el Excel o acepta el desempate por nombre. [PENDIENTE]",
    "Aplicación de escritorio para Windows (.exe) sin probar en un equipo Windows. [PENDIENTE]",
])

os.makedirs(OUT, exist_ok=True)
d.docx(os.path.join(OUT, "Informe_final.docx"))
d.html(os.path.join(HTML_DIR, "Informe_final.html"))

# ======================= SÍNTESIS (1 página) =======================
s = Doc("Síntesis ejecutiva · Gestión de Activos ACT010-B", base=11)
s.p("**Universidad Técnica Federico Santa María · Sede Viña del Mar · Ingeniería en Mantenimiento Industrial · Gestión de Activos ACT010-B**", "")
s.h1("Síntesis ejecutiva · Del CMMS simulado a una plataforma de gestión de activos")
s.p(f"Integrantes: {INTEG} · 17/12/2026 · Plataforma: {URL}")
s.h2("Problema")
s.p(f"Decidir qué fallas investigar, qué órdenes programar con la capacidad disponible y cómo comprobar la mejora, a partir de {f('cal.recibidas')} filas del CMMS 2025 ({f('cal.tratadas')} aceptadas; cohorte correctiva cerrada de {f('coh.avisos')} avisos, {h('coh.detencion')} h y {clp('coh.costo')}).")
s.h2(f"Activo y modo priorizado: {EQ} · {MO}")
s.p(f"**Fundamento (observado):** seguridad {f(f'esc:{EQ}.seguridad')} con riesgo {f(f'esc:{EQ}.riesgo')} ({f(f'esc:{EQ}.clase')}) obliga a escalar a revisión técnica, aunque el modo tenga solo {f(f'modo:{MO}.avisos')} avisos y otro escenario (U-600-P-009, riesgo {f('esc:U-600-P-009.riesgo')}) y otro modo (Temperatura rodamiento alta, {f('modo:Temperatura rodamiento alta.avisos')} avisos) lideren por frecuencia. RCM II: K08-01 → {K1['politicaDiagrama']} (rama {K1['rama']}); K08-02 (protección oculta) → {K2['politicaDiagrama']} (rama {K2['rama']}).")
s.h2("Acción recomendada")
s.p(f"Abrir la acción de ingeniería de K08-01 (rediseño obligatorio, TF-09) y ejecutar TF-06: prueba documentada de la cadena alarma–aislamiento ({OTD.get('HH instrumentación', PEND)} HH de instrumentación), escalando a Operaciones e Ingeniería si falla.")
s.h2("Restricción")
s.p(f"TF-06 está retenida por permiso y TF-09 por alcance. La semana del 05–09/01/2026 programa {len(progr)} OT ({num(HHprog)} HH); el backlog listo es {f('bl:Mecánica.listo', dec=2)} semanas en Mecánica y {f('bl:Instrumentación.listo', dec=2)} en Instrumentación.")
s.h2("Beneficio estimado (estimación, CSV 06)")
s.p(f"H1 = {f(ECO+'.H1', dec=2)} h/año frente a H0 = {h(ECO+'.H0')} h/año; beneficio neto **{f(ECO+'.beneficio', dec=0)} CLP/año** (negativo). La decisión se sostiene por consecuencia de seguridad, no por economía.")
s.h2("Cómo se verificará")
s.p(f"Detención atribuible a {MO} en {EQ} (línea base {h('seg.linea_base')} h/año, meta {f('seg.meta', dec=2)} h/año, trimestral, 12 meses) y pruebas TF-06 aprobadas por ventana (meta 100 %). La plataforma coincide con el Excel en {cb['coincide']}/{cb['controles']} controles (Base) y {cl['coincide']}/{cl['controles']} (Base + lote).")
s.docx(os.path.join(OUT, "Sintesis_ejecutiva.docx"))
s.html(os.path.join(HTML_DIR, "Sintesis_ejecutiva.html"), css_extra="@page{margin:14mm 16mm}h1{font-size:14pt;margin-top:4pt}h2{font-size:11pt;margin:7pt 0 2pt}")
print("ok")
