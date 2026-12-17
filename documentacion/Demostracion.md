# Secuencia de demostración en clase (≈ 8 minutos)

Preparación: `npm run dev` o abrir la URL publicada. Proyectar a 1366×768 o más. Comenzar en estado **Base** y sin filtros. Las cifras citadas son las que calcula la app con la vista previa; verifíquelas en pantalla antes de grabar.

1. **Resumen de planta.** Leer los cuatro indicadores. En «Avisos cerrados», pulsar «ver fórmula»: panel con fórmula, población, numerador y registros con archivo y fila.
2. **Planta → bombas.** Pareto por frecuencia: lidera «Temperatura rodamiento alta». Pestaña «Detención»: lidera «Vibración alta». Filtrar Familia = «Bomba centrífuga» (134 avisos) y notar «Resumen filtrado». Limpiar filtros.
3. **Malos actores → Jack Knife.** Alternar «Planta» y «Bomba centrífuga»: cortes 7,79 / 7,89 frente a 26,8 / 7,07. En bombas, cavitación es «Agudo»; U-600-P-009 concentra 5 avisos.
4. **Ver fundamento** (Resumen). «¿Por qué intervenir este compresor si otro modo lidera el Pareto de planta y otro escenario tiene más riesgo?»: U-600-P-009 · Cavitación tiene el mayor riesgo (20), pero U-100-K-008 · Falla sello tiene seguridad 5 y obliga a escalar. Señalar cada «Cambia la población».
5. **K08-01 y K08-02.** Criticidad y RCM: matriz (U-100-K-008 en F3 × S5 = 15, con escalamiento). Ficha K08-01: dato de fuente (CSV 01), decisión validada del Excel con su hoja y fila, y evidencia por comprobar. Ruta S1–S4 = No → rediseño obligatorio. K08-02: H1–H3 No, H4 Sí provisional → búsqueda de fallas provisional, con la rama condicionada H5. Mencionar que falta Diagrama_RCM_II.pdf.
6. **TF-06.** Planificación: TF-06 retenida (permiso pendiente) y TF-09 retenida (alcance), con escalamiento vigente. Prueba de la guía: «Superponer TF-01 y TF-02» → conflicto 4 técnicos > 2 y 16 HH > 12; «Corregir y registrar». Ficha TF-06 de OT_Detalle.
7. **Economía.** U-100-K-008 · Falla sello: beneficio estimado −2.825.438,60 CLP/año. Con rf = rd = 0 → −5.100.000 (solo el costo). «Restaurar originales». El resultado económico negativo no elimina el escalamiento.
8. **Lote 07.** Predecir: +1 aviso, +6 h, +1.200.000 CLP, +1 pendiente, 1 duplicado. «Cargar datos → Aplicar lote 07»: 328 avisos, 56 pendientes, estado «Base + lote». Reaplicar sin cambios. Datos → Lote de prueba 07: efecto por registro.
9. **Validación.** 753 controles de los libros del grupo: 752 coinciden y 1 diferencia explicada (orden manual de un empate en el Pareto del libro Base). Expandir una fila para ver la evidencia. Registro de IA.
10. **Guardar.** «Exportar proyecto (JSON)», recargar y «Abrir proyecto (JSON)».

Mientras se use la vista previa, indicar que la concordancia con los CSV originales de Adjuntos_CMMS está pendiente.
