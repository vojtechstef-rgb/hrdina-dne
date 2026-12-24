// Kontrola souborů: offline seznam je úplný a každý import má svůj export.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync, existsSync } from 'node:fs';
const root = new URL('../', import.meta.url), read = f => readFileSync(new URL(f, root), 'utf8'), js = readdirSync(new URL('js/', root)).filter(f => f.endsWith('.js'));

test('service worker zná všechny soubory hry a žádný navíc', () => {
  const list = [...read('sw.js').matchAll(/'([\w./-]+\.\w+)'/g)].map(m => m[1]); for (const f of list) assert.ok(existsSync(new URL(f, root)), `chybí ${f}`);
  for (const f of js) assert.ok(list.includes(`js/${f}`), `js/${f} není v seznamu pro offline`); for (const f of readdirSync(new URL('fonts/', root)).filter(f => f.endsWith('.woff2'))) assert.ok(list.includes(`fonts/${f}`), f);
});
test('každé importované jméno modul opravdu vyváží', () => {
  const out = {}; for (const f of js) {
    const s = read(`js/${f}`), n = new Set(); for (const m of s.matchAll(/^export\s+(?:async\s+)?(?:function\*?|class)\s+(\w+)/gm)) n.add(m[1]);
    for (const m of s.matchAll(/^export\s+\{([^}]+)\}/gm)) for (const q of m[1].split(',')) n.add(q.trim().split(/\s+as\s+/).pop());
    for (const m of s.matchAll(/^export\s+(?:const|let)\s+(.*)$/gm)) { const d = m[1].match(/^\{([^}]+)\}/); if (d) for (const q of d[1].split(',')) n.add(q.trim().split(':').pop().trim()); for (const q of (d ? m[1].slice(d[0].length) : m[1]).matchAll(/(?:^|,\s*)([\w$]+)\s*(?==)/g)) n.add(q[1]); } out[f] = n;
  }
  for (const f of js) for (const m of read(`js/${f}`).matchAll(/import\s+\{([^}]+)\}\s+from\s+'\.\/([\w.]+)'/g)) for (const q of m[1].split(',')) { const n = q.trim().split(/\s+as\s+/)[0]; if (n) assert.ok(out[m[2]]?.has(n), `${f}: ${m[2]} nevyváží ${n}`); }
});
test('každá akce tlačítka existuje', () => {
  const all = js.map(f => read(`js/${f}`)).join('\n'), have = new Set([...all.matchAll(/\bA\.(\w+)\s*=/g), ...all.matchAll(/\bA\['([\w-]+)'\]\s*=/g)].map(m => m[1]));
  for (const m of all.matchAll(/data-a="([a-z][\w-]*)(?=[:"$])/g)) assert.ok(have.has(m[1]), `chybí akce ${m[1]}`);
});
