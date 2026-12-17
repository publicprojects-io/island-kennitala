# island-kennitala-with-swift

Validate the **Personal Identity Code (Kennitala)** of **Iceland** — Kennitala (Ísland) — in Swift.

- No runtime dependencies.
- One function to check a value, one type to carry a checked value.
- Every error names the rule that failed.
- Rules and worked examples are written down in a [specification](spec/index.md).
- The Swift twin of the Rust crate [`island-kennitala`](https://github.com/publicprojects-io/island-kennitala/tree/main/implementations/rust): same rules, same results.

## Introduction

Ten-digit identifier in the form DDMMYY-RRCC: the first six digits are the date of birth, the next two are a random serial, then a Modulus-11 check digit, and a final digit denoting the century of birth (9 for 19th, 0 for 20th, 1 for 21st).

**Where to find it:** Icelandic National Registry (Þjóðskrá Íslands) record, national ID card, passport, driving licence, and all official forms and contracts.

| | |
|---|---|
| Country | Iceland (Ísland), ISO 3166 code `IS` |
| Identifier | Personal Identity Code (Kennitala) |
| Native name | Kennitala |
| Check digit | yes, verified by this package |

People mistype identifiers. A check digit, where the scheme has one, catches most single-digit
mistakes and swapped neighbours; format and date rules catch much of the rest. Validating at
the point of entry turns a silent data-quality problem into an immediate, specific message.

Validation is not verification. A valid value is well formed; only the issuing authority can say
whether it was issued, and to whom.

## Installation

Swift Package Manager, in `Package.swift`:

```swift
dependencies: [
    .package(url: "https://github.com/publicprojects-io/island-kennitala.git", from: "0.1.0"),
],
targets: [
    .target(name: "MyApp", dependencies: [
        .product(name: "PublicProjectsIslandKennitala", package: "island-kennitala-with-swift"),
    ]),
]
```

The package needs Swift 5.9 or later and imports nothing, not even Foundation, so it builds on macOS 10.15+, iOS 13+, tvOS 13+, watchOS 6+, Linux and Windows. Import it as `import PublicProjectsIslandKennitala`; the module is named `PublicProjectsIslandKennitala` and the type `IslandKennitala`, so they never shadow each other, and it can be used alongside the other identifier packages of this family.

## Quick start

```swift
import PublicProjectsIslandKennitala

// A well-formed value passes.
IslandKennitala.validate("120174-3399") // nil
IslandKennitala.isValid("120174-3399") // true

// A malformed value fails with the rule it broke.
IslandKennitala.validate("§20174-3399") == .characters // true
```

## Tutorial

### 1. Validate what the user typed

```swift
import PublicProjectsIslandKennitala

let typed = "120174-3399"
if IslandKennitala.validate(typed) == nil {
    // Accept the value.
    print("accepted")
}
// Prints:
// accepted
```

### 2. Tell the user what is wrong

```swift
import PublicProjectsIslandKennitala

func message(_ error: ErrorKind) -> String {
    switch error {
    case .characters:
        return "This number contains characters that are not allowed."
    case .length:
        return "This number has the wrong number of characters."
    case .checksum:
        return "This number looks mistyped: its check digit does not match."
    case .date:
        return "The date of birth in this number is not a real date."
    case .structure:
        return "This number does not follow the issuing rules."
    }
}

if let error = IslandKennitala.validate("§20174-3399") {
    print(message(error))
}
// Prints:
// This number contains characters that are not allowed.
```

### 3. Keep the validated value

```swift
import PublicProjectsIslandKennitala

let id = try IslandKennitala.parse("120174-3399")
print(id)
print("stored \(id.value.count) characters")
// Prints:
// 1201743399
// stored 10 characters
```

### 4. Normalize before storing

```swift
import PublicProjectsIslandKennitala

print(IslandKennitala.compact("120174-3399"))
// Prints:
// 1201743399
```

### 5. Check many values at once

```swift
import PublicProjectsIslandKennitala

let inputs = ["120174-3399", "§20174-3399", ""]
let accepted = inputs.filter { IslandKennitala.isValid($0) }
print(accepted.count, inputs.count - accepted.count)
// Prints:
// 1 2
```

### 6. Catch an invalid value

```swift
import PublicProjectsIslandKennitala

do {
    _ = try IslandKennitala.parse("§20174-3399")
} catch {
    print(error as? ErrorKind == .characters)
    print(error)
}
// Prints:
// true
// characters that cannot appear in this identifier
```

## Examples

Every row below is a test in this package.

| Input | Result |
|---|---|
| `120174-3399` | `nil` |
| `010130-2989` | `nil` |
| `010130-2999` | `.checksum` |
| `010130-2985` | `.structure` |
| `320130-2989` | `.date` |
| `010130-298` | `.length` |
| `010130-298x` | `.characters` |
| `5201740019` | `nil` |
| `2902000080` | `nil` |
| `1201740709` | `.checksum` |
| `1201743391` | `.structure` |
| `2902000088` | `.date` |
| `§20174-3399` | `.characters` |

## Format

10 digits where the first 6 are the date of birth (DDMMYY).

## Validation rules

Ten digits: DDMMYY (a company's day has 40 added), two random digits, a check digit, and a century digit (8 for the 1800s, 9 for the 1900s, 0 for the 2000s). The check is 11 minus the first eight digits times 3 2 7 6 5 4 3 2 modulo 11 (11 gives 0; 10 is never issued).

The rules run in order, and the first one broken is reported:

| Kind | Meaning for this identifier | Example input |
|---|---|---|
| `.characters` | a character outside the identifier's alphabet, such as a letter where only digits belong, a lower-case letter, or a symbol | `010130-298x` |
| `.length` | too few or too many characters once separators are removed | `010130-298` |
| `.structure` | a rule of the scheme is broken, such as an unassigned prefix, a reserved block, a region code that does not exist, or a serial that is never issued | `010130-2985` |
| `.date` | the embedded date of birth is not a real calendar date | `320130-2989` |
| `.checksum` | the check digit or check letter does not match the rest of the number, which usually means a typing mistake | `010130-2999` |

Nothing is repaired: a value is never trimmed, padded, re-cased or guessed. A value that breaks a
rule is reported, so the person who typed it can correct it.

## API

| Item | Purpose |
|---|---|
| `IslandKennitala.validate(_ value: String) -> ErrorKind?` | Check a value; `nil` when valid, otherwise the rule it broke. |
| `IslandKennitala.isValid(_ value: String) -> Bool` | Check a value when only yes or no matters. |
| `IslandKennitala.compact(_ value: String) -> String` | The normalized form that is validated and stored. |
| `IslandKennitala.parse(_ value: String) throws -> IslandKennitala` | Validate and keep the value; throws the `ErrorKind`. |
| `IslandKennitala.init?(_ description: String)` | Validate and keep the value, or `nil` (`LosslessStringConvertible`). |
| `IslandKennitala` | A validated value: `value` and `description` give the compact form; `Hashable`, `Comparable`, `Sendable`, `Codable` (a single string, validated when decoded). |
| `ErrorKind` | `.characters`, `.length`, `.checksum`, `.date`, `.structure`; an `Error`, `CaseIterable` and `Sendable` enum whose `rawValue` is the Rust variant name and whose `description` is the fixed message. |

Every function is total over strings: none traps or throws anything but an `ErrorKind`. Full documentation is in the Swift doc comments (Quick Help, DocC).

## Design

- **Specification first.** [spec/index.md](spec/index.md) is the contract. A change to a rule
  changes the spec, the code, the Swift doc comments and the tests together.
- **Report, never repair.** Invalid input is reported, not corrected.
- **Total.** Validation returns for every string, including empty strings and any Unicode. A
  test feeds it multi-byte characters at every position.
- **Standalone.** No runtime dependencies, and no code shared with the other identifier
  packages in its family: it carries its own copy of every helper it uses.
- **Strict.** Builds with `-warnings-as-errors`; no Foundation, no dependencies.
- **Bytes, not grapheme clusters.** Rules run on the UTF-8 bytes of the string, exactly as the Rust crate's do, so canonical equivalence and grapheme clustering never change a result; equality, hashing and ordering of values compare bytes too.
- **Same as Rust.** Results match the Rust crate `island-kennitala` for every input.

## Privacy and security

A national identifier is personal data, and in many countries a sensitive one. Validate it where
it is entered; store it only where it is needed; keep it out of logs, URLs, analytics and error
messages. This package never logs, stores or transmits anything, and its errors carry no part
of the input.

## Limitations

- A valid value is well formed, not necessarily issued, current or belonging to the person who
  presents it. Only the issuing authority can confirm that.
- Only published rules are applied. The check digit is verified.
- Rules follow the scheme as documented in the references below; issuing practice can change.

## Development

```sh
swift build -Xswiftc -warnings-as-errors
swift test   # unit tests, worked examples and the README examples
```

## References

- [Kennitala](https://en.wikipedia.org/wiki/Kennitala)
- [Specification](spec/index.md)
- Lily Design System `island-kennitala-input` and `island-kennitala-view` components, whose documented format
  and validator this package follows.

## License

MIT, Apache-2.0, BSD-3-Clause, GPL-2.0-only, GPL-3.0-only, OGL-UK-3.0, CC-BY-SA-4.0; see [LICENSE.md](LICENSE.md).
