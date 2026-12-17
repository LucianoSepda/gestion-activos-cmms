// Puente mínimo y de solo lectura hacia la página. No expone Node ni el sistema de archivos:
// abrir CSV/JSON usa el selector nativo de <input type="file"> y guardar usa el diálogo nativo
// de descarga configurado en main.cjs.
const { contextBridge } = require('electron');

contextBridge.exposeInMainWorld('escritorio', {
  esEscritorio: true,
  plataforma: process.platform,
});
