// Synthetic registry tarball: npm verifies the exact content from a private offline cache.
import fs from 'node:fs';
import path from 'node:path';
import { createHash } from 'node:crypto';
import { spawnSync } from 'node:child_process';
import assert from 'node:assert/strict';

export function registryFixture(repo, env, name = 'readiness-dep') {
  assert.equal(env.npm_config_offline, 'true');
  assert.ok(path.isAbsolute(env.npm_config_cache));
  const dep = path.join(repo, 'dep');
  fs.mkdirSync(dep, { recursive: true });
  fs.writeFileSync(path.join(dep, 'package.json'), JSON.stringify({ name, version: '1.0.0', main: 'index.cjs' }));
  fs.writeFileSync(path.join(dep, 'index.cjs'), 'module.exports = 42;\n');
  const npm = (args, cwd = repo) => {
    const result = spawnSync('npm', args, { cwd, env, encoding: 'utf8', timeout: 30000 });
    assert.equal(result.status, 0, result.stderr || result.error?.message);
  };
  npm(['pack', '--pack-destination', repo], dep);
  const tarball = path.join(repo, `${name}-1.0.0.tgz`);
  npm(['cache', 'add', tarball]);
  const integrity = 'sha512-' + createHash('sha512').update(fs.readFileSync(tarball)).digest('base64');
  const manifest = { name: 'fixture', version: '1.0.0', dependencies: { [name]: '1.0.0' } };
  fs.writeFileSync(path.join(repo, 'package.json'), JSON.stringify(manifest));
  fs.writeFileSync(path.join(repo, 'package-lock.json'), JSON.stringify({
    name: manifest.name, version: manifest.version, lockfileVersion: 3, requires: true,
    packages: { '': manifest, [`node_modules/${name}`]: { version: '1.0.0', resolved: `https://registry.npmjs.org/${name}/-/${name}-1.0.0.tgz`, integrity } },
  }));
}
