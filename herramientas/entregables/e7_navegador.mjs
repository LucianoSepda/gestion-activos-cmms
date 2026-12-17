// E7 · sitio bajo subdirectorio, proyecto JSON guardar/reabrir y reaplicar lote.
import { chromium } from 'playwright-core';
import { readFileSync } from 'node:fs';
const [, , U, DIR] = process.argv;
const b = await chromium.launch({ executablePath: '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome' });
const ctx = await b.newContext({ viewport: { width: 1440, height: 900 }, acceptDownloads: true });
const p = await ctx.newPage();
const errs = []; const fallos = [];
p.on('pageerror', (e) => errs.push(e.message)); p.on('response', (r) => { if (r.status() >= 400) fallos.push(`${r.status()} ${r.url()}`); });
const res = [];
const ok = (n, c, d = '') => { res.push({ prueba: n, ok: !!c, detalle: d }); };
const estado = async () => (await p.locator('.contextbar').innerText()).split('\n').slice(0, 3).join(' | ');
const avisos = async () => { await p.goto(U + '#/indicadores'); await p.waitForTimeout(1500); const t = await p.locator('main').innerText(); return (t.match(/Avisos cerrados\s*\n?\s*([\d.]+)/) || [])[1]; };
const panel = async () => { await p.getByRole('button', { name: 'Cargar datos' }).click(); await p.waitForTimeout(400); };
const cerrar = async () => { await p.keyboard.press('Escape'); await p.waitForTimeout(400); };

await p.goto(U + '#/resumen'); await p.waitForSelector('.contextbar', { state: 'attached' }); await p.waitForTimeout(3000);
ok('Carga bajo el subdirectorio ' + new URL(U).pathname, (await estado()).includes('Datos del caso docente'), await estado());
for (const r of ['datos', 'indicadores', 'malos-actores', 'criticidad', 'planificacion', 'economia', 'validacion']) {
  await p.goto(U + '#/' + r); await p.waitForTimeout(1200);
  ok(`Vista #/${r} abre`, (await p.locator('h1').first().innerText()).length > 0, await p.locator('h1').first().innerText());
}
await p.reload(); await p.waitForTimeout(2500);
ok('Recargar una vista (#/validacion) funciona', (await p.locator('h1').first().innerText()) === 'Validación');
const a0 = await avisos();
ok('Base: avisos cerrados', a0 === '327', a0);
await panel(); await p.getByRole('button', { name: 'Aplicar lote 07' }).click(); await p.waitForTimeout(1200); await cerrar();
const a1 = await avisos();
ok('Base + lote: avisos cerrados', a1 === '328', a1);
await panel(); await p.getByRole('button', { name: 'Aplicar lote 07' }).click(); await p.waitForTimeout(1200);
const toast = (await p.locator('.toast').allInnerTexts()).join(' '); await cerrar();
const a2 = await avisos();
ok('Reaplicar el lote no duplica', a2 === '328' && /ya está aplicado/.test(toast), `${a2} · ${toast}`);
await panel();
const [dl] = await Promise.all([p.waitForEvent('download'), p.getByRole('button', { name: 'Exportar proyecto (JSON)' }).click()]);
const ruta = `${DIR}/proyecto_prueba.json`; await dl.saveAs(ruta); await cerrar();
const js = JSON.parse(readFileSync(ruta, 'utf8'));
ok('Exportar proyecto (JSON)', js.schema && js.lote?.applied?.length === 1, `${dl.suggestedFilename()} · ${(readFileSync(ruta).length / 1024).toFixed(0)} KB · lote aplicado ${js.lote?.applied?.length}`);
await panel(); await p.getByRole('button', { name: 'Restaurar base' }).click(); await p.waitForTimeout(1000); await cerrar();
const a3 = await avisos();
ok('Restaurar base', a3 === '327', a3);
await p.reload(); await p.waitForTimeout(2500);
await panel();
await p.locator('input[type=file][accept*="json"]').setInputFiles(ruta); await p.waitForTimeout(2000); await cerrar();
const a4 = await avisos();
ok('Reabrir el proyecto JSON recupera Base + lote', a4 === '328' && (await estado()).includes('Base + lote'), `${a4} · ${await estado()}`);
ok('Sin errores de página ni recursos fallidos', errs.length === 0 && fallos.length === 0, JSON.stringify({ errs, fallos }));
console.log(JSON.stringify(res, null, 1));
await b.close(); process.exit(0);
