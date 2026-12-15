// Top-10 word frequency, built for speed.
//
// One pass over the raw bytes. Words of up to 3 letters go to a direct
// counter array indexed by their 5-bit-per-letter packing. Longer words go
// to an open-addressing hash table keyed by the exact packing of their
// first 11 letters (two int32s), so identity for words up to 11 letters is
// exact with no string allocation; words longer than that also carry a
// rolling hash of the remaining letters and are confirmed byte for byte,
// so no two different words are ever merged. Only the ten winning words
// are ever turned into strings.
import { readFileSync, writeFileSync, readdirSync } from "node:fs";

const inDir = process.env.MAKEFUN_INPUT_DIR || "/input";
const outDir = process.env.MAKEFUN_OUTPUT_DIR || "/output";
const file = readdirSync(inDir).find((f) => f.endsWith(".in")) as string;
const buf = readFileSync(inDir + "/" + file);
const n = buf.length;

// Direct counters for 1-3 letter words: index is the 5-bit packing itself.
const shortCount = new Int32Array(32768);
const shortOff = new Int32Array(32768);
const shortTouched: number[] = [];

// Hash table for words of 4+ letters, sized to the input.
let cap = 8192;
while (cap < n / 8 && cap < 1048576) cap <<= 1;
const mask = cap - 1;
const shift = 32 - (31 - Math.clz32(cap));
const tA = new Int32Array(cap); // first 6 letters, 5 bits each
const tB = new Int32Array(cap); // next 5 letters, 5 bits each
const tH = new Int32Array(cap); // rolling hash of letters past the 11th
const tCnt = new Int32Array(cap);
const tOff = new Int32Array(cap);
const tLen = new Uint16Array(cap);
const slots: number[] = [];

let i = 0;
while (i < n) {
  while (i < n && buf[i] < 97) i++;
  if (i >= n) break;
  const start = i;
  let a = 0;
  let b = 0;
  let h = 0;
  let len = 0;
  // Staged scan: first 6 letters into a, next 5 into b, the rest into the
  // rolling hash. No per-letter length branches inside a stage.
  while (len < 6 && i < n) {
    const c = buf[i];
    if (c < 97) break;
    a = (a << 5) | (c - 96);
    len++;
    i++;
  }
  if (len === 6) {
    while (len < 11 && i < n) {
      const c = buf[i];
      if (c < 97) break;
      b = (b << 5) | (c - 96);
      len++;
      i++;
    }
    if (len === 11) {
      while (i < n) {
        const c = buf[i];
        if (c < 97) break;
        h = (Math.imul(h, 31) + (c - 96)) | 0;
        len++;
        i++;
      }
    }
  }
  if (len <= 3) {
    if (shortCount[a] === 0) {
      shortTouched.push(a);
      shortOff[a] = start;
    }
    shortCount[a]++;
    continue;
  }
  let s =
    Math.imul(a + Math.imul(b, 31) + h, 2654435761) >>> shift;
  for (;;) {
    const cnt = tCnt[s];
    if (cnt === 0) {
      tA[s] = a;
      tB[s] = b;
      tH[s] = h;
      tCnt[s] = 1;
      tOff[s] = start;
      tLen[s] = len;
      slots.push(s);
      break;
    }
    if (tA[s] === a && tB[s] === b && tLen[s] === len && tH[s] === h) {
      if (len <= 11) {
        tCnt[s] = cnt + 1;
        break;
      }
      // Long word: same prefix packing and tail hash is not proof.
      const o = tOff[s];
      let same = true;
      for (let k = 11; k < len; k++) {
        if (buf[o + k] !== buf[start + k]) {
          same = false;
          break;
        }
      }
      if (same) {
        tCnt[s] = cnt + 1;
        break;
      }
    }
    s = (s + 1) & mask;
  }
}

// First pass: the 10th-highest count, from counts alone.
const topCounts: number[] = [];
const distinct = shortTouched.length + slots.length;
for (let idx = 0; idx < distinct; idx++) {
  const c =
    idx < shortTouched.length
      ? shortCount[shortTouched[idx]]
      : tCnt[slots[idx - shortTouched.length]];
  if (topCounts.length === 10 && c <= topCounts[9]) continue;
  let j = topCounts.length;
  topCounts.push(c);
  while (j > 0 && topCounts[j - 1] < c) {
    topCounts[j] = topCounts[j - 1];
    j--;
  }
  topCounts[j] = c;
  if (topCounts.length > 10) topCounts.length = 10;
}
const threshold = topCounts.length === 10 ? topCounts[9] : 0;

// Second pass: only words at or above the threshold can place. Keep the
// best ten ordered by count descending, then word ascending byte by byte.
type Entry = { c: number; o: number; l: number };
const top: Entry[] = [];
const lexCmp = (o1: number, l1: number, o2: number, l2: number): number => {
  const m = l1 < l2 ? l1 : l2;
  for (let k = 0; k < m; k++) {
    const d = buf[o1 + k] - buf[o2 + k];
    if (d !== 0) return d;
  }
  return l1 - l2;
};
for (let idx = 0; idx < distinct; idx++) {
  let c: number;
  let o: number;
  let l: number;
  if (idx < shortTouched.length) {
    const a = shortTouched[idx];
    c = shortCount[a];
    o = shortOff[a];
    l = a < 32 ? 1 : a < 1024 ? 2 : 3;
  } else {
    const s = slots[idx - shortTouched.length];
    c = tCnt[s];
    o = tOff[s];
    l = tLen[s];
  }
  if (c < threshold) continue;
  if (top.length === 10) {
    const w = top[9];
    if (c < w.c || (c === w.c && lexCmp(o, l, w.o, w.l) >= 0)) continue;
  }
  let j = top.length;
  top.push({ c, o, l });
  while (j > 0) {
    const p = top[j - 1];
    if (p.c > c || (p.c === c && lexCmp(p.o, p.l, o, l) < 0)) break;
    top[j] = p;
    j--;
  }
  top[j] = { c, o, l };
  if (top.length > 10) top.length = 10;
}

let out = "";
for (const e of top) {
  out += buf.toString("latin1", e.o, e.o + e.l) + " " + e.c + "\n";
}
writeFileSync(outDir + "/" + file.slice(0, -3) + ".out", out);
