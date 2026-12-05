#!/usr/bin/env node
'use strict';

/**
 * Heaven-Md preflight check.
 *
 *   npm run doctor
 *
 * Verifies the things that usually explain "installs but does not connect":
 * Node version, installed dependencies, sqlite, writable folders, symlink
 * support (node-gyp needs it; Android shared storage lacks it), and network
 * reachability for WhatsApp / npm / GitHub. No network secrets are printed.
 */

const fs = require('fs');
const os = require('os');
const path = require('path');
const https = require('https');

const ROOT = path.join(__dirname, '..');
const results = [];

const add = (level, name, msg) => results.push({ level, name, msg });
const ok = (n, m) => add('OK', n, m);
const warn = (n, m) => add('WARN', n, m);
const fail = (n, m) => add('FAIL', n, m);

const exists = p => { try { fs.accessSync(p, fs.constants.F_OK); return true; } catch { return false; } };

function canRequire(id) {
  try { require.resolve(id, { paths: [ROOT] }); return true; } catch { return false; }
}

function loads(id) {
  try { require(id); return true; } catch { return false; }
}

function ping(url, timeoutMs = 6000) {
  return new Promise(resolve => {
    let done = false;
    const finish = v => { if (!done) { done = true; resolve(v); } };
    const req = https.get(url, { timeout: timeoutMs }, res => { res.resume(); finish(res.statusCode); });
    req.on('timeout', () => { req.destroy(); finish(null); });
    req.on('error', () => finish(null));
  });
}

function checkWritable(dir) {
  try {
    fs.mkdirSync(dir, { recursive: true });
    const probe = path.join(dir, '.heaven-write-test');
    fs.writeFileSync(probe, 'x');
    fs.unlinkSync(probe);
    return true;
  } catch { return false; }
}

function checkSymlink(dir) {
  const src = path.join(dir, '.heaven-symlink-src');
  const dst = path.join(dir, '.heaven-symlink-dst');
  try {
    fs.writeFileSync(src, 'x');
    try { fs.unlinkSync(dst); } catch {}
    fs.symlinkSync(src, dst);
    const ok = fs.readFileSync(dst, 'utf8') === 'x';
    return ok;
  } catch { return false; }
  finally {
    try { fs.unlinkSync(dst); } catch {}
    try { fs.unlinkSync(src); } catch {}
  }
}

