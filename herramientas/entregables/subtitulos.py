"""Narración por voz, sincronizada con las escenas de grabar_video.mjs, como subtítulos.
Produce entregables/06_Video/Subtitulos_narracion.srt y (opcional) un video con los subtítulos incrustados.
Uso: python3 subtitulos.py [video_entrada.mp4 video_salida.mp4]
Las cifras vienen de 00_cifras_verificadas.json. Las voces A–D las asigna el equipo (ver Guion_video.md)."""
import os, subprocess, sys, tempfile, textwrap
sys.path.insert(0, os.path.dirname(__file__))
from cifras import DATA, ROOT, f, ruta

OUT = os.path.join(ROOT, "entregables", "06_Video")
EQ, MO = DATA["activoPriorizado"]["equipo"], DATA["activoPriorizado"]["modo"]
ECO = f"eco:{EQ}|{MO}"
cb, cl = DATA["concordancia"]["base"], DATA["concordancia"]["lote"]
h = lambda i, v="base": f(i, v, 1)
K2 = ruta("K08-02")

# (segundo de inicio, voz, texto). Cada texto se muestra hasta el siguiente inicio.
N = [
    # 0:00–2:00 · Voz A
    (1, "A", "Hola, soy [nombre]. Presentamos nuestro trabajo final de Gestión de Activos ACT010-B."),
    (7, "A", "La planta debe decidir qué fallas investigar, qué órdenes programar con la capacidad disponible y cómo comprobar la mejora."),
    (15, "A", f"Analizamos {f('cal.recibidas')} filas del CMMS de 2025 y defendemos una intervención en el compresor {EQ}, modo {MO}."),
    (25, "A", "Esta es nuestra plataforma en GitHub Pages: procesa los datos en el navegador."),
    (32, "A", "Arriba se ve siempre el período: del 1 de enero al 31 de diciembre de 2025."),
    (40, "A", "El estado del historial: Base, sin el lote de prueba."),
    (47, "A", "Y el origen de los datos: los datos del caso docente."),
    (53, "A", "La intervención propuesta resume la decisión y su fundamento."),
    (60, "A", "Primero, el tratamiento de calidad en Excel. [Insertar toma de Excel]"),
    (68, "A", f"Excluimos {f('cal.fin_invertido')} órdenes con fecha de fin anterior al inicio y las registramos con su motivo."),
    (80, "A", f"Quedan {f('cal.tratadas')} filas aceptadas. La cohorte suma {h('coh.detencion')} horas de detención (Control_Datos, celda C14)."),
    (100, "A", "En la plataforma, la vista Datos muestra el mismo control de calidad."),
    (110, "A", "Filtramos las exclusiones: fin anterior al inicio."),
    (118, "B", "Soy [nombre]. Al abrir un registro excluido vemos el archivo, la fila original y su copia tipificada."),
    # 2:00–5:00 · Voz B
    (128, "B", "Así podemos rastrear cada exclusión hasta su OT de origen en el CSV."),
    (140, "B", f"En Indicadores, la cohorte correctiva cerrada de 2025 tiene {f('coh.avisos')} avisos."),
    (146, "B", "Abrimos la fórmula de las horas de detención: numerador, denominador y registros que la componen."),
    (160, "B", f"El resultado es {h('coh.detencion')} horas, igual que en Excel. Comparamos antes de formatear."),
    (172, "B", "Cada indicador muestra su período, su población y su unidad."),
    (180, "B", f"En Malos actores, el Pareto por frecuencia lo lidera Temperatura rodamiento alta, con {f('modo:Temperatura rodamiento alta.avisos')} avisos."),
    (192, "B", f"Por detención cambia el orden: Vibración alta pasa al primer lugar con {h('modo:Vibración alta.detencion')} horas."),
    (206, "B", "Por costo vuelve a liderar Temperatura rodamiento alta."),
    (216, "B", "Por eso el criterio que se elige cambia qué modo se prioriza."),
    (222, "B", f"El Jack Knife usa ejes logarítmicos. Los cortes son {f('ma.cutN', dec=2)} avisos por modo y {f('ma.cutD', dec=2)} horas por aviso."),
    (232, "B", f"{MO} queda en el cuadrante agudo: pocos avisos, pero de larga duración."),
    (242, "B", f"En bombas centrífugas los cortes cambian a {f('bo.cutN', dec=2)} avisos por modo y {f('bo.cutD', dec=2)} horas por aviso."),
    (262, "B", "En la matriz de criticidad, la frecuencia sale de las fallas confirmadas de 2025."),
    (270, "B", f"{EQ} tiene riesgo {f(f'esc:{EQ}.riesgo')}, pero seguridad {f(f'esc:{EQ}.seguridad')}: por regla, se escala a revisión técnica."),
    (282, "B", f"U-600-P-009 suma más riesgo, {f('esc:U-600-P-009.riesgo')}, por frecuencia; no tiene consecuencia de seguridad 5."),
    (290, "B", f"Por eso priorizamos {EQ}: la consecuencia pesa más que el recuento histórico."),
    # 5:00–7:00 · Voz C
    (300, "C", "Soy [nombre]. En el FMECA del compresor documentamos dos modos. Vemos K08-02."),
    (307, "C", "K08-02 es la falla oculta de la cadena de alarma y aislamiento: solo se revela cuando una fuga la demanda."),
    (315, "C", "Recorrimos el diagrama RCM II. La pérdida no es evidente al operador: entramos a la rama H, falla oculta."),
    (328, "C", "Tarea a condición, reacondicionar y sustituir a intervalo: las tres respuestas son No."),
    (340, "C", "La prueba periódica es factible, de forma provisional: la salida es búsqueda de fallas."),
    (348, "C", "El criterio del diagrama: el intervalo se basa en la disponibilidad requerida de la protección."),
    (362, "C", "Desde el ID del FMECA llegamos a la acción, la OT y el seguimiento."),
    (375, "C", "La OT TF-06 prueba la cadena completa con 4 horas-hombre de instrumentación."),
    (385, "C", "Hoy está retenida por permiso: escalamos a Operaciones para acordar un control temporal y una nueva ventana."),
    (400, "C", f"El seguimiento mide la detención por {MO}: línea base {h('seg.linea_base')} horas al año."),
    (410, "C", f"La meta de {f('seg.meta', dec=2)} horas al año es una estimación con los supuestos del CSV 06, no una mejora observada."),
    # 7:00–8:30 · Voz D
    (420, "D", "Soy [nombre]. Ahora cargamos los datos desde cero."),
    (426, "D", "Cargar caso: la plataforma lee los ocho archivos en el navegador."),
    (436, "D", f"En estado Base, la cohorte tiene {f('coh.avisos')} avisos cerrados."),
    (446, "D", "Si filtramos la familia Bomba centrífuga, todos los indicadores se recalculan para esa población."),
    (468, "D", "Volvemos a todas las familias."),
    (480, "D", "Antes de cargar el lote 07 hicimos una predicción de sus cuatro filas:"),
    (488, "D", "un correctivo cerrado debe sumar un aviso, 6 horas y 1.200.000 pesos; una preventiva queda fuera de la cohorte;"),
    (498, "D", "un aviso abierto suma un pendiente; y una copia exacta se cuenta una sola vez."),
    # 8:30–10:00 · Voz C
    (510, "C", "Aplicamos el lote a una copia del historial. El estado cambia a Base más lote."),
    (518, "C", "El efecto por fila coincide con lo que predijimos: ingresa, queda fuera, pendiente y duplicado descartado."),
    (540, "C", f"La cohorte pasa de {f('coh.avisos')} a {f('coh.avisos','lote')} avisos y de {h('coh.detencion')} a {h('coh.detencion','lote')} horas."),
    (550, "C", f"Los pendientes pasan de {f('coh.pendientes')} a {f('coh.pendientes','lote')}."),
    (560, "C", "La tasa y la disponibilidad de los pilotos no cambian: usan el parte de operación y las fallas confirmadas, no el historial."),
    (575, "C", "Si reaplicamos el mismo lote, no se vuelve a sumar: la plataforma reconoce que ya está aplicado."),
    (586, "C", f"En Validación comparamos con los dos libros Excel: {cb['coincide']} de {cb['controles']} controles coinciden en la base"),
    (594, "C", f"y {cl['coincide']} de {cl['controles']} con el lote. La única diferencia es el orden manual de un empate en el Pareto, y está documentada."),
    # 10:00–12:00 · Voz D
    (600, "D", f"Para terminar, la economía. Con los supuestos del CSV 06, la detención esperada baja de {h(ECO+'.H0')} a {f(ECO+'.H1', dec=2)} horas al año."),
    (612, "D", f"Pero el beneficio neto estimado es negativo: {f(ECO+'.beneficio', dec=0)} pesos al año."),
    (620, "D", "La decisión se sostiene por la consecuencia de seguridad, no por la economía."),
    (630, "D", "Usamos IA para desarrollar y revisar la plataforma, y comprobamos cada propuesta con pruebas."),
    (640, "D", "Un ejemplo corregido: la verificación de la ruta RCM comparaba el texto del Excel consigo mismo; la reemplazamos por el recorrido del diagrama."),
    (660, "D", "Recomendamos escalar K08-01 a ingeniería, que lleva a rediseño obligatorio, y autorizar la prueba TF-06."),
    (672, "D", "El límite principal: TF-06 y TF-09 siguen retenidas y todavía no hay una mejora observada."),
    (690, "D", "Cada integrante explicó una comprobación propia. Sus aportes y minutos están en la tabla de aportes."),
    (702, "D", "Gracias."),
]


