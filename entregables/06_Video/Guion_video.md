# Guion del video (10–12 min)

Universidad Técnica Federico Santa María · Sede Viña del Mar · Ingeniería en Mantenimiento Industrial · Gestión de Activos ACT010-B

Plataforma: https://lucianosepda.github.io/gestion-activos-cmms/ · Cifras: `entregables/00_cifras_verificadas.json` · Capturas: `05_Informe/figuras/` y `03_Validacion/`

> **Asignación de voces:** es una propuesta de tramos. Cada voz (A–D) tiene al menos 60 s con una decisión o comprobación propia. El equipo asigna a cada integrante (Luciano Sepulveda, Matías Silva, Ziomara Zamora, Ángela Valenzuela) y reemplaza [PENDIENTE: nombre]. Al intervenir, cada persona se identifica por su nombre.

> **Reglas:** no se afirma ninguna mejora observada; el beneficio y la meta son estimaciones. La secuencia de carga y lote se graba sin cortes para que se pueda verificar qué ocurrió.

## 0:00–1:00 · Problema, objetivo y alcance

- **Quién habla:** Voz A · [PENDIENTE: nombre]
- **Mensaje técnico:** La planta debe decidir qué fallas investigar, qué OT programar con la capacidad disponible y cómo comprobar la mejora. Analizamos 1.587 filas del CMMS 2025 y defendemos una intervención en U-100-K-008 · Falla sello.
- **Pantalla o diapositiva:** Lámina 1 (problema y alcance) → plataforma, vista Resumen.
- **Acción en la app:** Abrir https://lucianosepda.github.io/gestion-activos-cmms/ y mostrar el encabezado: período 01/01/2025–31/12/2025, estado «Base», «Datos del caso docente».
- **Evidencia que debe verse legible:** Encabezado con período, estado y origen de datos legibles; nombre del activo priorizado.

## 1:00–3:00 · Calidad de datos, OT de origen e indicador contra Excel

- **Quién habla:** Voz A · [PENDIENTE: nombre] (1:00–2:00) y Voz B · [PENDIENTE: nombre] (2:00–3:00)
- **Mensaje técnico:** Tratamiento de calidad: 106 OT con fin anterior al inicio se excluyen; quedan 1.481 filas aceptadas. Indicador: detención de la cohorte = 2.580,5 h (327 avisos cerrados), igual en Excel y en la plataforma.
- **Pantalla o diapositiva:** Excel (hoja Control_Datos y Exclusiones) → plataforma, vista Datos → Indicadores.
- **Acción en la app:** En Datos, abrir una OT excluida y ver su fila original y tipificada. En Indicadores, abrir la tarjeta «Detención» y mostrar fórmula, numerador, denominador y registros. Comparar con Control_Datos!C14 en Excel.
- **Evidencia que debe verse legible:** Fórmula del indicador, valor 2.580,5 h en ambos, archivo y fila de la OT excluida.

## 3:00–5:00 · Pareto, Jack Knife, criticidad y prioridad

- **Quién habla:** Voz B · [PENDIENTE: nombre]
- **Mensaje técnico:** Temperatura rodamiento alta lidera frecuencia (34 avisos) y costo; Vibración alta pasa a primera en detención (249,9 h). Cortes del Jack Knife: 7,79 avisos/modo y 7,89 h/aviso. U-600-P-009 tiene riesgo 20, pero U-100-K-008 se prioriza por seguridad 5 (escalamiento).
- **Pantalla o diapositiva:** Plataforma: Malos actores (pestañas Frecuencia/Detención/Costo, Jack Knife Planta y Bombas) → Criticidad y RCM (matriz).
- **Acción en la app:** Cambiar el criterio del Pareto; cambiar el alcance del Jack Knife a «Bombas»; señalar U-100-K-008 en la matriz.
- **Evidencia que debe verse legible:** Ejes con unidades, cortes N/Q y D/N, cuadrantes y celda de la matriz con «Escalar».

## 5:00–7:00 · Un modo FMECA, su ruta RCM, acción, recursos y seguimiento

