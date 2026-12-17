# Generadores de entregables

Regeneran `entregables/` desde el motor y los libros Excel. Requieren Node (proyecto), Python 3 con `python-docx`, `python-pptx`, `openpyxl`, `pypdf` y `Pillow`, Google Chrome y `playwright-core` (para PDF y capturas). No forman parte de la aplicación publicada.

| Paso | Comando | Produce |
|---|---|---|
| E0 | `npx vite-node scripts/cifras_verificadas.ts` | `00_cifras_verificadas.json` / `.md` |
| E2 | `npx vite-node scripts/tabla_concordancia.ts <html>` y `node html_a_pdf.mjs <html> <pdf> A4-apaisado` | `03_Validacion/Tabla_concordancia.csv` / `.pdf` |
| E2 | `python3 prueba_lote.py` | `03_Validacion/Prueba_lote.md` |
| E3 | `python3 registro_ia.py <html>` + `html_a_pdf.mjs` | `04_Registro_IA/Registro_IA.docx` / `.pdf` |
| E4 | `python3 informe.py <dir_html>` + `html_a_pdf.mjs` | `05_Informe/*.docx` / `.pdf` |
| E5 | `python3 video.py` | `06_Video/Guion_video.md`, `Tabla_aportes.xlsx` |
| E6 | `python3 diapositivas.py <dir_tmp>`; PDF exportado con Microsoft PowerPoint | `07_Diapositivas/*.pptx` / `.pdf` |
| E7 | `python3 verificar_cifras.py`; `node e7_navegador.mjs <url> <dir>` | `08_Revision_final/Verificacion_cifras.md` |

`cifras.py` es el único punto de lectura de cifras; `doc.py` escribe el mismo contenido en DOCX y en HTML (para el PDF). `pdf2png.swift` convierte un PDF a imágenes para revisar láminas (macOS).
