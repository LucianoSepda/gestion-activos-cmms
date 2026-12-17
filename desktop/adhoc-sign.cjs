// Firma ad-hoc del .app completo después de empaquetar y antes de crear el .dmg.
// No usa ningún certificado ni cuenta de Apple Developer (identidad «-»). Sin esta firma,
// macOS en Apple Silicon informa «la app está dañada» al abrir una copia descargada; con ella
// muestra el aviso estándar de desarrollador no identificado (ver README).
const { execFileSync } = require('node:child_process');
const path = require('node:path');

exports.default = async function adhocSign(context) {
  if (context.electronPlatformName !== 'darwin') return;
  const app = path.join(context.appOutDir, `${context.packager.appInfo.productFilename}.app`);
  execFileSync('codesign', ['--force', '--deep', '--sign', '-', '--timestamp=none', app], { stdio: 'inherit' });
  execFileSync('codesign', ['--verify', '--deep', '--strict', app], { stdio: 'inherit' });
  console.log(`  • firma ad-hoc aplicada  app=${path.basename(app)}`);
};
