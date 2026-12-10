const RULES: [RegExp, string][] = [
  // eslint-disable-next-line no-control-regex
  [/\u001b\[[0-9;]*m/g, ''], // terminal colours
  [/(authorization["']?\s*[:=]\s*["']?)(bearer|basic)?\s*[A-Za-z0-9._~+/=-]+/gi, '$1[redacted]'],
  [/(cookie["']?\s*[:=]\s*["']?)[^"'\n]+/gi, '$1[redacted]'],
  [/("?(?:token|password|secret|api[_-]?key)"?\s*[:=]\s*"?)[^",\s}]+/gi, '$1[redacted]'],
  [/\b[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}\b/g, '[email]'],
];

/** Removes secrets and personal data, then trims to a size a model can read quickly. */
export function redact(text: string, maxLength = 2000): string {
  let out = text;
  for (const [pattern, replacement] of RULES) out = out.replace(pattern, replacement);
  return out.length > maxLength ? `${out.slice(0, maxLength)}… [trimmed]` : out;
}
