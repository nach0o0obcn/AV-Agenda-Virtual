// Firma local ("ad hoc") y gratuita: los Mac con chip Apple no ejecutan programas sin firma.
// En Linux usa rcodesign (variable RCODESIGN); en un Mac, el codesign del sistema.
const { execFileSync } = require('child_process'), path = require('path');
module.exports = async c => {
  if (c.electronPlatformName !== 'darwin') return;
  const app = path.join(c.appOutDir, `${c.packager.appInfo.productFilename}.app`);
  if (process.platform === 'darwin') execFileSync('codesign', ['--force', '--deep', '--sign', '-', app], { stdio: 'inherit' });
  else execFileSync(process.env.RCODESIGN || 'rcodesign', ['sign', app], { stdio: 'inherit' });
};
