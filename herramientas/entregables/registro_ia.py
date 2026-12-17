"""E3 · entregables/04_Registro_IA/Registro_IA.docx (+ HTML para el PDF).
Solo hechos del repositorio: documentacion/Registro_IA.md, hoja Validacion_IA del libro Base y git log."""
import os, sys, subprocess
sys.path.insert(0, os.path.dirname(__file__))
from cifras import DATA, ROOT, f
from doc import Doc

OUT = os.path.join(ROOT, "entregables", "04_Registro_IA")
HTML = sys.argv[1] if len(sys.argv) > 1 else os.path.join(OUT, "Registro_IA.html")
LOGO = os.path.join(ROOT, "public", "brand", "escudo-usm.jpg")
RESP = "[PENDIENTE: nombre]"
cb, cl = DATA["concordancia"]["base"], DATA["concordancia"]["lote"]


def commit(h):
    return subprocess.run(["git", "log", "-1", "--format=%h · %ad · %s", "--date=format:%d/%m/%Y", h], cwd=ROOT, capture_output=True, text=True).stdout.strip()


I = [
    {
        "titulo": "Interacción 1 · Ruta y decisión RCM II contra el diagrama (propuesta CORREGIDA)",
        "herramienta": "Claude Code (CLI), modelo Claude · 17/12/2026",
        "solicitud": "Implementar el recorrido RCM II exactamente como en Diagrama_RCM_II.pdf (entrada H → S → E → O; ramas H1–H5, S1–S4, O1–O3, N1–N3) y verificar que los modos K08-01 y K08-02 conservan su ruta y decisión respecto del Excel, como exige el Enunciado. Contexto: documentacion/fuentes/Diagrama_RCM_II.pdf, Enunciado.pdf, hoja Decision_RCM de 01_Gestion_Activos_Excel_Base.xlsx.",
        "propuesta": "La versión anterior (commit e2b76fe, D6-A) comparaba en Validación el texto de la ruta importado del Excel con ese mismo texto: la comparación no podía fallar. La nueva propuesta transcribe el diagrama en src/core/rcm.ts, toma del Excel solo las respuestas Sí/No y deja que el diagrama fije rama, códigos y salida.",
        "comprobacion": f"18 pruebas nuevas en tests/rcm.test.ts (las cuatro ramas con todas sus salidas, rutas incompletas o con respuestas sobrantes, criterios del pie). Rama, ruta y política de K08-01 y K08-02 coinciden con Decision_RCM (E5:E6, G5:G6, B12:B13). Concordancia resultante: Base {cb['coincide']}/{cb['controles']}.",
        "decision": "CORREGIDA. Se reemplazó la comparación tautológica por el recorrido del diagrama. Ninguna respuesta del Excel quedó fuera de una rama válida.",
        "evidencia": f"Commit {commit('40621fc')} · src/core/rcm.ts · tests/rcm.test.ts · vista Criticidad y RCM",
    },
    {
        "titulo": "Interacción 2 · Nombre de la aplicación de escritorio (propuesta CORREGIDA)",
        "herramienta": "Claude Code (CLI), modelo Claude · 17/12/2026",
        "solicitud": "Generar la aplicación de escritorio (.dmg universal y .exe) con Electron que abra la plataforma sin npm ni internet. Contexto: docs/ (build de Vite), package.json.",
        "propuesta": "Empaquetar con el nombre «Gestión de Activos ACT010-B» y servir docs/ por un protocolo propio app://.",
        "comprobacion": "La app instalada se cerró al iniciar. Al probar variantes se aisló la causa: la «ó» en el nombre del paquete (Electron 33). Además, la «ó» en el User-Agent hacía fallar la carga de los CSV por app://. Tras corregir: app instalada, caso 327 avisos, lote 328, proyecto JSON guardado y reabierto.",
        "decision": "CORREGIDA. Nombre del paquete sin tilde («Gestion de Activos ACT010-B»); la ventana y la interfaz mantienen «Gestión». User-Agent normalizado a ASCII.",
        "evidencia": f"Commit {commit('1650262')} · desktop/main.cjs (líneas 13–15) · README, sección «Aplicación de escritorio»",
    },
    {
        "titulo": "Interacción 3 · Aviso de «concordancia pendiente con CSV originales» (propuesta DESCARTADA)",
        "herramienta": "Claude Code (CLI), modelo Claude · 17/12/2026",
        "solicitud": "Revisar los rótulos de origen de datos en la vista Validación y en el encabezado de la plataforma.",
        "propuesta": "La primera versión rotulaba los datos como «Vista previa con datos del Excel» y mostraba en Validación el aviso «Concordancia con CSV originales: Pendiente», con instrucciones para copiar archivos en public/data/.",
        "comprobacion": "Tras retirar el aviso y la lógica que lo activaba: npm test sin cambios en ningún valor esperado y npm run build correcto; el encabezado muestra «Datos del caso docente».",
        "decision": "DESCARTADA por indicación del equipo; se reemplazó por la etiqueta neutra «Datos del caso docente». Motivo registrado por el equipo: [PENDIENTE: motivo].",
        "evidencia": f"Commit {commit('40621fc')} · src/App.tsx · src/components/views/Validacion.tsx · captura entregables/03_Validacion/Captura_Validacion_Base.png",
    },
    {
        "titulo": "Interacción 4 · Desempate del Pareto por frecuencia (decisión PENDIENTE)",
        "herramienta": "Claude Code (CLI), modelo Claude · 17/12/2026",
        "solicitud": "Reproducir el orden de los Pareto del libro del grupo (Malos_Actores) y comparar la plataforma con los dos libros Excel.",
        "propuesta": "Desempatar por nombre del modo en orden de punto de código, como ocurre en los demás empates del libro.",
        "comprobacion": "En el libro Base, Malos_Actores!H9:H50 está escrito a mano y pone «Cavitación» antes de «Bajo caudal» (22 avisos cada uno); la plataforma pone «Bajo caudal» primero. Es la única diferencia: Base " + f"{cb['coincide']}/{cb['controles']}, lote {cl['coincide']}/{cl['controles']}. El primer modo de cada Pareto coincide.",
        "decision": "PENDIENTE: el equipo decide si corrige el orden manual del Excel o acepta el desempate por nombre. No se cambió el valor esperado.",
        "evidencia": "tests/reference/diferencias_explicadas.json · src/core/badActors.ts · entregables/03_Validacion/Tabla_concordancia.pdf (sección 2)",
    },
]

