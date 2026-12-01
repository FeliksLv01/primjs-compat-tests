# PrimJS compatibility tests

Standalone JavaScript regression cases for differences observed between PrimJS and upstream QuickJS. Each script in `cases/` runs directly in either engine or Node.js and prints `PASS` when the expected behavior is present. On a mismatch it reports the expected and actual values and exits with an error.

| Script | Expected behavior | Observed in PrimJS |
| --- | --- | --- |
| [locale-compare.js](cases/locale-compare.js) | Canonically equivalent spellings of Café and 각 compare equal. | `localeCompare` returns a nonzero value. |
| [match-all-global.js](cases/match-all-global.js) | A global regexp finds both ticket IDs. A regexp without the global flag raises `TypeError`. | The non-global regexp silently returns the first match. |
| [array-from-iterator.js](cases/array-from-iterator.js) | `Array.from` and `Uint8Array.from` accept a null iterator on an array-like input, read an iterator getter once, and propagate a failing `next()` without calling `return()`. | The null case throws, the getter runs twice, and the failing iterator is closed. |
| [string-padding.js](cases/string-padding.js) | With target length `2 ** 30`, an empty filler preserves the original string. A filler object's conversion runs and can throw its own error. | `padStart` and `padEnd` throw `InternalError` before converting the filler. |
| [unicode-letter.js](cases/unicode-letter.js) | Unicode letter categories match 𰻞 (U+30EDE). | Both letter tests return false. |

## Run

From the repository root, use the path to the binary you want to test.

```sh
/path/to/primjs/out/Default_snapshot/qjs cases/locale-compare.js
/path/to/quickjs/qjs cases/locale-compare.js
node cases/locale-compare.js
```

To run every case and retain a failing exit status if any case fails:

```sh
engine=/path/to/qjs
status=0
for test in cases/*.js; do
  "$engine" "$test" || status=1
done
exit "$status"
```

## Real-library reproduction

[change-case 5.4.4](libraries/change-case/check.mjs) uses Unicode letter matching to preserve words in identifiers. Its `kebabCase("西安 𰻞𰻞面")` returns `"西安-面"` in PrimJS. QuickJS and Node.js preserve both ideographs. Build the published library and the test into one script, then run that same file in each engine:

```sh
cd libraries/change-case
npm ci
npm run build
/path/to/primjs/out/Default_snapshot/qjs dist/check.js
/path/to/quickjs/qjs dist/check.js
node dist/check.js
```

## Verified builds

Tested on arm64 macOS on 2026-12-01. Both PrimJS builds reproduced all five standalone differences. The five scripts passed on QuickJS and Node.js.

| Engine | Tested revision |
| --- | --- |
| PrimJS, tracing GC and reference counting | [c6aaddf](https://github.com/FeliksLv01/primjs/commit/c6aaddf2bfe232723a899d6602d751db9f790225), based on upstream [a154c6e](https://github.com/lynx-family/primjs/commit/a154c6eedaee208e8dbb236d5500916a40fbabf0) |
| QuickJS | [1febd3c](https://github.com/bellard/quickjs/commit/1febd3c32a91a246a452428b33020a4a5ebc2c21) |
| Node.js | v22.23.0 |
