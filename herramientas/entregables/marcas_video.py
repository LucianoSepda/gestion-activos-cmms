"""Tabla de minutos y subtítulos-apuntador del video a partir de marcas.json (grabar_video.mjs).
Uso: python3 marcas_video.py <marcas.json> <duracion_s>
Produce entregables/06_Video/Marcas_video.md y Apuntador_guion.srt (texto del guion por tramo, para quien graba la voz)."""
import json, os, sys
sys.path.insert(0, os.path.dirname(__file__))
from cifras import ROOT
import video  # noqa: E402  (regenera Guion_video.md y expone TRAMOS)

marcas = json.load(open(sys.argv[1], encoding="utf-8"))["marcas"]
dur = float(sys.argv[2])
OUT = os.path.join(ROOT, "entregables", "06_Video")


def seg(t):  # "1:00" → 60
    m, s = t.split(":")
    return int(m) * 60 + int(s)


def srt(s):
    h, r = divmod(int(s), 3600)
    m, x = divmod(r, 60)
    return f"{h:02d}:{m:02d}:{x:02d},{int((s - int(s)) * 1000):03d}"


tramos = []
for t, tema, voz, msg, *_ in video.TRAMOS:
    a, b = t.replace("–", "-").split("-")
    tramos.append((seg(a), seg(b), tema, voz, msg))


def tramo_de(s):
    return next((x for x in tramos if x[0] <= s < x[1]), tramos[-1])


mm = lambda s: f"{int(s // 60)}:{int(s % 60):02d}"
md = ["# Marcas del video de demostración (sin audio)", "", "Archivo: `Video_demo_sin_audio.mp4` (1920 × 1080, 25 fps, " + mm(dur) + "). No se versiona en git: súbanlo con la voz a la plataforma del curso.", "",
      "Grabado automáticamente sobre la plataforma (mismo build que GitHub Pages) siguiendo `Guion_video.md`. Cada escena empieza en el minuto del guion, de modo que cada voz habla sobre su tramo. El círculo amarillo con borde rojo marca dónde se hace clic.", "",
      "> Entre 1:00 y 1:40 hay un cartel **«Insertar toma del equipo»**: ahí va la grabación de Excel (Control_Datos y Exclusiones), que deben grabar ustedes.", "",
      "| Minuto | Qué se ve | Tramo | Voz |", "|---|---|---|---|"]
for s, txt in marcas:
    tr = tramo_de(s)
    md.append(f"| {mm(s)} | {txt} | {tr[2]} | {tr[3]} |")
md += ["", "## Cómo agregar las voces", "", "1. Importar `Video_demo_sin_audio.mp4` en iMovie, CapCut, DaVinci Resolve u OBS (reproducción + micrófono).",
       "2. Reemplazar 1:00–1:40 por la toma de Excel del equipo (misma duración o ajustando el corte).",
       "3. Cada integrante graba su tramo leyendo `Guion_video.md` (o el apuntador `Apuntador_guion.srt`) y se identifica por su nombre.",
       "4. No cortar la secuencia 7:00–10:00 (carga, filtro, lote, reaplicación y Validación): la guía pide que se pueda verificar.",
       "5. Exportar en MP4, revisar audio y legibilidad, y anotar los minutos reales en `Tabla_aportes.xlsx`."]
open(os.path.join(OUT, "Marcas_video.md"), "w", encoding="utf-8").write("\n".join(md) + "\n")

lin = []
for i, (a, b, tema, voz, msg) in enumerate(tramos, 1):
    lin += [str(i), f"{srt(a)} --> {srt(min(b, dur))}", f"[{voz}] {tema}", msg, ""]
open(os.path.join(OUT, "Apuntador_guion.srt"), "w", encoding="utf-8").write("\n".join(lin))
print("ok", len(marcas), "marcas")
