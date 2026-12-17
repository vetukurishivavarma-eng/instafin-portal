// node render.cjs <outdir> : renders launcher PNGs for every density + a 512 preview
const puppeteer = require('../../backend/node_modules/puppeteer');
const fs = require('fs'), path = require('path');
const out = process.argv[2];
const glyph = fs.readFileSync(path.join(__dirname, 'glyph.svg'), 'utf8');
const bg = fs.readFileSync(path.join(__dirname, 'bg.svg'), 'utf8');
const uri = (s) => 'data:image/svg+xml;base64,' + Buffer.from(s).toString('base64');
const layers = (s, round, full) => `<html><body style="margin:0;background:transparent">
<div style="width:${s}px;height:${s}px;position:relative;overflow:hidden;border-radius:${round ? '50%' : full === 'legacy' ? '22%' : '0'}">
${full !== 'fg' ? `<img src="${uri(bg)}" style="position:absolute;inset:0;width:100%;height:100%">` : ''}
${full !== 'bg' ? `<img src="${uri(glyph)}" style="position:absolute;inset:0;width:100%;height:100%;${full === 'legacy' ? 'transform:scale(1.3)' : ''}">` : ''}
</div></body></html>`;
const dens = { mdpi: 1, hdpi: 1.5, xhdpi: 2, xxhdpi: 3, xxxhdpi: 4 };
(async () => {
  const b = await puppeteer.launch({ headless: 'shell', args: ['--no-sandbox'], protocolTimeout: 60000 });
  const p = await b.newPage();
  async function shot(html, s, file) {
    await p.setViewport({ width: s, height: s });
    await p.setContent(html, { waitUntil: 'load' });
    fs.mkdirSync(path.dirname(file), { recursive: true });
    await p.screenshot({ path: file, omitBackground: true, clip: { x: 0, y: 0, width: s, height: s } });
  }
  for (const [d, k] of Object.entries(dens)) {
    const dir = path.join(out, `mipmap-${d}`);
    // legacy icons: glyph scaled up a bit (no adaptive mask cropping the edges)
    await shot(layers(Math.round(48 * k), false, 'legacy'), Math.round(48 * k), path.join(dir, 'ic_launcher.png'));
    await shot(layers(Math.round(48 * k), true, 'legacy'), Math.round(48 * k), path.join(dir, 'ic_launcher_round.png'));
    await shot(layers(Math.round(108 * k), false, 'fg'), Math.round(108 * k), path.join(dir, 'ic_launcher_foreground.png'));
    await shot(layers(Math.round(108 * k), false, 'bg'), Math.round(108 * k), path.join(dir, 'ic_launcher_background.png'));
  }
  await shot(layers(512, false, 'legacy'), 512, path.join(__dirname, 'preview-512.png'));
  await b.close();
})();
