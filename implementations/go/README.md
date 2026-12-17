# island-kennitala-with-go

Validate the **Personal Identity Code (Kennitala)** of **Iceland** — Kennitala (Ísland) — in Go.

- No runtime dependencies.
- One function to check a value, one type to carry a checked value.
- Every error names the rule that failed.
- Rules and worked examples are written down in a [specification](spec/index.md).
- The Go twin of the Rust crate [`island-kennitala`](https://github.com/publicprojects-io/island-kennitala/tree/main/implementations/rust): same rules, same results.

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
go get github.com/publicprojects-io/island-kennitala/implementations/go
```

The module needs Go 1.22 or later. Import it as `island_kennitala "github.com/publicprojects-io/island-kennitala/implementations/go"`.

## Quick start

```go
// A well-formed value passes.
island_kennitala.Validate("120174-3399") // nil
island_kennitala.IsValid("120174-3399") // true

// A malformed value fails with the rule it broke.
errors.Is(island_kennitala.Validate("§20174-3399"), island_kennitala.Characters) // true
```

## Tutorial

### 1. Validate what the user typed

```go
package main

import (
	"fmt"

	island_kennitala "github.com/publicprojects-io/island-kennitala/implementations/go"
)

func main() {
	typed := "120174-3399"
	if err := island_kennitala.Validate(typed); err == nil {
		// Accept the value.
		fmt.Println("accepted")
	}
	// Output:
	// accepted
}
```

### 2. Tell the user what is wrong

```go
package main

import (
	"errors"
	"fmt"

	island_kennitala "github.com/publicprojects-io/island-kennitala/implementations/go"
)

func main() {
	message := func(err error) string {
		switch {
		case errors.Is(err, island_kennitala.Characters):
			return "This number contains characters that are not allowed."
		case errors.Is(err, island_kennitala.Length):
			return "This number has the wrong number of characters."
		case errors.Is(err, island_kennitala.Checksum):
			return "This number looks mistyped: its check digit does not match."
		case errors.Is(err, island_kennitala.Date):
			return "The date of birth in this number is not a real date."
		case errors.Is(err, island_kennitala.Structure):
			return "This number does not follow the issuing rules."
		}
		return "This number is not valid."
	}

	fmt.Println(message(island_kennitala.Validate("§20174-3399")))
	// Output:
	// This number contains characters that are not allowed.
}
```

### 3. Keep the validated value

```go
package main

import (
	"fmt"

	island_kennitala "github.com/publicprojects-io/island-kennitala/implementations/go"
)

func main() {
	id, err := island_kennitala.Parse("120174-3399")
	if err != nil {
		panic(err)
	}
	fmt.Println(id)
	fmt.Printf("stored %d characters\n", len(id.String()))
	// Output:
	// 1201743399
	// stored 10 characters
}
```

### 4. Normalize before storing

```go
package main

import (
	"fmt"

	island_kennitala "github.com/publicprojects-io/island-kennitala/implementations/go"
)

func main() {
	fmt.Println(island_kennitala.Compact("120174-3399"))
	// Output:
	// 1201743399
}
```

### 5. Check many values at once

```go
package main

import (
	"fmt"

	island_kennitala "github.com/publicprojects-io/island-kennitala/implementations/go"
)

func main() {
	inputs := []string{"120174-3399", "§20174-3399", ""}
	var accepted []string
	problems := 0
	for _, value := range inputs {
		if island_kennitala.IsValid(value) {
			accepted = append(accepted, value)
		} else {
			problems++
		}
	}
	fmt.Println(len(accepted), problems)
	// Output:
	// 1 2
}
```

### 6. Catch an invalid value

```go
package main

import (
	"errors"
	"fmt"

	island_kennitala "github.com/publicprojects-io/island-kennitala/implementations/go"
)

func main() {
	_, err := island_kennitala.Parse("§20174-3399")
	var kind island_kennitala.ErrorKind
	fmt.Println(errors.As(err, &kind), kind == island_kennitala.Characters)
	fmt.Println(err)
	// Output:
	// true true
	// characters that cannot appear in this identifier
}
```

## Examples

Every row below is a test in this package.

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

## Format

10 digits where the first 6 are the date of birth (DDMMYY).

## Validation rules

Ten digits: DDMMYY (a company's day has 40 added), two random digits, a check digit, and a century digit (8 for the 1800s, 9 for the 1900s, 0 for the 2000s). The check is 11 minus the first eight digits times 3 2 7 6 5 4 3 2 modulo 11 (11 gives 0; 10 is never issued).

The rules run in order, and the first one broken is reported:

| Kind | Meaning for this identifier | Example input |
|---|---|---|
| `Characters` | a character outside the identifier's alphabet, such as a letter where only digits belong, a lower-case letter, or a symbol | `010130-298x` |
| `Length` | too few or too many characters once separators are removed | `010130-298` |
| `Structure` | a rule of the scheme is broken, such as an unassigned prefix, a reserved block, a region code that does not exist, or a serial that is never issued | `010130-2985` |
| `Date` | the embedded date of birth is not a real calendar date | `320130-2989` |
| `Checksum` | the check digit or check letter does not match the rest of the number, which usually means a typing mistake | `010130-2999` |

Nothing is repaired: a value is never trimmed, padded, re-cased or guessed. A value that breaks a
rule is reported, so the person who typed it can correct it.

## API

| Item | Purpose |
|---|---|
| `Validate(value string) error` | Check a value; on failure, return the `ErrorKind` of the rule it broke. |
| `IsValid(value string) bool` | Check a value when only yes or no matters. |
| `Compact(value string) string` | The normalized form that is validated and stored. |
| `IslandKennitala` | A validated value: `Parse` (returns an error), `String`, `MarshalText`, `UnmarshalText`; comparable with `==`. |
| `ErrorKind` | `Characters`, `Length`, `Checksum`, `Date`, `Structure`; implements `error`, so `errors.Is` and `errors.As` work. |

Every exported function is total over strings: none panics. Full documentation is in the Go doc comments (`go doc`).

## Design

- **Specification first.** [spec/index.md](spec/index.md) is the contract. A change to a rule
  changes the spec, the code, the Go doc comments and the tests together.
- **Report, never repair.** Invalid input is reported, not corrected.
- **Total.** Validation returns for every string, including empty strings and any Unicode. A
  test feeds it multi-byte characters at every position.
- **Standalone.** No runtime dependencies, and no code shared with the other identifier
  packages in its family: it carries its own copy of every helper it uses.
- **Strict.** `go vet` clean; byte-level ASCII tests, as the Rust crate's.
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
go test ./...   # unit tests, worked examples and the README examples
go vet ./...
```

## References

- [Kennitala](https://en.wikipedia.org/wiki/Kennitala)
- [Specification](spec/index.md)
- Lily Design System `island-kennitala-input` and `island-kennitala-view` components, whose documented format
  and validator this package follows.

## License

MIT, Apache-2.0, BSD-3-Clause, GPL-2.0-only, GPL-3.0-only, OGL-UK-3.0, CC-BY-SA-4.0; see [LICENSE.md](LICENSE.md).
