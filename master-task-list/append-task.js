#!/usr/bin/env node
'use strict';
// master-task-list write-forward CLI. Zero dependencies (Node 16+).
// The JSON store is the source of truth. Markdown (index, per-task files, MO, SOPs, reapportionment)
// is regenerated from it. Updates only append: statuses change via a new history entry; nothing is deleted.
//   node append-task.js --check
//   node append-task.js --regen
//   node append-task.js --add --title "..." [--status queued] [--owner EmailOps] [--deps 1,2] [--parallel] [--lane L] [--slots N] [--notes "..."] [--commit]
//   node append-task.js --update <id> [--status done] [--note "..."] [--deps ...] [--commit]
//   --commit : inside a git worktree, stage only this app dir and commit (never pushes, never forces).
const fs = require('fs'), path = require('path'), cp = require('child_process');
const DIR = __dirname, JSON_PATH = path.join(DIR, 'master-task-list.json');
const argv = process.argv.slice(2);
const has = f => argv.includes(f);
const val = f => { const i = argv.indexOf(f); return i >= 0 && i + 1 < argv.length && !argv[i + 1].startsWith('--') ? argv[i + 1] : undefined; };
const STATUSES = ['done', 'in-progress', 'for-review', 'blocked', 'queued', 'awaiting-approval', 'held'];

function nowET() {
  const p = new Intl.DateTimeFormat('en-US', { timeZone: 'America/Detroit', year: 'numeric', month: '2-digit', day: '2-digit', hour: 'numeric', minute: '2-digit', hour12: true }).formatToParts(new Date());
  const g = t => p.find(x => x.type === t).value;
  return `${g('year')}-${g('month')}-${g('day')} ${g('hour')}:${g('minute')} ${g('dayPeriod')} ET`;
}
const load = () => JSON.parse(fs.readFileSync(JSON_PATH, 'utf8'));
const pad = n => String(n).padStart(3, '0');
const slug = s => s.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 60);
const taskFile = t => `tasks/${pad(t.id)}-${slug(t.title)}.md`;
const cell = s => String(s).replace(/\|/g, '\\|').replace(/\n/g, ' ');

