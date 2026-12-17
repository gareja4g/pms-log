// Settings for the pms-log skill: built-in defaults < user file < project file.
// Pure Node, no dependencies. Every problem becomes a warning and falls back to the default,
// so a typo in a settings file never stops the log.
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

export const VERSION = '1.1.0';

export const PRESETS = ['generic', 'jira', 'zoho', 'clickup', 'clockify', 'custom'];
export const HOURS_STYLES = ['1h 30m', '1:30', '1.5', '1d 2h 30m'];
export const FORMATS = ['entry', 'short', 'standup', 'client', 'csv', 'detail'];
const ROUND_STEPS = [1, 5, 6, 10, 15, 30, 60];
const TEMPLATE_NAME = /^[a-z0-9][a-z0-9-]{0,39}$/;
const MAX_TEMPLATE_BYTES = 8 * 1024;
const MAX_TEMPLATES = 20;
const MAX_FILE_BYTES = 64 * 1024;

export const DEFAULTS = Object.freeze({
  tool: { preset: 'generic', name: '', fields: [], hoursStyle: '', notesStyle: '' },
  formats: { default: ['entry'], enabled: [...FORMATS] },
  hours: { roundToMinutes: 15, maxGapMinutes: 60, previousDayUntilHour: 4, billableDefault: null },
  language: 'English',
  customInstructions: '',
  sources: { workRecordDirs: ['docs/work-records', 'work-records'] },
  privacy: { hideTerms: [], readChatHistory: true, useProjectSettings: false },
});

// Each rule returns the clean value, or undefined with a warning.
const isStr = (max) => (v) => (typeof v === 'string' && v.length <= max ? v.trim() : undefined);
const oneOf = (list) => (v) => (list.includes(v) ? v : undefined);
const intIn = (lo, hi) => (v) => (Number.isInteger(v) && v >= lo && v <= hi ? v : undefined);
const strList = (maxItems, maxLen, test = () => true) => (v) =>
  Array.isArray(v) && v.length <= maxItems && v.every((x) => typeof x === 'string' && x.trim() && x.length <= maxLen && test(x.trim()))
    ? [...new Set(v.map((x) => x.trim()))] : undefined;
const safeRelDir = (d) => !path.isAbsolute(d) && !d.split(/[\\/]/).includes('..');

const RULES = {
  tool: {
    preset: [oneOf(PRESETS), `one of: ${PRESETS.join(', ')}`],
    name: [isStr(60), 'text, at most 60 characters'],
    fields: [strList(15, 40), 'a list of up to 15 field names'],
    hoursStyle: [(v) => (v === '' ? '' : oneOf(HOURS_STYLES)(v)), `one of: ${HOURS_STYLES.map((s) => `"${s}"`).join(', ')}`],
    notesStyle: [(v) => (v === '' ? '' : oneOf(['plain', 'markdown'])(v)), '"plain" or "markdown"'],
  },
  formats: {
    default: [strList(6, 40), 'a list of format names'],
    enabled: [strList(30, 40), 'a list of format names'],
  },
  hours: {
    roundToMinutes: [oneOf(ROUND_STEPS), `one of: ${ROUND_STEPS.join(', ')}`],
    maxGapMinutes: [intIn(5, 240), 'a whole number from 5 to 240'],
    previousDayUntilHour: [intIn(0, 12), 'a whole number from 0 to 12'],
    billableDefault: [(v) => (v === null || typeof v === 'boolean' ? v : undefined), 'true, false or null'],
  },
  language: [isStr(40), 'text, at most 40 characters'],
  customInstructions: [isStr(1000), 'text, at most 1000 characters'],
  sources: {
    workRecordDirs: [strList(10, 200, safeRelDir), 'a list of up to 10 relative folder paths (no "..")'],
  },
  privacy: {
    hideTerms: [strList(100, 100), 'a list of up to 100 words or names'],
    readChatHistory: [(v) => (typeof v === 'boolean' ? v : undefined), 'true or false'],
    useProjectSettings: [(v) => (typeof v === 'boolean' ? v : undefined), 'true or false'],
  },
};

const clone = (v) => JSON.parse(JSON.stringify(v));

