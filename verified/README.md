# Proven app rules (Rattle)

Four rules from the Jetsetterss app, written in [Rattle](https://github.com/anthropics/rattle) with contracts that
say each function computes its rule exactly, for every possible input. The app itself still runs its TypeScript
versions; this folder is the precise statement of those rules and their proofs.

> **Not yet checked.** Rattle's compiler isn't built on this computer (it needs about 32 GB of memory and 4–6 hours
> to bootstrap), so nothing here has been verified. Until `bazel build //:rules` passes, treat the proofs as a
> careful draft: the first build will likely name a few goals that still need an answer.

| Rule | App code | Rattle function | What it promises |
|---|---|---|---|
| A task is overdue | `app/src/store.tsx` `isOverdue` | `is_overdue` | Overdue exactly when not done, a due time is set, and it's before now |
| Money in lakhs | `app/src/data.ts` `lakh` | `lakh_tenths` | Plain rupees below ₹1,00,000; above, tenths of a lakh rounded half up, never more than ₹5,000 off; can't overflow |
| The update banner | `app/src/components/UpdateBanner.tsx` | `shows_update` | Shows exactly when the newest build is above the installed one and Later wasn't tapped |
| The next release | `app/scripts/release-app.sh` | `next_version`, `next_code` | Patch goes up by one with major and minor unchanged, so the new version is newer; the build number goes up by one, so every older app shows the banner |

The meaning of each rule is in [`specs/Lib.antt`](specs/Lib.antt), the code and contracts in
[`src/lib.rt`](src/lib.rt), and the proofs in [`proofs/Lib.antt`](proofs/Lib.antt).

## Checking it

1. Check out the whole Rattle repository: `cd ~/ai-tools/rattle && git sparse-checkout disable`.
2. Build the compiler as its `rattle/README.md` describes (`./bootstrap.sh` in `rattle/`), on a machine with
   32 GB of memory or more. Install Bazel 9.3.1 (or Bazelisk).
3. Here, run `bazel run //:rules.dev`. It lists any open goal with the facts it may use; answer each in
   `proofs/Lib.antt`, one at a time.
4. Done when `bazel build //:rules` exits with 0. Then break a function on purpose (for example change `<` to `<=`
   in `is_overdue`) and check that the build refuses it.

If the Rattle folder lives somewhere else, change the `path` in `MODULE.bazel`.
