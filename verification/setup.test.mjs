import test from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { environmentWithoutRtk } from './test-path.mjs';

test('RTK AC-01 setup validates the checkout and registry without RTK on PATH', () => {
  const setup = fileURLToPath(new URL('../scripts/setup.mjs', import.meta.url));
  const result = spawnSync(process.execPath, [setup], {
    env: environmentWithoutRtk(), encoding: 'utf8', shell: false
  });
  assert.equal(result.status, 0, result.stderr || result.error?.message);
  assert.match(result.stdout, /registry valid/);
  assert.match(result.stdout, /\$factory durum/);
});
