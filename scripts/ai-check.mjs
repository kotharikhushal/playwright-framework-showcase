// Checks the model server before a triage run: is it reachable, does the key work,
// and which model tags exist. Usage: npm run ai:check (reads the same AI_* settings).
import 'dotenv/config';

const base = (process.env.AI_BASE_URL ?? '').replace(/\/$/, '');
const model = process.env.AI_MODEL ?? 'gemma4:12b';
if (!base) {
  process.stdout.write('Set AI_BASE_URL first.\n');
  process.exit(1);
}

const scheme = process.env.AI_AUTH_SCHEME ?? 'Bearer';
const key = process.env.AI_API_KEY;
const headers = key
  ? { [process.env.AI_AUTH_HEADER ?? 'Authorization']: scheme ? `${scheme} ${key}` : key }
  : {};

const out = (line) => process.stdout.write(`${line}\n`);

const probes = [
  ['ollama  (AI_API_STYLE=ollama)', '/api/tags', (j) => (j.models ?? []).map((m) => m.name)],
  ['openai  (AI_API_STYLE=openai)', '/v1/models', (j) => (j.data ?? []).map((m) => m.id)],
];

let worked = false;
for (const [label, path, pick] of probes) {
  try {
    const response = await fetch(`${base}${path}`, { headers, signal: AbortSignal.timeout(15000) });
    const text = await response.text();
    out(`${label}: GET ${path} -> ${response.status}`);
    if (!response.ok) {
      out(`  ${text.slice(0, 160).replace(/\s+/g, ' ')}`);
      continue;
    }
    const names = pick(JSON.parse(text));
    out(`  models: ${names.join(', ') || '(none)'}`);
    out(
      names.includes(model)
        ? `  OK: "${model}" is available.`
        : `  "${model}" not listed: set AI_MODEL to a name above.`,
    );
    worked = true;
  } catch (error) {
    out(`${label}: ${error.message}`);
  }
}
out(
  worked
    ? 'Use the style that returned 200 as AI_API_STYLE.'
    : 'Neither style answered: check the URL and key.',
);
process.exit(worked ? 0 : 1);
