'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { spawnSync } = require('node:child_process');

const CLI = path.join(__dirname, '..', 'bin', 'cli.js');
const SOURCE = path.join(__dirname, '..', 'skills', 'code-review-report', 'SKILL.md');
const PKG = require('../package.json');

function run(args) {
  return spawnSync(process.execPath, [CLI, ...args], { encoding: 'utf8' });
}

function makeTempRoot(t) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'code-review-report-cli-'));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  return dir;
}

test('install copies SKILL.md byte-for-byte and is idempotent', (t) => {
  const target = makeTempRoot(t);
  const dest = path.join(target, 'code-review-report', 'SKILL.md');

  const first = run(['install', '--target', target]);
  assert.equal(first.status, 0, first.stderr);
  assert.ok(fs.existsSync(dest), 'target skill file should exist');
  assert.deepEqual(fs.readFileSync(dest), fs.readFileSync(SOURCE));
  assert.match(first.stdout, /已安装/);
  assert.ok(first.stdout.includes(dest), 'stdout should include absolute destination path');

  const second = run(['install', '--target', target]);
  assert.equal(second.status, 0, second.stderr);
  assert.match(second.stdout, /已是最新/);
  assert.deepEqual(fs.readFileSync(dest), fs.readFileSync(SOURCE));
});

test('install overwrites a modified destination', (t) => {
  const target = makeTempRoot(t);
  const dest = path.join(target, 'code-review-report', 'SKILL.md');

  assert.equal(run(['--target', target]).status, 0);
  fs.writeFileSync(dest, 'stale content\n');

  const res = run(['install', '--target', target]);
  assert.equal(res.status, 0, res.stderr);
  assert.match(res.stdout, /已更新/);
  assert.deepEqual(fs.readFileSync(dest), fs.readFileSync(SOURCE));
});

test('supports --target=<dir> and no explicit install command', (t) => {
  const target = makeTempRoot(t);
  const dest = path.join(target, 'code-review-report', 'SKILL.md');

  const res = run([`--target=${target}`]);
  assert.equal(res.status, 0, res.stderr);
  assert.ok(fs.existsSync(dest));
});

test('--version prints package version', () => {
  const res = run(['--version']);
  assert.equal(res.status, 0, res.stderr);
  assert.equal(res.stdout.trim(), PKG.version);
});

test('--help prints usage', () => {
  const res = run(['--help']);
  assert.equal(res.status, 0, res.stderr);
  assert.match(res.stdout, /Usage|用法/);
  assert.match(res.stdout, /--target/);
});

test('unknown args exit 1 with usage on stderr', () => {
  const res = run(['--bogus']);
  assert.equal(res.status, 1);
  assert.match(res.stderr, /未知参数/);
  assert.match(res.stderr, /用法/);
  assert.equal(res.stdout, '');
});

test('missing --target value exits 1', () => {
  const res = run(['install', '--target']);
  assert.equal(res.status, 1);
  assert.match(res.stderr, /--target/);
});
