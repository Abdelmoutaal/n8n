// Push every workflows/*.json to n8n through its public API.
// Matches existing workflows by exact name: updates them, otherwise creates them. Then activates.
// Workflows that are not in this folder are never touched.
// Env: N8N_URL (e.g. https://flow.digitalstratify.co), N8N_API_KEY.
import { readdir, readFile } from 'node:fs/promises';
import path from 'node:path';

const base = (process.env.N8N_URL || '').replace(/\/$/, '');
const key = process.env.N8N_API_KEY;
if (!base || !key) {
  console.error('N8N_URL and N8N_API_KEY are required');
  process.exit(1);
}

async function api(method, route, body) {
  const res = await fetch(`${base}/api/v1${route}`, {
    method,
    headers: { 'X-N8N-API-KEY': key, 'Content-Type': 'application/json', Accept: 'application/json' },
    body: body ? JSON.stringify(body) : undefined,
  });
  const text = await res.text();
  if (!res.ok) throw new Error(`${method} ${route} -> ${res.status}: ${text}`);
  return text ? JSON.parse(text) : {};
}

async function listAll() {
  const all = [];
  let cursor;
  do {
    const q = new URLSearchParams({ limit: '250' });
    if (cursor) q.set('cursor', cursor);
    const page = await api('GET', `/workflows?${q}`);
    all.push(...(page.data || []));
    cursor = page.nextCursor;
  } while (cursor);
  return all;
}

const dir = path.resolve('workflows');
const files = (await readdir(dir)).filter((f) => f.endsWith('.json')).sort();
const existing = await listAll();
let failed = 0;

for (const file of files) {
  const wf = JSON.parse(await readFile(path.join(dir, file), 'utf8'));
  const payload = { name: wf.name, nodes: wf.nodes, connections: wf.connections, settings: wf.settings || {} };
  try {
    const match = existing.filter((w) => w.name === wf.name);
    if (match.length > 1) throw new Error(`several workflows are named "${wf.name}", rename them in n8n first`);
    let id;
    if (match.length === 1) {
      id = match[0].id;
      await api('PUT', `/workflows/${id}`, payload);
      console.log(`updated  ${wf.name} (${id})`);
    } else {
      id = (await api('POST', '/workflows', payload)).id;
      console.log(`created  ${wf.name} (${id})`);
    }
    if (wf.active !== false) {
      await api('POST', `/workflows/${id}/activate`);
      console.log(`active   ${wf.name}`);
    }
  } catch (err) {
    failed++;
    console.error(`FAILED   ${file}: ${err.message}`);
  }
}

if (failed) process.exit(1);
