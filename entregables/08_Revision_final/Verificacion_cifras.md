# Verificación cruzada de cifras

Generado por `herramientas/entregables/verificar_cifras.py` sobre `entregables/` (commit de trabajo). Excel y app: `00_cifras_verificadas.json` (valor guardado del libro vs. motor). Documentos: búsqueda del valor con formato es-CL en el texto extraído (PDF del informe, síntesis y tabla; MD del guion y del lote; PPTX con notas).

✓ = la cifra aparece con ese valor · — = el documento no la cita (no es una contradicción).

| Cifra | Valor | Excel vs app | Informe | Síntesis | Guion | Diapositivas | Prueba lote | Tabla concordancia |
|---|---|---|---|---|---|---|---|---|
| Filas recibidas | 1.587 | Coincide | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ |
| Filas tratadas | 1.481 | Coincide | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ |
| Exclusiones (fin < inicio) | 106 | Coincide | ✓ | — | ✓ | ✓ | ✓ | ✓ |
| Avisos de la cohorte | 327 | Coincide | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ |
| Detención de la cohorte (h) | 2.580,5 | Coincide | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ |
| Costo de la cohorte (CLP) | 511.950.484 | Coincide | ✓ | ✓ | — | — | ✓ | ✓ |
| Pendientes al corte | 55 | Coincide | ✓ | — | ✓ | ✓ | ✓ | ✓ |
| Corte N/Q | 7,79 | Coincide | ✓ | — | ✓ | ✓ | — | — |
| Corte D/N | 7,89 | Coincide | ✓ | — | ✓ | ✓ | ✓ | ✓ |
| Líder Pareto frecuencia | Temperatura rodamiento alta | Coincide | ✓ | ✓ | ✓ | ✓ | — | ✓ |
| Líder Pareto detención | Vibración alta | Coincide | ✓ | — | ✓ | ✓ | — | ✓ |
| Riesgo U-100-K-008 | 15 | Coincide | ✓ | ✓ | — | ✓ | ✓ | ✓ |
| Ruta K08-01 | S1 No → S2 No → S3 No → S4 No | Coincide | ✓ | — | — | ✓ | — | ✓ |
| Política K08-02 | Búsqueda de fallas provisional | Coincide | ✓ | ✓ | ✓ | ✓ | — | ✓ |
| Backlog listo Instrumentación | 0,23 | Coincide | ✓ | ✓ | — | ✓ | — | ✓ |
| H1 (h/año) | 5,24 | Coincide | ✓ | ✓ | ✓ | ✓ | — | — |
| Beneficio neto (CLP/año) | -2.825.439 | Coincide | ✓ | ✓ | ✓ | ✓ | — | — |
| Avisos de la cohorte con lote | 328 | Coincide | ✓ | — | ✓ | ✓ | ✓ | ✓ |
| Detención con lote (h) | 2.586,5 | Coincide | ✓ | — | ✓ | ✓ | ✓ | ✓ |

**Diferencias Excel vs app entre las cifras clave:** ninguna.

**Cifras de cohorte con un valor distinto al verificado:** ninguna.

## Archivos de entregables/

