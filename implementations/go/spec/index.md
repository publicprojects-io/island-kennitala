# Spec: Personal Identity Code (Kennitala) (Iceland) — Go

- **Package**: `github.com/publicprojects-io/island-kennitala/implementations/go`
- **Source**: [`island_kennitala.go`](../island_kennitala.go)
- **Status**: implemented
- **Twin**: the Rust crate `island-kennitala`, whose spec has the same rules and worked examples
- **Rules source**: Lily Design System `island-kennitala` components and validator; [Kennitala](https://en.wikipedia.org/wiki/Kennitala)

This file is the contract for the package and the source of truth. Where the code, the
Go doc comments, the README or the tests disagree with it, this file wins: fix the other file, or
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

### `Compact(value string) string`

- The identifier with its separators (space, dot, dash, slash) removed; nothing else is touched.
- Total over strings; never panics.
- Idempotent: `Compact(Compact(x)) == Compact(x)`.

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

### `Validate(value string) error`

- Validates the compact form; therefore validating `x` and validating `compact(x)` agree.
- Rules: Ten digits: DDMMYY (a company's day has 40 added), two random digits, a check digit, and a century digit (8 for the 1800s, 9 for the 1900s, 0 for the 2000s). The check is 11 minus the first eight digits times 3 2 7 6 5 4 3 2 modulo 11 (11 gives 0; 10 is never issued).
- The rules are tried in this order and the first broken is returned:

1. `Characters`: a character outside the identifier's alphabet, such as a letter where only digits belong, a lower-case letter, or a symbol.
2. `Length`: too few or too many characters once separators are removed.
3. `Structure`: a rule of the scheme is broken, such as an unassigned prefix, a reserved block, a region code that does not exist, or a serial that is never issued.
4. `Date`: the embedded date of birth is not a real calendar date.
5. `Checksum`: the check digit or check letter does not match the rest of the number, which usually means a typing mistake.

- Nothing is repaired: no trimming to length, padding, re-casing or guessing.
- `nil` means well formed, not issued.
- For every string, the result is the same as the Rust crate's `validate`
  (`Ok(())` ↔ `nil`, `Err(Error::K)` ↔ the `ErrorKind` constant `K`).

- `Validate` returns either `nil` or an `ErrorKind` value.
- `IsValid(x)` is true exactly when `Validate(x)` is nil.
- `Parse(x)` returns the error `e` exactly when `Validate(x)` returns `e`; otherwise a `IslandKennitala` holding `Compact(x)`.
- `IslandKennitala.String()` and `MarshalText` give the compact form; `UnmarshalText` validates as `Parse` does; two values are `==` when their compact forms are equal.
- The zero `IslandKennitala` holds an empty string and was never validated.

### Error kinds

| Kind | Description | Reachable in this package |
|---|---|---|
| `Characters` | `characters that cannot appear in this identifier` | yes |
| `Length` | `the wrong number of characters` | yes |
| `Checksum` | `the check digit or check letter does not match` | yes |
| `Date` | `an embedded date that is not a real calendar date` | yes |
| `Structure` | `a structural rule of the scheme is broken` | yes |

No error carries any part of the input.

## Worked examples

Each row is asserted by the package's tests, and by the Rust twin's.

| Input | Result |
|---|---|
| `120174-3399` | `nil` |
| `010130-2989` | `nil` |
| `010130-2999` | `island_kennitala.Checksum` |
| `010130-2985` | `island_kennitala.Structure` |
| `320130-2989` | `island_kennitala.Date` |
| `010130-298` | `island_kennitala.Length` |
| `010130-298x` | `island_kennitala.Characters` |
| `5201740019` | `nil` |
| `2902000080` | `nil` |
| `1201740709` | `island_kennitala.Checksum` |
| `1201743391` | `island_kennitala.Structure` |
| `2902000088` | `island_kennitala.Date` |
| `§20174-3399` | `island_kennitala.Characters` |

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
2. the code in `island_kennitala.go`, and the Rust twin's;
3. the Go doc comments and the README;
4. the tests, including the worked examples table above.

## References

- [Kennitala](https://en.wikipedia.org/wiki/Kennitala)
- Lily Design System `island-kennitala-input` and `island-kennitala-view` component documentation.
