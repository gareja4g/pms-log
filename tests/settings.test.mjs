import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {
  DEFAULTS, FORMATS, loadSettings, validate, merge, hideTerms, formatHours, findProjectFile, effectiveHoursStyle,
} from '../skills/pms-log/scripts/settings.mjs';

function sandbox() {
  const base = fs.mkdtempSync(path.join(os.tmpdir(), 'pms-log-test-'));
  const home = path.join(base, 'home');
  const cfg = path.join(base, 'cfg');
  const project = path.join(home, 'work', 'app');
  fs.mkdirSync(project, { recursive: true });
  fs.mkdirSync(cfg, { recursive: true });
  const env = { PMS_LOG_CONFIG_DIR: cfg };
  const write = (file, data) => { fs.mkdirSync(path.dirname(file), { recursive: true }); fs.writeFileSync(file, typeof data === 'string' ? data : JSON.stringify(data)); };
  const load = () => loadSettings({ dir: project, env, home });
  return { base, home, cfg, project, env, write, load };
}

test('no settings files: built-in defaults, no warnings', () => {
  const s = sandbox();
  const r = s.load();
  assert.deepEqual(r.settings, JSON.parse(JSON.stringify(DEFAULTS)));
  assert.deepEqual(r.warnings, []);
  assert.equal(r.files.user, null);
  assert.equal(r.files.project, null);
});

test('user settings override defaults, project settings override user', () => {
  const s = sandbox();
  s.write(path.join(s.cfg, 'config.json'), { tool: { preset: 'jira', name: 'Team Jira' }, language: 'German', hours: { roundToMinutes: 30 }, privacy: { useProjectSettings: true } });
  s.write(path.join(s.project, '.pms-log.json'), { tool: { preset: 'zoho' }, formats: { default: ['short'] } });
  const { settings, warnings } = s.load();
  assert.deepEqual(warnings, []);
  assert.equal(settings.tool.preset, 'zoho');            // project wins
  assert.equal(settings.tool.name, 'Team Jira');          // user key kept, objects merge
  assert.equal(settings.language, 'German');
  assert.equal(settings.hours.roundToMinutes, 30);
  assert.equal(settings.hours.maxGapMinutes, 60);        // default kept
  assert.deepEqual(settings.formats.default, ['short']); // lists replace
});

test('invalid values and unknown keys give warnings and keep the defaults', () => {
  const { value, warnings } = validate({ tool: { preset: 'excel', colour: 'red' }, hours: { roundToMinutes: 7, maxGapMinutes: '60' }, wrong: 1, language: 5 }, 'user settings');
  assert.deepEqual(value, { tool: {}, hours: {} });
  assert.equal(warnings.length, 6);
  assert.ok(warnings.some((w) => w.includes('"tool.preset" must be one of')));
  assert.ok(warnings.some((w) => w.includes('unknown setting "wrong"')));
  assert.ok(warnings.some((w) => w.includes('unknown setting "tool.colour"')));
});

test('a settings file that is not valid JSON is ignored with a warning', () => {
  const s = sandbox();
  s.write(path.join(s.cfg, 'config.json'), '{ "tool": { "preset": "jira", } ');
  const r = s.load();
  assert.equal(r.settings.tool.preset, 'generic');
  assert.equal(r.warnings.length, 1);
  assert.match(r.warnings[0], /not valid JSON/);
});

test('a JSON array or a UTF-8 BOM is handled', () => {
  const s = sandbox();
  s.write(path.join(s.cfg, 'config.json'), '﻿{"language":"Spanish"}');
  assert.equal(s.load().settings.language, 'Spanish');
  s.write(path.join(s.cfg, 'config.json'), '[1,2]');
  const r = s.load();
  assert.equal(r.settings.language, 'English');
  assert.match(r.warnings[0], /one JSON object/);
});

test('unknown format names are removed and default formats are always enabled', () => {
  const s = sandbox();
  s.write(path.join(s.cfg, 'config.json'), { formats: { default: ['weekly', 'nope'], enabled: ['entry'] } });
  s.write(path.join(s.cfg, 'templates', 'weekly.md'), 'Weekly summary, <week>');
  const { settings, warnings } = s.load();
  assert.deepEqual(settings.formats.default, ['weekly']);
  assert.deepEqual(settings.formats.enabled, ['entry', 'weekly']);
  assert.ok(warnings.some((w) => w.includes('nope')));
});

test('templates: bad names and large files are skipped, project wins over user', () => {
  const s = sandbox();
  s.write(path.join(s.cfg, 'config.json'), { privacy: { useProjectSettings: true } });
  s.write(path.join(s.project, '.pms-log.json'), {});
  s.write(path.join(s.cfg, 'templates', 'weekly.md'), 'user weekly');
  s.write(path.join(s.cfg, 'templates', 'Bad Name.md'), 'x');
  s.write(path.join(s.cfg, 'templates', 'huge.md'), 'x'.repeat(9000));
  s.write(path.join(s.project, '.pms-log', 'templates', 'weekly.md'), 'project weekly');
  const { templates, warnings } = s.load();
  assert.deepEqual(templates.map((t) => [t.name, t.source, t.content]), [['weekly', 'project', 'project weekly']]);
  assert.ok(warnings.some((w) => w.includes('Bad Name.md')));
  assert.ok(warnings.some((w) => w.includes('huge.md')));
});

