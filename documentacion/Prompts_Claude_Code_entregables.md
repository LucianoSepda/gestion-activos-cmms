# Prompts para Claude Code: entregables finales
Gestión de Activos ACT010-B · USM Sede Viña del Mar · Ingeniería en Mantenimiento Industrial

Fuentes: Enunciado (pág. 4), Rúbricas y Guía (págs. 13-18). Las tres están en `documentacion/fuentes/`.
Pega los prompts en orden. **E0 va primero**, porque todo lo demás sale de cifras ya verificadas.

| Producto | Qué exige el curso | Prompt |
|---|---|---|
| Plataforma ejecutable + código | Repositorio, README, Pages y ejecución local | E0, E1 |
| Excel validado | Libro completo con tabla de referencia | E1 (solo se copia) |
| Tabla de validación y lote | Concordancia Base y Base + lote | E2 |
| Registro de IA | 3 interacciones: solicitud, propuesta, prueba y decisión | E3 |
| Informe final + síntesis ejecutiva de 1 página | Diagnóstico, FMECA, RCM II, plan, supuestos y validación | E4 |
| Video de 10-12 min y tabla de aportes | Guion por tramos, con intervención de cada integrante | E5 |
| Diapositivas | 8-10 láminas en PDF y formato editable | E6 |
| Revisión final | Los 10 puntos de revisión cruzada de la guía | E7 |

---

## E0. Congelar las cifras verificadas (pegar primero)

```
Vamos a preparar los entregables finales del curso. Lee documentacion/fuentes/Enunciado.pdf (pág. 4, "Archivos de entrega"), Rubricas.pdf y Guia_plataforma_IA_CSV_y_presentacion.pdf (págs. 13-18).

Antes de redactar nada:
1. Ejecuta npm test y npm run build e informa el resultado real.
2. Genera entregables/00_cifras_verificadas.json y .md con las cifras que usarán todos los documentos, cada una con valor, unidad, población/filtro, período, fuente (motor + archivo) y su valor Excel de referencia: filas recibidas, duplicados, exclusiones, tratadas, avisos de la cohorte, detención, costo, modos, pendientes (Base y Base + lote), cortes N/Q y D/N de planta y de bombas, primer modo de cada Pareto, indicadores de los 6 pilotos, matriz de criticidad, rutas RCM de M-01 y M-02, backlog total y listo por especialidad, programa del 5 al 9 de enero y resultado económico.
3. Todo valor debe salir del motor o del Excel de referencia. Si una cifra no se puede obtener, márcala como PENDIENTE; no la estimes.
Desde ahora, todos los documentos de entrega leen sus cifras de ese archivo.
```

---

## E1. Carpeta de entrega y repositorio

```
Crea la carpeta entregables/ con esta estructura y un LEEME.md que explique cada archivo:

entregables/
  00_cifras_verificadas.json / .md
  01_Excel/            copia de los dos libros de referencia/ (no los modifiques)
  02_Plataforma/       instrucciones de ejecución, enlace a GitHub Pages ([URL PENDIENTE]) e instaladores si existen (.dmg/.exe)
  03_Validacion/       tabla de concordancia Base y Base + lote (CSV y PDF) y evidencia del lote
  04_Registro_IA/      registro de 3 interacciones (DOCX y PDF)
  05_Informe/          informe final y síntesis ejecutiva de 1 página (DOCX y PDF)
  06_Video/            guion, tabla de aportes y espacio para el archivo de video
  07_Diapositivas/     PPTX editable y PDF
  08_Revision_final/   checklist de revisión cruzada

Además:
- Completa el README del repositorio: integrantes, institución, instalación, ejecución local, pruebas, build, reglas de datos, publicación en Pages (main/docs) y la diferencia entre repositorio, aplicación publicada y versión evaluada (tag o hash del commit).
- Revisa .gitignore: sin node_modules, .env, .venv, claves ni rutas personales. Decide si los instaladores pesados van en git o en GitHub Releases y explícamelo.
- No hagas push ni cambies ajustes de GitHub; déjame los comandos.
```

---

## E2. Tabla de validación y evidencia del lote

```
Genera en entregables/03_Validacion/:
1. Tabla_concordancia.csv y Tabla_concordancia.pdf con: prueba, versión de fuente, población/filtro, unidad, valor Excel, valor plataforma, diferencia, tolerancia, evidencia y resultado. Debe incluir como mínimo lo que pide el Enunciado: registros aceptados, avisos únicos, detención, costo, tasa de fallas, disponibilidad, backlog listo, cortes del Jack Knife, primer modo de cada Pareto, y ruta y decisión RCM de los dos modos. Hazlo para Base y para Base + lote.
2. Prueba_lote.md: la predicción antes de cargar (correctivo cerrado de 6 h y 1.200.000 CLP, preventiva fuera de la cohorte, aviso abierto en pendientes y duplicado exacto contado una vez), el resultado observado, los registros responsables, qué no cambia y por qué (indicadores de los pilotos con CSV 02 y 03), y la prueba de reaplicar el lote sin duplicar.
3. Capturas de la vista Validación en ambos estados (usa Playwright o el mecanismo de capturas que ya existe en documentacion/capturas).
Usa solo los resultados reales de las pruebas. Si algo difiere, muéstralo como Difiere con su causa.
```

---

## E3. Registro de IA (3 interacciones)

