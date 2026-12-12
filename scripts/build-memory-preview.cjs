const fs = require('node:fs');
const path = require('node:path');

function buildMemoryPreview(html) {
  const flag = 'const MEMORY_STAGE_PREVIEW=false;';
  if (!html.includes(flag)) throw new Error('Missing memory preview flag');
  return html
    .replace('<head>', '<head>\n<base href="../../">')
    .replace(flag, 'const MEMORY_STAGE_PREVIEW=true;');
}

if (require.main === module) {
  const output = process.argv[2];
  if (!output) throw new Error('Missing preview output path');
  const game = fs.readFileSync(path.join(__dirname, '..', 'xiaoying-tongju-riji.html'), 'utf8');
  fs.mkdirSync(path.dirname(output), { recursive: true });
  fs.writeFileSync(output, buildMemoryPreview(game));
}

module.exports = buildMemoryPreview;
