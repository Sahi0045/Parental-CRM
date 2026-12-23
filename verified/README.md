# Proven app rules (Rattle)

Four rules from the ONE OS app, written in [Rattle](https://github.com/anthropics/rattle) with contracts that say
each function computes its rule exactly, for every possible input. The app itself still runs its TypeScript
versions; this folder is the precise statement of those rules and their proofs.

> **Not yet checked.** Rattle's compiler isn't built on this computer (it needs about 32 GB of memory and 4–6 hours
> to bootstrap; this machine has about 15 GB), so nothing here has been verified. Until `bazel build //:rules`
> passes, treat the proofs as a careful draft: the first build will likely name a few goals that still need an answer.

| Rule | App code | Rattle function | What it promises |
|---|---|---|---|
| A task is overdue | `one-os/src/screens/Tasks.tsx` | `is_overdue` | Overdue exactly when not done, a due time is set, and it's before now |
| Money as ₹ / K / L / Cr | `one-os/src/lib/live.ts` `inr`, `scaled` | `shown_amount` | The step the app rounds to for every amount, the nearest whole number of steps with halves going up, never more than half a step off, no overflow |
| The update bar | `one-os/src/screens/Download.tsx` `UpdateBar` | `shows_update` | Shows exactly in the Android app, when the newest build is above the installed one and its bar wasn't closed |
| Release build numbers | `one-os/scripts/release.mjs` | `version_code`, `release_allowed`, lemma `code-keeps-order` | major × 10000 + minor × 100 + patch, refused past 99 or Android's limit; a newer version always gets a larger number; an allowed release always shows the bar on phones with the previous one |

Writing the money rule found a bug, now fixed in `live.ts`: `toFixed(1)` rounded some exact halves down
(₹1,15,000 showed as ₹1.1L, ₹1,150 as ₹1.1K). The app now rounds in whole numbers like `shown_amount`, and matches
exact decimal rounding for every whole rupee from ₹1,000 to ₹2 crore (the old code was wrong on 436 of them).

The meaning of each rule is in [`specs/Lib.antt`](specs/Lib.antt), the code and contracts in
[`src/lib.rt`](src/lib.rt), and the proofs in [`proofs/Lib.antt`](proofs/Lib.antt).

## Checking it

1. Check out the whole Rattle repository: `cd ~/ai-tools/rattle && git sparse-checkout disable`.
2. Build the compiler as its `rattle/README.md` describes (`./bootstrap.sh` in `rattle/`), on a machine with
   32 GB of memory or more. Install Bazel 9.3.1 (or Bazelisk).
3. Here, run `bazel run //:rules.dev`. It lists any open goal with the facts it may use; answer each in
   `proofs/Lib.antt`, one at a time. Likely spots: the `close` clause of `shown_amount` (split on its `if`s and
   cite the matching `near-` lemma) and `code-keeps-order` (the case split may need its facts passed to `omega`).
4. Done when `bazel build //:rules` exits with 0. Then break a function on purpose (for example change `>= 5000` to
   `> 5000` in `shown_amount`) and check that the build refuses it.

If the Rattle folder lives somewhere else, change the `path` in `MODULE.bazel`.
