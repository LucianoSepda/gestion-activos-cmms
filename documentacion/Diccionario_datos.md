# Inventario y diccionario de datos (P00)

Fecha de revisión: 17/12/2026.

## Inventario de archivos accesibles

| Archivo | Ubicación revisada | Estado | Filas (sin encabezado) | Referencia |
|---|---|---|---:|---:|
| Guia_plataforma_IA_CSV_y_presentacion.pdf | documentacion/fuentes/ | Leída (19 páginas) | — | — |
| referencia_trabajo_final_Gestion_Activos (1).xlsx | Copia local (no versionada) | Leído (35 hojas). Idéntico byte a byte a la copia sin «(1)» | — | — |
| Adjuntos_CMMS/ | No encontrada | **Ausente** | — | — |
| public/data/00–07 originales | No encontrados | **Ausentes** | — | — |
| Diagrama_RCM_II.pdf | documentacion/fuentes/ | Leído (1 página). Implementado en `src/core/rcm.ts` | — | — |
| vista_previa_excel/00_Descarga_CMMS.csv | Hoja CMMS_Original (B:Z) | Copia provisional | 1.587 | 1.587 |
| vista_previa_excel/01_Maestro_activos.csv | Hoja Maestro_activos (A:M) | Copia provisional | 6 | 6 |
| vista_previa_excel/02_Parte_operacion.csv | Hoja Parte_operacion (A:E) | Copia provisional | 72 | 72 |
| vista_previa_excel/03_Fallas_confirmadas.csv | Hoja Fallas_confirmadas (A:F) | Copia provisional | 50 | 50 |
| vista_previa_excel/04_Cartera_OT.csv | Hoja Cartera_OT (A:O) | Copia provisional | 10 | 10 |
| vista_previa_excel/05_Capacidad_semanal.csv | Hoja Capacidad_semanal (A:F) | Copia provisional | 15 | 15 |
| vista_previa_excel/06_Tratamientos.csv | Hoja Tratamientos (A:H) | Copia provisional | 6 | 6 |
| vista_previa_excel/07_Lote_prueba.csv | Hoja Lote_prueba (A:Y) | Copia provisional | 4 | 4 |

Columnas excluidas de las copias por ser fórmulas del libro: CMMS_Original A (correlativo), Parte_operacion F–G (`Fallas_mes`, `Repeticiones_clave`), Fallas_confirmadas G (`Mes`, con texto `yyyy-mm` mal formateado), Cartera_OT P–R (`Listo`, `HH calculadas`, `Diferencia HH`), Tratamientos I–J (`Clave`, `Estado insumos`). No se usó ninguna hoja de resultados para alimentar cálculos.

**Supuesto por comprobar:** los nombres y el orden de columnas de los CSV originales coinciden con los encabezados de esas hojas, y los adjuntos 01–06 usan fechas ISO. La aplicación relaciona encabezados con una clave auxiliar sin tildes, de modo que tolera diferencias de acentuación pero no de nombre.

## Relaciones y claves

```
00 Historial ──Equipo──► 01 Maestro ◄──Equipo── 02 Parte (Equipo + Mes)
     │                       │
     │                       └─Equipo + Modo_escenario──► 03 Fallas (Aviso)
     └─Equipo + Modo_falla (cohorte cerrada)──► 06 Tratamientos (Equipo + Modo_escenario)
04 Cartera (OT_simulada) ──Especialidad + Fecha──► 05 Capacidad (Fecha + Especialidad)
07 Lote ──mismos 25 campos──► copia de 00 (no modifica 02, 03 ni 04)
```

## Campos

El detalle de campos, tipos, unidades y notas está codificado en `src/core/sources.ts` y se muestra en la vista **Datos → Diccionario de campos**. Resumen de tipos:

- Identificadores (texto): OT, Aviso, Equipo, OT_simulada.
- Fechas: `DD-MM-AAAA HH:mm` en 00 y 07; ISO en 03, 04 y 05; mes `AAAA-MM` en 02; horas `HH:mm` en 04 y 05.
- Números con punto decimal: horas (h), HH, CLP, CLP/h, CLP/año; fracciones 0–1 en 06; severidades enteras 1–5 en 01.

## Información que requiere juicio técnico

Funciones y efectos del FMECA, respuestas RCM, consecuencia (S00), P-F, margen de respuesta e intervalo (S01–S03), alcance y aceptación de TF-01, metas de seguimiento y la selección del programa semanal. En la aplicación se rotulan como «Decisión propuesta» o «Supuesto por comprobar».