def ts(s):
    h_, r = divmod(int(s), 3600)
    m, x = divmod(r, 60)
    return f"{h_:02d}:{m:02d}:{x:02d},{int(round((s - int(s)) * 1000)):03d}"


def cues(dur):
    out = []
    for i, (t, voz, txt) in enumerate(N):
        fin = min(N[i + 1][0] if i + 1 < len(N) else dur, t + 9, dur) - 0.2
        out.append((t, fin, voz, txt))
    return out


def escribir_srt(dur):
    lin = []
    for i, (a, b, voz, txt) in enumerate(cues(dur), 1):
        lin += [str(i), f"{ts(a)} --> {ts(b)}", f"Voz {voz}: {txt}", ""]
    ruta_srt = os.path.join(OUT, "Subtitulos_narracion.srt")
    open(ruta_srt, "w", encoding="utf-8").write("\n".join(lin))
    return ruta_srt


def incrustar(entrada, salida, dur):
    """Subtítulos como imágenes PNG superpuestas (el ffmpeg instalado no trae libass)."""
    from PIL import Image, ImageDraw, ImageFont
    fuente = ImageFont.truetype("/System/Library/Fonts/Supplemental/Arial.ttf", 38)
    negrita = ImageFont.truetype("/System/Library/Fonts/Supplemental/Arial Bold.ttf", 38)
    tmp = tempfile.mkdtemp(prefix="subs_", dir=os.environ.get("SUBS_TMP"))
    pngs, filtros = [], []
    for i, (a, b, voz, txt) in enumerate(cues(dur)):
        lineas = textwrap.wrap(f"Voz {voz}: {txt}", 70)
        alto = 20 + 50 * len(lineas)
        img = Image.new("RGBA", (1920, alto + 40), (0, 0, 0, 0))
        d = ImageDraw.Draw(img)
        anchos = [d.textlength(l, font=fuente) for l in lineas]
        w = int(max(anchos)) + 60
        x0 = (1920 - w) // 2
        d.rounded_rectangle((x0, 10, x0 + w, 10 + alto + 10), radius=14, fill=(15, 25, 35, 205))
        for j, l in enumerate(lineas):
            x = (1920 - anchos[j]) // 2
            y = 22 + 50 * j
            if j == 0 and ":" in l:
                pre, resto = l.split(":", 1)
                d.text((x, y), pre + ":", font=negrita, fill=(240, 168, 24, 255))
                d.text((x + d.textlength(pre + ":", font=negrita), y), resto, font=fuente, fill=(255, 255, 255, 255))
            else:
                d.text((x, y), l, font=fuente, fill=(255, 255, 255, 255))
        p = os.path.join(tmp, f"s{i:03d}.png")
        img.save(p)
        pngs.append((p, a, b, img.height))
    args = ["/opt/homebrew/bin/ffmpeg", "-y", "-loglevel", "error", "-i", entrada]
    for p, *_ in pngs:
        args += ["-i", p]
    cadena, prev = [], "0:v"
    for k, (p, a, b, alto) in enumerate(pngs, 1):
        outl = f"v{k}"
        cadena.append(f"[{prev}][{k}:v]overlay=0:H-{alto}-36:enable='between(t,{a:.2f},{b:.2f})'[{outl}]")
        prev = outl
    script = os.path.join(tmp, "filtro.txt")
    open(script, "w").write(";\n".join(cadena))
    args += ["-/filter_complex", script, "-map", f"[{prev}]", "-c:v", "libx264", "-preset", "medium", "-crf", "20", "-pix_fmt", "yuv420p", "-movflags", "+faststart", salida]
    subprocess.run(args, check=True)


if __name__ == "__main__":
    if len(sys.argv) >= 3:
        dur = float(subprocess.run(["/opt/homebrew/bin/ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", sys.argv[1]], capture_output=True, text=True).stdout)
        print(escribir_srt(dur))
        incrustar(sys.argv[1], sys.argv[2], dur)
        print("video:", sys.argv[2])
    else:
        print(escribir_srt(722))