- **Quién habla:** Voz C · [PENDIENTE: nombre]
- **Mensaje técnico:** K08-02 (falla oculta de la cadena alarma–aislamiento): ruta H1 No → H2 No → H3 No → H4 Sí provisional. Si H4 No: H5 Sí → rediseño obligatorio. → Búsqueda de fallas provisional. Acción: OT TF-06, 4 HH de instrumentación, retenida por permiso. Seguimiento: detención por Falla sello con línea base 9,7 h/año y meta 5,24 h/año (estimación).
- **Pantalla o diapositiva:** Plataforma: Criticidad y RCM (ficha K08-02 y ruta paso a paso) → Planificación (TF-06) → Economía (fichas de seguimiento).
- **Acción en la app:** Seleccionar K08-02, recorrer la ruta H1→H4; abrir TF-06 en Planificación; mostrar la ficha de seguimiento.
- **Evidencia que debe verse legible:** Preguntas H1–H4 con su respuesta y evidencia, salida «Búsqueda de fallas», criterio del pie, estado de TF-06 y meta rotulada como estimación.

## 7:00–10:00 · Carga base, cambio de filtro y lote

- **Quién habla:** Voz D · [PENDIENTE: nombre] (7:00–8:30) y Voz C · [PENDIENTE: nombre] (8:30–10:00)
- **Mensaje técnico:** Predicción antes de cargar: el correctivo cerrado suma 1 aviso, 6 h y 1.200.000 CLP; la preventiva queda fuera; el aviso abierto suma un pendiente; el duplicado exacto se cuenta una vez. Observado: 327 → 328 avisos, 2.580,5 → 2.586,5 h, pendientes 55 → 56. La tasa de los pilotos no cambia (CSV 02 y 03).
- **Pantalla o diapositiva:** Plataforma: Cargar datos → Cargar caso; filtro Familia; Cargar datos → Aplicar lote 07; vista Datos (lote) y Validación.
- **Acción en la app:** Cargar el caso; filtrar Familia = Bomba centrífuga y volver a Todas; aplicar el lote; mostrar la tabla «Antes y después»; reaplicar el lote y leer el aviso «ya está aplicado».
- **Evidencia que debe verse legible:** Estado «Base + lote» en el encabezado, efecto por fila del lote, Validación 239/239 con el libro Ensayo Lote.

## 10:00–12:00 · Recomendación, beneficio, límite y uso de IA

- **Quién habla:** Voz D · [PENDIENTE: nombre]
- **Mensaje técnico:** Recomendación: abrir la acción de ingeniería de K08-01 (rediseño obligatorio) y ejecutar TF-06 cuando se autorice. Beneficio neto estimado: -2.825.439 CLP/año (estimación negativa); la decisión se sostiene por seguridad. Límite principal: TF-06 y TF-09 retenidas, sin ejecución observada. Uso de IA corregido: la verificación RCM comparaba el texto del Excel consigo mismo y se reemplazó por el recorrido del diagrama.
- **Pantalla o diapositiva:** Plataforma: Economía (cascada) → Validación (registro de IA) → lámina 9–10.
- **Acción en la app:** Mostrar la cascada y el beneficio rotulado «Estimación»; abrir el registro de IA en Validación.
- **Evidencia que debe verse legible:** Beneficio con su rótulo de estimación; registro de IA con la propuesta corregida.

## Tiempo por voz (propuesta)

| Voz | Tramos | Tiempo aprox. | Integrante |
|---|---|---|---|
| A | 0:00–2:00 | 2:00 | [PENDIENTE: nombre] |
| B | 2:00–5:00 | 3:00 | [PENDIENTE: nombre] |
| C | 5:00–7:00 y 8:30–10:00 | 3:30 | [PENDIENTE: nombre] |
| D | 7:00–8:30 y 10:00–12:00 | 3:30 | [PENDIENTE: nombre] |

## Antes de grabar

- Probar audio y un fragmento con OBS u otro grabador.
- Ventana del navegador a 1440 × 900 o más; usar «Modo presentación» para ampliar texto y gráficos.
- Partir en estado Base y sin filtros.
- Anotar el minuto real de cada intervención en `Tabla_aportes.xlsx`.
- Archivo de video: [PENDIENTE: grabar y subir; no se versiona en git].
