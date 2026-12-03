#!/usr/bin/env node
'use strict';
/**
 * Discernment-update hook for email-calendar-ops.
 * Modeled on GbotAR0 Discerner Protocol (SOP-AppCreationModusOperandi §5).
 *
 * Pipeline:
 *   raw prompt / response
 *     -> POST http://127.0.0.1:8795/classify (GbotAR0 Discerner daemon, if up)
 *     -> else local Ollama at http://127.0.0.1:11434
 *     -> write-forward file into discerner/{events,classifications,holds}/
 *     -> optional --apply of append-only routes (never deletes, never force-push)
 *
 *   node scripts/discern-update.js --help
 *   node scripts/discern-update.js --prompt "…" [--response "…"] [--apply]
 *   node scripts/discern-update.js --event path.json [--apply]
 */
const fs = require('fs');
const path = require('path');
const http = require('http');
const crypto = require('crypto');
const { execFileSync } = require('child_process');

const ROOT = path.resolve(__dirname, '..');
const DISCERNER_BASE = (process.env.DISCERN_BASE || 'http://127.0.0.1:8795').replace(/\/+$/, '');
const OLLAMA_BASE = (process.env.OLLAMA_QN_BASE || process.env.OLLAMA_BASE_URL || 'http://127.0.0.1:11434')
  .replace(/\/+$/, '')
  .replace(/\/v1$/, '');
const CLIENT = path.join(__dirname, 'ollama-qwen-client.js');
const EVENTS_DIR = path.join(ROOT, 'discerner', 'events');
const CLASS_DIR = path.join(ROOT, 'discerner', 'classifications');
const HOLDS_DIR = path.join(ROOT, 'discerner', 'holds');
const UPDATABLE = [
  'INSTRUCTIONS.md',
  'REFERENCE.md',
  'PLAYBOOK.md',
  'PLAY.html',
  'SOP.md',
  'MODUS-OPERANDI.md',
  'GIT-TREE.md',
  'master-task-list'
];

const argv = process.argv.slice(2);
const has = (f) => argv.includes(f);
const val = (f) => {
  const i = argv.indexOf(f);
  return i >= 0 && i + 1 < argv.length && !String(argv[i + 1]).startsWith('--') ? argv[i + 1] : undefined;
};

function nowISO() {
  const d = new Date();
  const et = new Intl.DateTimeFormat('en-US', {
    timeZone: 'America/Detroit',
    year: 'numeric', month: '2-digit', day: '2-digit',
    hour: '2-digit', minute: '2-digit', second: '2-digit',
    hour12: false
  }).formatToParts(d);
  const g = (t) => et.find((x) => x.type === t).value;
  return `${g('year')}-${g('month')}-${g('day')}T${g('hour')}:${g('minute')}:${g('second')}-05:00`;
}

function usage() {
  console.log(`Discernment-update hook (write-forward only)

Usage:
  node scripts/discern-update.js --help
  node scripts/discern-update.js --prompt "…" [--response "…"] [--apply] [--host studio|mini|air|box]
  node scripts/discern-update.js --event path.json [--apply]

Classifies every chat prompt/response:
  (a) new master-task-list item
  (b) SOP / modus operandi dated write-forward
  (c) other — subtype required: app-state | reference-artifact | sub-app-change | hold-skip

Daemon: ${DISCERNER_BASE}  (GbotAR0 Discerner)
Fallback: ${OLLAMA_BASE}   (local Qwen per SOP-OllamaDefault.md)

--apply appends only. It never deletes, never rewrites history, never force-pushes.
Updatable surfaces: ${UPDATABLE.join(', ')}.
`);
}

function httpJson(method, url, body, timeoutMs) {
  return new Promise((resolve) => {
    let u;
    try { u = new URL(url); } catch (e) { return resolve({ ok: false, error: 'bad url' }); }
    const data = body ? Buffer.from(JSON.stringify(body)) : null;
    const req = http.request({
      method,
      hostname: u.hostname,
      port: u.port || 80,
      path: u.pathname + u.search,
      timeout: timeoutMs || 2500,
      headers: Object.assign(
        { Accept: 'application/json' },
        data ? { 'Content-Type': 'application/json', 'Content-Length': data.length } : {}
      )
    }, (res) => {
      const chunks = [];
      res.on('data', (c) => chunks.push(c));
      res.on('end', () => {
        const text = Buffer.concat(chunks).toString('utf8');
        let json = null;
        try { json = JSON.parse(text); } catch (e) { json = null; }
        resolve({ ok: res.statusCode >= 200 && res.statusCode < 300, status: res.statusCode, json, text });
      });
    });
    req.on('timeout', () => { req.destroy(new Error('timeout')); });
    req.on('error', (e) => resolve({ ok: false, error: e.message }));
    if (data) req.write(data);
    req.end();
  });
}

