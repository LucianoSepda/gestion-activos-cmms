# Gestión de Activos · ACT010-B

Universidad Técnica Federico Santa María · Sede Viña del Mar · Ingeniería en Mantenimiento Industrial · Gestión de Activos ACT010-B
Trabajo final «Del CMMS simulado a una plataforma de gestión de activos» · 2026

**Integrantes:** Luciano Sepulveda, Matías Silva, Ziomara Zamora y Ángela Valenzuela. Se editan, con su rol o módulo, en `src/config/equipo.ts`.

Aplicación web docente para pasar del historial del CMMS a una decisión de mantenimiento con respaldo técnico y económico. Procesa los CSV en el navegador: no sube archivos, no usa un servidor de cálculo ni una API de IA.

Tres cosas distintas:

- **Repositorio** (https://github.com/LucianoSepda/gestion-activos-cmms): código editable (`src/`), pruebas (`tests/`), datos del caso (`public/data/`), sitio compilado (`docs/`) y entregables (`entregables/`). Cambia con cada commit.
- **Aplicación publicada** (https://lucianosepda.github.io/gestion-activos-cmms/): el sitio de `docs/` que GitHub Pages sirve desde `main` → `/docs`. Refleja el último push a `main`.
- **Versión evaluada:** un commit fijo de `main` (el último cuyo mensaje empieza con «E7:»), identificado por su hash o por la etiqueta `v1.0.0-entrega` si el responsable la crea. `package.json` 1.0.0 · esquema de proyecto JSON v1.

Entregables del curso: ver `entregables/LEEME.md`.

## Caso y referencia

- **Decisiones del caso:** las del Excel validado del grupo (`referencia/01_Gestion_Activos_Excel_Base.xlsx`): activo **U-100-K-008 · Falla sello**, FMECA **K08-01** (rediseño obligatorio) y **K08-02** (búsqueda de fallas provisional), OT **TF-06**, economía y seguimiento. Se importan a `src/case/decisiones_excel.json` con hoja y fila de origen y se muestran como «Decisión validada del Excel», separadas de los datos de fuente.
- **Referencia de comparación:** los dos libros en `referencia/` (Base y Ensayo Lote). `npm run ref:extract` (Python + openpyxl, valores guardados, sin recalcular) genera `tests/reference/excel_base.json` (514 controles) y `excel_lote.json` (239), cada uno con libro, hoja, celda, unidad, población y tolerancia. La app nunca calcula con ellos: solo los compara en Validación y en las pruebas.
- **Diferencias explicadas:** `tests/reference/diferencias_explicadas.json`. Hoy hay una: el orden manual de un empate (Cavitación y Bajo caudal, 22 avisos) en `Malos_Actores!H9:H50` del libro Base.

## Estado de las fuentes

«Cargar caso» lee los ocho CSV de `public/data/vista_previa_excel/`, extraídos de las hojas fuente del libro docente con `herramientas/extraer_vista_previa.py`. La aplicación rotula el origen como **«Datos del caso docente»**. «Cargar mis CSV» permite procesar otros archivos en el navegador.

## Requisitos e instalación

- Node.js 20 o superior (probado con Node 26.13 y npm 11.20).
- `npm ci` instala exactamente las versiones de `package-lock.json`.

```bash
npm ci
npm run dev        # desarrollo en http://localhost:5173
npm test           # Vitest: motor y concordancia con la referencia
npm run build      # verifica tipos y genera docs/
npm run preview    # sirve docs/ localmente
```

## Estructura

```
src/core/          funciones puras: lectura CSV, calidad, cohorte, pilotos, Pareto, Jack Knife,
                   criticidad, planificación, economía, proyecto JSON, validación
src/core/caseDecisions.ts   decisiones validadas del Excel del grupo (desde src/case/decisiones_excel.json)
referencia/        libros Excel del grupo (referencia de comparación, no entrada)
scripts/           extract_reference.py (npm run ref:extract)
tests/reference/   valores esperados extraídos de los libros: SOLO pruebas y vista Validación
src/components/    interfaz React (vistas, tablas, gráficos Plotly)
public/data/       datos del caso docente (vista_previa_excel/)
tests/             pruebas Vitest
docs/              sitio compilado para GitHub Pages (incluye .nojekyll)
documentacion/     diccionario de datos, registro de IA y guion de demostración
herramientas/      extracción opcional de los datos del caso (Python + openpyxl, solo desarrollo)
```

## Reglas de datos implementadas

- **Lectura (P01):** coma como separador, UTF-8 con o sin BOM, comillas y vacíos respetados. Se conserva el valor original con archivo y número de fila; una copia tipificada quita solo el apóstrofe inicial y normaliza espacios. OT, Aviso y Equipo son texto. Fechas `DD-MM-AAAA HH:mm` (historial), ISO (adjuntos), `AAAA-MM` (mes), sin zona horaria. Vacío = ausente; texto no numérico = inválido; `0` = cero válido.
- **Calidad:** duplicado exacto con los 25 campos normalizados (sin metadatos); OT repetida con contenido distinto se observa; fin anterior al inicio se excluye y se conserva con motivo; fechas iguales y registros sin fin se mantienen; detención > duración se marca y se usan las horas registradas.
- **Cohorte (P02):** Correctivo, Planificado = No, Aviso informado, creación en [01/01/2025, 01/01/2026). Cierre: Estado CERRADA y Fecha_fin válida < 01/01/2026. Pendientes = candidatos sin cierre. N = avisos distintos; horas y costos una vez por fila.
- **Pilotos:** tasa = 1.000 × eventos 2025 (CSV 03, incluye abiertos) / horas de marcha (CSV 02); MTBF = marcha / eventos; disponibilidad = 1 − indisponibles / requeridas. Denominador ausente o cero → «No estimable».
- **Malos actores (P03):** tres Pareto con desempate por nombre (orden de código, igual al libro); acumulado sobre toda la población; «Otros» al final. Jack Knife log-log con cortes N/Q y D/N del mismo alcance; la igualdad con el corte pertenece al grupo alto.
- **Criticidad (P04):** 0/1/2/3–4/≥5 eventos → nivel 1–5; riesgo = nivel × máx(S, A, P); clases 1–4, 5–9, 10–15, 16–25; S o A = 5 escala siempre.
- **Planificación (P05):** backlog = HH / capacidad semanal de la misma especialidad; programa verificado por preparación, fecha, ventana, plazo, turno, duración continua, HH y dotación concurrente por intervalos.
- **Economía (P06):** H1 = H0(1−rf)(1−rd); L0 = C0 + s·H0·m; L1 = C0(1−rf) + s·H1·m; beneficio = L0 − L1 − Ctrat, sin redondeo intermedio.

## Concordancia y pruebas

`npm test` ejecuta 840 pruebas en 7 archivos: 755 controles de los libros Excel del grupo (754 coinciden y 1 diferencia explicada), el recorrido del Diagrama RCM II, los controles de la guía P08 y del enunciado, y las pruebas de importación, motor, planificación y proyecto (incluido el registro de uso de IA). Resultado con los datos del caso docente: 840/840 aprobadas. Tolerancias: igualdad exacta en conteos, claves, listas y textos; 0,000001 en horas, cortes, tasas y fracciones; 1 CLP en montos.

## Accesibilidad, impresión y presentación

- **Accesibilidad:** auditoría axe-core (WCAG 2.1 A/AA) sin violaciones en las ocho vistas; foco visible con teclado; tablas desplazables alcanzables con Tab; filtros y botones con etiqueta. Contraste de los tokens: texto ≥ 4,77:1 sobre cualquier fondo de estado; bordes de campos 3,24:1 y barra «Otros» 3,08:1 con rayado (WCAG 1.4.11).
- **Imprimir:** botón «Imprimir» (o Ctrl/Cmd + P). Hoja A4 sin barra lateral ni controles, con escudo, curso, vista, alcance, origen de los datos y fecha. Los gráficos se ajustan al ancho del papel. Útil para Resumen y Validación en el informe.
- **Modo presentación:** oculta la barra lateral, muestra una navegación compacta arriba y amplía texto y gráficos para grabar a 1920×1080.
- **Fuentes faltantes:** cada vista avisa qué fuente falta y qué deja de calcularse (por ejemplo, «Disponibilidad, tasa de fallas y MTBF no estimables: falta el parte de operación (CSV 02)»); no se muestran valores inventados.

## Capturas (datos del caso docente, 1440×900)

| Resumen | Datos |
|---|---|
| ![Resumen](documentacion/capturas/resumen.png) | ![Datos](documentacion/capturas/datos.png) |
| **Malos actores** | **Criticidad y RCM** |
| ![Malos actores](documentacion/capturas/malos-actores.png) | ![Criticidad y RCM](documentacion/capturas/criticidad.png) |
| **Planificación** | **Economía** |
| ![Planificación](documentacion/capturas/planificacion.png) | ![Economía](documentacion/capturas/economia.png) |
| **Validación** | |
| ![Validación](documentacion/capturas/validacion.png) | |

## Aplicación de escritorio (.dmg y .exe)

Salida adicional al sitio de GitHub Pages: el mismo build de `docs/` dentro de Electron 33, sin servidor, sin npm y sin internet. Los CSV, fuentes, íconos, Plotly y el escudo van incluidos. «Cargar mis CSV» y «Abrir proyecto» usan el selector nativo de archivos; «Descargar CSV» y «Exportar proyecto» usan el diálogo nativo de Guardar.

| Comando | Resultado (en `dist-desktop/`, excluido de git) |
|---|---|
| `npm run desktop:dev` | Compila y abre la app de escritorio sin empaquetar |
| `npm run desktop:mac` | `Gestion-de-Activos-ACT010-B-<versión>-mac-universal.dmg` (Intel + Apple Silicon, ~183 MB) |
| `npm run desktop:win` | `…-instalador-win-x64.exe` y `…-portable-win-x64.exe` (~75 MB cada uno) |
| `npm run desktop:icons` | Regenera `build/icon.icns`, `icon.ico` e `icon.png` desde `public/brand/escudo-usm.jpg` (Python + Pillow) |

- Ventana de 1440×900 (mínimo 1024×700), título con la versión, sin DevTools ni menú de depuración en la versión empaquetada. `desktop/main.cjs` sirve `docs/` con un protocolo propio `app://` porque `fetch()` de los CSV no funciona con `file://`.
- El nombre del paquete es «Gestion de Activos ACT010-B» **sin tilde**: con «ó» en el nombre de la app, Electron 33 se cierra al iniciar (probado). La ventana y la interfaz mantienen «Gestión».
- `.exe` desde Mac: se genera con ícono y metadatos, pero no se probó en Windows. Para generarlo en Windows real: GitHub → Actions → «Instaladores de escritorio» → *Run workflow* (`.github/workflows/escritorio.yml`, no publica nada).
- Node 26: el script de instalación de Electron puede terminar sin completar la descarga (`Electron failed to install correctly`). Use Node 22 LTS o ejecute `node node_modules/electron/install.js`; si persiste, descomprima el zip de `~/Library/Caches/electron` en `node_modules/electron/dist` y cree `node_modules/electron/path.txt` con `Electron.app/Contents/MacOS/Electron`.

### Abrir la app sin firma de Apple (macOS)

La app tiene firma ad-hoc, pero no está firmada con un certificado de Apple Developer ni notarizada. Al abrir una copia descargada, macOS mostrará que no puede verificar al desarrollador. No desactive Gatekeeper; ábrala así:

1. Abra el `.dmg` y arrastre **Gestion de Activos ACT010-B** a Aplicaciones.
2. En Aplicaciones, **clic derecho (o Control + clic) → Abrir → Abrir**.
3. Si no aparece la opción: **Ajustes del Sistema → Privacidad y seguridad**, baje hasta el mensaje sobre la app y pulse **Abrir igualmente**; confirme con su contraseña.

Solo hace falta la primera vez. En Windows, SmartScreen puede advertir «Windows protegió su PC»: **Más información → Ejecutar de todas formas**.

### Compartir los instaladores

No se versionan en git (`dist-desktop/` está en `.gitignore`). Se adjuntan a un Release de GitHub del repositorio. GitHub Pages sigue siendo la entrega oficial de la guía.

## Publicar en GitHub Pages (lo hace el responsable)

1. Repositorio: https://github.com/LucianoSepda/gestion-activos-cmms (incluye `docs/`; `node_modules/`, `.env`, `.venv/` y `dist-desktop/` están excluidos).
2. Tras cada cambio: `npm test && npm run build`, revisar `npm run preview` y versionar `docs/` junto con el código.
3. En GitHub: **Settings → Pages → Deploy from a branch → `main` → `/docs` → Save**.
4. Abrir https://lucianosepda.github.io/gestion-activos-cmms/ y comprobar que carga el caso, abre las vistas y descarga CSV.

`vite.config.ts` usa `base: './'` y salida `docs/`; la navegación es por hash (`#/resumen`), así que recargar cualquier vista funciona en un alojamiento estático. `public/.nojekyll` se copia a `docs/` en cada build.

## Uso

- **Cargar datos** (encabezado): Cargar caso · Cargar mis CSV · Aplicar lote 07 · Restaurar base · Exportar / Abrir proyecto (JSON).
- Cada indicador abre su fórmula, período, población, numerador, denominador y registros de origen.
- **Ver fundamento** (Resumen) conecta planta → bombas → escenario del activo → ruta RCM → OT → economía → seguimiento, indicando cuándo cambia la población.
- **Validación** abre con los 25 controles clave del Enunciado; el detalle de los 755 controles está en una sección expandible.
- **Guía y evidencias**: guía y rúbricas en PDF (`public/documentos/`), registro de uso de IA editable que se guarda en el proyecto JSON (precargado con `entregables/04_Registro_IA`) y los cuatro pasos «Del proyecto al video».
- Guion de demostración en clase: `documentacion/Demostracion.md`.