function renderTask(t) {
  const deps = t.dependencies.length ? t.dependencies.map(d => `#${d}`).join(', ') : 'none';
  let o = `# Task ${t.id} — ${t.title}\n\n| Field | Value |\n|---|---|\n| Number | ${t.id} |\n| Status | ${t.status} |\n| Owner | ${t.owner} |\n| Dependencies | ${deps} |\n| Parallel | ${t.parallel} |\n| Priority lane | ${t.priorityLane} |\n| Allocated slots | ${t.allocatedSlots} |\n| Last updated | ${t.last_updated} |\n| References | ${(t.refs || []).join(', ') || '—'} |\n\n## Notes\n${t.notes}\n\n## History (append-only)\n`;
  for (const h of t.history || []) o += `- ${h.at} — ${h.status}${h.note ? ' — ' + h.note : ''}\n`;
  return o + `\n_Generated from master-task-list.json (write-forward). Back to [index](../MASTER-TASK-LIST.md)._\n`;
}
function renderIndex(db) {
  const g = db.gleaning;
  let o = `# Email & Calendar Operations — Master Task List\n\nSchema ${db.schemaVersion} · updated ${db.updatedAt} · write-forward only (no undo, zero deletions) · Git tree: \`master-task-list/\` in this public repository.\n\nSections: **1. Numbered Master Task List** (below) · **2. Modus Operandi** → [modus-operandi.md](modus-operandi.md) · **3. SOPs** → [sops.md](sops.md) · **Reapportionment** → [reapportionment.md](reapportionment.md). Root SOP / MO: [SOP.md](../SOP.md), [MODUS-OPERANDI.md](../MODUS-OPERANDI.md).\n\n## Gleaning window\n- **8-hour window:** ${g.eightHourWindow}\n- **Longest bound (winner):** ${g.winner}\n- **Messages gleaned (observed):** ${g.counts.messages}\n- **Actions gleaned (observed):** ${g.counts.actions}\n- **Caveats:** ${g.caveats.join(' ')}\n\n## 1. Numbered Master Task List\n${db.tasks.length} tasks · ${db.tasks.filter(t => t.parallel).length} flagged parallel · ${db.tasks.filter(t => t.status === 'done').length} done.\n\n| # | Task | Status | Owner | Dependencies | Parallel | Lane | Slots | Last updated (ET) |\n|---:|---|---|---|---|---|---|---:|---|\n`;
  for (const t of db.tasks) o += `| ${t.id} | [${cell(t.title)}](${taskFile(t)}) | ${t.status} | ${cell(t.owner)} | ${t.dependencies.length ? t.dependencies.join(', ') : '—'} | ${t.parallel ? 'yes' : 'no'} | ${t.priorityLane} | ${t.allocatedSlots} | ${t.last_updated} |\n`;
  o += `\n### Verified notes\n`;
  for (const t of db.tasks) o += `- **${t.id}. ${t.title}** — ${t.notes}\n`;
  o += `\n## 2. Modus Operandi\n`;
  for (const m of db.modusOperandi) o += `- **${m.title}.** ${m.text}\n`;
  o += `\nFull text: [modus-operandi.md](modus-operandi.md)\n\n## 3. SOPs\n`;
  for (const s of db.sops) o += `- **${s.title}** (${s.file}) — ${s.summary}\n`;
  return o + `\nFull text: [sops.md](sops.md)\n`;
}
function renderMO(db) {
  let o = `# Modus Operandi\n\nStanding operating style for Email & Calendar Operations (updated ${db.updatedAt}). Newest dated instruction wins. Source: this repository's MODUS-OPERANDI.md, SOP.md, and GbotAR0 SOP-GitArchitecture / SOP-AppCreationModusOperandi (structure only).\n\n`;
  db.modusOperandi.forEach((m, i) => { o += `${i + 1}. **${m.title}.** ${m.text} _(source: ${m.source})_\n`; });
  return o + `\n_Part of the [Master Task List](MASTER-TASK-LIST.md)._\n`;
}
function renderSOPs(db) {
  let o = `# SOPs\n\nStanding procedures referenced by the master task list (updated ${db.updatedAt}). Files live in this public repository unless noted.\n\n`;
  db.sops.forEach((s, i) => { o += `${i + 1}. **${s.title}** — \`${s.file}\`\n   ${s.summary}\n`; });
  return o + `\n_Part of the [Master Task List](MASTER-TASK-LIST.md)._\n`;
}
function renderReapp(db) {
  const r = db.reapportionment;
  let o = `# Reapportionment / Priority Allocation\n\nUpdated ${db.updatedAt}. **Real concurrency cap: ${r.activeCap} active workstreams.** ${r.honesty}\n\n## Priority lanes\n| Lane | Priority | Tasks | Allocated slots | Gate |\n|---|---|---|---:|---|\n`;
  for (const l of r.lanes) o += `| ${cell(l.name)} | ${l.priority} | ${l.tasks.join(', ')} | ${l.allocatedSlots} | ${cell(l.gate)} |\n`;
  o += `\nTotal allocated slots: **${r.lanes.reduce((a, l) => a + l.allocatedSlots, 0)}** of ${r.activeCap}.\n\n## Tasks by tier\n`;
  for (const tier of r.tiers) {
    o += `\n### ${tier.tier} — ${tier.label}\n`;
    for (const t of db.tasks.filter(t => t.priorityLane === tier.tier)) o += `- ${t.id}. ${t.title} (${t.status}, slots ${t.allocatedSlots})\n`;
  }
  return o + `\n_Part of the [Master Task List](MASTER-TASK-LIST.md)._\n`;
}
function outputs(db) {
  const m = { 'MASTER-TASK-LIST.md': renderIndex(db), 'modus-operandi.md': renderMO(db), 'sops.md': renderSOPs(db), 'reapportionment.md': renderReapp(db) };
  for (const t of db.tasks) m[taskFile(t)] = renderTask(t);
  return m;
}
function regen(db) {
  fs.mkdirSync(path.join(DIR, 'tasks'), { recursive: true });
  for (const [f, c] of Object.entries(outputs(db))) fs.writeFileSync(path.join(DIR, f), c);
}
function check() {
  const errs = []; let db;
  try { db = load(); } catch (e) { console.error('JSON parse failed:', e.message); process.exit(1); }
  if (db.writeForwardOnly !== true) errs.push('writeForwardOnly must be true');
  for (const k of ['schemaVersion', 'updatedAt']) if (!db[k]) errs.push('missing ' + k);
  if (db.schemaVersion !== '1.1.0') errs.push('schemaVersion must be 1.1.0');
  for (const k of ['tasks', 'modusOperandi', 'sops']) if (!Array.isArray(db[k]) || !db[k].length) errs.push('missing array ' + k);
  const ids = new Set();
  db.tasks.forEach((t, i) => {
    if (t.id !== i + 1) errs.push(`task at index ${i} has id ${t.id}, expected ${i + 1}`);
    ids.add(t.id);
    for (const k of ['title', 'status', 'owner', 'dependencies', 'parallel', 'last_updated', 'notes', 'priorityLane', 'allocatedSlots']) if (t[k] === undefined) errs.push(`task ${t.id} missing ${k}`);
    if (!STATUSES.includes(t.status)) errs.push(`task ${t.id} bad status ${t.status}`);
  });
  db.tasks.forEach(t => (t.dependencies || []).forEach(d => { if (!ids.has(d)) errs.push(`task ${t.id} depends on missing ${d}`); }));
  const slots = db.tasks.reduce((a, t) => a + t.allocatedSlots, 0);
  if (slots > db.reapportionment.activeCapMax) errs.push(`allocated slots ${slots} exceed cap ${db.reapportionment.activeCapMax}`);
  for (const [f, c] of Object.entries(outputs(db))) {
    const p = path.join(DIR, f);
    if (!fs.existsSync(p)) errs.push('missing generated file ' + f);
    else if (fs.readFileSync(p, 'utf8') !== c) errs.push('generated file out of date: ' + f);
  }
  if (errs.length) { console.error('CHECK FAILED\n- ' + errs.join('\n- ')); process.exit(1); }
  console.log(`CHECK OK: ${db.tasks.length} tasks, ${db.tasks.filter(t => t.parallel).length} parallel, ${db.tasks.filter(t => t.status === 'done').length} done, ${slots} allocated slots (cap ${db.reapportionment.activeCapMax}), ${db.modusOperandi.length} MO items, ${db.sops.length} SOPs, ${Object.keys(outputs(db)).length} generated files in sync`);
}
function commit(msg) {
  let top;
  try { top = cp.execFileSync('git', ['rev-parse', '--show-toplevel'], { cwd: DIR, encoding: 'utf8' }).trim(); }
  catch (e) { console.error('--commit: not inside a git worktree; JSON/Markdown were written, nothing committed.'); return; }
  try { const s = fs.statfsSync(top); if (s.bavail * s.bsize < 1024 ** 3) { console.error('--commit refused: under 1 GiB free (SOP-GitArchitecture halt rule).'); process.exit(2); } } catch (e) { /* statfs unavailable: skip guard */ }
  const rel = path.relative(top, DIR) || '.';
  cp.execFileSync('git', ['add', '--', rel], { cwd: top, stdio: 'inherit' });
  cp.execFileSync('git', ['commit', '-m', msg, '--', rel], { cwd: top, stdio: 'inherit' });
  console.log('Committed locally (path-scoped). Push is a separate, verified step; never force.');
}
if (has('--check')) { check(); process.exit(0); }
const db = load();
if (has('--add')) {
  const title = val('--title'); if (!title) { console.error('--title required'); process.exit(1); }
  const status = val('--status') || 'queued'; if (!STATUSES.includes(status)) { console.error('bad status'); process.exit(1); }
  const at = nowET();
  const t = { id: db.tasks.length + 1, title, status, owner: val('--owner') || 'EmailOps', dependencies: (val('--deps') || '').split(',').filter(Boolean).map(Number), parallel: has('--parallel'), priorityLane: val('--lane') || 'P3', allocatedSlots: Number(val('--slots') || 0), last_updated: at, refs: [], notes: val('--notes') || '', history: [{ at, status, note: 'created' }] };
  db.tasks.push(t); db.updatedAt = at; fs.writeFileSync(JSON_PATH, JSON.stringify(db, null, 2) + '\n'); regen(db); console.log('Added task ' + t.id);
  if (has('--commit')) commit(`master-task-list: add task ${t.id} ${title}`);
} else if (has('--update')) {
  const id = Number(val('--update')), t = db.tasks.find(x => x.id === id); if (!t) { console.error('no such task'); process.exit(1); }
  const at = nowET(); const status = val('--status') || t.status; if (!STATUSES.includes(status)) { console.error('bad status'); process.exit(1); }
  const note = val('--note') || '';
  t.status = status; t.last_updated = at; if (val('--deps')) t.dependencies = val('--deps').split(',').filter(Boolean).map(Number);
  t.history = (t.history || []).concat([{ at, status, note }]); if (note) t.notes += ` [${at}] ${note}`;
  db.updatedAt = at; fs.writeFileSync(JSON_PATH, JSON.stringify(db, null, 2) + '\n'); regen(db); console.log('Updated task ' + id);
  if (has('--commit')) commit(`master-task-list: update task ${id} -> ${status}`);
} else if (has('--regen')) { regen(db); console.log('Regenerated ' + Object.keys(outputs(db)).length + ' files'); if (has('--commit')) commit('master-task-list: regenerate'); }
else { console.log('Usage: node append-task.js --check | --regen | --add --title ... | --update <id> --status ... [--commit]'); }
