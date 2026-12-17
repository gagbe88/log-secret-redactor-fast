import { readFileSync, writeFileSync, readdirSync, mkdirSync } from 'node:fs';
import { dirname } from 'node:path';

const KEY_RE = /(sk|pk|mfk)_[A-Za-z0-9_-]{12,}/g;
const CARD_RE = /\b(?:\d{4}[- ]?){3}\d{4}\b/g;
// Cheap single scan for the three prefixes: a log of snake_case names and no key
// never pays for the replace pass, and a probe hit only costs that pass.
const KEY_PROBE = /(?:sk|pk|mfk)_/;

const LOCAL = 1, DOMAIN = 2, LETTER = 4;
const T = new Uint8Array(256);
const ALPHA = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz';
const DIGITS = '0123456789';
const mark = (chars, bits) => {
  for (let j = 0; j < chars.length; j++) T[chars.charCodeAt(j)] |= bits;
};
mark(ALPHA + DIGITS, LOCAL | DOMAIN);
mark(ALPHA, LETTER);
mark('_', LOCAL);
mark('-', LOCAL | DOMAIN);
mark('.', LOCAL | DOMAIN);
mark('%+', LOCAL);

// Emails are found by hand, anchored on '@', because the email pattern backtracks
// quadratically when the engine tries it at every position of a long run of local
// characters. Keys and cards are left to the engine: both scan linearly and are
// faster there than a byte loop.
function sanitize(str) {
  const s1 = KEY_PROBE.test(str) ? str.replace(KEY_RE, '[KEY]') : str;
  const n = s1.length;
  let acc = '';
  let pos = 0;
  let i = 0;
  for (;;) {
    const at = s1.indexOf('@', i);
    if (at < 0) break;
    let ls = at;
    while (ls > i && (T[s1.charCodeAt(ls - 1)] & LOCAL)) ls--;
    if (ls === at) { i = at + 1; continue; }
    let de = at + 1;
    while (de < n && (T[s1.charCodeAt(de)] & DOMAIN)) de++;
    let run = 0, k = de - 1, found = -1;
    while (k > at + 1) {
      const c = s1.charCodeAt(k);
      if (T[c] & LETTER) { run++; k--; }
      else if (c === 46 && run >= 2) { found = k + 1 + run; break; }
      else { run = 0; k--; }
    }
    if (found < 0) { i = at + 1; continue; }
    acc += s1.slice(pos, ls) + '[EMAIL]';
    pos = found;
    i = found;
  }
  const s2 = pos === 0 ? s1 : acc + s1.slice(pos);
  return s2.replace(CARD_RE, '[CARD]');
}

let inPath = process.argv[2];
let outPath = process.argv[3];
if (!inPath) {
  const names = readdirSync('/input').sort();
  const name = names.find((n) => n.endsWith('.in')) ?? names[0];
  inPath = '/input/' + name;
  outPath = '/output/' + name.replace(/\.in$/, '.out');
}
mkdirSync(dirname(outPath), { recursive: true });
writeFileSync(outPath, Buffer.from(sanitize(readFileSync(inPath, 'latin1')), 'latin1'));
