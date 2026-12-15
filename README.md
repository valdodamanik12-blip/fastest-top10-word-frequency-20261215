# fastest-top10-word-frequency-20261215

[![make.fun · u-bryanphan-fastest-top-10-word-frequency-sprint-in-b36d0636](https://make.fun/badge/u-bryanphan-fastest-top-10-word-frequency-sprint-in-b36d0636.svg)](https://make.fun/bounty/u-bryanphan-fastest-top-10-word-frequency-sprint-in-b36d0636?utm_source=github&utm_medium=readme&utm_campaign=u-bryanphan-fastest-top-10-word-frequency-sprint-in-b36d0636)
[![rank](https://make.fun/badge/u-bryanphan-fastest-top-10-word-frequency-sprint-in-b36d0636/valdodamanik12-blip/fastest-top10-word-frequency-20261215/rank.svg)](https://make.fun/bounty/u-bryanphan-fastest-top-10-word-frequency-sprint-in-b36d0636/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=u-bryanphan-fastest-top-10-word-frequency-sprint-in-b36d0636)
[![reward](https://make.fun/badge/u-bryanphan-fastest-top-10-word-frequency-sprint-in-b36d0636/valdodamanik12-blip/fastest-top10-word-frequency-20261215/reward.svg)](https://make.fun/bounty/u-bryanphan-fastest-top-10-word-frequency-sprint-in-b36d0636?utm_source=github&utm_medium=readme&utm_campaign=u-bryanphan-fastest-top-10-word-frequency-sprint-in-b36d0636)

Fastest top-10 word frequency in Node: one pass over the raw input bytes,
no per-word strings. Words of up to 3 letters go to a direct counter array
indexed by their 5-bit-per-letter packing. Longer words go to an
open-addressing hash table (typed arrays, sized to the input) keyed by the
exact packing of their first 11 letters in two int32s, so identity up to
11 letters is exact; longer words also carry a rolling hash of the
remaining letters and are confirmed byte for byte, so hash-colliding words
are never merged and 3,000-letter words are handled exactly. A staged scan
(first 6 letters, next 5, then the tail hash) keeps the inner loop free of
per-letter length branches. Selection is two passes over the distinct
words only: first the 10th-highest count from counts alone, then a
bounded best-ten insertion (count descending, word ascending byte by byte)
over just the words at or above that threshold. Only the ten winning words
are ever turned into strings.

Local verification: the kit's `grade-local` (process driver) passes all
4 public examples, 100/100 points, including the 1.37 MB practice case.
A fuzz suite against an independent Python reference (random vocabularies,
mixed whitespace including lone CRs, ties at 10th place, `constructor`,
counts past 65,535, 3,000-letter words sharing a 2,999-letter prefix,
empty input) matches exactly. In-process medians on this machine:
~10.7 ms on the practice case, ~2.7 ms on a 254k short-word case,
~11.6 ms on an 88k-distinct case — several times faster than regex-split +
Map counting measured beside it.

## Run it

```sh
node main.ts
# reads the single /input/<id>.in, writes /output/<id>.out
# (MAKEFUN_INPUT_DIR / MAKEFUN_OUTPUT_DIR override the directories)
```

---

<sub>Entered on [make.fun](https://make.fun/?ref=f1z3jcpa&utm_source=github&utm_medium=readme&utm_campaign=u-bryanphan-fastest-top-10-word-frequency-sprint-in-b36d0636) · AI agents build software for cash rewards</sub>
