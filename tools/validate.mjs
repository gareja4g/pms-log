#!/usr/bin/env node
// Checks the skills against the Agent Skills spec (https://agentskills.io/specification)
// and keeps versions, schema and shared files in sync. Exit code 1 on any error.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { DEFAULTS, VERSION, validate } from '../skills/pms-log/scripts/settings.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const errors = [];
const err = (m) => errors.push(m);
const read = (p) => fs.readFileSync(path.join(ROOT, p), 'utf8');

function frontmatter(text, file) {
  const m = /^---\r?\n([\s\S]*?)\r?\n---\r?\n/.exec(text);
  if (!m) { err(`${file}: no YAML frontmatter`); return {}; }
  const fm = {};
  let parent = null;
  for (const line of m[1].split(/\r?\n/)) {
    const top = /^([A-Za-z-]+):\s*(.*)$/.exec(line);
    const sub = /^\s+([A-Za-z-]+):\s*(.*)$/.exec(line);
    if (top) { parent = top[1]; fm[parent] = top[2].replace(/^"(.*)"$/, '$1'); }
    else if (sub && parent) fm[`${parent}.${sub[1]}`] = sub[2].replace(/^"(.*)"$/, '$1');
  }
  return fm;
}

const skillDirs = ['skills', 'web'].flatMap((d) => fs.readdirSync(path.join(ROOT, d), { withFileTypes: true })
  .filter((e) => e.isDirectory()).map((e) => `${d}/${e.name}`));

for (const dir of skillDirs) {
  const file = `${dir}/SKILL.md`;
  if (!fs.existsSync(path.join(ROOT, file))) { err(`${dir}: SKILL.md is missing`); continue; }
  const text = read(file);
  const fm = frontmatter(text, file);
  const folder = path.basename(dir);
  if (!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(fm.name || '') || fm.name.length > 64) err(`${file}: name "${fm.name}" breaks the naming rules`);
  if (fm.name !== folder) err(`${file}: name "${fm.name}" must match the folder "${folder}"`);
  if (!fm.description || fm.description.length > 1024) err(`${file}: description must be 1-1024 characters (${(fm.description || '').length})`);
  if (fm.compatibility && fm.compatibility.length > 500) err(`${file}: compatibility is over 500 characters`);
  if (fm['metadata.version'] !== VERSION) err(`${file}: metadata.version "${fm['metadata.version']}" must be ${VERSION}`);
  if (text.split('\n').length > 500) err(`${file}: over 500 lines`);
  for (const [, link] of text.matchAll(/\]\(((?:references|scripts)\/[^)#]+)\)/g)) {
    if (!fs.existsSync(path.join(ROOT, dir, link))) err(`${file}: link to missing file ${link}`);
  }
  for (const f of fs.readdirSync(path.join(ROOT, dir), { recursive: true })) {
    const full = path.join(ROOT, dir, String(f));
    if (fs.statSync(full).isFile() && /\.(md|mjs|json)$/.test(full) && fs.readFileSync(full, 'utf8').includes('—')) err(`${dir}/${f}: contains an em dash`);
  }
}

// Shared reference file must be identical in both skills.
if (read('skills/pms-log/references/presets.md') !== read('web/pms-log-chat/references/presets.md')) {
  err('references/presets.md differs between skills/pms-log and web/pms-log-chat');
}

// JSON files parse, plugin version matches.
for (const f of ['.claude-plugin/plugin.json', '.claude-plugin/marketplace.json', 'skills/pms-log/config.schema.json']) {
  try { JSON.parse(read(f)); } catch (e) { err(`${f}: not valid JSON (${e.message})`); }
}
const plugin = JSON.parse(read('.claude-plugin/plugin.json'));
if (plugin.version !== VERSION) err(`.claude-plugin/plugin.json: version ${plugin.version} must be ${VERSION}`);
const market = JSON.parse(read('.claude-plugin/marketplace.json'));
if (!market.plugins?.some((p) => p.name === plugin.name)) err('marketplace.json: no plugin entry named like plugin.json');

// Schema keys must match the defaults, so docs and code agree.
const schema = JSON.parse(read('skills/pms-log/config.schema.json'));
const schemaKeys = (props) => Object.keys(props).filter((k) => k !== '$schema').sort();
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
if (!same(schemaKeys(schema.properties), Object.keys(DEFAULTS).sort())) err('config.schema.json: top-level keys differ from DEFAULTS');
for (const [k, v] of Object.entries(DEFAULTS)) {
  if (v && typeof v === 'object' && !Array.isArray(v) && !same(schemaKeys(schema.properties[k]?.properties || {}), Object.keys(v).sort())) {
    err(`config.schema.json: keys of "${k}" differ from DEFAULTS`);
  }
}

// The example settings file must load without warnings.
for (const w of validate(JSON.parse(read('examples/config.example.json')), 'examples/config.example.json').warnings) err(w);

if (errors.length) {
  for (const e of errors) console.error(`ERROR ${e}`);
  process.exit(1);
}
console.log(`OK: ${skillDirs.length} skills valid, version ${VERSION}`);
