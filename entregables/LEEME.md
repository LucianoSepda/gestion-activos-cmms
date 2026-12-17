# Entregables · Gestión de Activos ACT010-B

Universidad Técnica Federico Santa María · Sede Viña del Mar · Ingeniería en Mantenimiento Industrial · Gestión de Activos ACT010-B
Trabajo final «Del CMMS simulado a una plataforma de gestión de activos»

Integrantes: Luciano Sepulveda, Matías Silva, Ziomara Zamora y Ángela Valenzuela (desde `src/config/equipo.ts`).

| | |
|---|---|
| Aplicación publicada | https://lucianosepda.github.io/gestion-activos-cmms/ |
| Repositorio | https://github.com/LucianoSepda/gestion-activos-cmms |
| Versión evaluada | El último commit de `main` cuyo mensaje empieza con «E7:». Su hash se ve en `git log --oneline` o en GitHub (Commits). Para fijarla: `git tag v1.0.0-entrega <hash> && git push origin v1.0.0-entrega`. |

**Regla de cifras:** todos los documentos toman sus cifras de `00_cifras_verificadas.json`, generado por el motor de la plataforma y comparado con los libros Excel del grupo. Lo que no se pudo obtener está marcado `[PENDIENTE]`.

## Contenido

| Carpeta / archivo | Qué contiene | Exigido por |
|---|---|---|
| `00_cifras_verificadas.json` / `.md` | Cifras con valor, unidad, población, período, fuente (motor y archivo) y valor Excel, para Base y Base + lote | Base de todos los documentos (E0) |
| `01_Excel/` | Copia sin modificar de los dos libros del grupo: `01_Gestion_Activos_Excel_Base.xlsx` y `02_Gestion_Activos_Ensayo_Lote.xlsx` (SHA-256 iguales a `referencia/`) | Enunciado: «Excel validado» |
| `02_Plataforma/` | `Instrucciones_ejecucion.md`: enlace a GitHub Pages, ejecución local, pruebas y build, e instaladores (en GitHub Releases) | Enunciado: «plataforma ejecutable, código editable, instrucciones» |
| `03_Validacion/` | Tabla de concordancia Base y Base + lote (CSV y PDF), prueba del lote y capturas de Validación | Enunciado: «tabla de validación»; prueba contra Excel |
| `04_Registro_IA/` | Registro de interacciones con IA (DOCX y PDF) | Enunciado: «tres interacciones con IA» |
| `05_Informe/` | Informe final y síntesis ejecutiva de 1 página (DOCX y PDF) | Enunciado: «informe final breve» y «síntesis ejecutiva» |
| `06_Video/` | Guion del video, tabla de aportes y espacio para el archivo de video | Presentación y defensa; aporte individual |
| `07_Diapositivas/` | Presentación editable (PPTX) y PDF | Presentación |
| `08_Revision_final/` | Checklist de revisión cruzada (guía y rúbrica) | Revisión final |

Los archivos pesados (instaladores y video) no se versionan en git: van en un Release de GitHub o en la plataforma que indique el curso.