```
Con documentacion/Registro_IA.md, la hoja Validacion_IA del Excel y el historial de git, arma entregables/04_Registro_IA/Registro_IA.docx y su PDF con al menos 3 interacciones relevantes. Para cada una: herramienta y fecha, solicitud (prompt y archivos de contexto), propuesta recibida, comprobación (prueba, dato o fórmula), decisión del equipo (aceptada, corregida o descartada, y por qué) y evidencia (commit, archivo o captura) con responsable.
Prioriza al menos una donde corregimos o descartamos una propuesta de la IA, porque la presentación pide mostrarlo.
Usa solo hechos que estén en el repositorio o en los registros. Deja el campo "Responsable de la revisión" como [PENDIENTE: nombre] para que lo completemos nosotros; no asignes personas.
```

---

## E4. Informe final y síntesis ejecutiva

```
Redacta entregables/05_Informe/Informe_final.docx (y PDF) y Sintesis_ejecutiva.docx (y PDF, exactamente 1 página), en español formal, con las cifras de 00_cifras_verificadas.json.

Portada: Universidad Técnica Federico Santa María · Sede Viña del Mar · Ingeniería en Mantenimiento Industrial · Gestión de Activos ACT010-B · Trabajo final "Del CMMS simulado a una plataforma de gestión de activos" · integrantes (desde src/config/equipo.ts) · fecha · escudo USM de public/brand/.

Informe breve (8-12 páginas aprox.), según el Enunciado: 
1. Problema y alcance. 2. Datos y calidad (tratamientos, exclusiones, población). 3. Indicadores con fórmula, unidad y exposición. 4. Diagnóstico: Pareto (incluye un modo que cambia de posición), Jack Knife y contraste bombas. 5. Criticidad. 6. FMECA de los dos modos. 7. Decisiones RCM II con su ruta en el diagrama. 8. Plan: tarea, intervalo o disparador, OT detallada, programa del 5 al 9 de enero, backlog y restricciones. 9. Evaluación económica con supuestos. 10. Seguimiento: dos indicadores con línea base, meta, responsable y plazo. 11. Plataforma y validación (Base, lote y tolerancias). 12. Uso de IA (resumen de E3). 13. Límites y datos pendientes.
Incluye capturas reales de la app y gráficos exportados desde el motor, no imágenes inventadas.

Síntesis ejecutiva de 1 página: problema, activo y modo priorizado, fundamento (riesgo y datos), acción recomendada, restricción, beneficio estimado (rotulado como estimación) y cómo se verificará.

Distingue siempre resultados observados de estimaciones. Marca [PENDIENTE] lo que falte. No uses tamaño de letra menor a 10 pt para que quepa en una página: recorta texto.
```

---

## E5. Guion del video y tabla de aportes (P11)

```
Aplica el prompt P11 de la guía. Con las cifras verificadas y las capturas reales, redacta entregables/06_Video/Guion_video.md para 10-12 minutos, en este orden:
0:00-1:00 problema y alcance · 1:00-3:00 un tratamiento de calidad, su OT de origen y un indicador contrastado con Excel · 3:00-5:00 Pareto, Jack Knife, criticidad y prioridad · 5:00-7:00 un modo FMECA, su ruta RCM, acción, recursos y seguimiento · 7:00-10:00 carga base, cambio de filtro y lote (predicción, ejecución, duplicado y poblaciones) · 10:00-12:00 recomendación, beneficio esperado, límite principal y un uso de IA corregido.

Para cada tramo: mensaje técnico, pantalla o diapositiva, acción en la app, evidencia que debe verse legible y quién habla. Reparte la voz entre todos los integrantes de src/config/equipo.ts (30-60 s mínimo cada uno, con una decisión o comprobación propia). La asignación es una propuesta para que la ajustemos.

Crea también Tabla_aportes.xlsx con: integrante, módulo o aporte, archivo o commit, prueba que explica y minuto del video. Deja vacíos los campos que no puedes saber.
No inventes resultados ni afirmes mejoras observadas donde solo hay estimaciones.
```

---

## E6. Diapositivas (P12)

```
Aplica el prompt P12. Genera entregables/07_Diapositivas/Presentacion_ACT010-B.pptx (editable) y su PDF, con 8-10 láminas en este orden: 1 Problema, objetivo y alcance · 2 Archivos, calidad y población · 3 Indicadores con unidades y exposición · 4 Malos actores, Jack Knife y criticidad · 5 FMECA y ruta RCM de un modo · 6 OT, recursos y restricciones · 7 Programa, economía y seguimiento · 8 Plataforma, concordancia y lote · 9 Recomendación y límites · 10 Uso de IA y aportes.

- Cada título comunica un hallazgo, con un máximo de 3 ideas por lámina, más un gráfico o captura real de la app y notas del orador.
- Diseño coherente con la app (mismos colores y tipografía) y escudo USM en portada.
- Solo cifras de 00_cifras_verificadas.json, con población, unidad y período. Nada de dashboards generados por IA.
- Usa python-pptx o pptxgenjs. Exporta el PDF con LibreOffice si está instalado; si no, dime cómo hacerlo yo desde PowerPoint o Keynote.
- Después, renderiza cada lámina a imagen, revísalas una por una (texto cortado, superposiciones, legibilidad) y corrige.
```

---

## E7. Revisión cruzada final

```
Crea entregables/08_Revision_final/Checklist.md con los 10 puntos de revisión cruzada de la guía (pág. 18) y los criterios de la rúbrica para la plataforma (25 pts). Para cada uno indica: cumple / parcial / no, la evidencia (archivo, prueba o captura) y lo que falta.
Comprueba también:
- Que las cifras coinciden entre Excel, app, informe, guion y diapositivas (haz un script que busque las cifras clave en todos los archivos).
- Que el sitio funciona bajo un subdirectorio, que el proyecto JSON se guarda y se reabre, y que reaplicar el lote no duplica.
- Que todos los archivos de entregables/ abren y que no hay [PENDIENTE] sin resolver. Lista los que queden.
No marques nada como cumplido sin evidencia real.
```