function sha256(s) {
  return crypto.createHash('sha256').update(s).digest('hex');
}

function ensureDirs() {
  fs.mkdirSync(EVENTS_DIR, { recursive: true });
  fs.mkdirSync(CLASS_DIR, { recursive: true });
  fs.mkdirSync(HOLDS_DIR, { recursive: true });
}

function buildEvent(prompt, response, extra) {
  const summary = String(prompt || '').replace(/\s+/g, ' ').trim().slice(0, 240);
  const eventId = crypto.randomUUID();
  return {
    schema: 'gbotar0.discerner.event/v1',
    eventId,
    observedAt: nowISO(),
    timezone: 'America/Detroit',
    source: {
      host: val('--host') || process.env.OLLAMA_QN_HOST || 'box',
      machineId: null,
      channel: 'chat',
      actor: 'edgar',
      app: 'email-calendar-ops'
    },
    kind: 'prompt',
    payload: {
      summary,
      textRef: 'sha256:' + sha256(String(prompt || '') + '\n' + String(response || '')),
      action: extra && extra.action ? extra.action : 'classify chat prompt/response for write-forward filing',
      hasResponse: Boolean(response)
    },
    related: { taskIds: [], sopIds: ['SOP.md', 'MODUS-OPERANDI.md'], appIds: ['email-calendar-ops'] }
  };
}

function classifyPrompt(event, prompt, response) {
  return `You are the Email & Calendar Operations discernment agent.
Classify this chat event. Return JSON only, no markdown fences.
Write-forward only. Never delete. Never invent GREEN or LIVE. No secrets.

Schema:
{
  "schema": "gbotar0.discerner.classification/v1",
  "eventId": "${event.eventId}",
  "classifiedAt": "<ISO-8601>",
  "timezone": "America/Detroit",
  "host": "${event.source.host}",
  "model": { "endpoint": "${OLLAMA_BASE}", "name": "<selected>" },
  "labels": [{ "class": "a|b|c", "subtype": "<required when class is c, else null>", "confidence": 0.0, "rationale": "<short, non-secret>" }],
  "routes": [{ "tree": "email-calendar-ops", "path": "<relative path>", "op": "append|create-new-file|update-dated-entry" }],
  "guardrails": { "writeForwardOnly": true, "noUndo": true, "zeroDeletions": true, "forcePush": false },
  "updateSurfaces": {
    "app": true|false,
    "worktree": true|false,
    "INSTRUCTIONS.md": true|false,
    "REFERENCE.md": true|false,
    "PLAYBOOK.md": true|false,
    "PLAY.html": true|false,
    "master-task-list": true|false
  }
}

Class (a) = new master-task-list item.
Class (b) = SOP / modus operandi dated write-forward.
Class (c) subtypes: app-state | reference-artifact | sub-app-change | hold-skip.

Prompt summary: ${event.payload.summary}
Response present: ${event.payload.hasResponse}
`;
}

function parseModelJson(text) {
  if (!text) return null;
  const stripped = String(text).replace(/^```(?:json)?\s*/i, '').replace(/\s*```$/, '').trim();
  const start = stripped.indexOf('{');
  const end = stripped.lastIndexOf('}');
  if (start < 0 || end <= start) return null;
  try { return JSON.parse(stripped.slice(start, end + 1)); } catch (e) { return null; }
}

function holdSkip(event, rationale, model) {
  return {
    schema: 'gbotar0.discerner.classification/v1',
    eventId: event.eventId,
    classifiedAt: nowISO(),
    timezone: 'America/Detroit',
    host: event.source.host,
    model: model || { endpoint: OLLAMA_BASE, name: null },
    labels: [{ class: 'c', subtype: 'hold-skip', confidence: 0, rationale }],
    routes: [{ tree: 'email-calendar-ops', path: 'discerner/holds/', op: 'append' }],
    guardrails: { writeForwardOnly: true, noUndo: true, zeroDeletions: true, forcePush: false },
    updateSurfaces: {
      app: false, worktree: false,
      'INSTRUCTIONS.md': false, 'REFERENCE.md': false, 'PLAYBOOK.md': false, 'PLAY.html': false,
      'master-task-list': false
    }
  };
}

