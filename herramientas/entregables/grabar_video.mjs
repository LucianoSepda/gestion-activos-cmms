// Graba la demostración de la plataforma (sin audio) siguiendo entregables/06_Video/Guion_video.md.
// Cada escena empieza en el minuto del guion; el equipo agrega las voces encima.
// Uso: node grabar_video.mjs <url_app> <dir_laminas_png> <dir_salida>
// Requisitos: Google Chrome, playwright-core y ffmpeg (Homebrew). Captura con CDP (Page.startScreencast) a 25 fps → MP4 H.264.
import { chromium } from 'playwright-core';
import { writeFileSync, mkdirSync } from 'node:fs';
import { spawn } from 'node:child_process';
import { pathToFileURL } from 'node:url';

const [, , U, LAM, OUT] = process.argv;
mkdirSync(OUT, { recursive: true });
const VW = 1600, VH = 900, FPS = 25;
const FFMPEG = process.env.FFMPEG ?? '/opt/homebrew/bin/ffmpeg';
const b = await chromium.launch({ executablePath: '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome' });
const ctx = await b.newContext({ viewport: { width: VW, height: VH }, deviceScaleFactor: 1.2 });

// Cursor visible (la captura sin interfaz no dibuja el puntero del sistema).
await ctx.addInitScript(() => {
  const add = () => {
    if (document.getElementById('__cur')) return;
    const c = document.createElement('div');
    c.id = '__cur';
    c.style.cssText = 'position:fixed;left:-40px;top:-40px;width:22px;height:22px;border-radius:50%;background:rgba(240,168,24,.55);border:3px solid #D00C24;z-index:2147483647;pointer-events:none;transition:left .7s ease,top .7s ease,transform .15s;transform:translate(-50%,-50%)';
    document.documentElement.appendChild(c);
    window.__mv = (x, y) => { c.style.left = x + 'px'; c.style.top = y + 'px'; };
    window.__clk = () => { c.style.transform = 'translate(-50%,-50%) scale(1.6)'; setTimeout(() => (c.style.transform = 'translate(-50%,-50%)'), 180); };
  };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', add); else add();
});

const p = await ctx.newPage();
// Grabación: último fotograma del screencast, escrito a ritmo fijo en ffmpeg.
const VIDEO = `${OUT}/Video_demo_sin_audio.mp4`;
const ff = spawn(FFMPEG, ['-y', '-loglevel', 'error', '-f', 'image2pipe', '-c:v', 'mjpeg', '-framerate', String(FPS), '-i', '-', '-vf', 'scale=1920:1080:force_original_aspect_ratio=decrease,pad=1920:1080:(ow-iw)/2:(oh-ih)/2:white,format=yuv420p', '-c:v', 'libx264', '-preset', 'medium', '-crf', '20', '-r', String(FPS), '-movflags', '+faststart', VIDEO], { stdio: ['pipe', 'inherit', 'inherit'] });
const cdp = await ctx.newCDPSession(p);
let ultimo = null;
cdp.on('Page.screencastFrame', async (f) => { ultimo = Buffer.from(f.data, 'base64'); try { await cdp.send('Page.screencastFrameAck', { sessionId: f.sessionId }); } catch {} });
await cdp.send('Page.startScreencast', { format: 'jpeg', quality: 92, maxWidth: 1920, maxHeight: 1080, everyNthFrame: 1 });
await p.setContent('<html><body style="background:#fff"></body></html>');
await p.waitForTimeout(500);
let escritos = 0;
const t0 = Date.now();
const reloj = setInterval(() => {
  const debe = Math.floor(((Date.now() - t0) / 1000) * FPS);
  while (ultimo && escritos < debe) { ff.stdin.write(ultimo); escritos++; }
}, 1000 / FPS);
const marcas = [];
const seg = () => (Date.now() - t0) / 1000;
const mmss = (s) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
const marca = (txt) => { marcas.push([seg(), txt]); console.log(mmss(seg()), txt); };
const pausa = (ms) => p.waitForTimeout(ms);
const ENSAYO = !!process.env.ENSAYO;
const hasta = async (s) => { if (ENSAYO) return; const r = s - seg(); if (r > 0) await pausa(r * 1000); else if (r < -2) console.log(`  (desfase ${(-r).toFixed(1)} s en ${mmss(s)})`); };

