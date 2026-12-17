// End-to-end tests: run the collector on a throwaway git repository with its own settings.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const COLLECTOR = fileURLToPath(new URL('../skills/pms-log/scripts/collect-work.mjs', import.meta.url));
const base = fs.mkdtempSync(path.join(os.tmpdir(), 'pms-log-e2e-'));
const cfg = path.join(base, 'cfg');
const claude = path.join(base, 'claude'); // empty, so real chat history is never read
const repo = path.join(base, 'repo');
fs.mkdirSync(cfg, { recursive: true });
fs.mkdirSync(claude, { recursive: true });
fs.mkdirSync(repo, { recursive: true });

const env = { ...process.env, PMS_LOG_CONFIG_DIR: cfg, CLAUDE_CONFIG_DIR: claude, GIT_CONFIG_NOSYSTEM: '1' };
const run = (...args) => execFileSync(process.execPath, [COLLECTOR, ...args], { env, encoding: 'utf8', timeout: 60000 });
const git = (...args) => execFileSync('git', ['-C', repo, ...args], { env, encoding: 'utf8' });

let hasGit = true;
try { execFileSync('git', ['--version'], { stdio: 'ignore' }); } catch { hasGit = false; }

test('--version prints the version', () => {
  assert.match(run('--version'), /^pms-log \d+\.\d+\.\d+\n$/);
});

test('--settings-only shows settings, warnings and templates', () => {
  fs.writeFileSync(path.join(cfg, 'config.json'), JSON.stringify({ tool: { preset: 'zoho' }, hours: { roundToMinutes: 7 } }));
  fs.mkdirSync(path.join(cfg, 'templates'), { recursive: true });
  fs.writeFileSync(path.join(cfg, 'templates', 'weekly.md'), 'Weekly <week>');
  const out = run('--settings-only', '--dir', repo);
  assert.match(out, /Hours style: 1:30/);
  assert.match(out, /"preset":"zoho"/);
  assert.match(out, /SETTINGS WARNING: user settings: "hours.roundToMinutes"/);
  assert.match(out, /weekly \(user\)/);
});

test('unknown arguments fail with a clear message', () => {
  assert.throws(() => execFileSync(process.execPath, [COLLECTOR, '--nope', 'x'], { env, stdio: 'pipe' }), /unknown argument/);
});

test('full run: counts today\'s commit, hides terms, uses settings', { skip: !hasGit && 'git is not installed' }, () => {
  fs.writeFileSync(path.join(cfg, 'config.json'), JSON.stringify({ privacy: { hideTerms: ['Falcon'] }, tool: { hoursStyle: '1.5' } }));
  git('init', '-q');
  git('config', 'user.email', 'dev@example.com');
  git('config', 'user.name', 'Dev');
  git('config', 'commit.gpgsign', 'false');
  fs.writeFileSync(path.join(repo, 'a.txt'), 'hello');
  git('add', '.');
  git('commit', '-q', '-m', 'Add Falcon login page');
  fs.writeFileSync(path.join(repo, 'b.txt'), 'draft');
  fs.mkdirSync(path.join(repo, 'notes'));
  fs.writeFileSync(path.join(repo, '.pms-log.json'), JSON.stringify({ sources: { workRecordDirs: ['notes'] } }));
  fs.writeFileSync(path.join(repo, 'notes', 'today.md'), 'Work log');

  const out = run('--dir', repo, '--date', 'today');
  assert.match(out, /Commits by the current git user: 1/);
  assert.match(out, /Add \[hidden\] login page/);
  assert.doesNotMatch(out, /Falcon login/);
  assert.match(out, /Uncommitted changes now: 3/); // b.txt, .pms-log.json, notes/today.md
  assert.match(out, /Work records touched or dated in this period: 1/);
  assert.match(out, /Project settings: .*\.pms-log\.json/);
  assert.match(out, /Claude Code sessions: 0/);
});
