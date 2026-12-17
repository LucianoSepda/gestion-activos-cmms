# Cifras verificadas · Gestión de Activos ACT010-B

Universidad Técnica Federico Santa María · Sede Viña del Mar · Ingeniería en Mantenimiento Industrial · Gestión de Activos ACT010-B

Integrantes: Luciano Sepulveda, Matías Silva, Ziomara Zamora, Ángela Valenzuela

Generado: 2026-12-17 · commit `dd25e07` · `npx vite-node scripts/cifras_verificadas.ts`

> Valor plataforma = motor de src/core sobre los datos del caso docente (public/data/vista_previa_excel/). Valor Excel = valor guardado en los libros del grupo (tests/reference/*.json, extraídos de referencia/). Los documentos de entrega leen sus cifras de este archivo.

## Resumen de concordancia

| Libro | Controles | Coincide | Difiere | Pendiente |
|---|---:|---:|---:|---:|
| Excel Base | 516 | 515 | 1 | 0 |
| Excel Ensayo Lote | 239 | 239 | 0 | 0 |

- **Difiere (explicada)** · 01_Gestion_Activos_Excel_Base.xlsx · `ma.orden.frecuencia`: Cavitación y Bajo caudal tienen 22 avisos cada uno. En el libro, el orden de H9:H50 está escrito a mano (no es fórmula) y pone Cavitación antes; la plataforma desempata por nombre en orden de punto de código, igual que en los demás empates del mismo libro. Decisión pendiente: El equipo decide si corrige el orden manual del Excel o acepta el desempate por nombre.

Activo priorizado: **U-100-K-008 · Falla sello** · OT TF-06 · FMECA K08-01 y K08-02.

## Calidad de datos

Período: Creación 2025, cierre al 31/12/2025 · Fuente: src/core/history.ts + cohort.ts · 00_Descarga_CMMS.csv

| Cifra | Unidad | Población | Base · plataforma | Base · Excel | Base + lote · plataforma | Base + lote · Excel | Resultado |
|---|---|---|---:|---:|---:|---:|---|
| Filas recibidas | filas | Historial CSV 00, base | 1.587 | 1.587 | 1.591 | — | Coincide |
| Duplicados exactos | filas | Historial CSV 00, base | 0 | 0 | 1 | 1 | Coincide |
| Fin anterior al inicio | filas | Historial CSV 00, base | 106 | 106 | 106 | — | Coincide |
| Filas tratadas | filas | Historial CSV 00, base | 1.481 | 1.481 | 1.484 | 1.484 | Coincide |
| OT únicas en la base tratada | OT | Historial CSV 00, base | 1.481 | 1.481 | 1.484 | — | Coincide |
| Avisos únicos en la base tratada | avisos | Historial CSV 00, base | 563 | 563 | 565 | — | Coincide |
| Fin igual al inicio | filas | Historial CSV 00, base | 17 | 17 | 17 | — | Coincide |
| Fin vacío | filas | Historial CSV 00, base | 70 | 70 | 71 | — | Coincide |
| Detención > duración (original) | filas | Historial CSV 00, base | 235 | 235 | 235 | — | Coincide |
| Detención > duración (tratado) | filas | Historial CSV 00, base | 129 | 129 | 129 | — | Coincide |
| Correctivos sin aviso o modo | filas | Historial CSV 00, base | 0 | 0 | 0 | — | Coincide |

## Cohorte correctiva cerrada 2025

Período: Creación 2025, cierre al 31/12/2025 · Fuente: src/core/history.ts + cohort.ts · 00_Descarga_CMMS.csv

| Cifra | Unidad | Población | Base · plataforma | Base · Excel | Base + lote · plataforma | Base + lote · Excel | Resultado |
|---|---|---|---:|---:|---:|---:|---|
| Candidatas 2025 | filas | Historial CSV 00, base | 382 | 382 | 384 | — | Coincide |
| Avisos cerrados de cohorte | avisos | Historial CSV 00, base | 327 | 327 | 328 | 328 | Coincide |
| Detención de cohorte | h | Historial CSV 00, base | 2.580,5 | 2.580,5 | 2.586,5 | 2.586,5 | Coincide |
| Costo directo de cohorte | CLP | Historial CSV 00, base | 511.950.484 | 511.950.484 | 513.150.484 | 513.150.484 | Coincide |
| Avisos sin cierre al corte | avisos | Historial CSV 00, base | 55 | 55 | 56 | 56 | Coincide |
| Detención media por aviso | h/aviso | Cohorte 2025 | 7,891437 | 7,891437 | 7,885671 | — | Coincide |
| Costo por aviso | CLP/aviso | Cohorte 2025 | 1.565.597,810398 | 1.565.597,810398 | 1.564.483,182927 | — | Coincide |

## Mezcla por tipo

Período: OT creadas y cerradas en 2025 · Fuente: src/core/engine.ts (resumen por tipo) · 00_Descarga_CMMS.csv

| Cifra | Unidad | Población | Base · plataforma | Base · Excel | Base + lote · plataforma | Base + lote · Excel | Resultado |
|---|---|---|---:|---:|---:|---:|---|
| Correctivo · OT | OT | Cerradas, creadas y terminadas en 2025 | 327 | 327 | 328 | — | Coincide |
| Correctivo · HH | HH | Cerradas, creadas y terminadas en 2025 | 7.551,3 | 7.551,3 | 7.559,3 | — | Coincide |
| Correctivo · costo | CLP | Cerradas, creadas y terminadas en 2025 | 511.950.484 | 511.950.484 | 513.150.484 | — | Coincide |
| Correctivo · fracción del costo | proporción | Cerradas, creadas y terminadas en 2025 | 0,627536 | 0,627536 | 0,628021 | — | Coincide |
| Preventivo · OT | OT | Cerradas, creadas y terminadas en 2025 | 470 | 470 | 471 | — | Coincide |
| Preventivo · HH | HH | Cerradas, creadas y terminadas en 2025 | 4.178 | 4.178 | 4.180 | — | Coincide |
| Preventivo · costo | CLP | Cerradas, creadas y terminadas en 2025 | 279.371.193 | 279.371.193 | 279.451.193 | — | Coincide |
| Preventivo · fracción del costo | proporción | Cerradas, creadas y terminadas en 2025 | 0,342446 | 0,342446 | 0,342007 | — | Coincide |
| Predictivo · OT | OT | Cerradas, creadas y terminadas en 2025 | 147 | 147 | 147 | — | Coincide |
| Predictivo · HH | HH | Cerradas, creadas y terminadas en 2025 | 557,7 | 557,7 | 557,7 | — | Coincide |
| Predictivo · costo | CLP | Cerradas, creadas y terminadas en 2025 | 24.489.382 | 24.489.382 | 24.489.382 | — | Coincide |
| Predictivo · fracción del costo | proporción | Cerradas, creadas y terminadas en 2025 | 0,030018 | 0,030018 | 0,029971 | — | Coincide |
| OT de la mezcla | OT | Base + lote 07 | 944 | — | 946 | 946 | Coincide |

## Malos actores · planta

Período: Cohorte correctiva cerrada 2025 · Fuente: src/core/badActors.ts · 00_Descarga_CMMS.csv

| Cifra | Unidad | Población | Base · plataforma | Base · Excel | Base + lote · plataforma | Base + lote · Excel | Resultado |
|---|---|---|---:|---:|---:|---:|---|
| N avisos | avisos | Cohorte 2025, planta | 327 | 327 | 328 | — | Coincide |
| Q modos | modos | Cohorte 2025, planta | 42 | 42 | 42 | — | Coincide |
| D horas | h | Cohorte 2025, planta | 2.580,5 | 2.580,5 | 2.586,5 | — | Coincide |
| Corte N/Q | avisos/modo | Cohorte 2025, planta | 7,785714 | 7,785714 | 7,809524 | 7,809524 | Coincide |
| Corte D/N | h/aviso | Cohorte 2025, planta | 7,891437 | 7,891437 | 7,885671 | 7,885671 | Coincide |
| Líder Pareto frecuencia | modo | Cohorte 2025, planta | Temperatura rodamiento alta | Temperatura rodamiento alta | Temperatura rodamiento alta | — | Coincide |
| Líder Pareto detención | modo | Cohorte 2025, planta | Vibración alta | Vibración alta | Vibración alta | — | Coincide |
| Líder Pareto costo | modo | Cohorte 2025, planta | Temperatura rodamiento alta | Temperatura rodamiento alta | Temperatura rodamiento alta | — | Coincide |
| Orden del Pareto por frecuencia | modos | Cohorte 2025, planta | 42 elementos | 42 elementos | 42 elementos | 42 elementos | Difiere / Coincide ¹ |
| Orden del Pareto por detencion | modos | Cohorte 2025, planta | 42 elementos | 42 elementos | 42 elementos | 42 elementos | Coincide |
| Orden del Pareto por costo | modos | Cohorte 2025, planta | 42 elementos | 42 elementos | 42 elementos | 42 elementos | Coincide |

## Tendencia mensual (mes de creación)

Período: Mes de creación 2025 · Fuente: src/core/engine.ts (tendencia) · 00_Descarga_CMMS.csv

| Cifra | Unidad | Población | Base · plataforma | Base · Excel | Base + lote · plataforma | Base + lote · Excel | Resultado |
|---|---|---|---:|---:|---:|---:|---|
| 2025-01 · avisos | avisos | Cohorte por mes de creación | 34 | 34 | 34 | 34 | Coincide |
| 2025-01 · detención | h | Cohorte por mes de creación | 234,6 | 234,6 | 234,6 | 234,6 | Coincide |
| 2025-01 · costo | CLP | Cohorte por mes de creación | 52.363.943 | 52.363.943 | 52.363.943 | 52.363.943 | Coincide |
| 2025-02 · avisos | avisos | Cohorte por mes de creación | 19 | 19 | 19 | 19 | Coincide |
| 2025-02 · detención | h | Cohorte por mes de creación | 142,6 | 142,6 | 142,6 | 142,6 | Coincide |
| 2025-02 · costo | CLP | Cohorte por mes de creación | 24.760.566 | 24.760.566 | 24.760.566 | 24.760.566 | Coincide |
| 2025-03 · avisos | avisos | Cohorte por mes de creación | 30 | 30 | 30 | 30 | Coincide |
| 2025-03 · detención | h | Cohorte por mes de creación | 201,1 | 201,1 | 201,1 | 201,1 | Coincide |
| 2025-03 · costo | CLP | Cohorte por mes de creación | 43.995.898 | 43.995.898 | 43.995.898 | 43.995.898 | Coincide |
| 2025-04 · avisos | avisos | Cohorte por mes de creación | 37 | 37 | 37 | 37 | Coincide |
| 2025-04 · detención | h | Cohorte por mes de creación | 242,1 | 242,1 | 242,1 | 242,1 | Coincide |
| 2025-04 · costo | CLP | Cohorte por mes de creación | 61.724.775 | 61.724.775 | 61.724.775 | 61.724.775 | Coincide |
| 2025-05 · avisos | avisos | Cohorte por mes de creación | 31 | 31 | 31 | 31 | Coincide |
| 2025-05 · detención | h | Cohorte por mes de creación | 238,9 | 238,9 | 238,9 | 238,9 | Coincide |
| 2025-05 · costo | CLP | Cohorte por mes de creación | 48.654.643 | 48.654.643 | 48.654.643 | 48.654.643 | Coincide |
| 2025-06 · avisos | avisos | Cohorte por mes de creación | 21 | 21 | 21 | 21 | Coincide |
| 2025-06 · detención | h | Cohorte por mes de creación | 259,5 | 259,5 | 259,5 | 259,5 | Coincide |
| 2025-06 · costo | CLP | Cohorte por mes de creación | 23.904.438 | 23.904.438 | 23.904.438 | 23.904.438 | Coincide |
| 2025-07 · avisos | avisos | Cohorte por mes de creación | 25 | 25 | 25 | 25 | Coincide |
| 2025-07 · detención | h | Cohorte por mes de creación | 223,1 | 223,1 | 223,1 | 223,1 | Coincide |
| 2025-07 · costo | CLP | Cohorte por mes de creación | 42.177.771 | 42.177.771 | 42.177.771 | 42.177.771 | Coincide |
| 2025-08 · avisos | avisos | Cohorte por mes de creación | 22 | 22 | 22 | 22 | Coincide |
| 2025-08 · detención | h | Cohorte por mes de creación | 155,7 | 155,7 | 155,7 | 155,7 | Coincide |
| 2025-08 · costo | CLP | Cohorte por mes de creación | 28.312.924 | 28.312.924 | 28.312.924 | 28.312.924 | Coincide |
| 2025-09 · avisos | avisos | Cohorte por mes de creación | 24 | 24 | 24 | 24 | Coincide |
| 2025-09 · detención | h | Cohorte por mes de creación | 173,2 | 173,2 | 173,2 | 173,2 | Coincide |
| 2025-09 · costo | CLP | Cohorte por mes de creación | 42.346.858 | 42.346.858 | 42.346.858 | 42.346.858 | Coincide |
| 2025-10 · avisos | avisos | Cohorte por mes de creación | 29 | 29 | 29 | 29 | Coincide |
| 2025-10 · detención | h | Cohorte por mes de creación | 238,5 | 238,5 | 238,5 | 238,5 | Coincide |
| 2025-10 · costo | CLP | Cohorte por mes de creación | 47.009.556 | 47.009.556 | 47.009.556 | 47.009.556 | Coincide |
| 2025-11 · avisos | avisos | Cohorte por mes de creación | 25 | 25 | 25 | 25 | Coincide |
| 2025-11 · detención | h | Cohorte por mes de creación | 223 | 223 | 223 | 223 | Coincide |
| 2025-11 · costo | CLP | Cohorte por mes de creación | 54.262.316 | 54.262.316 | 54.262.316 | 54.262.316 | Coincide |
| 2025-12 · avisos | avisos | Cohorte por mes de creación | 30 | 30 | 31 | 31 | Coincide |
| 2025-12 · detención | h | Cohorte por mes de creación | 248,2 | 248,2 | 254,2 | 254,2 | Coincide |
| 2025-12 · costo | CLP | Cohorte por mes de creación | 42.436.796 | 42.436.796 | 43.636.796 | 43.636.796 | Coincide |

## Modos destacados · planta

Período: Cohorte correctiva cerrada 2025 · Fuente: src/core/badActors.ts · 00_Descarga_CMMS.csv

| Cifra | Unidad | Población | Base · plataforma | Base · Excel | Base + lote · plataforma | Base + lote · Excel | Resultado |
|---|---|---|---:|---:|---:|---:|---|
| Temperatura rodamiento alta · avisos | avisos | Cohorte 2025, planta | 34 | 34 | 34 | 34 | Coincide |
| Temperatura rodamiento alta · detención | h | Cohorte 2025, planta | 226 | 226 | 226 | 226 | Coincide |
| Temperatura rodamiento alta · costo | CLP | Cohorte 2025, planta | 55.452.668 | 55.452.668 | 55.452.668 | 55.452.668 | Coincide |
| Temperatura rodamiento alta · cuadrante Jack Knife | cuadrante | Cohorte 2025, planta | Crónico | Crónico | Crónico | Crónico | Coincide |
| Vibración alta · avisos | avisos | Cohorte 2025, planta | 32 | 32 | 32 | 32 | Coincide |
| Vibración alta · detención | h | Cohorte 2025, planta | 249,9 | 249,9 | 249,9 | 249,9 | Coincide |
| Vibración alta · costo | CLP | Cohorte 2025, planta | 50.868.798 | 50.868.798 | 50.868.798 | 50.868.798 | Coincide |
| Vibración alta · cuadrante Jack Knife | cuadrante | Cohorte 2025, planta | Crónico | Crónico | Crónico | Crónico | Coincide |
| Fuga sello mecánico · avisos | avisos | Cohorte 2025, planta | 33 | 33 | 33 | 33 | Coincide |
| Fuga sello mecánico · detención | h | Cohorte 2025, planta | 220,7 | 220,7 | 220,7 | 220,7 | Coincide |
| Fuga sello mecánico · costo | CLP | Cohorte 2025, planta | 38.827.077 | 38.827.077 | 38.827.077 | 38.827.077 | Coincide |
| Fuga sello mecánico · cuadrante Jack Knife | cuadrante | Cohorte 2025, planta | Crónico | Crónico | Crónico | Crónico | Coincide |
| Alta temperatura descarga · avisos | avisos | Cohorte 2025, planta | 11 | 11 | 11 | 11 | Coincide |
| Alta temperatura descarga · detención | h | Cohorte 2025, planta | 230,1 | 230,1 | 230,1 | 230,1 | Coincide |
| Alta temperatura descarga · costo | CLP | Cohorte 2025, planta | 28.376.861 | 28.376.861 | 28.376.861 | 28.376.861 | Coincide |
| Alta temperatura descarga · cuadrante Jack Knife | cuadrante | Cohorte 2025, planta | Agudo y crónico | Agudo y crónico | Agudo y crónico | Agudo y crónico | Coincide |
| Cavitación · avisos | avisos | Cohorte 2025, planta | 22 | 22 | 23 | 23 | Coincide |
| Cavitación · detención | h | Cohorte 2025, planta | 194,6 | 194,6 | 200,6 | 200,6 | Coincide |
| Cavitación · costo | CLP | Cohorte 2025, planta | 31.221.183 | 31.221.183 | 32.421.183 | 32.421.183 | Coincide |
| Cavitación · cuadrante Jack Knife | cuadrante | Cohorte 2025, planta | Agudo y crónico | Agudo y crónico | Agudo y crónico | Agudo y crónico | Coincide |
| Bajo caudal · avisos | avisos | Cohorte 2025, planta | 22 | 22 | 22 | 22 | Coincide |
| Bajo caudal · detención | h | Cohorte 2025, planta | 149,6 | 149,6 | 149,6 | 149,6 | Coincide |
| Bajo caudal · costo | CLP | Cohorte 2025, planta | 36.248.362 | 36.248.362 | 36.248.362 | 36.248.362 | Coincide |
| Bajo caudal · cuadrante Jack Knife | cuadrante | Cohorte 2025, planta | Crónico | Crónico | Crónico | Crónico | Coincide |
| Falla sello · avisos | avisos | Cohorte 2025, planta | 4 | 4 | 4 | 4 | Coincide |
| Falla sello · detención | h | Cohorte 2025, planta | 82,4 | 82,4 | 82,4 | 82,4 | Coincide |
| Falla sello · costo | CLP | Cohorte 2025, planta | 10.282.264 | 10.282.264 | 10.282.264 | 10.282.264 | Coincide |
| Falla sello · cuadrante Jack Knife | cuadrante | Cohorte 2025, planta | Agudo | Agudo | Agudo | Agudo | Coincide |

## Malos actores · bombas centrífugas

Período: Cohorte correctiva cerrada 2025 · Fuente: src/core/badActors.ts (familia Bomba centrífuga) · 00_Descarga_CMMS.csv

| Cifra | Unidad | Población | Base · plataforma | Base · Excel | Base + lote · plataforma | Base + lote · Excel | Resultado |
|---|---|---|---:|---:|---:|---:|---|
| Bombas · N avisos | avisos | Familia Bomba centrífuga | 134 | 134 | 135 | — | Coincide |
| Bombas · Q modos | modos | Familia Bomba centrífuga | 5 | 5 | 5 | — | Coincide |
| Bombas · D horas | h | Familia Bomba centrífuga | 947,4 | 947,4 | 953,4 | — | Coincide |
| Bombas · corte N/Q | avisos/modo | Familia Bomba centrífuga | 26,8 | 26,8 | 27 | — | Coincide |
| Bombas · corte D/N | h/aviso | Familia Bomba centrífuga | 7,070149 | 7,070149 | 7,062222 | — | Coincide |
| Orden del Pareto por frecuencia | modos | Familia Bomba centrífuga | Temperatura rodamiento alta, Fuga sello mecánico, Vibración alta, Cavitación, Bajo caudal | Temperatura rodamiento alta, Fuga sello mecánico, Vibración alta, Cavitación, Bajo caudal | Temperatura rodamiento alta, Fuga sello mecánico, Vibración alta, Cavitación, Bajo caudal | — | Coincide |
| Orden del Pareto por detencion | modos | Familia Bomba centrífuga | Temperatura rodamiento alta, Fuga sello mecánico, Cavitación, Vibración alta, Bajo caudal | Temperatura rodamiento alta, Fuga sello mecánico, Cavitación, Vibración alta, Bajo caudal | Temperatura rodamiento alta, Fuga sello mecánico, Cavitación, Vibración alta, Bajo caudal | — | Coincide |
| Orden del Pareto por costo | modos | Familia Bomba centrífuga | Temperatura rodamiento alta, Fuga sello mecánico, Bajo caudal, Vibración alta, Cavitación | Temperatura rodamiento alta, Fuga sello mecánico, Bajo caudal, Vibración alta, Cavitación | Temperatura rodamiento alta, Fuga sello mecánico, Bajo caudal, Vibración alta, Cavitación | — | Coincide |

## Modos · bombas centrífugas

Período: Cohorte correctiva cerrada 2025 · Fuente: src/core/badActors.ts · 00_Descarga_CMMS.csv

| Cifra | Unidad | Población | Base · plataforma | Base · Excel | Base + lote · plataforma | Base + lote · Excel | Resultado |
|---|---|---|---:|---:|---:|---:|---|
| Bajo caudal · avisos | avisos | Familia Bomba centrífuga | 20 | 20 | 20 | — | Coincide |
| Bajo caudal · detención | h | Familia Bomba centrífuga | 143,2 | 143,2 | 143,2 | — | Coincide |
| Bajo caudal · costo | CLP | Familia Bomba centrífuga | 34.115.894 | 34.115.894 | 34.115.894 | — | Coincide |
| Bajo caudal · cuadrante Jack Knife | cuadrante | Familia Bomba centrífuga | Agudo | Agudo | Agudo | — | Coincide |
| Cavitación · avisos | avisos | Familia Bomba centrífuga | 22 | 22 | 23 | — | Coincide |
| Cavitación · detención | h | Familia Bomba centrífuga | 194,6 | 194,6 | 200,6 | — | Coincide |
| Cavitación · costo | CLP | Familia Bomba centrífuga | 31.221.183 | 31.221.183 | 32.421.183 | — | Coincide |
| Cavitación · cuadrante Jack Knife | cuadrante | Familia Bomba centrífuga | Agudo | Agudo | Agudo | — | Coincide |
| Fuga sello mecánico · avisos | avisos | Familia Bomba centrífuga | 33 | 33 | 33 | — | Coincide |
| Fuga sello mecánico · detención | h | Familia Bomba centrífuga | 220,7 | 220,7 | 220,7 | — | Coincide |
| Fuga sello mecánico · costo | CLP | Familia Bomba centrífuga | 38.827.077 | 38.827.077 | 38.827.077 | — | Coincide |
| Fuga sello mecánico · cuadrante Jack Knife | cuadrante | Familia Bomba centrífuga | Crónico | Crónico | Crónico | — | Coincide |
| Temperatura rodamiento alta · avisos | avisos | Familia Bomba centrífuga | 34 | 34 | 34 | — | Coincide |
| Temperatura rodamiento alta · detención | h | Familia Bomba centrífuga | 226 | 226 | 226 | — | Coincide |
| Temperatura rodamiento alta · costo | CLP | Familia Bomba centrífuga | 55.452.668 | 55.452.668 | 55.452.668 | — | Coincide |
| Temperatura rodamiento alta · cuadrante Jack Knife | cuadrante | Familia Bomba centrífuga | Crónico | Crónico | Crónico | — | Coincide |
| Vibración alta · avisos | avisos | Familia Bomba centrífuga | 25 | 25 | 25 | — | Coincide |
| Vibración alta · detención | h | Familia Bomba centrífuga | 162,9 | 162,9 | 162,9 | — | Coincide |
| Vibración alta · costo | CLP | Familia Bomba centrífuga | 32.537.554 | 32.537.554 | 32.537.554 | — | Coincide |
| Vibración alta · cuadrante Jack Knife | cuadrante | Familia Bomba centrífuga | Bajo ambos cortes | Bajo ambos cortes | Bajo ambos cortes | — | Coincide |

## Indicadores de los seis pilotos

Período: Ocurrencias y exposición 2025 · Fuente: src/core/pilots.ts · 02_Parte_operacion.csv + 03_Fallas_confirmadas.csv

| Cifra | Unidad | Población | Base · plataforma | Base · Excel | Base + lote · plataforma | Base + lote · Excel | Resultado |
|---|---|---|---:|---:|---:|---:|---|
| U-600-P-009 · horas requeridas | h | CSV 02 y 03, 2025 | 5.840 | 5.840 | 5.840 | — | Coincide |
| U-600-P-009 · horas de marcha | h | CSV 02 y 03, 2025 | 5.505,5 | 5.505,5 | 5.505,5 | — | Coincide |
| U-600-P-009 · horas indisponibles | h | CSV 02 y 03, 2025 | 180,5 | 180,5 | 180,5 | — | Coincide |
| U-600-P-009 · eventos confirmados | eventos | CSV 02 y 03, 2025 | 13 | 13 | 13 | — | Coincide |
| U-600-P-009 · tasa de fallas | fallas/1.000 h | CSV 02 y 03, 2025 | 2,361275 | 2,361275 | 2,361275 | 2,361275 | Coincide |
| U-600-P-009 · MTBF | h | CSV 02 y 03, 2025 | 423,5 | 423,5 | 423,5 | — | Coincide |
| U-600-P-009 · disponibilidad | fracción | CSV 02 y 03, 2025 | 0,969092 | 0,969092 | 0,969092 | 0,969092 | Coincide |
| U-100-P-029 · horas requeridas | h | CSV 02 y 03, 2025 | 7.300 | 7.300 | 7.300 | — | Coincide |
| U-100-P-029 · horas de marcha | h | CSV 02 y 03, 2025 | 6.983,8 | 6.983,8 | 6.983,8 | — | Coincide |
| U-100-P-029 · horas indisponibles | h | CSV 02 y 03, 2025 | 162,2 | 162,2 | 162,2 | — | Coincide |
| U-100-P-029 · eventos confirmados | eventos | CSV 02 y 03, 2025 | 10 | 10 | 10 | — | Coincide |
| U-100-P-029 · tasa de fallas | fallas/1.000 h | CSV 02 y 03, 2025 | 1,431885 | 1,431885 | 1,431885 | — | Coincide |
| U-100-P-029 · MTBF | h | CSV 02 y 03, 2025 | 698,38 | 698,38 | 698,38 | — | Coincide |
| U-100-P-029 · disponibilidad | fracción | CSV 02 y 03, 2025 | 0,977781 | 0,977781 | 0,977781 | — | Coincide |
| U-300-P-036 · horas requeridas | h | CSV 02 y 03, 2025 | 5.840 | 5.840 | 5.840 | — | Coincide |
| U-300-P-036 · horas de marcha | h | CSV 02 y 03, 2025 | 5.584,6 | 5.584,6 | 5.584,6 | — | Coincide |
| U-300-P-036 · horas indisponibles | h | CSV 02 y 03, 2025 | 101,4 | 101,4 | 101,4 | — | Coincide |
| U-300-P-036 · eventos confirmados | eventos | CSV 02 y 03, 2025 | 9 | 9 | 9 | — | Coincide |
| U-300-P-036 · tasa de fallas | fallas/1.000 h | CSV 02 y 03, 2025 | 1,611575 | 1,611575 | 1,611575 | — | Coincide |
| U-300-P-036 · MTBF | h | CSV 02 y 03, 2025 | 620,511111 | 620,511111 | 620,511111 | — | Coincide |
| U-300-P-036 · disponibilidad | fracción | CSV 02 y 03, 2025 | 0,982637 | 0,982637 | 0,982637 | — | Coincide |
| U-500-P-028 · horas requeridas | h | CSV 02 y 03, 2025 | 4.380 | 4.380 | 4.380 | — | Coincide |
| U-500-P-028 · horas de marcha | h | CSV 02 y 03, 2025 | 4.131,7 | 4.131,7 | 4.131,7 | — | Coincide |
| U-500-P-028 · horas indisponibles | h | CSV 02 y 03, 2025 | 94,3 | 94,3 | 94,3 | — | Coincide |
| U-500-P-028 · eventos confirmados | eventos | CSV 02 y 03, 2025 | 9 | 9 | 9 | — | Coincide |
| U-500-P-028 · tasa de fallas | fallas/1.000 h | CSV 02 y 03, 2025 | 2,17828 | 2,17828 | 2,17828 | — | Coincide |
| U-500-P-028 · MTBF | h | CSV 02 y 03, 2025 | 459,077778 | 459,077778 | 459,077778 | — | Coincide |
| U-500-P-028 · disponibilidad | fracción | CSV 02 y 03, 2025 | 0,97847 | 0,97847 | 0,97847 | — | Coincide |
| U-300-K-010 · horas requeridas | h | CSV 02 y 03, 2025 | 7.300 | 7.300 | 7.300 | — | Coincide |
| U-300-K-010 · horas de marcha | h | CSV 02 y 03, 2025 | 6.976,1 | 6.976,1 | 6.976,1 | — | Coincide |
| U-300-K-010 · horas indisponibles | h | CSV 02 y 03, 2025 | 169,9 | 169,9 | 169,9 | — | Coincide |
| U-300-K-010 · eventos confirmados | eventos | CSV 02 y 03, 2025 | 5 | 5 | 5 | — | Coincide |
| U-300-K-010 · tasa de fallas | fallas/1.000 h | CSV 02 y 03, 2025 | 0,716733 | 0,716733 | 0,716733 | — | Coincide |
| U-300-K-010 · MTBF | h | CSV 02 y 03, 2025 | 1.395,22 | 1.395,22 | 1.395,22 | — | Coincide |
| U-300-K-010 · disponibilidad | fracción | CSV 02 y 03, 2025 | 0,976726 | 0,976726 | 0,976726 | — | Coincide |
| U-100-K-008 · horas requeridas | h | CSV 02 y 03, 2025 | 6.570 | 6.570 | 6.570 | — | Coincide |
| U-100-K-008 · horas de marcha | h | CSV 02 y 03, 2025 | 6.253,8 | 6.253,8 | 6.253,8 | — | Coincide |
| U-100-K-008 · horas indisponibles | h | CSV 02 y 03, 2025 | 162,2 | 162,2 | 162,2 | — | Coincide |
| U-100-K-008 · eventos confirmados | eventos | CSV 02 y 03, 2025 | 4 | 4 | 4 | — | Coincide |
| U-100-K-008 · tasa de fallas | fallas/1.000 h | CSV 02 y 03, 2025 | 0,639611 | 0,639611 | 0,639611 | — | Coincide |
| U-100-K-008 · MTBF | h | CSV 02 y 03, 2025 | 1.563,45 | 1.563,45 | 1.563,45 | — | Coincide |
| U-100-K-008 · disponibilidad | fracción | CSV 02 y 03, 2025 | 0,975312 | 0,975312 | 0,975312 | — | Coincide |

## Matriz de criticidad

Período: Fallas confirmadas 2025 · Fuente: src/core/criticality.ts · 01_Maestro_activos.csv + 03_Fallas_confirmadas.csv

| Cifra | Unidad | Población | Base · plataforma | Base · Excel | Base + lote · plataforma | Base + lote · Excel | Resultado |
|---|---|---|---:|---:|---:|---:|---|
| U-600-P-009 · Cavitación · A/B/C | clase | CSV 01 y 03 | B | B | B | — | Coincide |
| U-600-P-009 · Cavitación · eventos confirmados 2025 | eventos | CSV 01 y 03 | 6 | 6 | 6 | — | Coincide |
| U-600-P-009 · Cavitación · nivel de frecuencia | nivel | CSV 01 y 03 | 5 | 5 | 5 | — | Coincide |
| U-600-P-009 · Cavitación · seguridad | nivel | CSV 01 y 03 | 2 | 2 | 2 | — | Coincide |
| U-600-P-009 · Cavitación · ambiente | nivel | CSV 01 y 03 | 2 | 2 | 2 | — | Coincide |
| U-600-P-009 · Cavitación · producción | nivel | CSV 01 y 03 | 4 | 4 | 4 | — | Coincide |
| U-600-P-009 · Cavitación · riesgo | puntos | CSV 01 y 03 | 20 | 20 | 20 | — | Coincide |
| U-600-P-009 · Cavitación · clase | clase | CSV 01 y 03 | Crítico | Crítico | Crítico | — | Coincide |
| U-600-P-009 · Cavitación · escalamiento | texto | CSV 01 y 03 | Sin escalamiento automático | Sin escalamiento automático | Sin escalamiento automático | — | Coincide |
| U-100-K-008 · Falla sello · A/B/C | clase | CSV 01 y 03 | A | A | A | — | Coincide |
| U-100-K-008 · Falla sello · eventos confirmados 2025 | eventos | CSV 01 y 03 | 2 | 2 | 2 | — | Coincide |
| U-100-K-008 · Falla sello · nivel de frecuencia | nivel | CSV 01 y 03 | 3 | 3 | 3 | — | Coincide |
| U-100-K-008 · Falla sello · seguridad | nivel | CSV 01 y 03 | 5 | 5 | 5 | — | Coincide |
| U-100-K-008 · Falla sello · ambiente | nivel | CSV 01 y 03 | 4 | 4 | 4 | — | Coincide |
| U-100-K-008 · Falla sello · producción | nivel | CSV 01 y 03 | 4 | 4 | 4 | — | Coincide |
| U-100-K-008 · Falla sello · riesgo | puntos | CSV 01 y 03 | 15 | 15 | 15 | — | Coincide |
| U-100-K-008 · Falla sello · clase | clase | CSV 01 y 03 | Alto | Alto | Alto | — | Coincide |
| U-100-K-008 · Falla sello · escalamiento | texto | CSV 01 y 03 | Escalar a revisión técnica | Escalar a revisión técnica | Escalar a revisión técnica | — | Coincide |

## Rutas RCM II

Período: — · Fuente: src/core/rcm.ts (Diagrama_RCM_II.pdf) · Decision_RCM del Excel del grupo

| Cifra | Unidad | Población | Base · plataforma | Base · Excel | Base + lote · plataforma | Base + lote · Excel | Resultado |
|---|---|---|---:|---:|---:|---:|---|
| K08-01 · consecuencia RCM (rama del diagrama) | texto | Respuestas H/S/E/O de Decision_RCM recorridas en Diagrama_RCM_II.pdf | S/E | S/E | S/E | — | Coincide |
| K08-01 · ruta RCM | texto | Respuestas Sí/No de Decision_RCM recorridas en Diagrama_RCM_II.pdf | S1 No → S2 No → S3 No → S4 No | S1 No → S2 No → S3 No → S4 No | S1 No → S2 No → S3 No → S4 No | — | Coincide |
| K08-01 · política (salida del diagrama) | texto | Respuestas Sí/No de Decision_RCM recorridas en Diagrama_RCM_II.pdf | Rediseño obligatorio | Rediseño obligatorio | Rediseño obligatorio | — | Coincide |
| K08-02 · consecuencia RCM (rama del diagrama) | texto | Respuestas H/S/E/O de Decision_RCM recorridas en Diagrama_RCM_II.pdf | H | H | H | — | Coincide |
| K08-02 · ruta RCM | texto | Respuestas Sí/No de Decision_RCM recorridas en Diagrama_RCM_II.pdf | H1 No → H2 No → H3 No → H4 Sí provisional. Si H4 No: H5 Sí → rediseño obligatorio. | H1 No → H2 No → H3 No → H4 Sí provisional. Si H4 No: H5 Sí → rediseño obligatorio. | H1 No → H2 No → H3 No → H4 Sí provisional. Si H4 No: H5 Sí → rediseño obligatorio. | — | Coincide |
| K08-02 · política (salida del diagrama) | texto | Respuestas Sí/No de Decision_RCM recorridas en Diagrama_RCM_II.pdf | Búsqueda de fallas provisional | Búsqueda de fallas provisional | Búsqueda de fallas provisional | — | Coincide |

## Backlog por especialidad

Período: Semana 05–09/01/2026 · Fuente: src/core/planning.ts · 04_Cartera_OT.csv + 05_Capacidad_semanal.csv

| Cifra | Unidad | Población | Base · plataforma | Base · Excel | Base + lote · plataforma | Base + lote · Excel | Resultado |
|---|---|---|---:|---:|---:|---:|---|
| Mecánica · HH pendientes | HH | Semana 05–09/01/2026 | 44 | 44 | 44 | — | Coincide |
| Mecánica · HH listas | HH | Semana 05–09/01/2026 | 26 | 26 | 26 | — | Coincide |
| Mecánica · capacidad semanal | HH | Semana 05–09/01/2026 | 60 | 60 | 60 | — | Coincide |
| Mecánica · backlog total | semanas | Semana 05–09/01/2026 | 0,733333 | 0,733333 | 0,733333 | — | Coincide |
| Mecánica · backlog listo | semanas | Semana 05–09/01/2026 | 0,433333 | 0,433333 | 0,433333 | — | Coincide |
| Eléctrica · HH pendientes | HH | Semana 05–09/01/2026 | 7 | 7 | 7 | — | Coincide |
| Eléctrica · HH listas | HH | Semana 05–09/01/2026 | 7 | 7 | 7 | — | Coincide |
| Eléctrica · capacidad semanal | HH | Semana 05–09/01/2026 | 30 | 30 | 30 | — | Coincide |
| Eléctrica · backlog total | semanas | Semana 05–09/01/2026 | 0,233333 | 0,233333 | 0,233333 | — | Coincide |
| Eléctrica · backlog listo | semanas | Semana 05–09/01/2026 | 0,233333 | 0,233333 | 0,233333 | — | Coincide |
| Instrumentación · HH pendientes | HH | Semana 05–09/01/2026 | 11 | 11 | 11 | — | Coincide |
| Instrumentación · HH listas | HH | Semana 05–09/01/2026 | 7 | 7 | 7 | — | Coincide |
| Instrumentación · capacidad semanal | HH | Semana 05–09/01/2026 | 30 | 30 | 30 | — | Coincide |
| Instrumentación · backlog total | semanas | Semana 05–09/01/2026 | 0,366667 | 0,366667 | 0,366667 | — | Coincide |
| Instrumentación · backlog listo | semanas | Semana 05–09/01/2026 | 0,233333 | 0,233333 | 0,233333 | — | Coincide |

## Programa 05–09/01/2026

Período: Semana 05–09/01/2026 · Fuente: src/core/planning.ts · 04_Cartera_OT.csv + 05_Capacidad_semanal.csv

| Cifra | Unidad | Población | Base · plataforma | Base · Excel | Base + lote · plataforma | Base + lote · Excel | Resultado |
|---|---|---|---:|---:|---:|---:|---|
| TF-01 · estado | estado | Programa propuesto | Programada | Programada | Programada | — | Coincide |
| TF-01 · fecha | fecha | Programa propuesto | 2026-01-05 | 2026-01-05 | 2026-01-05 | — | Coincide |
| TF-01 · inicio | hora | Programa propuesto | 08:00 | 08:00 | 08:00 | — | Coincide |
| TF-01 · fin | hora | Programa propuesto | 12:00 | 12:00 | 12:00 | — | Coincide |
| TF-01 · hh | HH | Programa propuesto | 8 | 8 | 8 | — | Coincide |
| TF-02 · estado | estado | Programa propuesto | Diferida | Diferida | Diferida | — | Coincide |
| TF-03 · estado | estado | Programa propuesto | Retenida | Retenida | Retenida | — | Coincide |
| TF-04 · estado | estado | Programa propuesto | Diferida | Diferida | Diferida | — | Coincide |
| TF-05 · estado | estado | Programa propuesto | Programada | Programada | Programada | — | Coincide |
| TF-05 · fecha | fecha | Programa propuesto | 2026-01-06 | 2026-01-06 | 2026-01-06 | — | Coincide |
| TF-05 · inicio | hora | Programa propuesto | 08:00 | 08:00 | 08:00 | — | Coincide |
| TF-05 · fin | hora | Programa propuesto | 12:00 | 12:00 | 12:00 | — | Coincide |
| TF-05 · hh | HH | Programa propuesto | 4 | 4 | 4 | — | Coincide |
| TF-06 · estado | estado | Programa propuesto | Retenida | Retenida | Retenida | — | Coincide |
| TF-07 · estado | estado | Programa propuesto | Programada | Programada | Programada | — | Coincide |
| TF-07 · fecha | fecha | Programa propuesto | 2026-01-07 | 2026-01-07 | 2026-01-07 | — | Coincide |
| TF-07 · inicio | hora | Programa propuesto | 08:00 | 08:00 | 08:00 | — | Coincide |
| TF-07 · fin | hora | Programa propuesto | 11:00 | 11:00 | 11:00 | — | Coincide |
| TF-07 · hh | HH | Programa propuesto | 3 | 3 | 3 | — | Coincide |
| TF-08 · estado | estado | Programa propuesto | Diferida | Diferida | Diferida | — | Coincide |
| TF-09 · estado | estado | Programa propuesto | Retenida | Retenida | Retenida | — | Coincide |
| TF-10 · estado | estado | Programa propuesto | Programada | Programada | Programada | — | Coincide |
| TF-10 · fecha | fecha | Programa propuesto | 2026-01-09 | 2026-01-09 | 2026-01-09 | — | Coincide |
| TF-10 · inicio | hora | Programa propuesto | 08:00 | 08:00 | 08:00 | — | Coincide |
| TF-10 · fin | hora | Programa propuesto | 13:00 | 13:00 | 13:00 | — | Coincide |
| TF-10 · hh | HH | Programa propuesto | 10 | 10 | 10 | — | Coincide |
| TF-01 · comprobación | resultado | Programa propuesto | Cumple | Cumple | Cumple | — | Coincide |
| TF-05 · comprobación | resultado | Programa propuesto | Cumple | Cumple | Cumple | — | Coincide |
| TF-07 · comprobación | resultado | Programa propuesto | Cumple | Cumple | Cumple | — | Coincide |
| TF-10 · comprobación | resultado | Programa propuesto | Cumple | Cumple | Cumple | — | Coincide |

## Evaluación económica

Período: Cohorte 2025 del equipo y modo · CLP/año · Fuente: src/core/economics.ts · 00_Descarga_CMMS.csv + 06_Tratamientos.csv

| Cifra | Unidad | Población | Base · plataforma | Base · Excel | Base + lote · plataforma | Base + lote · Excel | Resultado |
|---|---|---|---:|---:|---:|---:|---|
| U-100-K-008 · Falla sello · H0 detención histórica | h/año | Cohorte del mismo equipo y modo; supuestos CSV 06 | 9,7 | 9,7 | 9,7 | — | Coincide |
| U-100-K-008 · Falla sello · C0 costo directo histórico | CLP/año | Cohorte del mismo equipo y modo; supuestos CSV 06 | 1.229.981 | 1.229.981 | 1.229.981 | — | Coincide |
| U-100-K-008 · Falla sello · rf | fracción | Cohorte del mismo equipo y modo; supuestos CSV 06 | 0,4 | 0,4 | 0,4 | — | Coincide |
| U-100-K-008 · Falla sello · rd | fracción | Cohorte del mismo equipo y modo; supuestos CSV 06 | 0,1 | 0,1 | 0,1 | — | Coincide |
| U-100-K-008 · Falla sello · s | fracción | Cohorte del mismo equipo y modo; supuestos CSV 06 | 0,85 | 0,85 | 0,85 | — | Coincide |
| U-100-K-008 · Falla sello · m margen perdido | CLP/h | Cohorte del mismo equipo y modo; supuestos CSV 06 | 470.000 | 470.000 | 470.000 | — | Coincide |
| U-100-K-008 · Falla sello · Costo anual del tratamiento | CLP/año | Cohorte del mismo equipo y modo; supuestos CSV 06 | 5.100.000 | 5.100.000 | 5.100.000 | — | Coincide |
| U-100-K-008 · Falla sello · H1 detención esperada | h/año | Cohorte del mismo equipo y modo; supuestos CSV 06 | 5,238 | 5,238 | 5,238 | — | Coincide |
| U-100-K-008 · Falla sello · L0 pérdida base | CLP/año | Cohorte del mismo equipo y modo; supuestos CSV 06 | 5.105.131 | 5.105.131 | 5.105.131 | — | Coincide |
| U-100-K-008 · Falla sello · L1 pérdida con intervención | CLP/año | Cohorte del mismo equipo y modo; supuestos CSV 06 | 2.830.569,6 | 2.830.569,6 | 2.830.569,6 | — | Coincide |
| U-100-K-008 · Falla sello · Beneficio neto anual | CLP/año | Cohorte del mismo equipo y modo; supuestos CSV 06 | -2.825.438,6 | -2.825.438,6 | -2.825.438,6 | — | Coincide |
| Borde: sin mejoras y sin costo · H1 | h/año | rf = rd = 0, Ctrat = 0 | 9,7 | 9,7 | 9,7 | — | Coincide |
| Borde: sin mejoras y sin costo · beneficio | CLP/año | rf = rd = 0, Ctrat = 0 | 0 | 0 | 0 | — | Coincide |
| Borde: sin mejoras con costo · H1 | h/año | rf = rd = 0 | 9,7 | 9,7 | 9,7 | — | Coincide |
| Borde: sin mejoras con costo · beneficio | CLP/año | rf = rd = 0 | -5.100.000 | -5.100.000 | -5.100.000 | — | Coincide |

## Seguimiento

Período: Cohorte 2025 del equipo y modo · Fuente: src/core/economics.ts · 00_Descarga_CMMS.csv + 06_Tratamientos.csv

| Cifra | Unidad | Población | Base · plataforma | Base · Excel | Base + lote · plataforma | Base + lote · Excel | Resultado |
|---|---|---|---:|---:|---:|---:|---|
| Línea base del indicador de efecto | h/año | Mismo equipo y modo, cohorte 2025 | 9,7 | 9,7 | 9,7 | — | Coincide |
| Meta del indicador de efecto | h/año | H1 con los supuestos del CSV 06 | 5,238 | 5,238 | 5,238 | — | Coincide |

## Lote 07 por fila

Período: 2025 · Fuente: src/core/engine.ts (lote 07) · 00_Descarga_CMMS.csv + 07_Lote_prueba.csv

| Cifra | Unidad | Población | Base · plataforma | Base · Excel | Base + lote · plataforma | Base + lote · Excel | Resultado |
|---|---|---|---:|---:|---:|---:|---|
| Registro 1 del lote (4509001) · duplicado exacto | indicador 0/1 | CSV 07 sobre la base | — | — | 0 | 0 | Coincide |
| Registro 1 del lote (4509001) · aceptada en la base | indicador 0/1 | CSV 07 sobre la base | — | — | 1 | 1 | Coincide |
| Registro 1 del lote (4509001) · en la cohorte cerrada | indicador 0/1 | CSV 07 sobre la base | — | — | 1 | 1 | Coincide |
| Registro 1 del lote (4509001) · en la mezcla de OT cerradas | indicador 0/1 | CSV 07 sobre la base | — | — | 1 | 1 | Coincide |
| Registro 1 del lote (4509001) · pendiente al corte | indicador 0/1 | CSV 07 sobre la base | — | — | 0 | 0 | Coincide |
| Registro 2 del lote (4509002) · duplicado exacto | indicador 0/1 | CSV 07 sobre la base | — | — | 0 | 0 | Coincide |
| Registro 2 del lote (4509002) · aceptada en la base | indicador 0/1 | CSV 07 sobre la base | — | — | 1 | 1 | Coincide |
| Registro 2 del lote (4509002) · en la cohorte cerrada | indicador 0/1 | CSV 07 sobre la base | — | — | 0 | 0 | Coincide |
| Registro 2 del lote (4509002) · en la mezcla de OT cerradas | indicador 0/1 | CSV 07 sobre la base | — | — | 1 | 1 | Coincide |
| Registro 2 del lote (4509002) · pendiente al corte | indicador 0/1 | CSV 07 sobre la base | — | — | 0 | 0 | Coincide |
| Registro 3 del lote (4509003) · duplicado exacto | indicador 0/1 | CSV 07 sobre la base | — | — | 0 | 0 | Coincide |
| Registro 3 del lote (4509003) · aceptada en la base | indicador 0/1 | CSV 07 sobre la base | — | — | 1 | 1 | Coincide |
| Registro 3 del lote (4509003) · en la cohorte cerrada | indicador 0/1 | CSV 07 sobre la base | — | — | 0 | 0 | Coincide |
| Registro 3 del lote (4509003) · en la mezcla de OT cerradas | indicador 0/1 | CSV 07 sobre la base | — | — | 0 | 0 | Coincide |
| Registro 3 del lote (4509003) · pendiente al corte | indicador 0/1 | CSV 07 sobre la base | — | — | 1 | 1 | Coincide |
| Registro 4 del lote (4509001) · duplicado exacto | indicador 0/1 | CSV 07 sobre la base | — | — | 1 | 1 | Coincide |
| Registro 4 del lote (4509001) · aceptada en la base | indicador 0/1 | CSV 07 sobre la base | — | — | 0 | 0 | Coincide |
| Registro 4 del lote (4509001) · en la cohorte cerrada | indicador 0/1 | CSV 07 sobre la base | — | — | 0 | 0 | Coincide |
| Registro 4 del lote (4509001) · en la mezcla de OT cerradas | indicador 0/1 | CSV 07 sobre la base | — | — | 0 | 0 | Coincide |
| Registro 4 del lote (4509001) · pendiente al corte | indicador 0/1 | CSV 07 sobre la base | — | — | 0 | 0 | Coincide |

¹ Diferencia explicada: ver «Resumen de concordancia».

## Matriz · escenarios sin control en el libro

El Excel aplica la matriz a dos escenarios (arriba). Estos valores son de la plataforma, sin referencia Excel.

| Equipo | Modo | A/B/C | Eventos 2025 | Frecuencia | Severidad máx. | Riesgo | Clase | Escalar |
|---|---|---|---:|---:|---:|---:|---|---|
| U-100-P-029 | Fuga sello mecánico | A | 2 | 3 | 4 | 12 | Alto | No |
| U-300-P-036 | Fuga sello mecánico | B | 3 | 4 | 4 | 16 | Crítico | No |
| U-500-P-028 | Temperatura rodamiento alta | B | 5 | 5 | 3 | 15 | Alto | No |
| U-300-K-010 | Alta temperatura descarga | B | 2 | 3 | 4 | 12 | Alto | No |

## Rutas RCM II (Diagrama_RCM_II.pdf)

- **K08-01 · Falla sello**: H Sí (provisional). S Sí. E y O no aplican en esta ruta. Rama S/E. Ruta: S1 No → S2 No → S3 No → S4 No. Salida: Rediseño obligatorio. Conformidad con el diagrama: válida. Tarea: Abrir acción de ingeniería y definir alcance de TF-09. Intervalo: Inmediato por seguridad 5; antes de liberar TF-09. OT: TF-09.
- **K08-02 · Fallo oculto de la cadena alarma–aislamiento**: H No. S, E y O no aplican en esta ruta. Rama H. Ruta: H1 No → H2 No → H3 No → H4 Sí provisional. Si H4 No: H5 Sí → rediseño obligatorio.. Salida: Búsqueda de fallas provisional. Conformidad con el diagrama: válida. Tarea: TF-06: prueba documentada de alarma y aislamiento ante demanda simulada. Intervalo: Primera prueba tras aprobar permiso y ventana; repetir según disponibilidad requerida. OT: TF-06.

## Lote 07

Filas del lote: 4. Reaplicar: primera vez agrega, segunda vez no agrega (huellas registradas: 1).

| Archivo · fila | OT | Aviso | Equipo | Efecto | Detalle |
|---|---|---|---|---|---|
| 07_Lote_prueba.csv · 1 | 4509001 | 8709001 | U-600-P-021 | Ingresa a la cohorte cerrada | Suma 1 aviso, 6 h y 1200000 CLP. |
| 07_Lote_prueba.csv · 2 | 4509002 |  | U-600-P-021 | Fuera de la cohorte (no correctivo o planificado) | Preventivo / Planificado = Sí. Solo aparece en el resumen por tipo. |
| 07_Lote_prueba.csv · 3 | 4509003 | 8709002 | U-600-P-021 | Pendiente al corte | Estado ABIERTA, sin cierre acreditado: suma 1 pendiente. |
| 07_Lote_prueba.csv · 4 | 4509001 | 8709001 | U-600-P-021 | Descartado: duplicado exacto | Igual en los 25 campos a 07_Lote_prueba.csv#1. Se cuenta una vez. |

## Seguimiento (Excel del grupo)

- Efecto · Detención atribuible a Falla sello en U-100-K-008: línea base 9,7, meta 5,238 h/año; responsable según Excel: Confiabilidad; plazo: 12 meses desde implementar el tratamiento (Programa!fila 26).
- Ejecución · Pruebas TF-06 aprobadas en la ventana: línea base Línea base no disponible. Levantar del acta y cartera autorizada., meta 100 % de pruebas autorizadas con aceptación y restitución %; responsable según Excel: Instrumentación y Operaciones; plazo: Primera ventana autorizada (Programa!fila 27).
