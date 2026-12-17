---
title: "Format: Personal Identity Code (Kennitala) (Iceland)"
identifier: island-kennitala
version: 0.1.1
status: accepted
---

# Format: Personal Identity Code (Kennitala) (Iceland)

## Written format

10 digits where the first 6 are the date of birth (DDMMYY).

## Rules in brief

Ten digits: DDMMYY (a company's day has 40 added), two random digits, a check digit, and a century digit (8 for the 1800s, 9 for the 1900s, 0 for the 2000s). The check is 11 minus the first eight digits times 3 2 7 6 5 4 3 2 modulo 11 (11 gives 0; 10 is never issued).

The rules are defined exactly, and in order, in [algorithm.md](algorithm.md).

## Normalization

`compact(value)` returns the form that is validated and stored.

The identifier with its separators (space, dot, dash, slash) removed; nothing else is touched.

Precisely: every space (U+0020), full stop `.`, hyphen-minus `-` and solidus `/` is removed, wherever it appears; every other character, including other whitespace, letters of any case and non-ASCII characters, is kept in order. See [`strip_separators`](algorithm.md#strip_separators).

`compact` is total (it returns for every string and never fails) and idempotent
(`compact(compact(x)) == compact(x)`). It decides nothing: whether the value is acceptable is
decided by `validate`, which reads `compact(value)`.

| Example | Input | `compact(input)` |
|---|---|---|
| [CV-1](test-vectors.md#cv-1) | `120174-3399` | `1201743399` |
| [CV-2](test-vectors.md#cv-2) | `010130-2989` | `0101302989` |
| [CV-3](test-vectors.md#cv-3) | `010130-2999` | `0101302999` |
| [CV-4](test-vectors.md#cv-4) | `010130-2985` | `0101302985` |
| [CV-5](test-vectors.md#cv-5) | `320130-2989` | `3201302989` |
| [CV-6](test-vectors.md#cv-6) | `010130-298` | `010130298` |
| [CV-7](test-vectors.md#cv-7) | `010130-298x` | `010130298x` |

## Example

`120174-3399` is valid; its compact form is `1201743399`.