/** Check raw settings against RULES. Returns { value, warnings } with only the valid keys. */
export function validate(raw, source) {
  const warnings = [];
  const value = {};
  if (raw === null || typeof raw !== 'object' || Array.isArray(raw)) {
    return { value, warnings: [`${source}: the file must hold one JSON object, so it was ignored.`] };
  }
  for (const [key, v] of Object.entries(raw)) {
    if (key === '$schema') continue;
    const rule = RULES[key];
    if (!rule) { warnings.push(`${source}: unknown setting "${key}" was ignored.`); continue; }
    if (Array.isArray(rule)) {
      const clean = rule[0](v);
      if (clean === undefined) warnings.push(`${source}: "${key}" must be ${rule[1]}, so the default is used.`);
      else value[key] = clean;
      continue;
    }
    if (v === null || typeof v !== 'object' || Array.isArray(v)) { warnings.push(`${source}: "${key}" must be an object, so the default is used.`); continue; }
    value[key] = {};
    for (const [sub, sv] of Object.entries(v)) {
      const r = rule[sub];
      if (!r) { warnings.push(`${source}: unknown setting "${key}.${sub}" was ignored.`); continue; }
      const clean = r[0](sv);
      if (clean === undefined) warnings.push(`${source}: "${key}.${sub}" must be ${r[1]}, so the default is used.`);
      else value[key][sub] = clean;
    }
  }
  return { value, warnings };
}

/** Later layers win. Objects merge key by key, lists and plain values replace. */
export function merge(...layers) {
  const out = clone(DEFAULTS);
  for (const layer of layers) {
    for (const [k, v] of Object.entries(layer || {})) {
      if (v && typeof v === 'object' && !Array.isArray(v) && out[k] && typeof out[k] === 'object' && !Array.isArray(out[k])) Object.assign(out[k], v);
      else out[k] = v;
    }
  }
  return out;
}

/** Checks that need the whole picture, for example format names that point to templates. */
function crossCheck(s, templateNames, warnings) {
  const known = new Set([...FORMATS, ...templateNames]);
  for (const key of ['default', 'enabled']) {
    const bad = s.formats[key].filter((f) => !known.has(f));
    if (bad.length) {
      warnings.push(`formats.${key}: unknown format(s) ${bad.join(', ')} were removed. Add a template file to create a new format.`);
      s.formats[key] = s.formats[key].filter((f) => known.has(f));
    }
  }
  if (!s.formats.default.length) s.formats.default = ['entry'];
  for (const f of s.formats.default) if (!s.formats.enabled.includes(f)) s.formats.enabled.push(f);
  if (s.tool.preset === 'custom' && !s.tool.fields.length) warnings.push('tool.preset is "custom" but tool.fields is empty, so generic fields are used.');
  return s;
}

export function userConfigDir(env = process.env, home = os.homedir()) {
  if (env.PMS_LOG_CONFIG_DIR) return path.resolve(env.PMS_LOG_CONFIG_DIR);
  if (env.XDG_CONFIG_HOME) return path.join(env.XDG_CONFIG_HOME, 'pms-log');
  return path.join(home, '.config', 'pms-log');
}

/** The nearest .pms-log.json from dir upward, stopping at the home folder or the drive root. */
export function findProjectFile(dir, home = os.homedir()) {
  let cur = path.resolve(dir);
  for (let i = 0; i < 12; i++) {
    const f = path.join(cur, '.pms-log.json');
    if (fs.existsSync(f)) return f;
    const up = path.dirname(cur);
    if (up === cur || path.resolve(cur) === path.resolve(home)) return null;
    cur = up;
  }
  return null;
}

function readJson(file, label, warnings) {
  try {
    const st = fs.statSync(file);
    if (st.size > MAX_FILE_BYTES) { warnings.push(`${label}: file is larger than 64 KB, so it was ignored.`); return null; }
    const text = fs.readFileSync(file, 'utf8').replace(/^﻿/, '');
    return JSON.parse(text);
  } catch (e) {
    if (e.code === 'ENOENT') return null;
    warnings.push(`${label}: could not be read (${e instanceof SyntaxError ? `not valid JSON: ${e.message}` : e.code || e.message}), so it was ignored.`);
    return null;
  }
}

/** Custom formats: <name>.md files. Project templates replace user templates with the same name. */
export function readTemplates(dirs, warnings) {
  const found = new Map();
  for (const { dir, source } of dirs) {
    let names;
    try { names = fs.readdirSync(dir).filter((n) => n.toLowerCase().endsWith('.md')).sort(); } catch { continue; }
    for (const file of names) {
      const name = file.slice(0, -3).toLowerCase();
      if (!TEMPLATE_NAME.test(name)) { warnings.push(`${source} template "${file}": use lowercase letters, digits and hyphens only, so it was skipped.`); continue; }
      // A template with a built-in name (for example entry.md) replaces that format's layout.
      const full = path.join(dir, file);
      try {
        const st = fs.statSync(full);
        if (st.size > MAX_TEMPLATE_BYTES) { warnings.push(`${source} template "${file}": larger than 8 KB, so it was skipped.`); continue; }
        found.set(name, { name, source, file: full, content: fs.readFileSync(full, 'utf8').replace(/^﻿/, '').trim() });
      } catch (e) { warnings.push(`${source} template "${file}": could not be read (${e.code || e.message}).`); }
    }
  }
  const list = [...found.values()];
  if (list.length > MAX_TEMPLATES) { warnings.push(`More than ${MAX_TEMPLATES} templates, only the first ${MAX_TEMPLATES} were loaded.`); return list.slice(0, MAX_TEMPLATES); }
  return list;
}

