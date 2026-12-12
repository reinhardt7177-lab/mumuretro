// Run after build-web.cjs. Checks both entry points without contacting analytics.
const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');
const assert = require('node:assert/strict');
const root = path.join(__dirname, '..');
const dist = path.join(root, 'dist');
const manifest = JSON.parse(fs.readFileSync(path.join(dist, 'assets/release.json'), 'utf8'));
const worker = 'https://mumu-visit-counter.reinhardt7177.workers.dev';
const tag = '<script defer src="' + worker + '/counter.js" data-app="mumuretro" data-api="' + worker + '"></script>';
const entries = ['index.html', 'fire-trial.html'];
for (const entry of entries) {
  const html = fs.readFileSync(path.join(dist, entry), 'utf8').replace(/<!--[\s\S]*?-->/g, '');
  const tags = html.match(/<script\b[^>]*\bcounter\.js[^>]*>\s*<\/script>/gi) || [];
  assert.deepEqual(tags, [tag], entry + ' needs one deferred mumuretro counter');
  assert.ok(html.indexOf(tag) < html.indexOf('</body>'), entry + ' counter must be inside the body');
}

function filesAt(dir, rel = '') {
  return fs.readdirSync(path.join(dir, rel), { withFileTypes: true }).flatMap(e => {
    const name = path.posix.join(rel, e.name);
    if (e.isDirectory()) return filesAt(dir, name);
    assert.ok(e.isFile(), 'Unexpected link or device ' + name);
    return [name];
  });
}
const inputs = entries.concat(...['src', 'assets', 'vendor'].map(dir => filesAt(root, dir))).sort();
assert.deepEqual(Object.keys(manifest.files).sort(), inputs, 'Manifest must cover every runtime input');
assert.deepEqual(filesAt(dist).sort(), [...inputs, 'assets/release.json'].sort(), 'Unexpected build output');
for (const name of inputs) {
  const bytes = fs.readFileSync(path.join(dist, name));
  assert.equal(crypto.createHash('sha256').update(bytes).digest('hex'), manifest.files[name], name);
}
console.log('PASS both visit tags and ' + inputs.length + ' published file hashes');
