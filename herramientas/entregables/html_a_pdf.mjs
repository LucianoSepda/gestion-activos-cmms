// Convierte HTML a PDF con Chrome (playwright-core). Herramienta de desarrollo para los entregables.
// Requisitos: Google Chrome instalado y `playwright-core` disponible (npm i -D playwright-core).
// Uso: node html_a_pdf.mjs entrada.html salida.pdf [A4|A4-apaisado|16:9]
import { chromium } from 'playwright-core';
import { pathToFileURL } from 'node:url';

const [, , entrada, salida, formato = 'A4'] = process.argv;
const CHROME = process.env.CHROME ?? '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const b = await chromium.launch({ executablePath: CHROME });
const p = await b.newPage();
await p.goto(pathToFileURL(entrada).href, { waitUntil: 'networkidle' });
await p.evaluate(() => document.fonts.ready);
const opts = formato === '16:9' ? { width: '338.67mm', height: '190.5mm' } : { format: 'A4', landscape: formato === 'A4-apaisado' };
await p.pdf({ path: salida, printBackground: true, preferCSSPageSize: true, ...opts });
await b.close();
console.log('PDF:', salida);