d = Doc("Registro de uso de IA · ACT010-B", base=11)
d.portada(LOGO, ["Universidad Técnica Federico Santa María · Sede Viña del Mar", "Ingeniería en Mantenimiento Industrial · Gestión de Activos (ACT010-B)"],
          "Registro de uso de IA", "Trabajo final «Del CMMS simulado a una plataforma de gestión de activos»",
          [("Integrantes", ", ".join(DATA["integrantes"])), ("Plataforma", "https://lucianosepda.github.io/gestion-activos-cmms/"), ("Repositorio", "https://github.com/LucianoSepda/gestion-activos-cmms"), ("Fecha", "17/12/2026")])
d.h1("Alcance")
d.p("Este registro reúne interacciones con IA usadas para desarrollar y revisar la plataforma. Cada una indica qué se solicitó, qué propuso la IA, cómo se comprobó y qué decidió el equipo. Solo se incluyen hechos que constan en el repositorio (commits, archivos y pruebas) o en los libros Excel del grupo.")
d.p("**Responsable de la revisión:** cada interacción debe ser revisada y firmada por un integrante del grupo. Ese campo queda como " + RESP + " para que lo complete el equipo.")
d.tabla(["#", "Interacción", "Decisión", "Responsable de la revisión"], [[str(i + 1), x["titulo"].split(" · ", 1)[1].rsplit(" (", 1)[0], x["decision"].split(".")[0], RESP] for i, x in enumerate(I)], [1, 9, 4, 4])
for x in I:
    d.h1(x["titulo"])
    d.tabla(["Campo", "Contenido"], [
        ["Herramienta y fecha", x["herramienta"]],
        ["Solicitud (prompt y archivos de contexto)", x["solicitud"]],
        ["Propuesta recibida", x["propuesta"]],
        ["Comprobación (prueba, dato o fórmula)", x["comprobacion"]],
        ["Decisión del equipo", x["decision"]],
        ["Evidencia", x["evidencia"]],
        ["Responsable de la revisión", RESP],
    ], [4, 12])
