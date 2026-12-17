# Prueba del lote 07

Universidad Técnica Federico Santa María · Sede Viña del Mar · Ingeniería en Mantenimiento Industrial · Gestión de Activos ACT010-B

Estado comparado: **Base** (CSV 00 original) frente a **Base + lote 07** (CSV 07 agregado a una copia del historial). Lote: 4 filas, equipo U-600-P-021, fuera de los seis pilotos del parte de operación. Cifras: `entregables/00_cifras_verificadas.json` (motor de la plataforma) y libro `02_Gestion_Activos_Ensayo_Lote.xlsx` (hoja Prueba_Lote).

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
| 1 | 4509001 | 8709001 | Ingresa a la cohorte cerrada | Suma 1 aviso, 6 h y 1200000 CLP. |
| 2 | 4509002 | — | Fuera de la cohorte (no correctivo o planificado) | Preventivo / Planificado = Sí. Solo aparece en el resumen por tipo. |
| 3 | 4509003 | 8709002 | Pendiente al corte | Estado ABIERTA, sin cierre acreditado: suma 1 pendiente. |
| 4 | 4509001 | 8709001 | Descartado: duplicado exacto | Igual en los 25 campos a 07_Lote_prueba.csv#1. Se cuenta una vez. |

Resultado frente a la predicción: las cuatro filas tuvieron el efecto previsto.

### Antes y después

| Control | Unidad | Base | Base + lote | Cambio | Excel Ensayo Lote |
|---|---|---:|---:|---:|---:|
| Filas recibidas | filas | 1.587 | 1.591 | 4 | — |
| Duplicados exactos | filas | 0 | 1 | 1 | 1 |
| Fin anterior al inicio (excluidas) | filas | 106 | 106 | 0 | — |
| Filas tratadas (registros aceptados) | filas | 1.481 | 1.484 | 3 | 1.484 |
| Avisos únicos en la base tratada | avisos | 563 | 565 | 2 | — |
| Avisos de la cohorte cerrada | avisos | 327 | 328 | 1 | 328 |
| Detención de la cohorte | h | 2.580,5 | 2.586,5 | 6,0 | 2.586,5 |
| Costo directo de la cohorte | CLP | 511.950.484 | 513.150.484 | 1.200.000 | 513.150.484 |
| Avisos pendientes al corte | avisos | 55 | 56 | 1 | 56 |
| OT preventivas (mezcla por tipo) | OT | 470 | 471 | 1 | — |
| Costo preventivo (mezcla por tipo) | CLP | 279.371.193 | 279.451.193 | 80.000 | — |
| Corte N/Q (Jack Knife) | avisos/modo | 7,785714 | 7,809524 | 0,02381 | 7,809524 |
| Corte D/N (Jack Knife) | h/aviso | 7,891437 | 7,885671 | -0,005767 | 7,885671 |

Concordancia con el libro Excel Ensayo Lote: 239 de 239 controles coinciden (0 difieren, 0 pendientes). Detalle en `Tabla_concordancia.csv` (versión «Base + lote 07»).

## 3. Registros responsables

| Cambio | Registro que lo explica |
|---|---|
| +4 filas recibidas | Filas 1 a 4 de `07_Lote_prueba.csv` |
| +1 duplicado exacto | Fila 4 (copia exacta de la fila 1, OT 4509001) |
| +1 aviso en la cohorte, +6 h, +1.200.000 CLP | Fila 1 (OT 4509001, aviso 8709001) |
| +1 aviso pendiente | Fila 3 (OT 4509003, aviso 8709002, estado ABIERTA) |
| +1 OT preventiva en la mezcla | Fila 2 (OT 4509002) |

## 4. Qué no cambia y por qué

| Indicador | Base | Base + lote | Motivo |
|---|---:|---:|---|
| U-600-P-009 · tasa de fallas (fallas/1.000 h) | 2,361275 | 2,361275 | Usa CSV 02 (parte de operación) y CSV 03 (fallas confirmadas); el lote solo agrega al historial CSV 00 |
| U-600-P-009 · disponibilidad (fracción) | 0,969092 | 0,969092 | Igual que arriba |
| U-100-K-008 · tasa de fallas (fallas/1.000 h) | 0,639611 | 0,639611 | Usa CSV 02 (parte de operación) y CSV 03 (fallas confirmadas); el lote solo agrega al historial CSV 00 |
| U-100-K-008 · disponibilidad (fracción) | 0,975312 | 0,975312 | Igual que arriba |

Los indicadores de los seis pilotos, la matriz de criticidad, el backlog y el programa usan los CSV 01–05, que el lote no modifica. El equipo del lote (U-600-P-021) no es uno de los seis pilotos, de modo que tampoco cambia su exposición.

## 5. Reaplicar el lote no duplica

- Primera aplicación: agrega los registros.
- Segunda aplicación del mismo archivo: no agrega registros; la huella del archivo (`8b8a9d51`) ya está registrada (1 huella en el proyecto).
- En la aplicación publicada, el segundo «Aplicar lote 07» muestra «El lote 07 ya está aplicado: reaplicarlo no cambia los resultados.» y Validación sigue en el mismo resultado.
- Prueba automática: `tests/motor.test.ts` (idempotencia del lote) · resultado de `npm test` en `08_Revision_final/Checklist.md`.

## 6. Evidencia

- `Captura_Validacion_Base.png` y `Captura_Validacion_Base_mas_lote.png`: vista Validación en cada estado.
- `Captura_Datos_lote.png`: predicción, efecto por fila y tabla antes/después en la vista Datos.
- `Tabla_concordancia.csv` / `.pdf`: controles del libro Ensayo Lote (Prueba_Lote, Cohorte_Lote, Diagnostico_Lote).
