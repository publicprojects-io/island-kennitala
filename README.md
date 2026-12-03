# Personal Identity Code (Kennitala) (Iceland)

Validate the **Personal Identity Code (Kennitala)** of **Iceland** — Kennitala (Ísland) across
15 programming languages, backed by a single language-neutral specification.

## At a glance

| | |
|---|---|
| Country | Iceland (Ísland), ISO 3166 code `IS` |
| Identifier | Personal Identity Code (Kennitala) |
| Native name | Kennitala |
| Example | `120174-3399` (compact form `1201743399`) |
| Check digit | yes, verified by every package |
| Error kinds reported | `Characters`, `Length`, `Structure`, `Date`, `Checksum` |

Ten-digit identifier in the form DDMMYY-RRCC: the first six digits are the date of birth, the next two are a random serial, then a Modulus-11 check digit, and a final digit denoting the century of birth (9 for 19th, 0 for 20th, 1 for 21st).

**Where to find it:** Icelandic National Registry (Þjóðskrá Íslands) record, national ID card, passport, driving licence, and all official forms and contracts.

## Format and validation rules

**Format:** 10 digits where the first 6 are the date of birth (DDMMYY).

**Rules:** Ten digits: DDMMYY (a company's day has 40 added), two random digits, a check digit, and a century digit (8 for the 1800s, 9 for the 1900s, 0 for the 2000s). The check is 11 minus the first eight digits times 3 2 7 6 5 4 3 2 modulo 11 (11 gives 0; 10 is never issued).

Validation is not verification: a valid value is well formed, not proof that the identifier was
issued or belongs to a particular person.

## Specification

- [Language-neutral specification](../specifications/island-kennitala-with-specifications/spec/index.md)
- [Algorithm (pseudocode)](../specifications/island-kennitala-with-specifications/spec/algorithm.md)
- [Test vectors (JSON)](../specifications/island-kennitala-with-specifications/test-vectors.json)
- [Kennitala](https://en.wikipedia.org/wiki/Kennitala)

## Implementations

Every package is standalone, has zero runtime dependencies, and agrees with the Rust reference
crate on every input:

| Language | Package | Documentation | Package spec |
|---|---|---|---|
| C | [`island-kennitala-c`](island-kennitala-c/) | [README](island-kennitala-c/README.md) | [spec](island-kennitala-c/spec/index.md) |
| C++ | [`island-kennitala-cpp`](island-kennitala-cpp/) | [README](island-kennitala-cpp/README.md) | [spec](island-kennitala-cpp/spec/index.md) |
| C# | [`island-kennitala-csharp`](island-kennitala-csharp/) | [README](island-kennitala-csharp/README.md) | [spec](island-kennitala-csharp/spec/index.md) |
| Elixir | [`island-kennitala-elixir`](island-kennitala-elixir/) | [README](island-kennitala-elixir/README.md) | [spec](island-kennitala-elixir/spec/index.md) |
| Go | [`island-kennitala-go`](island-kennitala-go/) | [README](island-kennitala-go/README.md) | [spec](island-kennitala-go/spec/index.md) |
| Java | [`island-kennitala-java`](island-kennitala-java/) | [README](island-kennitala-java/README.md) | [spec](island-kennitala-java/spec/index.md) |
| JavaScript | [`island-kennitala-javascript`](island-kennitala-javascript/) | [README](island-kennitala-javascript/README.md) | [spec](island-kennitala-javascript/spec/index.md) |
| Kotlin | [`island-kennitala-kotlin`](island-kennitala-kotlin/) | [README](island-kennitala-kotlin/README.md) | [spec](island-kennitala-kotlin/spec/index.md) |
| PHP | [`island-kennitala-php`](island-kennitala-php/) | [README](island-kennitala-php/README.md) | [spec](island-kennitala-php/spec/index.md) |
| Python | [`island-kennitala-python`](island-kennitala-python/) | [README](island-kennitala-python/README.md) | [spec](island-kennitala-python/spec/index.md) |
| Ruby | [`island-kennitala-ruby`](island-kennitala-ruby/) | [README](island-kennitala-ruby/README.md) | [spec](island-kennitala-ruby/spec/index.md) |
| Rust | [`island-kennitala-rust`](island-kennitala-rust/) | [README](island-kennitala-rust/README.md) | [spec](island-kennitala-rust/spec/index.md) |
| Swift | [`island-kennitala-swift`](island-kennitala-swift/) | [README](island-kennitala-swift/README.md) | [spec](island-kennitala-swift/spec/index.md) |
| TypeScript | [`island-kennitala-typescript`](island-kennitala-typescript/) | [README](island-kennitala-typescript/README.md) | [spec](island-kennitala-typescript/spec/index.md) |
| Zig | [`island-kennitala-zig`](island-kennitala-zig/) | [README](island-kennitala-zig/README.md) | [spec](island-kennitala-zig/spec/index.md) |

## Privacy and security

A national identifier is personal data. Validate it at the point of entry, store it only where
needed, and keep it out of logs, URLs, analytics, and error messages. None of these packages log,
store, or transmit input, and their errors carry no part of the rejected value.

## License

MIT, Apache-2.0, BSD-3-Clause, GPL-2.0-only, GPL-3.0-only, OGL-UK-3.0, CC-BY-SA-4.0; see [LICENSE.md](../LICENSE.md).
