// Render SVG references using sharp. Does not change mobile app code.
const fs = require('node:fs');
const path = require('node:path');
const os = require('node:os');
if (process.platform === 'win32') {
  const cache = path.join(os.tmpdir(), 'campusmate-svg-font-cache');
  fs.mkdirSync(cache, { recursive: true });
  const config = path.join(cache, 'fonts.conf');
  fs.writeFileSync(config, `<?xml version="1.0"?><!DOCTYPE fontconfig SYSTEM "fonts.dtd"><fontconfig><dir>C:/Windows/Fonts</dir><cachedir>${cache.replaceAll('\\', '/')}</cachedir></fontconfig>`);
  process.env.FONTCONFIG_FILE = config;
}
const sharp = require('sharp');
const root = path.resolve(__dirname, '..');

(async () => {
  const names = fs.readdirSync(path.join(root, 'screens')).filter((n) => n.endsWith('.svg'));
  for (const name of names) {
    const input = path.join(root, 'screens', name);
    const output = name === '01-hom-nay.svg' ? 'home.png' : name.replace('.svg', '.png');
    await sharp(input, { density: 144 }).resize({ width: 824 }).png().toFile(path.join(root, 'previews', output));
  }
  for (const [input, output, width] of [
    ['campusmate-overview.svg', 'overview.png', 2332],
    ['component-library.svg', 'components.png', 1440],
    ['ui-states.svg', 'states.png', 1440],
  ]) {
    await sharp(path.join(root, input), { density: 96 }).resize({ width }).png().toFile(path.join(root, 'previews', output));
  }
  console.log('Rendered 9 screens and 3 boards to previews/.');
})().catch((error) => { console.error(error.message); process.exitCode = 1; });