async function main() {
  // Node version
  const [maj, min] = process.versions.node.split('.').map(Number);
  if (maj > 22 || (maj === 22 && min >= 5)) ok('node', process.versions.node);
  else fail('node', `${process.versions.node} (need Node.js >= 22.5, run: pkg install nodejs)`);

  // Platform / arch
  ok('platform', `${process.platform} ${process.arch}`);
  const shared = /^\/(storage|sdcard)\b/.test(ROOT);
  if (shared) warn('storage', `project on Android shared storage (${ROOT}); see shared-storage notes`);
  else ok('storage', ROOT);

  // Dependencies
  let pkg;
  try { pkg = JSON.parse(fs.readFileSync(path.join(ROOT, 'package.json'), 'utf8')); }
  catch (e) { pkg = null; }
  if (!pkg) { fail('package.json', 'cannot read'); }
  else {
      const required = Object.keys(pkg.dependencies || {});
    const optional = Object.keys(pkg.optionalDependencies || {});
    if (!exists(path.join(ROOT, 'node_modules'))) {
      fail('node_modules', 'not installed, run: npm install');
    } else {
      const has = n => exists(path.join(ROOT, 'node_modules', n));
      const missingRequired = required.filter(n => !has(n));
      const missingOptional = optional.filter(n => !has(n));
      if (missingRequired.length === 0) ok('dependencies', `${required.length} required packages present`);
      else fail('dependencies', `${missingRequired.length} missing: ${missingRequired.slice(0, 8).join(', ')}${missingRequired.length > 8 ? ', ...' : ''}`);
      if (missingOptional.length) warn('optional', `${missingOptional.join(', ')} not installed; optional features are disabled`);
    }
  }

  // Core runtime modules
  for (const m of ['@whiskeysockets/baileys', 'pino', 'express', 'qrcode', 'simple-git']) {
    if (!canRequire(m)) fail(`require:${m}`, 'not installed');
  }

  // node:sqlite (Baileys session/store)
  try { const { DatabaseSync } = require('node:sqlite'); new DatabaseSync(':memory:'); ok('node:sqlite', 'ok'); }
  catch { warn('node:sqlite', 'unavailable, in-memory fallback will be used'); }

  // Native modules (optional but affect features)
  if (loads('sharp')) ok('sharp', 'ok'); else warn('sharp', 'not loadable; image resizing disabled');
  if (loads('canvas')) ok('canvas', 'ok'); else warn('canvas', 'not built; .ttp/.say stickers disabled');
  ok('jimp', loads('jimp') ? 'ok' : 'not loadable');

  // Writable folders
  for (const dir of [path.join(ROOT, 'temp'), path.join(ROOT, 'lib', 'Heaven_Baileys'), ROOT]) {
    if (checkWritable(dir)) ok('writable', dir);
    else fail('writable', `${dir} not writable`);
  }

  // Symlinks (node-gyp + npm .bin need them; shared storage blocks them)
  const symDir = os.tmpdir();
  if (checkSymlink(symDir)) ok('symlink', `works in ${symDir}`);
  else warn('symlink', `cannot create symlinks in ${symDir}; native builds may fail`);

  // Session state
  const creds = path.join(ROOT, 'lib', 'Heaven_Baileys', 'creds.json');
  if (exists(creds)) {
    try {
      const c = JSON.parse(fs.readFileSync(creds, 'utf8'));
      ok('session', `creds.json present; registered=${c.registered === true}`);
    } catch { warn('session', 'creds.json unreadable'); }
  } else {
    warn('session', 'no creds.json yet (first link, or no saved session)');
  }
  const env = process.env.SESSION_ID ? String(process.env.SESSION_ID) : '';
  if (env) {
    if (env.includes('#') && !env.includes('#"')) warn('SESSION_ID', 'contains #; quote the whole value in .env');
    ok('SESSION_ID', `set (${env.length} chars)`);
  } else warn('SESSION_ID', 'not set; will link with QR / pairing code');

  // Network reachability (names only, no secrets)
  const targets = [
    ['WhatsApp', 'https://web.whatsapp.com/'],
    ['npm registry', 'https://registry.npmjs.org/'],
    ['GitHub raw', 'https://raw.githubusercontent.com/WhiskeySockets/Baileys/master/src/Defaults/baileys-version.json'],
    ['GitHub', 'https://github.com/']
  ];
  const statuses = await Promise.all(targets.map(t => ping(t[1])));
  targets.forEach(([name], i) => {
    if (statuses[i] !== null) ok(`network:${name}`, `reachable (HTTP ${statuses[i]})`);
    else warn(`network:${name}`, 'not reachable');
  });

  // Summary
  const pad = (s, n) => String(s).padEnd(n);
  const width = Math.max(8, ...results.map(r => r.name.length));
  console.log('\nHeaven-Md doctor\n');
  for (const r of results) console.log(` ${pad(r.level, 4)} ${pad(r.name, width)} ${r.msg}`);
  const failed = results.filter(r => r.level === 'FAIL').length;
  const warned = results.filter(r => r.level === 'WARN').length;
  console.log(`\n${results.length - failed - warned} ok, ${warned} warnings, ${failed} failed\n`);
  console.log('If installs work but WhatsApp does not connect, re-run the bot and paste the full output:');
  console.log('  npm start 2>&1 | tee ~/heaven-md.log\n');
  process.exit(failed ? 1 : 0);
}

main().catch(err => { console.error(err); process.exit(1); });