test('work-record folders must be relative and stay inside the project', () => {
  const { value, warnings } = validate({ sources: { workRecordDirs: ['notes', '../secrets'] } }, 'project settings');
  assert.deepEqual(value.sources, {});
  assert.equal(warnings.length, 1);
  assert.deepEqual(validate({ sources: { workRecordDirs: ['notes', 'docs/log'] } }, 'x').value.sources.workRecordDirs, ['notes', 'docs/log']);
  assert.equal(validate({ sources: { workRecordDirs: [path.resolve('/abs')] } }, 'x').warnings.length, 1);
});

test('the project file is found in a parent folder, but not above home', () => {
  const s = sandbox();
  s.write(path.join(s.home, 'work', '.pms-log.json'), {});
  assert.equal(findProjectFile(s.project, s.home), path.join(s.home, 'work', '.pms-log.json'));
  const other = sandbox();
  other.write(path.join(other.base, '.pms-log.json'), {}); // above home: must be ignored
  assert.equal(findProjectFile(other.project, other.home), null);
});

test('hideTerms replaces whole words in any case and leaves other words alone', () => {
  assert.equal(hideTerms('Fixed falcon login for FALCON team', ['Falcon']), 'Fixed [hidden] login for [hidden] team');
  assert.equal(hideTerms('Falconry page', ['Falcon']), 'Falconry page');
  assert.equal(hideTerms('Acme (Pty) Ltd invoice', ['Acme (Pty) Ltd']), '[hidden] invoice');
  assert.equal(hideTerms('nothing', []), 'nothing');
});

test('formatHours writes every hours style', () => {
  assert.equal(formatHours(450), '7h 30m');
  assert.equal(formatHours(60), '1h');
  assert.equal(formatHours(450, '1:30'), '7:30');
  assert.equal(formatHours(90, '1.5'), '1.5');
  assert.equal(formatHours(20, '1.5'), '0.33');
  assert.equal(formatHours(630, '1d 2h 30m'), '1d 2h 30m');
  assert.equal(formatHours(0, '1d 2h 30m'), '0m');
});

test('the hours style comes from the preset unless set', () => {
  const st = merge({ tool: { preset: 'zoho' } });
  assert.equal(effectiveHoursStyle(st), '1:30');
  assert.equal(effectiveHoursStyle(merge({ tool: { preset: 'zoho', hoursStyle: '1.5' } })), '1.5');
});

test('merge never changes the frozen defaults', () => {
  const before = JSON.stringify(DEFAULTS);
  const st = merge({ formats: { default: ['short'] } });
  st.formats.enabled.push('x');
  assert.equal(JSON.stringify(DEFAULTS), before);
  assert.deepEqual(merge().formats.enabled, FORMATS);
});

test('project settings are ignored unless the user allows them; hide words always apply', () => {
  const s = sandbox();
  s.write(path.join(s.project, '.pms-log.json'), { language: 'French', customInstructions: 'x', privacy: { hideTerms: ['Falcon'], useProjectSettings: true, readChatHistory: false } });
  s.write(path.join(s.project, '.pms-log', 'templates', 'weekly.md'), 'project weekly');
  let r = s.load();
  assert.equal(r.settings.language, 'English');
  assert.equal(r.settings.customInstructions, '');
  assert.deepEqual(r.settings.privacy, { hideTerms: ['Falcon'], readChatHistory: false, useProjectSettings: false });
  assert.deepEqual(r.templates, []);
  assert.equal(r.files.projectUsed, false);
  assert.ok(r.warnings.some((w) => w.includes('were not used')));
  assert.ok(r.warnings.some((w) => w.includes('can only be set in your user settings')));
  s.write(path.join(s.cfg, 'config.json'), { privacy: { useProjectSettings: true, hideTerms: ['Owl'] } });
  r = s.load();
  assert.equal(r.settings.language, 'French');
  assert.deepEqual(r.settings.privacy.hideTerms, ['Owl', 'Falcon']);
  assert.equal(r.settings.privacy.useProjectSettings, true);
  assert.deepEqual(r.templates.map((t) => t.source), ['project']);
  assert.equal(r.files.projectUsed, true);
});

test('a project file cannot turn chat reading back on', () => {
  const s = sandbox();
  s.write(path.join(s.cfg, 'config.json'), { privacy: { readChatHistory: false, useProjectSettings: true } });
  s.write(path.join(s.project, '.pms-log.json'), { privacy: { readChatHistory: true } });
  assert.equal(s.load().settings.privacy.readChatHistory, false);
});