const lamina = async (n) => { await p.goto(pathToFileURL(`${LAM}/l_${n}.png`).href); await p.addStyleTag({ content: 'html,body{margin:0;background:#fff;height:100%}img{width:100vw;height:100vh;object-fit:contain;display:block}' }); };
const cartel = async (titulo, texto) => {
  await p.setContent(`<html><body style="margin:0;height:100vh;display:flex;align-items:center;justify-content:center;background:#F6F8FA;font-family:Arial">
  <div style="max-width:1100px;border:4px dashed #00609A;border-radius:18px;padding:48px 56px;background:#fff">
  <div style="color:#D00C24;font-weight:700;font-size:22px;letter-spacing:.05em">INSERTAR TOMA DEL EQUIPO</div>
  <h1 style="color:#00609A;font-size:44px;margin:12px 0 16px">${titulo}</h1><p style="font-size:26px;color:#1B2733;line-height:1.4">${texto}</p></div></body></html>`);
};
const ir = async (r) => { if (!(await p.locator('.contextbar').count())) await p.goto('about:blank'); await p.goto(U + '#/' + r); await p.waitForSelector('.contextbar', { state: 'attached' }); await p.evaluate(() => window.scrollTo(0, 0)); await pausa(1200); };
const fallos = [];
const seguro = (fn) => async (...a) => { try { return await fn(...a); } catch (e) { fallos.push(`${mmss(seg())} ${String(e.message).split('\n')[0]}`); console.log('  FALLA', String(e.message).split('\n')[0]); } };
const mover0 = async (loc) => { await loc.scrollIntoViewIfNeeded({ timeout: 8000 }); const bb = await loc.boundingBox(); if (bb) await p.evaluate(([x, y]) => window.__mv?.(x, y), [bb.x + bb.width / 2, bb.y + bb.height / 2]); await pausa(850); };
const mover = seguro(async (loc) => mover0(loc));
const clic = seguro(async (loc) => { await mover0(loc); await p.evaluate(() => window.__clk?.()); await loc.click({ timeout: 8000 }); await pausa(600); });
const verArriba = seguro(async (loc) => { await loc.evaluate((el) => el.scrollIntoView({ behavior: 'smooth', block: 'start' })); await pausa(1300); });
const verCentro = seguro(async (loc) => { await loc.evaluate((el) => el.scrollIntoView({ behavior: 'smooth', block: 'center' })); await pausa(1300); });
const bajar = async (px) => { await p.mouse.wheel(0, px); await pausa(900); };
const card = (t) => p.locator(`section.card[aria-label="${t}"]`).first();
const panel = async () => { await clic(p.getByRole('button', { name: 'Cargar datos' })); };
const cerrar = async () => { await p.keyboard.press('Escape'); await pausa(500); };

// ---------- 0:00–1:00 · Problema, objetivo y alcance ----------
await lamina(1); marca('Lámina 1: problema, objetivo y alcance');
await hasta(25); await ir('resumen'); marca('Plataforma publicada · Resumen');
await hasta(32); await mover(p.locator('.contextbar .chip').nth(0)); marca('Período 01/01/2025–31/12/2025');
await hasta(40); await mover(p.locator('.contextbar .chip').nth(1)); marca('Estado: Base');
await hasta(47); await mover(p.locator('.contextbar .chip').nth(2)); marca('Origen: Datos del caso docente');
await hasta(53); await mover(p.getByText('Intervención propuesta').first()); marca('Intervención propuesta: U-100-K-008 · Falla sello');

// ---------- 1:00–3:00 · Calidad, OT de origen e indicador contra Excel ----------
await hasta(60); await cartel('Excel · hoja Control_Datos y Exclusiones', 'Mostrar el filtro y las 106 OT con fin anterior al inicio (Exclusiones), y la detención de la cohorte en Control_Datos!C14 = 2.580,5 h. Duración sugerida: 40 s.'); marca('[Insertar toma de Excel: Control_Datos y Exclusiones]');
await hasta(100); await ir('datos'); marca('Datos · calidad del historial');
await verArriba(card('Calidad del historial'));
await hasta(110); await clic(card('Calidad del historial').getByRole('button', { name: 'Exclusiones' })); marca('Filtro: Exclusiones (fin anterior al inicio)');
await hasta(118); await clic(card('Calidad del historial').getByRole('button', { name: /Ver registro original/ }).first()); marca('Registro excluido: fila original y copia tipificada');
await bajar(350);
await hasta(140); await ir('indicadores'); marca('Indicadores · cohorte correctiva cerrada 2025');
await hasta(146); await clic(p.getByRole('button', { name: /Ver fórmula de Horas de detención/ }).first()); marca('Horas de detención: fórmula, numerador, denominador y registros');
await hasta(160); await bajar(300);
await hasta(172); await bajar(300);
await hasta(178); await cerrar();

// ---------- 3:00–5:00 · Pareto, Jack Knife, criticidad y prioridad ----------
await hasta(180); await ir('malos-actores'); marca('Malos actores · Pareto por frecuencia');
await hasta(192); await clic(p.getByRole('tab', { name: 'Detención' }).first()); marca('Pareto por detención: Vibración alta pasa a 1.ª');
await hasta(206); await clic(p.getByRole('tab', { name: 'Costo' }).first()); marca('Pareto por costo');
await hasta(216); await clic(p.getByRole('tab', { name: 'Frecuencia' }).first());
await hasta(222); await verArriba(card('Jack Knife')); await clic(card('Jack Knife').getByRole('button', { name: 'Planta' })); await verCentro(card('Jack Knife').locator('.js-plotly-plot').first()); marca('Jack Knife de planta: cortes N/Q y D/N');
await hasta(242); await clic(card('Jack Knife').getByRole('button', { name: /Bomba/ }).first()); await verCentro(card('Jack Knife').locator('.js-plotly-plot').first()); marca('Jack Knife de bombas centrífugas');
await hasta(262); await ir('criticidad'); await verArriba(card('Matriz de riesgo 5 × 5')); marca('Criticidad · matriz 5 × 5');
await hasta(270); await mover(card('Matriz de riesgo 5 × 5').getByText(/U-100-K-/).first()); marca('U-100-K-008: riesgo 15, seguridad 5 → escalar');
await hasta(282); await mover(card('Matriz de riesgo 5 × 5').getByText(/U-600-P-/).first()); marca('U-600-P-009: riesgo 20 por frecuencia');
await hasta(290); await verArriba(card('Lectura de la matriz')); marca('Lectura de la matriz y escalamiento');

