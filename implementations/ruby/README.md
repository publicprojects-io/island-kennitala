# island-kennitala-with-ruby

Validate the **Personal Identity Code (Kennitala)** of **Iceland** — Kennitala (Ísland) — in Ruby.

- No runtime dependencies.
- One function to check a value, one type to carry a checked value.
- Every error names the rule that failed.
- Rules and worked examples are written down in a [specification](spec/index.md).
- The Ruby twin of the Rust crate [`island-kennitala`](https://github.com/publicprojects-io/island-kennitala/tree/main/implementations/rust): same rules, same results.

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

```sh
gem install publicprojects-island-kennitala
```

Or in a Gemfile:

```ruby
gem "publicprojects-island-kennitala"
```

The gem needs Ruby 3.0 or later and has no dependencies. Load it with `require "publicprojects/island_kennitala"`; everything lives in the module `PublicProjects::IslandKennitala`, so gems of this family can be loaded together.

## Quick start

```ruby
require "publicprojects/island_kennitala"

# A well-formed value passes.
PublicProjects::IslandKennitala.validate("120174-3399") # => nil
PublicProjects::IslandKennitala.valid?("120174-3399") # => true

# A malformed value fails with the rule it broke.
PublicProjects::IslandKennitala.validate("§20174-3399") # => :characters
```

## Tutorial

### 1. Validate what the user typed

```ruby
require "publicprojects/island_kennitala"

typed = "120174-3399"
PublicProjects::IslandKennitala.validate(typed) # => nil
PublicProjects::IslandKennitala.valid?(typed) # => true
```

### 2. Tell the user what is wrong

```ruby
require "publicprojects/island_kennitala"

messages = {
  characters: "This number contains characters that are not allowed.",
  length: "This number has the wrong number of characters.",
  checksum: "This number looks mistyped: its check digit does not match.",
  date: "The date of birth in this number is not a real date.",
  structure: "This number does not follow the issuing rules."
}

error = PublicProjects::IslandKennitala.validate("§20174-3399")
error # => :characters
messages.fetch(error) # => "This number contains characters that are not allowed."
```

### 3. Keep the validated value

```ruby
require "publicprojects/island_kennitala"

number = PublicProjects::IslandKennitala::Identifier.parse("120174-3399")
number.value # => "1201743399"
number.to_s # => "1201743399"
"stored #{number.value.length} characters" # => "stored 10 characters"
```

### 4. Normalize before storing

```ruby
require "publicprojects/island_kennitala"

PublicProjects::IslandKennitala.compact("120174-3399") # => "1201743399"
```

### 5. Check many values at once

```ruby
require "publicprojects/island_kennitala"

inputs = ["120174-3399", "§20174-3399", ""]
inputs.select { |value| PublicProjects::IslandKennitala.valid?(value) } # => ["120174-3399"]
inputs.count { |value| PublicProjects::IslandKennitala.validate(value) } # => 2
```

### 6. Catch an invalid value

```ruby
require "publicprojects/island_kennitala"

error =
  begin
    PublicProjects::IslandKennitala::Identifier.parse("§20174-3399")
  rescue PublicProjects::IslandKennitala::Error => e
    e
  end
error.kind # => :characters
error.message # => "characters that cannot appear in this identifier"
PublicProjects::IslandKennitala.describe(:characters) # => "characters that cannot appear in this identifier"

PublicProjects::IslandKennitala::Identifier.try_parse("§20174-3399") # => nil
```

## Examples

Every row below is a test in this package.

| Input | Result |
|---|---|
| `120174-3399` | `nil` |
| `010130-2989` | `nil` |
| `010130-2999` | `:checksum` |
| `010130-2985` | `:structure` |
| `320130-2989` | `:date` |
| `010130-298` | `:length` |
| `010130-298x` | `:characters` |
| `5201740019` | `nil` |
| `2902000080` | `nil` |
| `1201740709` | `:checksum` |
| `1201743391` | `:structure` |
| `2902000088` | `:date` |
| `§20174-3399` | `:characters` |

## Format

10 digits where the first 6 are the date of birth (DDMMYY).

## Validation rules

Ten digits: DDMMYY (a company's day has 40 added), two random digits, a check digit, and a century digit (8 for the 1800s, 9 for the 1900s, 0 for the 2000s). The check is 11 minus the first eight digits times 3 2 7 6 5 4 3 2 modulo 11 (11 gives 0; 10 is never issued).

The rules run in order, and the first one broken is reported:

| Kind | Meaning for this identifier | Example input |
|---|---|---|
| `:characters` | a character outside the identifier's alphabet, such as a letter where only digits belong, a lower-case letter, or a symbol | `010130-298x` |
| `:length` | too few or too many characters once separators are removed | `010130-298` |
| `:structure` | a rule of the scheme is broken, such as an unassigned prefix, a reserved block, a region code that does not exist, or a serial that is never issued | `010130-2985` |
| `:date` | the embedded date of birth is not a real calendar date | `320130-2989` |
| `:checksum` | the check digit or check letter does not match the rest of the number, which usually means a typing mistake | `010130-2999` |

Nothing is repaired: a value is never trimmed, padded, re-cased or guessed. A value that breaks a
rule is reported, so the person who typed it can correct it.

## API

| Item | Purpose |
|---|---|
| `PublicProjects::IslandKennitala.validate(value) -> Symbol or nil` | Check a value; on failure, name the rule it broke. |
| `PublicProjects::IslandKennitala.valid?(value) -> true or false` | Check a value when only yes or no matters. |
| `PublicProjects::IslandKennitala.compact(value) -> String` | The normalized form that is validated and stored. |
| `PublicProjects::IslandKennitala.describe(kind) -> String` | A fixed description of an error kind. |
| `PublicProjects::IslandKennitala::Identifier` | A validated, frozen value: `.parse(value)` or `.new(value)` (raise `Error`), `.try_parse(value)` (returns `nil`), `#value`, `#to_s`; `==`, `eql?`, `hash` and `<=>` use the compact form. |
| `PublicProjects::IslandKennitala::Error` | Raised by `parse`; `#kind` names the rule (`:characters`, `:length`, `:checksum`, `:date`, `:structure`). Subclass of `ArgumentError`. |
| `PublicProjects::IslandKennitala::KINDS` | The five error kinds, in order. |

A value that is not a `String` is a programming error, not invalid data: every function raises `TypeError` for it. Input is read as UTF-8: a string in another encoding is converted, and invalid bytes never raise (they are reported as `:characters` like any other character outside the scheme). Full documentation is in the YARD comments (`yard doc`).

## Design

- **Specification first.** [spec/index.md](spec/index.md) is the contract. A change to a rule
  changes the spec, the code, the YARD documentation comments and the tests together.
- **Report, never repair.** Invalid input is reported, not corrected.
- **Total.** Validation returns for every string, including empty strings and any Unicode. A
  test feeds it multi-byte characters at every position.
- **Standalone.** No runtime dependencies, and no code shared with the other identifier
  packages in its family: it carries its own copy of every helper it uses.
- **Strict.** Warning-free under `ruby -w`; frozen string literals; ASCII-only character tests (explicit ranges such as `[0-9]`, never `[[:digit:]]`, which accepts other scripts), as the Rust crate's byte tests.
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
rake test               # unit tests, worked examples and the README examples
ruby -wc lib/**/*.rb     # syntax and warnings
gem build *.gemspec
```

## References

- [Kennitala](https://en.wikipedia.org/wiki/Kennitala)
- [Specification](spec/index.md)
- Lily Design System `island-kennitala-input` and `island-kennitala-view` components, whose documented format
  and validator this package follows.

## License

MIT, Apache-2.0, BSD-3-Clause, GPL-2.0-only, GPL-3.0-only, OGL-UK-3.0, CC-BY-SA-4.0; see [LICENSE.md](LICENSE.md).
