// Exercise the actual release builder from a clean checkout and a dirty dist.
const assert = require('node:assert/strict');
const fs = require('node:fs/promises');
const path = require('node:path');
const os = require('node:os');
const { execFileSync } = require('node:child_process');

async function check() {
  const temp = await fs.realpath(os.tmpdir());
  const cwd = await fs.mkdtemp(path.join(temp, '무무-빌드-'));
  assert.equal(path.dirname(cwd), temp);
  try {
    for (const dir of ['tools', 'src/world', 'assets', 'vendor']) {
      await fs.mkdir(path.join(cwd, dir), { recursive: true });
    }
    await fs.copyFile(path.join(__dirname, 'build-web.cjs'), path.join(cwd, 'tools/build-web.cjs'));
    for (const file of ['classic.html','index.html', 'fire-trial.html', 'src/world/바람.js']) {
      await fs.writeFile(path.join(cwd, file), '바람고개\r\n');
    }
    const output = path.join(cwd, 'dist');
    const run = async () => {
      execFileSync(process.execPath, ['tools/build-web.cjs'], { cwd });
      return JSON.parse(await fs.readFile(path.join(output, 'assets/release.json'), 'utf8')).files;
    };
    const first = await run();
    assert.equal(await fs.readFile(path.join(output, 'src/world/바람.js'), 'utf8'), '바람고개\n');
    await fs.writeFile(path.join(output, 'stale.txt'), 'old');
    assert.deepEqual(await run(), first);
    await assert.rejects(fs.access(path.join(output, 'stale.txt')), { code: 'ENOENT' });
    console.log('PASS clean and repeat builds in a Korean path');
  } finally {
    await fs.rm(cwd, { recursive: true, force: true });
  }
}
check().catch(error => { console.error(error); process.exitCode = 1; });
