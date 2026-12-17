import { readFileSync, writeFileSync, readdirSync, mkdirSync } from 'node:fs';
import { dirname } from 'node:path';

const KEY_RE = /(sk|pk|mfk)_[A-Za-z0-9_-]{12,}/g;
const CARD_RE = /\b(?:\d{4}[- ]?){3}\d{4}\b/g;

// A key match needs one of the three prefixes, so a single probe decides whether the
// key pass is worth running at all. A log full of snake_case names and no key skips
// it, and a probe hit only costs the pass it would have run anyway.
const KEY_PROBE = /(?:sk|pk|mfk)_/;

const LOCAL = 1;
const DOMAIN = 2;
const LETTER = 4;
const TABLE = new Uint8Array(256);

function mark(chars, bits) {
  for (let i = 0; i < chars.length; i++) TABLE[chars.charCodeAt(i)] |= bits;
}

const LETTERS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz';
mark(LETTERS + '0123456789', LOCAL | DOMAIN);
mark(LETTERS, LETTER);
mark('_', LOCAL);
mark('-', LOCAL | DOMAIN);
mark('.', LOCAL | DOMAIN);
mark('%+', LOCAL);

// Emails are found by hand instead of by the pattern, because the pattern backtracks
// quadratically when the engine tries it at every position of a long run of local
// characters. Every '@' is a candidate: the local part is the run of local characters
// just before it, and the match ends at the rightmost dot of the domain run that has
// two or more letters behind it, which is exactly where the greedy pattern stops.
function maskEmails(text) {
  const n = text.length;
  let out = '';
  let done = 0;
  let i = 0;
  for (;;) {
    const at = text.indexOf('@', i);
    if (at < 0) break;
    let start = at;
    while (start > i && (TABLE[text.charCodeAt(start - 1)] & LOCAL)) start--;
    if (start === at) {
      i = at + 1;
      continue;
    }
    let end = at + 1;
    while (end < n && (TABLE[text.charCodeAt(end)] & DOMAIN)) end++;
    let letters = 0;
    let stop = -1;
    for (let k = end - 1; k > at + 1; k--) {
      const code = text.charCodeAt(k);
      if (TABLE[code] & LETTER) {
        letters++;
      } else if (code === 46 && letters >= 2) {
        stop = k + 1 + letters;
        break;
      } else {
        letters = 0;
      }
    }
    if (stop < 0) {
      i = at + 1;
      continue;
    }
    out += text.slice(done, start) + '[EMAIL]';
    done = stop;
    i = stop;
  }
  return done === 0 ? text : out + text.slice(done);
}

function sanitize(text) {
  const keys = KEY_PROBE.test(text) ? text.replace(KEY_RE, '[KEY]') : text;
  return maskEmails(keys).replace(CARD_RE, '[CARD]');
}

let inPath = process.argv[2];
let outPath = process.argv[3];
if (!inPath) {
  const names = readdirSync('/input').sort();
  const name = names.find((entry) => entry.endsWith('.in')) ?? names[0];
  inPath = '/input/' + name;
  outPath = '/output/' + name.replace(/\.in$/, '.out');
}
mkdirSync(dirname(outPath), { recursive: true });

// latin1 maps one byte to one character and back, so every byte the patterns do not
// touch comes out exactly as it went in, and the ASCII patterns read the same either
// way. One read, three passes, one write.
writeFileSync(outPath, Buffer.from(sanitize(readFileSync(inPath, 'latin1')), 'latin1'));
