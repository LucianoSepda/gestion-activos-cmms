# Plataforma · instrucciones de ejecución

Universidad Técnica Federico Santa María · Sede Viña del Mar · Ingeniería en Mantenimiento Industrial · Gestión de Activos ACT010-B

| | |
|---|---|
| Aplicación publicada | https://lucianosepda.github.io/gestion-activos-cmms/ |
| Repositorio (código editable) | https://github.com/LucianoSepda/gestion-activos-cmms |
| Versión evaluada | commit indicado en `entregables/LEEME.md` (sección «Versión evaluada») · `package.json` 1.0.0 · proyecto JSON v1 |

## 1. Usar la aplicación publicada (sin instalar nada)

1. Abrir https://lucianosepda.github.io/gestion-activos-cmms/ en Chrome, Edge, Firefox o Safari.
2. El caso se carga solo («Datos del caso docente»). Para usar otros archivos: **Cargar datos → Cargar mis CSV** (se procesan en el navegador; no se suben a ningún servidor).
3. **Cargar datos → Aplicar lote 07** agrega el lote a una copia del historial; **Restaurar base** lo quita. Reaplicar el lote no duplica registros.
4. **Exportar proyecto (JSON)** guarda filtros, lote, FMECA editada y programa; **Abrir proyecto (JSON)** lo recupera.
5. La vista **Validación** muestra la concordancia con los dos libros Excel (valor Excel, valor plataforma, diferencia, tolerancia y evidencia).

## 2. Ejecutar localmente desde el código

Requisitos: Node.js 20 o superior y npm.

```bash
git clone https://github.com/LucianoSepda/gestion-activos-cmms.git
cd gestion-activos-cmms
npm ci
npm run dev        # http://localhost:5173
npm test           # pruebas automáticas (Vitest)
npm run build      # verifica tipos y genera docs/
npm run preview    # sirve docs/ localmente
```

Las cifras de los entregables se regeneran con `npx vite-node scripts/cifras_verificadas.ts`.

## 3. Aplicación de escritorio (opcional)

Los instaladores **no se guardan en git** (pesan 70–175 MB). Se publican como archivos de un Release de GitHub:

| Archivo | Sistema | Estado |
|---|---|---|
| `Gestion-de-Activos-ACT010-B-1.0.0-mac-universal.dmg` | macOS (Intel y Apple Silicon) | Probado en macOS |
| `Gestion-de-Activos-ACT010-B-1.0.0-instalador-win-x64.exe` | Windows 10/11 | [PENDIENTE: probar en un Windows real] |
| `Gestion-de-Activos-ACT010-B-1.0.0-portable-win-x64.exe` | Windows 10/11, sin instalar | [PENDIENTE: probar en un Windows real] |

Enlace del Release: [PENDIENTE: crear el Release y pegar aquí el enlace]

Comando sugerido (lo ejecuta el dueño del repositorio, después de `npm run desktop:mac` y `npm run desktop:win`):

```bash
gh release create v1.0.0 dist-desktop/*.dmg dist-desktop/*.exe \
  --repo LucianoSepda/gestion-activos-cmms --title "Gestión de Activos ACT010-B 1.0.0" \
  --notes "Aplicación de escritorio. Sin firma de Apple ni de Microsoft: ver README, sección «Aplicación de escritorio»."
```

Apertura sin firma: en macOS, clic derecho → Abrir; en Windows, SmartScreen → Más información → Ejecutar de todas formas.
