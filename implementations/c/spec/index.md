# Spec: Personal Identity Code (Kennitala) (Iceland) — C

- **Package**: `island-kennitala-with-c`
- **Source**: [`src/island_kennitala.c`](../src/island_kennitala.c)
- **Status**: implemented
- **Twin**: the Rust crate `island-kennitala`, whose spec has the same rules and worked examples
- **Rules source**: Lily Design System `island-kennitala` components and validator; [Kennitala](https://en.wikipedia.org/wiki/Kennitala)

This file is the contract for the package and the source of truth. Where the code, the
Doxygen comments, the README or the tests disagree with it, this file wins: fix the other file, or
change this spec on purpose and bring the others, and the Rust twin, into line in the same change.

## Identifier

| | |
|---|---|
| Country | Iceland (Ísland) |
| ISO 3166 code | `IS` |
| Identifier | Personal Identity Code (Kennitala) |
| Native name | Kennitala |
| Check digit | yes |

Ten-digit identifier in the form DDMMYY-RRCC: the first six digits are the date of birth, the next two are a random serial, then a Modulus-11 check digit, and a final digit denoting the century of birth (9 for 19th, 0 for 20th, 1 for 21st).

Where a person finds it: Icelandic National Registry (Þjóðskrá Íslands) record, national ID card, passport, driving licence, and all official forms and contracts.

## Format

10 digits where the first 6 are the date of birth (DDMMYY).

## Normalization

### `size_t island_kennitala_compact(const char *value, char *out, size_t out_size)`

- The identifier with its separators (space, dot, dash, slash) removed; nothing else is touched.
- Total over strings; `NULL` compacts to the empty string; returns the full length and writes at most `out_size` bytes, NUL included.
- Idempotent: `compact(compact(x)) == compact(x)`.

| Input | `compact` |
|---|---|
| `120174-3399` | `1201743399` |
| `010130-2989` | `0101302989` |
| `010130-2999` | `0101302999` |
| `010130-2985` | `0101302985` |
| `320130-2989` | `3201302989` |
| `010130-298` | `010130298` |
| `010130-298x` | `010130298x` |

## Contract

### `island_kennitala_result island_kennitala_validate(const char *value)`

- Validates the compact form; therefore validating `x` and validating `compact(x)` agree.
- Rules: Ten digits: DDMMYY (a company's day has 40 added), two random digits, a check digit, and a century digit (8 for the 1800s, 9 for the 1900s, 0 for the 2000s). The check is 11 minus the first eight digits times 3 2 7 6 5 4 3 2 modulo 11 (11 gives 0; 10 is never issued).
- The rules are tried in this order and the first broken is returned:

1. `ISLAND_KENNITALA_CHARACTERS`: a character outside the identifier's alphabet, such as a letter where only digits belong, a lower-case letter, or a symbol.
2. `ISLAND_KENNITALA_LENGTH`: too few or too many characters once separators are removed.
3. `ISLAND_KENNITALA_STRUCTURE`: a rule of the scheme is broken, such as an unassigned prefix, a reserved block, a region code that does not exist, or a serial that is never issued.
4. `ISLAND_KENNITALA_DATE`: the embedded date of birth is not a real calendar date.
5. `ISLAND_KENNITALA_CHECKSUM`: the check digit or check letter does not match the rest of the number, which usually means a typing mistake.

- Nothing is repaired: no trimming to length, padding, re-casing or guessing.
- `ISLAND_KENNITALA_OK` means well formed, not issued.
- For every string, the result is the same as the Rust crate's `validate`
  (`Ok(())` ↔ `ISLAND_KENNITALA_OK`, `Err(Error::K)` ↔ `ISLAND_KENNITALA_K`).

- `island_kennitala_validate` returns `ISLAND_KENNITALA_OK` (zero) or exactly one of the five error kinds; `NULL` gives `ISLAND_KENNITALA_CHARACTERS`.
- `island_kennitala_is_valid(x)` is true exactly when `island_kennitala_validate(x)` is `ISLAND_KENNITALA_OK`.
- `island_kennitala_compact(x, out, size)` returns the length of the compact form and, when `out` is not `NULL` and `size` is not zero, writes as much of it as fits followed by a NUL (as `snprintf` does); `out` may be `NULL` (then nothing is written).
- `island_kennitala_parse(x, &v)` returns what `island_kennitala_validate(x)` returns; on `ISLAND_KENNITALA_OK`, `v.compact` holds the compact form, otherwise the empty string.
- `island_kennitala_describe(k)` returns the fixed description of `k`, the same text as the Rust crate's `Display`.

### Error kinds

| Kind | Description | Reachable in this package |
|---|---|---|
| `ISLAND_KENNITALA_CHARACTERS` | `characters that cannot appear in this identifier` | yes |
| `ISLAND_KENNITALA_LENGTH` | `the wrong number of characters` | yes |
| `ISLAND_KENNITALA_CHECKSUM` | `the check digit or check letter does not match` | yes |
| `ISLAND_KENNITALA_DATE` | `an embedded date that is not a real calendar date` | yes |
| `ISLAND_KENNITALA_STRUCTURE` | `a structural rule of the scheme is broken` | yes |

No error carries any part of the input.

## Worked examples

Each row is asserted by the package's tests, and by the Rust twin's.

| Input | Result |
|---|---|
| `120174-3399` | `ISLAND_KENNITALA_OK` |
| `010130-2989` | `ISLAND_KENNITALA_OK` |
| `010130-2999` | `ISLAND_KENNITALA_CHECKSUM` |
| `010130-2985` | `ISLAND_KENNITALA_STRUCTURE` |
| `320130-2989` | `ISLAND_KENNITALA_DATE` |
| `010130-298` | `ISLAND_KENNITALA_LENGTH` |
| `010130-298x` | `ISLAND_KENNITALA_CHARACTERS` |
| `5201740019` | `ISLAND_KENNITALA_OK` |
| `2902000080` | `ISLAND_KENNITALA_OK` |
| `1201740709` | `ISLAND_KENNITALA_CHECKSUM` |
| `1201743391` | `ISLAND_KENNITALA_STRUCTURE` |
| `2902000088` | `ISLAND_KENNITALA_DATE` |
| `§20174-3399` | `ISLAND_KENNITALA_CHARACTERS` |

## Invariants

- Pure: no I/O, no global state, no locale; the same input always gives the same result.
- Total: no string makes validation fail with anything other than an error kind, including empty
  strings, multi-byte characters at any position and strings of any length.
- No runtime dependencies, no code shared with other packages.
- Errors never echo the input.

## Out of scope

- Whether the identifier was issued, is current, or belongs to a particular person.
- Formatting an identifier for display with separators.
- Other identifiers issued by the same authority with a different shape.

## Change workflow

A change to a rule, a signature or an error condition updates, together and in the same change:

1. this file, and the Rust twin's spec;
2. the code in `src/island_kennitala.c`, and the Rust twin's;
3. the Doxygen comments and the README;
4. the tests, including the worked examples table above.

## References

- [Kennitala](https://en.wikipedia.org/wiki/Kennitala)
- Lily Design System `island-kennitala-input` and `island-kennitala-view` component documentation.
