# Checklist de revisión cruzada final

Universidad Técnica Federico Santa María · Sede Viña del Mar · Ingeniería en Mantenimiento Industrial · Gestión de Activos ACT010-B

Fecha de revisión: 17/12/2026. Solo se marca **Cumple** con evidencia ejecutada y verificable. Pruebas usadas:

- `npm test`: 835/835 pruebas en 7 archivos (Vitest). `npm run build`: verificación de tipos y build sin errores.
- `herramientas/entregables/e7_navegador.mjs` (Chrome): 16/16 comprobaciones en el sitio local bajo `/gestion-activos-cmms/` y 16/16 en https://lucianosepda.github.io/gestion-activos-cmms/ (vistas, recarga, lote, reaplicación, proyecto JSON).
- `herramientas/entregables/verificar_cifras.py`: cifras clave cruzadas entre Excel, app, informe, síntesis, guion, diapositivas y validación → `Verificacion_cifras.md`.

## 1. Revisión cruzada de la guía (pág. 18)

| # | Punto | Estado | Evidencia | Falta |
|---|---|---|---|---|
| 1 | Un integrante que no implementó el módulo carga los CSV originales y llega a los mismos resultados | **No** | La plataforma calcula con los datos del caso docente (`public/data/vista_previa_excel/`). No hay registro de una carga de los ocho CSV originales por otro integrante. | Que un integrante cargue los CSV de Adjuntos_CMMS con «Cargar mis CSV», compare con `00_cifras_verificadas.md` y registre el resultado. [PENDIENTE: nombre] |
| 2 | Una fila de control permite reconstruir fuente, tratamiento, población y cálculo | **Cumple** | `03_Validacion/Tabla_concordancia.csv`: cada control con hoja!celda, población, unidad, tolerancia y resultado. En la app, cada indicador abre fórmula, numerador, denominador y registros (archivo y fila). | — |
| 3 | Los tres Pareto y los cortes del Jack Knife coinciden con el mismo alcance en Excel | **Parcial** | Cortes N/Q y D/N de planta y bombas, primer modo de cada Pareto y orden por detención y costo: Coincide. | Orden por frecuencia: empate Cavitación/Bajo caudal (22 avisos) ordenado a mano en Malos_Actores!H9:H50. El equipo decide si corrige el Excel o acepta el desempate. [PENDIENTE] |
| 4 | Un ID enlaza FMECA, RCM, acción, OT y seguimiento; los supuestos están visibles | **Cumple** | K08-02 → ruta H (H4 Sí provisional) → búsqueda de fallas → OT TF-06 → indicador de ejecución; K08-01 → S/E → rediseño → TF-09. Vista Criticidad y RCM («Del ID a la acción»), Informe §6–10, `tests/rcm.test.ts`. | — |
| 5 | El programa comprueba ventanas, plazos, HH y técnicos simultáneos por separado | **Cumple** | `tests/planificacion.test.ts` (concurrencia por intervalos, ventana, plazo, preparación, duración); controles cot:TF-01/05/07/10 Coincide con el Excel. | — |
| 6 | La economía distingue cero válido y supuesto ausente y mantiene sus unidades | **Cumple** | `tests/motor.test.ts` («cero válido calcula; entrada ausente o fuera de rango no estima»); bordes rf = rd = 0 coinciden con Economia!B27:C28; unidades h/año y CLP/año. | — |
| 7 | El lote actualiza los totales correctos y reaplicarlo no duplica eventos | **Cumple** | `03_Validacion/Prueba_lote.md`; libro Ensayo Lote 239/239; navegador: 327 → 328 avisos y reaplicación sin cambio. | — |
| 8 | El proyecto puede guardarse y reabrirse, y el sitio funciona bajo el subdirectorio de Pages | **Cumple** | Navegador (local y Pages): exportar JSON (632 KB) → restaurar base (327) → recargar → abrir JSON → Base + lote (328); 8 vistas y recarga bajo `/gestion-activos-cmms/`; sin errores ni recursos fallidos. | — |
| 9 | Se reproduce el video y cada persona puede explicar su evidencia técnica | **No** | Hay guion (`06_Video/Guion_video.md`) y tabla de aportes; el video no existe aún. | Grabar el video, asignar voces y completar `Tabla_aportes.xlsx`. [PENDIENTE] |
| 10 | Los enlaces y archivos de entrega abren para el docente | **Parcial** | Los 38 archivos de `entregables/` abren (`Verificacion_cifras.md`); repositorio público y Pages responden. | Enlace del video y Release con los instaladores. [PENDIENTE] |

## 2. Rúbrica · Plataforma con apoyo de IA (25 puntos)

| Criterio | Puntos | Estado | Evidencia | Falta |
|---|---:|---|---|---|
| Importación y validación de datos | 5 | **Parcial** | Lee los ocho archivos, conserva identificadores como texto, informa aceptados, duplicados, exclusiones y motivos (vista Datos); reglas en README y Diccionario de datos. | La rúbrica pide cargar «datos originales y adjuntos»; la app usa los datos del caso docente extraídos del libro. Probar y registrar la carga de los CSV originales. [PENDIENTE] |
| Indicadores, gráficos y filtros | 7 | **Cumple** | Recalcula indicadores, Pareto y Jack Knife al cambiar área, familia, equipo o al aplicar el lote; unidades, cortes, cuadrantes y consulta a registros. | El período se muestra pero no se filtra (2025 fijo); no lo exige la rúbrica, pero el Enunciado pide filtro por período en el tablero Excel. |
| Concordancia con Excel y actualización | 8 | **Cumple** | 755 controles con valor Excel, plataforma, diferencia, tolerancia y evidencia: Base 515/516, lote 239/239; predicción y efectos del lote por población, incluido el duplicado. | Decidir el empate del Pareto (punto 3). |
| Decisión, seguimiento y uso de IA | 5 | **Parcial** | Dos rutas RCM vinculadas al FMECA, tareas, OT, programa y seguimiento en la app; registro con 4 interacciones (2 corregidas, 1 descartada, 1 pendiente) y guion reproducible. | Responsable de la revisión de cada interacción y motivo de la propuesta descartada. [PENDIENTE: nombre] |

## 3. Comprobaciones adicionales (E7)

| Comprobación | Resultado | Evidencia |
|---|---|---|
| Cifras iguales entre Excel, app, informe, guion y diapositivas | Sin diferencias ni contradicciones en las 19 cifras clave | `Verificacion_cifras.md` |
| Sitio bajo subdirectorio | 16/16 local y 16/16 en Pages | `herramientas/entregables/e7_navegador.mjs` |
| Proyecto JSON se guarda y se reabre | Sí (Base + lote recuperado) | ídem |
| Reaplicar el lote no duplica | Sí (328 → 328, aviso «ya está aplicado») | ídem y `tests/motor.test.ts` |
| Todos los archivos de entregables/ abren | 38/38 | `Verificacion_cifras.md` |
| [PENDIENTE] sin resolver | Ver lista en `Verificacion_cifras.md` | Responsables y aportes, video, Release, motivo de la propuesta descartada, línea base del indicador de ejecución, CSV originales, prueba del .exe en Windows, orden del empate |