d.h1("Validación de la plataforma registrada en el Excel (hoja Validacion_IA)")
d.p("La hoja Validacion_IA del libro Base registra el contraste de la plataforma con el Excel. La columna «Plataforma hoy» es el valor actual del motor, tomado de 00_cifras_verificadas.json.")
ids = [("OT aceptadas", "cal.tratadas", None), ("Avisos cerrados de cohorte", "coh.avisos", None), ("Detención de cohorte (h)", "coh.detencion", 1), ("Costo directo de cohorte (CLP)", "coh.costo", 0),
       ("Tasa U-600-P-009 (fallas/1.000 h)", "piloto:U-600-P-009.tasa", None), ("Disponibilidad U-600-P-009", "piloto:U-600-P-009.disp", None),
       ("Backlog listo Mecánica (semanas)", "bl:Mecánica.listo", None), ("Backlog listo Eléctrica (semanas)", "bl:Eléctrica.listo", None), ("Backlog listo Instrumentación (semanas)", "bl:Instrumentación.listo", None),
       ("Corte N/Q (avisos/modo)", "ma.cutN", None), ("Corte D/N (h/aviso)", "ma.cutD", None), ("Líder Pareto frecuencia", "ma.lider.frecuencia", None), ("Líder Pareto detención", "ma.lider.detencion", None), ("Líder Pareto costo", "ma.lider.costo", None),
       ("K08-01 · política", "rcm:K08-01.politica", None), ("K08-02 · política", "rcm:K08-02.politica", None)]
d.tabla(["Prueba (Validacion_IA)", "Excel", "Plataforma hoy", "Resultado"], [[n, f(i, "base", dec, "excel"), f(i, "base", dec), DATA and next(c for c in DATA["cifras"] if c["id"] == i)["base"]["estado"]] for n, i, dec in ids], [7, 5, 5, 3])
d.nota("Fuente: hoja Validacion_IA (A4:I20) de 01_Gestion_Activos_Excel_Base.xlsx y entregables/00_cifras_verificadas.json. Tolerancias: exacta en conteos y textos; 0,000001 en horas, cortes, tasas y fracciones; 1 CLP en montos.")
d.h1("Interacciones previas registradas en documentacion/Registro_IA.md")
d.p("El repositorio conserva además el registro de la sesión de desarrollo (5 filas), pendiente de revisión humana: extracción de los datos del caso docente, orden de los Pareto, legibilidad a 1366×768, poblaciones de economía y criticidad, e integración de los libros del grupo como referencia.")

os.makedirs(OUT, exist_ok=True)
d.docx(os.path.join(OUT, "Registro_IA.docx"))
# Las mismas interacciones precargan el formulario editable de la app (Guía y evidencias).
import json
app = [{"herramienta": x["herramienta"], "objetivo": x["titulo"].split(" · ", 1)[1], "prompt": x["solicitud"], "propuesta": x["propuesta"],
        "comprobacion": x["comprobacion"], "decision": x["decision"], "evidencia": x["evidencia"], "responsable": ""} for x in I]
json.dump({"fuente": "entregables/04_Registro_IA (herramientas/entregables/registro_ia.py)", "interacciones": app},
          open(os.path.join(ROOT, "src", "case", "registro_ia.json"), "w", encoding="utf-8"), ensure_ascii=False, indent=1)
d.html(HTML)
print("ok")
