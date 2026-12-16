import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';

const walk = (d) => readdirSync(d).flatMap((n) => (statSync(join(d, n)).isDirectory() ? walk(join(d, n)) : [join(d, n).replaceAll('\\', '/')]));
test('el shell del service worker incluye todo lo que publica la app', () => {
  const sw = readFileSync('sw.js', 'utf8');
  const shell = [...sw.matchAll(/^\s+'([^']+)',$/gm)].map((m) => m[1]);
  for (const f of ['css', 'js', 'icons'].flatMap(walk)) assert.ok(shell.includes(f), `falta en SHELL: ${f}`);
  for (const f of ['index.html', 'manifest.webmanifest']) assert.ok(shell.includes(f), f);
  for (const f of shell.filter((x) => x !== './')) assert.ok(statSync(f).isFile(), `SHELL apunta a un fichero inexistente: ${f}`);
  const pkg = JSON.parse(readFileSync('package.json', 'utf8'));
  assert.match(sw, new RegExp(`const VERSION = '${pkg.version}'`));
});