function normalizeClassification(raw, event, via) {
  if (!raw || typeof raw !== 'object') return holdSkip(event, 'classifier returned no JSON', via);
  const labels = Array.isArray(raw.labels) && raw.labels.length
    ? raw.labels
    : [{ class: 'c', subtype: 'hold-skip', confidence: 0, rationale: 'missing labels' }];
  const clean = labels.map((lab) => normalizeLabel(lab));
  return {
    schema: 'gbotar0.discerner.classification/v1',
    eventId: event.eventId,
    classifiedAt: nowISO(),
    timezone: 'America/Detroit',
    host: event.source.host,
    model: raw.model || via,
    labels: clean,
    routes: Array.isArray(raw.routes) ? raw.routes : [],
    guardrails: {
      writeForwardOnly: true,
      noUndo: true,
      zeroDeletions: true,
      forcePush: false
    },
    updateSurfaces: raw.updateSurfaces || {
      app: false, worktree: false,
      'INSTRUCTIONS.md': false, 'REFERENCE.md': false, 'PLAYBOOK.md': false, 'PLAY.html': false,
      'master-task-list': false
    },
    source: via && via.endpoint === DISCERNER_BASE ? 'discerner-daemon' : 'ollama-fallback'
  };
}

function normalizeLabel(lab) {
  const cls = String((lab && lab.class) || 'c').toLowerCase();
  switch (cls) {
    case 'a':
      return { class: 'a', subtype: null, confidence: Number(lab.confidence) || 0, rationale: lab.rationale || 'new task' };
    case 'b':
      return { class: 'b', subtype: null, confidence: Number(lab.confidence) || 0, rationale: lab.rationale || 'sop/mo update' };
    case 'c': {
      const subtype = lab.subtype || 'hold-skip';
      switch (subtype) {
        case 'app-state':
        case 'reference-artifact':
        case 'sub-app-change':
        case 'hold-skip':
        case 'ledger-event':
        case 'isolated-room':
          return { class: 'c', subtype, confidence: Number(lab.confidence) || 0, rationale: lab.rationale || subtype };
        default: {
          const _exhaustive = subtype;
          return { class: 'c', subtype: 'hold-skip', confidence: 0, rationale: 'unknown subtype ' + _exhaustive };
        }
      }
    }
    default: {
      const _exhaustive = cls;
      return { class: 'c', subtype: 'hold-skip', confidence: 0, rationale: 'unknown class ' + _exhaustive };
    }
  }
}

async function classify(event, prompt, response) {
  const daemon = await httpJson('POST', DISCERNER_BASE + '/classify', { event, prompt, response }, 2500);
  if (daemon.ok && daemon.json) {
    return normalizeClassification(daemon.json, event, { endpoint: DISCERNER_BASE, name: 'discerner' });
  }
  const probe = await httpJson('GET', DISCERNER_BASE + '/health', null, 800);
  const daemonNote = daemon.error || ('HTTP ' + (daemon.status || 'down'));
  try {
    const promptText = classifyPrompt(event, prompt, response);
    const out = execFileSync('node', [CLIENT, '--chat', promptText, '--max-tokens', '500'], {
      cwd: ROOT,
      encoding: 'utf8',
      timeout: 120000
    });
    const parsedChat = JSON.parse(out);
    const raw = parseModelJson(parsedChat.reply || '');
    const cls = normalizeClassification(raw, event, {
      endpoint: OLLAMA_BASE,
      name: parsedChat.model || null
    });
    cls.daemon = { reachable: probe.ok, note: daemonNote };
    return cls;
  } catch (e) {
    return holdSkip(event, 'Discerner daemon down (' + daemonNote + '); Ollama fallback failed: ' + e.message, {
      endpoint: OLLAMA_BASE,
      name: null
    });
  }
}

function stampPath(dir, id) {
  const day = nowISO().slice(0, 10).replace(/-/g, '');
  return path.join(dir, `${day}-${id}.json`);
}

function writeForwardJson(file, obj) {
  if (fs.existsSync(file)) {
    throw new Error('refusing to overwrite existing ' + path.relative(ROOT, file));
  }
  fs.writeFileSync(file, JSON.stringify(obj, null, 2) + '\n');
}