// ---------- 5:00–7:00 · FMECA, ruta RCM, acción, recursos y seguimiento ----------
await hasta(300); await clic(p.getByRole('button', { name: /^K08-02/ }).first()); marca('FMECA K08-02');
await verArriba(p.getByRole('button', { name: /^K08-02/ }).first());
await hasta(315); await verArriba(p.locator('h3', { hasText: 'Ruta RCM II' })); marca('Ruta RCM II K08-02: H No → rama H');
await hasta(328); await bajar(260); marca('H1, H2, H3: No');
await hasta(340); await bajar(260); marca('H4 Sí provisional → búsqueda de fallas; criterio del diagrama');
await hasta(352); await bajar(260);
await hasta(362); await verArriba(p.getByRole('heading', { name: 'Del ID a la acción y el seguimiento' })); marca('Del ID a la acción y el seguimiento');
await hasta(375); await ir('planificacion'); await verArriba(p.locator('section.card', { hasText: 'OT_Detalle' }).first()); marca('OT detallada TF-06: alcance, recursos, aceptación; retenida por permiso');
await hasta(392); await bajar(300);
await hasta(400); await ir('economia'); await verArriba(card('Fichas de seguimiento')); marca('Fichas de seguimiento: línea base y meta (estimación)');

// ---------- 7:00–10:00 · Carga base, filtro y lote ----------
await hasta(420); await ir('resumen'); await panel(); marca('Cargar datos');
await hasta(426);
for (let i = 0; i < 3; i++) {
  await clic(p.getByRole('button', { name: 'Cargar caso' })); await pausa(1500);
  const aviso = (await p.locator('.toast').allInnerTexts()).join(' ');
  if (!/sin \d+ fuente/.test(aviso)) break;
  console.log('  reintento Cargar caso:', aviso);
}
marca('Cargar caso (Base)'); await cerrar();
await hasta(436); await ir('indicadores'); marca('Indicadores Base: 327 avisos');
await hasta(446); await mover(p.getByLabel('Familia')); await seguro(() => p.getByLabel('Familia').selectOption({ label: 'Bomba centrífuga' }, { timeout: 8000 }))(); marca('Filtro Familia = Bomba centrífuga');
await hasta(468); await mover(p.getByLabel('Familia')); await seguro(() => p.getByLabel('Familia').selectOption({ index: 0 }, { timeout: 8000 }))(); marca('Filtro Familia = Todas');
await hasta(480); await ir('datos'); await verArriba(card('Lote de prueba 07')); marca('Predicción del lote antes de aplicar');
await hasta(510); await panel(); await clic(p.getByRole('button', { name: 'Aplicar lote 07' })); marca('Aplicar lote 07'); await cerrar();
await hasta(518); await verArriba(card('Lote de prueba 07')); marca('Efecto por fila: ingresa, fuera, pendiente, duplicado');
await hasta(540); await bajar(380); marca('Antes y después: 327 → 328 avisos, 2.580,5 → 2.586,5 h');
await hasta(560); await bajar(300); marca('Pilotos sin cambio (CSV 02 y 03)');
await hasta(575); await panel(); await clic(p.getByRole('button', { name: 'Aplicar lote 07' })); marca('Reaplicar el lote: no duplica'); await cerrar();
await hasta(586); await ir('validacion'); marca('Validación: concordancia Base y Base + lote');
await hasta(594); await clic(p.getByRole('button', { name: 'Excel Ensayo Lote' })); marca('Controles del libro Ensayo Lote');

// ---------- 10:00–12:00 · Recomendación, beneficio, límite y uso de IA ----------
await hasta(600); await ir('economia'); await verArriba(p.locator('section.card', { hasText: 'Cascada de pérdidas' }).first()); marca('Cascada: beneficio neto estimado negativo');
await hasta(630); await ir('validacion'); await verArriba(card('Registro de uso de IA')); marca('Registro de uso de IA');
await hasta(660); await lamina(9); marca('Lámina 9: recomendación y límites');
await hasta(690); await lamina(10); marca('Lámina 10: uso de IA y aportes');
await hasta(720); marca('Fin');

clearInterval(reloj);
await cdp.send('Page.stopScreencast').catch(() => {});
ff.stdin.end();
await new Promise((r) => ff.on('close', r));
const video = VIDEO;
await ctx.close(); await b.close();
writeFileSync(`${OUT}/marcas.json`, JSON.stringify({ video, marcas, fallos }, null, 1));
console.log('fallos:', fallos);
console.log('video:', video);
process.exit(0);
