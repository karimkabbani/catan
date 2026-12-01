#!/usr/bin/env bash
# Builds prototype/_a.html: the standalone build + CATAN._ev(src) (evals inside the app closure) + the device hooks.
# Never ship it (prototype/_*.html is gitignored).
set -e
HERE="$(cd "$(dirname "$0")" && pwd)"; P="$HERE/../../../prototype"
(cd "$P" && node build.mjs >/dev/null)
node - "$HERE/.." "$P" <<'JS'
const fs = require('fs'), path = require('path'), [dev, P] = process.argv.slice(2);
const rd = (f) => fs.readFileSync(f, 'utf8'), strip = (s) => s.replace(/^window\.CATAN = \{\s*/, '');
const hooks = 'window.CATAN = { _ev: (s) => eval(s), ' + strip(rd(path.join(dev, 'hookAll.txt'))) + strip(rd(path.join(dev, 'hookP.txt'))) + rd(path.join(dev, 'hookX.txt'));
const std = rd(path.join(P, 'catan-standalone.html'));
if (std.split('window.CATAN = {').length !== 2) throw new Error('expected one window.CATAN = {');
fs.writeFileSync(path.join(P, '_a.html'), std.replace('window.CATAN = {', () => hooks));
console.log('built', path.join(P, '_a.html'));
JS