/** Load the effective settings for a folder. */
export function loadSettings({ dir = process.cwd(), env = process.env, home = os.homedir() } = {}) {
  const warnings = [];
  const userDir = userConfigDir(env, home);
  const userFile = path.join(userDir, 'config.json');
  const projectFile = findProjectFile(dir, home);
  const user = validate(readJson(userFile, 'user settings', warnings) ?? {}, 'user settings');
  const project = projectFile ? validate(readJson(projectFile, 'project settings', warnings) ?? {}, 'project settings') : { value: {}, warnings: [] };
  warnings.push(...user.warnings, ...project.warnings);
  // A project file comes from a repository the user may not own, so its text could try to steer the AI.
  // It is used only when the user's own file allows it. Hide terms and "no chat history" only make the
  // log safer, so they always apply. A project file can never turn on trust or chat reading by itself.
  const trusted = user.value.privacy?.useProjectSettings === true;
  const projectPrivacy = project.value.privacy || {};
  let projectLayer = {};
  if (projectFile && trusted) projectLayer = project.value;
  else if (projectFile && Object.keys(project.value).some((k) => k !== 'privacy')) {
    warnings.push(`Project settings in ${projectFile} were not used, because they come from the repository. To use them, set "privacy": { "useProjectSettings": true } in your user settings (${userFile}).`);
  }
  projectLayer = { ...projectLayer, privacy: {} };
  if (projectPrivacy.useProjectSettings !== undefined) warnings.push('project settings: "privacy.useProjectSettings" can only be set in your user settings, so it was ignored.');
  const userPrivacy = merge(user.value).privacy;
  projectLayer.privacy.hideTerms = [...new Set([...userPrivacy.hideTerms, ...(projectPrivacy.hideTerms || [])])];
  if (projectPrivacy.readChatHistory === false) projectLayer.privacy.readChatHistory = false;
  const templates = readTemplates([
    { dir: path.join(userDir, 'templates'), source: 'user' },
    ...(projectFile && trusted ? [{ dir: path.join(path.dirname(projectFile), '.pms-log', 'templates'), source: 'project' }] : []),
  ], warnings);
  const settings = crossCheck(merge(user.value, projectLayer), templates.map((t) => t.name), warnings);
  return {
    settings,
    warnings,
    templates,
    files: {
      user: fs.existsSync(userFile) ? userFile : null,
      userPath: userFile,
      project: projectFile,
      projectUsed: Boolean(projectFile && trusted),
    },
  };
}

/** Replace each hide term (whole word, any case) with [hidden]. */
export function hideTerms(text, terms) {
  let out = String(text);
  for (const t of terms || []) {
    const esc = t.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    out = out.replace(new RegExp(`(?<![\\p{L}\\p{N}_])${esc}(?![\\p{L}\\p{N}_])`, 'giu'), '[hidden]');
  }
  return out;
}

/** Format minutes in the chosen hours style. */
export function formatHours(minutes, style = '1h 30m') {
  const m = Math.max(0, Math.round(minutes));
  const h = Math.floor(m / 60), r = m % 60;
  switch (style) {
    case '1:30': return `${h}:${String(r).padStart(2, '0')}`;
    case '1.5': return String(Math.round((m / 60) * 100) / 100);
    case '1d 2h 30m': {
      const d = Math.floor(h / 8), hh = h % 8; // Jira counts a day as 8 hours by default
      return [d && `${d}d`, hh && `${hh}h`, r && `${r}m`].filter(Boolean).join(' ') || '0m';
    }
    default: return `${h}h${r ? ` ${r}m` : ''}`;
  }
}

export const PRESET_HOURS = { generic: '1h 30m', jira: '1d 2h 30m', zoho: '1:30', clickup: '1h 30m', clockify: '1:30', custom: '1h 30m' };
export const effectiveHoursStyle = (s) => s.tool.hoursStyle || PRESET_HOURS[s.tool.preset] || '1h 30m';