| Archivo | Abre | Detalle |
|---|---|---|
| 00_cifras_verificadas.json | Abre | JSON · 8853 líneas |
| 00_cifras_verificadas.md | Abre | MD · 448 líneas |
| 01_Excel/01_Gestion_Activos_Excel_Base.xlsx | Abre | XLSX · 36 hojas, 7433 filas |
| 01_Excel/02_Gestion_Activos_Ensayo_Lote.xlsx | Abre | XLSX · 36 hojas, 7433 filas |
| 02_Plataforma/Instrucciones_ejecucion.md | Abre | MD · 55 líneas |
| 03_Validacion/Captura_Datos_lote.png | Abre | PNG · 2336×2300 |
| 03_Validacion/Captura_Validacion_Base.png | Abre | PNG · 2880×1800 |
| 03_Validacion/Captura_Validacion_Base_mas_lote.png | Abre | PNG · 2880×1800 |
| 03_Validacion/Prueba_lote.md | Abre | MD · 79 líneas |
| 03_Validacion/Tabla_concordancia.csv | Abre | CSV · 756 líneas |
| 03_Validacion/Tabla_concordancia.pdf | Abre | PDF · 44 páginas |
| 04_Registro_IA/Registro_IA.docx | Abre | DOCX · 28 párrafos, 6 tablas, 1 imágenes |
| 04_Registro_IA/Registro_IA.pdf | Abre | PDF · 5 páginas |
| 05_Informe/Informe_final.docx | Abre | DOCX · 96 párrafos, 11 tablas, 10 imágenes |
| 05_Informe/Informe_final.pdf | Abre | PDF · 11 páginas |
| 05_Informe/Sintesis_ejecutiva.docx | Abre | DOCX · 15 párrafos, 0 tablas, 0 imágenes |
| 05_Informe/Sintesis_ejecutiva.pdf | Abre | PDF · 1 páginas |
| 05_Informe/figuras/app_resumen.png | Abre | PNG · 2880×1800 |
| 05_Informe/figuras/backlog.png | Abre | PNG · 2336×842 |
| 05_Informe/figuras/cascada.png | Abre | PNG · 2252×682 |
| 05_Informe/figuras/jk_bombas.png | Abre | PNG · 2252×882 |
| 05_Informe/figuras/jk_planta.png | Abre | PNG · 2252×882 |
| 05_Informe/figuras/matriz.png | Abre | PNG · 1144×1276 |
| 05_Informe/figuras/pareto_costo.png | Abre | PNG · 2252×762 |
| 05_Informe/figuras/pareto_detencion.png | Abre | PNG · 2252×762 |
| 05_Informe/figuras/pareto_frecuencia.png | Abre | PNG · 2252×762 |
| 05_Informe/figuras/pilotos.png | Abre | PNG · 2336×1992 |
| 05_Informe/figuras/programa.png | Abre | PNG · 2336×2664 |
| 05_Informe/figuras/rcm_K08-01.png | Abre | PNG · 1102×2870 |
| 05_Informe/figuras/rcm_K08-02.png | Abre | PNG · 1102×2908 |
| 05_Informe/figuras/seguimiento.png | Abre | PNG · 2336×1210 |
| 05_Informe/figuras/tendencia.png | Abre | PNG · 1060×602 |
| 06_Video/Guion_video.md | Abre | MD · 74 líneas |
| 06_Video/LEEME_video.md | Abre | MD · 5 líneas |
| 06_Video/Tabla_aportes.xlsx | Abre | XLSX · 2 hojas, 15 filas |
| 07_Diapositivas/Presentacion_ACT010-B.pdf | Abre | PDF · 10 páginas |
| 07_Diapositivas/Presentacion_ACT010-B.pptx | Abre | PPTX · 10 láminas |
| LEEME.md | Abre | MD · 30 líneas |

## [PENDIENTE] sin resolver

| Archivo | Cantidad | Marcas |
|---|---:|---|
| 02_Plataforma/Instrucciones_ejecucion.md | 3 | [PENDIENTE: crear el Release y pegar aquí el enlace], [PENDIENTE: probar en un Windows real] |
| 04_Registro_IA/Registro_IA.docx | 10 | [PENDIENTE: motivo], [PENDIENTE: nombre] |
| 04_Registro_IA/Registro_IA.pdf | 10 | [PENDIENTE:
nombre], [PENDIENTE: motivo], [PENDIENTE: nombre] |
| 05_Informe/Informe_final.docx | 7 | [PENDIENTE: nombre], [PENDIENTE] |
| 05_Informe/Informe_final.pdf | 7 | [PENDIENTE: nombre], [PENDIENTE] |
| 06_Video/Guion_video.md | 14 | [PENDIENTE: grabar y subir; no se versiona en git], [PENDIENTE: nombre] |
| 06_Video/LEEME_video.md | 1 | [PENDIENTE: enlace] |
| 07_Diapositivas/Presentacion_ACT010-B.pdf | 9 | [PENDIENTE: nombre], [PENDIENTE] |
| 07_Diapositivas/Presentacion_ACT010-B.pptx | 9 | [PENDIENTE: nombre], [PENDIENTE] |
| LEEME.md | 1 | [PENDIENTE] |
