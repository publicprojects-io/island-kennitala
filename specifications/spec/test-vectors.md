---
title: "Test vectors: Personal Identity Code (Kennitala) (Iceland)"
identifier: island-kennitala
version: 0.1.0
status: accepted
---

# Test vectors: Personal Identity Code (Kennitala) (Iceland)

Every row is a test that an implementation MUST pass ([REQ-30](requirements.md#req-30),
[REQ-31](requirements.md#req-31)). The same vectors are in
[test-vectors.json](../test-vectors.json). Each comes from the reference implementation's
documentation and tests and is checked against it. Inputs are shown in backticks;
"(empty string)" is the empty string, and `\|` stands for a vertical bar.

## Worked examples

`Expected` is `Ok` (valid) or the error kind `validate(input)` reports. `Compact form` is
`compact(input)`.

| ID | Input | Expected | Compact form |
|---|---|---|---|
| <a id="tv-1"></a>TV-1 | `120174-3399` | `Ok` | `1201743399` |
| <a id="tv-2"></a>TV-2 | `010130-2989` | `Ok` | `0101302989` |
| <a id="tv-3"></a>TV-3 | `010130-2999` | `Checksum` | `0101302999` |
| <a id="tv-4"></a>TV-4 | `010130-2985` | `Structure` | `0101302985` |
| <a id="tv-5"></a>TV-5 | `320130-2989` | `Date` | `3201302989` |
| <a id="tv-6"></a>TV-6 | `010130-298` | `Length` | `010130298` |
| <a id="tv-7"></a>TV-7 | `010130-298x` | `Characters` | `010130298x` |
| <a id="tv-8"></a>TV-8 | `5201740019` | `Ok` | `5201740019` |
| <a id="tv-9"></a>TV-9 | `2902000080` | `Ok` | `2902000080` |
| <a id="tv-10"></a>TV-10 | `1201740709` | `Checksum` | `1201740709` |
| <a id="tv-11"></a>TV-11 | `1201743391` | `Structure` | `1201743391` |
| <a id="tv-12"></a>TV-12 | `2902000088` | `Date` | `2902000088` |
| <a id="tv-13"></a>TV-13 | `§20174-3399` | `Characters` | `§201743399` |

## Compact examples

| ID | Input | `compact(input)` |
|---|---|---|
| <a id="cv-1"></a>CV-1 | `120174-3399` | `1201743399` |
| <a id="cv-2"></a>CV-2 | `010130-2989` | `0101302989` |
| <a id="cv-3"></a>CV-3 | `010130-2999` | `0101302999` |
| <a id="cv-4"></a>CV-4 | `010130-2985` | `0101302985` |
| <a id="cv-5"></a>CV-5 | `320130-2989` | `3201302989` |
| <a id="cv-6"></a>CV-6 | `010130-298` | `010130298` |
| <a id="cv-7"></a>CV-7 | `010130-298x` | `010130298x` |
