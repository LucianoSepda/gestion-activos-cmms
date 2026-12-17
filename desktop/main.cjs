// Aplicación de escritorio · Gestión de Activos ACT010-B
// Envuelve el mismo sitio estático de docs/ (build de Vite con base './' y navegación por hash).
// No hay servidor de cálculo: todo se procesa en la ventana, igual que en GitHub Pages.
const { app, BrowserWindow, Menu, dialog, protocol, session, shell } = require('electron');
const path = require('node:path');
const fs = require('node:fs/promises');

const SITE_DIR = path.join(__dirname, '..', 'docs');
const SCHEME = 'app';
const ORIGIN = `${SCHEME}://bundle`;
const TITLE = `Gestión de Activos ACT010-B · v${app.getVersion()}`;

// El User-Agent incluye el nombre de la app («Gestión…»); los encabezados HTTP solo admiten
// Latin-1 y protocol.handle fallaría (net::ERR_UNEXPECTED). Se normaliza a ASCII.
app.userAgentFallback = app.userAgentFallback.normalize('NFD').replace(/[^\x20-\x7E]/g, '');

// file:// no permite fetch() de los CSV; un protocolo propio sirve docs/ como si fuera un sitio.
protocol.registerSchemesAsPrivileged([{ scheme: SCHEME, privileges: { standard: true, secure: true, supportFetchAPI: true, corsEnabled: true, stream: true } }]);

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.csv': 'text/csv; charset=utf-8',
  '.txt': 'text/plain; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.woff2': 'font/woff2',
  '.woff': 'font/woff',
  '.ico': 'image/x-icon',
};

function serveSite() {
  // Lee el archivo y responde con su tipo MIME. (net.fetch de file:// falla con los
  // módulos «crossorigin» que genera Vite: net::ERR_UNEXPECTED.)
  protocol.handle(SCHEME, async (request) => {
    if (process.env.GA_DEBUG) console.log('[app://]', request.method, request.url);
    const url = new URL(request.url);
    const rel = decodeURIComponent(url.pathname === '/' ? '/index.html' : url.pathname);
    const file = path.normalize(path.join(SITE_DIR, rel));
    // Impide salir de docs/ con rutas relativas.
    if (!file.startsWith(SITE_DIR + path.sep)) return new Response('Prohibido', { status: 403 });
    try {
      const body = await fs.readFile(file);
      return new Response(body, { status: 200, headers: { 'content-type': MIME[path.extname(file).toLowerCase()] ?? 'application/octet-stream', 'access-control-allow-origin': ORIGIN } });
    } catch {
      // Igual que un sitio estático: un CSV original ausente responde 404 y la app usa la vista previa.
      return new Response('No encontrado', { status: 404 });
    }
  });
}

function buildMenu() {
  const isMac = process.platform === 'darwin';
  const template = [
    ...(isMac ? [{ label: app.name, submenu: [{ role: 'about', label: 'Acerca de Gestión de Activos' }, { type: 'separator' }, { role: 'hide', label: 'Ocultar' }, { role: 'hideOthers', label: 'Ocultar otras' }, { type: 'separator' }, { role: 'quit', label: 'Salir' }] }] : []),
    { label: 'Archivo', submenu: [isMac ? { role: 'close', label: 'Cerrar ventana' } : { role: 'quit', label: 'Salir' }] },
    { label: 'Edición', submenu: [{ role: 'undo', label: 'Deshacer' }, { role: 'redo', label: 'Rehacer' }, { type: 'separator' }, { role: 'cut', label: 'Cortar' }, { role: 'copy', label: 'Copiar' }, { role: 'paste', label: 'Pegar' }, { role: 'selectAll', label: 'Seleccionar todo' }] },
    { label: 'Ver', submenu: [{ role: 'resetZoom', label: 'Tamaño real' }, { role: 'zoomIn', label: 'Acercar' }, { role: 'zoomOut', label: 'Alejar' }, { type: 'separator' }, { role: 'togglefullscreen', label: 'Pantalla completa' }, ...(app.isPackaged ? [] : [{ type: 'separator' }, { role: 'reload' }, { role: 'toggleDevTools' }])] },
  ];
  Menu.setApplicationMenu(Menu.buildFromTemplate(template));
}

function createWindow() {
  const win = new BrowserWindow({
    width: 1440,
    height: 900,
    minWidth: 1024,
    minHeight: 700,
    title: TITLE,
    backgroundColor: '#f6f8fa',
    show: false,
    webPreferences: {
      preload: path.join(__dirname, 'preload.cjs'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
      spellcheck: false,
      devTools: !app.isPackaged,
    },
  });
  // El título de la ventana conserva el nombre de la app y su versión.
  win.on('page-title-updated', (e) => e.preventDefault());
  win.once('ready-to-show', () => win.show());
  // Enlaces externos (p. ej. repositorio) en el navegador del sistema; nunca otra ventana con la app.
  win.webContents.setWindowOpenHandler(({ url }) => {
    if (/^https?:/i.test(url)) shell.openExternal(url);
    return { action: 'deny' };
  });
  win.webContents.on('will-navigate', (e, url) => {
    if (!url.startsWith(ORIGIN)) {
      e.preventDefault();
      if (/^https?:/i.test(url)) shell.openExternal(url);
    }
  });
  if (process.env.GA_DEBUG) win.webContents.on('console-message', (_e, _l, msg) => console.log('[ventana]', msg.slice(0, 200)));
  win.loadURL(`${ORIGIN}/index.html#/resumen`);
  return win;
}

app.whenReady().then(() => {
  serveSite();
  buildMenu();
  // «Descargar CSV» y «Exportar proyecto (JSON)» abren el diálogo nativo de Guardar.
  session.defaultSession.on('will-download', (_e, item, wc) => {
    const win = BrowserWindow.fromWebContents(wc);
    const name = item.getFilename();
    const ext = path.extname(name).slice(1).toLowerCase();
    const filters = ext === 'json' ? [{ name: 'Proyecto JSON', extensions: ['json'] }] : ext === 'csv' ? [{ name: 'CSV', extensions: ['csv'] }] : [];
    const target = dialog.showSaveDialogSync(win, { title: 'Guardar archivo', defaultPath: path.join(app.getPath('documents'), name), filters });
    if (target) item.setSavePath(target);
    else item.cancel();
  });
  createWindow();
  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) createWindow();
  });
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') app.quit();
});
