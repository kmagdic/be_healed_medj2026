// Gradi index.html iz src/app.html + app_data.json + pdf_data.json.
// Svi podaci (uključujući Drive ID-jeve) šifriraju se AES-GCM ključem
// izvedenim iz lozinke (PBKDF2-SHA256), pa se bez lozinke ne mogu pročitati.
//
// Upotreba:  node scripts/build.mjs   (lozinka iz .hwp_password ili HWP_PASSWORD)
// Lozinka se nikad ne sprema u repo.

import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import { webcrypto as wc } from 'node:crypto';

// lozinka: HWP_PASSWORD ili lokalna datoteka .hwp_password (u .gitignore)
const pwFile = new URL('../.hwp_password', import.meta.url);
const pw = process.env.HWP_PASSWORD || (existsSync(pwFile) ? readFileSync(pwFile, 'utf8').trim() : '');
if (!pw) {
  console.error('Postavi lozinku: HWP_PASSWORD=... node scripts/build.mjs  (ili je upiši u .hwp_password)');
  process.exit(1);
}

const root = new URL('..', import.meta.url);
const read = p => readFileSync(new URL(p, root), 'utf8');

const days = JSON.parse(read('app_data.json'));
const pdfs = JSON.parse(read('pdf_data.json'));
const tpl = read('src/app.html');
if (!tpl.includes('__PAYLOAD__')) throw new Error('src/app.html nema __PAYLOAD__ placeholder');

const ITER = 400_000;
const enc = new TextEncoder();
const salt = wc.getRandomValues(new Uint8Array(16));
const iv = wc.getRandomValues(new Uint8Array(12));

const base = await wc.subtle.importKey('raw', enc.encode(pw), 'PBKDF2', false, ['deriveKey']);
const key = await wc.subtle.deriveKey(
  { name: 'PBKDF2', salt, iterations: ITER, hash: 'SHA-256' },
  base, { name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt']);

const plain = enc.encode(JSON.stringify({ days, pdfs }));
const ct = new Uint8Array(await wc.subtle.encrypt({ name: 'AES-GCM', iv }, key, plain));

// provjera: dešifriranje mora vratiti isto
const back = new Uint8Array(await wc.subtle.decrypt({ name: 'AES-GCM', iv }, key, ct));
if (Buffer.compare(Buffer.from(back), Buffer.from(plain)) !== 0) throw new Error('Round-trip provjera nije prošla');

const b64 = u => Buffer.from(u).toString('base64');
const payload = JSON.stringify({ v: 1, it: ITER, s: b64(salt), iv: b64(iv), c: b64(ct) });
const out = tpl.replace('__PAYLOAD__', () => payload);

// nijedan Drive ID ne smije završiti u nešifriranom HTML-u
const ids = [...days.flatMap(d => [d.videoId, d.audioId]), ...pdfs.map(p => p.id)];
const leaked = ids.filter(id => out.includes(id));
if (leaked.length) throw new Error('Drive ID-jevi vidljivi u HTML-u: ' + leaked.join(', '));

writeFileSync(new URL('index.html', root), out);
console.log(`index.html: ${(out.length / 1024).toFixed(0)} KB, ${days.length} dana, ${pdfs.length} dokumenata, šifrirano (PBKDF2 ${ITER} iteracija)`);
