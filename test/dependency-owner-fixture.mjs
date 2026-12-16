// Test-only host adapter: use the real dependency owner and disk policy, with
// deterministic capacity for tiny offline fixture installs. No production hook.
import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';

export function ownerFixture(host, { runningPackage } = {}) {
  const owner = pathToFileURL(path.join(host, 'src/core/ensure-dependencies.mjs')).href;
  const pressure = pathToFileURL(path.join(host, 'src/core/update-disk-pressure.mjs')).href;
  const packageRoot = runningPackage ? ', packageRoot: ' + JSON.stringify(fs.realpathSync(runningPackage)) : '';
  return `import { ensureDependencies as ensure } from ${JSON.stringify(owner)};
import { updateDiskPressure } from ${JSON.stringify(pressure)};
export const ensureDependencies = (root, options) => ensure(root, { ...options${packageRoot},
  diskPressure: (directory, options) => updateDiskPressure(directory, { ...options, free: () => 80 * 1024 ** 3 }) });
`;
}

export function writeOwnerFixture(root, host) {
  const fixture = path.join(root, 'fixture-host');
  fs.mkdirSync(path.join(fixture, 'src/core'), { recursive: true });
  fs.writeFileSync(path.join(fixture, 'package.json'), '{"name":"total-recall-brain"}');
  fs.writeFileSync(path.join(fixture, 'src/core/ensure-dependencies.mjs'), ownerFixture(host));
  return fixture;
}
