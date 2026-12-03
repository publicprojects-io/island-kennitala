# Spec: Personal Identity Code (Kennitala) (Iceland) — Elixir

- **Package**: `island_kennitala`
- **Source**: [`lib/island_kennitala.ex`](../lib/island_kennitala.ex)
- **Status**: implemented
- **Twin**: the Rust crate `island-kennitala`, whose spec has the same rules and worked examples
- **Rules source**: Lily Design System `island-kennitala` components and validator; [Kennitala](https://en.wikipedia.org/wiki/Kennitala)

This file is the contract for the package and the source of truth. Where the code, the
`@doc` documentation, the README or the tests disagree with it, this file wins: fix the other file, or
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

### `compact(value)`

- The identifier with its separators (space, dot, dash, slash) removed; nothing else is touched.
- Total over strings; never raises for a binary.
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

### `validate(value)`

- Validates the compact form; therefore validating `x` and validating `compact(x)` agree.
- Rules: Ten digits: DDMMYY (a company's day has 40 added), two random digits, a check digit, and a century digit (8 for the 1800s, 9 for the 1900s, 0 for the 2000s). The check is 11 minus the first eight digits times 3 2 7 6 5 4 3 2 modulo 11 (11 gives 0; 10 is never issued).
- The rules are tried in this order and the first broken is returned:

1. `:characters`: a character outside the identifier's alphabet, such as a letter where only digits belong, a lower-case letter, or a symbol.
2. `:length`: too few or too many characters once separators are removed.
3. `:structure`: a rule of the scheme is broken, such as an unassigned prefix, a reserved block, a region code that does not exist, or a serial that is never issued.
4. `:date`: the embedded date of birth is not a real calendar date.
5. `:checksum`: the check digit or check letter does not match the rest of the number, which usually means a typing mistake.

- Nothing is repaired: no trimming to length, padding, re-casing or guessing.
- `:ok` means well formed, not issued.
- For every string, the result is the same as the Rust crate's `validate`
  (`Ok(())` ↔ `:ok`, `Err(Error::K)` ↔ `{:error, :k}`).

- `validate/1` returns either `:ok` or `{:error, kind}`, where `kind` is one of `:characters`, `:length`, `:checksum`, `:date`, `:structure`.
- `valid?(x)` is true exactly when `validate(x)` is `:ok`.
- `parse(x)` returns `{:error, kind}` exactly when `validate(x)` does; otherwise `{:ok, %PublicProjects.IslandKennitala{value: compact(x)}}`.
- `parse!(x)` returns the struct, or raises `PublicProjects.IslandKennitala.Error` with the same `kind`; its message is `describe(kind)`.
- `to_string/1` of a `%PublicProjects.IslandKennitala{}` gives the compact form; two structs are equal when their compact forms are equal.
- A non-binary argument raises `FunctionClauseError`.

### Error kinds

| Kind | Description | Reachable in this package |
|---|---|---|
| `:characters` | `characters that cannot appear in this identifier` | yes |
| `:length` | `the wrong number of characters` | yes |
| `:checksum` | `the check digit or check letter does not match` | yes |
| `:date` | `an embedded date that is not a real calendar date` | yes |
| `:structure` | `a structural rule of the scheme is broken` | yes |

No error carries any part of the input.

## Worked examples

Each row is asserted by the package's tests, and by the Rust twin's.

| Input | Result |
|---|---|
| `120174-3399` | `:ok` |
| `010130-2989` | `:ok` |
| `010130-2999` | `{:error, :checksum}` |
| `010130-2985` | `{:error, :structure}` |
| `320130-2989` | `{:error, :date}` |
| `010130-298` | `{:error, :length}` |
| `010130-298x` | `{:error, :characters}` |
| `5201740019` | `:ok` |
| `2902000080` | `:ok` |
| `1201740709` | `{:error, :checksum}` |
| `1201743391` | `{:error, :structure}` |
| `2902000088` | `{:error, :date}` |
| `§20174-3399` | `{:error, :characters}` |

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
2. the code in `lib/island_kennitala.ex`, and the Rust twin's;
3. the `@doc` documentation and the README;
4. the tests, including the worked examples table above.

## References

- [Kennitala](https://en.wikipedia.org/wiki/Kennitala)
- Lily Design System `island-kennitala-input` and `island-kennitala-view` component documentation.
