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

try {
  const response = await fetch(`${base}/api/tags`, { headers, signal: AbortSignal.timeout(15000) });
  out(`GET /api/tags -> ${response.status}`);
  const text = await response.text();
  if (!response.ok) {
    out(text.slice(0, 300));
    process.exit(1);
  }
  const names = (JSON.parse(text).models ?? []).map((m) => m.name);
  out(`Models on the server:\n  ${names.join('\n  ') || '(none)'}`);
  out(
    names.includes(model)
      ? `OK: "${model}" is available.`
      : `NOT FOUND: "${model}". Set AI_MODEL to one of the names above.`,
  );
} catch (error) {
  out(`Could not reach ${base}: ${error.message}`);
  process.exit(1);
}
