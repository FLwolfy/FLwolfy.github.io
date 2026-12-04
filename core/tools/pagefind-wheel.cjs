const { readdirSync, readFileSync, writeFileSync } = require('node:fs');
const { join } = require('node:path');
const { gunzipSync } = require('node:zlib');

function writeWheelSearchMap(publicDir) {
  const directory = join(publicDir, 'pagefind');
  const fragments = join(directory, 'fragment');
  const urls = Object.create(null);
  const signature = 'pagefind_dcd';
  function add(id, fragment) {
    const url = fragment.meta?.url || fragment.url;
    if (url) urls[id] = url;
  }
  for (const name of readdirSync(fragments)) {
    if (!name.endsWith('.pf_fragment')) continue;
    const payload = gunzipSync(readFileSync(join(fragments, name))).toString('utf8');
    if (!payload.startsWith(signature)) throw new Error('Unexpected Pagefind fragment format');
    const data = JSON.parse(payload.slice(signature.length));
    if (data.url) add(name.slice(0, -'.pf_fragment'.length), data);
    else for (const [id, fragment] of Object.entries(data)) add(id, fragment);
  }
  writeFileSync(join(directory, 'wheel-urls.json'), JSON.stringify(urls));
}

module.exports = { writeWheelSearchMap };
