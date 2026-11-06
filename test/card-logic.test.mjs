import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

test('code-quality card face defines element and contains zero template artifacts', () => {
  const cardPath = path.resolve(__dirname, '..', 'ui', 'card.js');
  const source = fs.readFileSync(cardPath, 'utf8');

  // Verify custom element definition
  assert.ok(source.includes("customElements.define('tr-code-quality-card'"), 'Defines tr-code-quality-card');

  // Verify template classes are eradicated
  assert.ok(!source.includes('telemetry-row'), 'Must not contain .telemetry-row metric strip');
  assert.ok(!source.includes('terminal-deck'), 'Must not contain .terminal-deck');
  assert.ok(!source.includes('terminal-readout'), 'Must not contain .terminal-readout');
  assert.ok(!source.includes('id="card-out"'), 'Must not contain #card-out text sink');

  // Verify bespoke functional components exist
  assert.ok(source.includes('wordmark-badge'), 'Includes Nitpicker wordmark');
  assert.ok(source.includes('gate-grid'), 'Includes Gate Matrix grid');
  assert.ok(source.includes('violations-box'), 'Includes structured violation browser');
  assert.ok(source.includes('prefers-reduced-motion'), 'Includes reduced motion styling');
  assert.ok(source.includes('min-height: 44px'), 'Includes 44px minimum touch targets');
});