function appendDatedNote(rel, heading, body) {
  const file = path.join(ROOT, rel);
  if (!fs.existsSync(file)) {
    throw new Error('missing ' + rel);
  }
  const stamp = nowISO();
  const block = `\n\n<!-- discern-update ${stamp} (append-only) -->\n## Discerner filing — ${stamp}\n\n${heading}\n\n${body}\n`;
  fs.appendFileSync(file, block);
}

function applyRoutes(event, classification) {
  const applied = [];
  for (const label of classification.labels) {
    switch (label.class) {
      case 'a': {
        const title = (label.rationale || 'discerner-filed task').slice(0, 80);
        const out = execFileSync('node', [
          path.join(ROOT, 'master-task-list', 'append-task.js'),
          '--add', '--title', title, '--status', 'queued', '--lane', 'P2', '--slots', '0', '--parallel',
          '--notes', 'Filed by discern-update.js (class a). Write-forward only.'
        ], { cwd: ROOT, encoding: 'utf8' });
        applied.push({ op: 'append-task --add', detail: out.trim() });
        break;
      }
      case 'b': {
        appendDatedNote('SOP.md', '**Class (b) SOP / modus operandi filing.**', label.rationale || '');
        appendDatedNote('MODUS-OPERANDI.md', '**Class (b) modus operandi filing.**', label.rationale || '');
        applied.push({ op: 'append dated SOP/MO entries', detail: label.rationale });
        break;
      }
      case 'c': {
        switch (label.subtype) {
          case 'hold-skip':
            writeForwardJson(stampPath(HOLDS_DIR, event.eventId), { event, classification, label });
            applied.push({ op: 'hold-skip', detail: label.rationale });
            break;
          case 'reference-artifact':
            appendDatedNote('REFERENCE.md', '**Class (c) reference-artifact.**', label.rationale || '');
            applied.push({ op: 'append REFERENCE.md', detail: label.rationale });
            break;
          case 'app-state':
            fs.appendFileSync(path.join(ROOT, 'execution-log.md'), `\n- **Discerner app-state (${nowISO()}).** ${label.rationale || ''}\n`);
            applied.push({ op: 'append execution-log.md', detail: label.rationale });
            break;
          case 'sub-app-change':
            fs.appendFileSync(path.join(ROOT, 'execution-log.md'), `\n- **Discerner sub-app-change (${nowISO()}).** ${label.rationale || ''} — nested run.exe still required.\n`);
            applied.push({ op: 'append execution-log.md', detail: label.rationale });
            break;
          case 'ledger-event':
          case 'isolated-room':
            writeForwardJson(stampPath(HOLDS_DIR, event.eventId + '-' + label.subtype), { event, label, note: 'proposal / index only; no live chain write' });
            applied.push({ op: label.subtype, detail: 'filed as proposal/hold' });
            break;
          default: {
            const _exhaustive = label.subtype;
            throw new Error('unhandled subtype ' + _exhaustive);
          }
        }
        break;
      }
      default: {
        const _exhaustive = label.class;
        throw new Error('unhandled class ' + _exhaustive);
      }
    }
  }
  return applied;
}

async function main() {
  if (has('--help') || has('-h') || argv.length === 0) {
    usage();
    process.exit(0);
  }
  ensureDirs();
  let event;
  let prompt = val('--prompt') || '';
  let response = val('--response') || '';
  if (has('--event')) {
    const p = val('--event');
    if (!p) { console.error('--event needs a path'); process.exit(2); }
    event = JSON.parse(fs.readFileSync(p, 'utf8'));
    prompt = prompt || (event.payload && event.payload.summary) || '';
  } else {
    if (!prompt) { console.error('--prompt required (or --event)'); process.exit(2); }
    event = buildEvent(prompt, response, {});
  }
  const eventFile = stampPath(EVENTS_DIR, event.eventId);
  writeForwardJson(eventFile, event);
  const classification = await classify(event, prompt, response);
  const classFile = stampPath(CLASS_DIR, event.eventId);
  writeForwardJson(classFile, classification);
  const result = {
    eventFile: path.relative(ROOT, eventFile),
    classFile: path.relative(ROOT, classFile),
    labels: classification.labels,
    updateSurfaces: classification.updateSurfaces,
    applied: []
  };
  if (has('--apply')) {
    result.applied = applyRoutes(event, classification);
  }
  console.log(JSON.stringify(result, null, 2));
}

main().catch((e) => { console.error(e.message); process.exit(1); });
