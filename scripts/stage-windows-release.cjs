const assert = require('node:assert/strict');
const crypto = require('node:crypto');
const fs = require('node:fs');
const path = require('node:path');
const { execFileSync } = require('node:child_process');
const { version } = require('../package.json');
const git = (...args) => execFileSync('git', args, {encoding:'utf8'}).trim();
const sha = file => crypto.createHash('sha256').update(fs.readFileSync(file)).digest('hex');

module.exports = function stage(setup) {
  assert.equal(git('status','--porcelain'), '', 'Source non gelée');
  const commit = git('rev-parse','HEAD');
  const { releaseDate } = require('tsx/cjs/api').require('../src/app-release.ts', __filename);
  assert.equal(require('../package-lock.json').packages[''].version, version);
  const name = path.basename(setup);
  assert.equal(name, 'Textotheque-Inno-' + version + '-x64.exe');
  const output = path.resolve('dist-release', 'Inno-' + version + '-' + commit.slice(0,12));
  fs.mkdirSync('dist-release', {recursive:true});
  fs.mkdirSync(output);
  const file = path.join(output, name);
  fs.copyFileSync(setup, file, fs.constants.COPYFILE_EXCL);
  const sha256 = sha(file);
  assert.equal(sha256, sha(setup));
  const manifest = { version, releaseDate, arch:'x64', engine:'Inno Setup', commit, dirty:false,
    builtAt:new Date().toISOString(), name, bytes:fs.statSync(file).size, sha256 };
  fs.writeFileSync(path.join(output, 'manifest.json'), JSON.stringify(manifest,null,2)+'\n');
  fs.writeFileSync(path.join(output, 'SHA256SUMS.txt'), sha256+'  '+name+'\n');
  console.log(output, manifest);
};
