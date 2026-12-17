# PublicProjects.IslandKennitala

Validate the **Personal Identity Code (Kennitala)** of **Iceland** — Kennitala (Ísland) — in C#.

- No runtime dependencies.
- One function to check a value, one type to carry a checked value.
- Every error names the rule that failed.
- Rules and worked examples are written down in a [specification](spec/index.md).
- The C# twin of the Rust crate [`island-kennitala`](https://github.com/publicprojects-io/island-kennitala/tree/main/implementations/rust): same rules, same results.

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
dotnet add package PublicProjects.IslandKennitala
```

The package targets .NET 8 or later. Everything is in the `PublicProjects` namespace, under names unique to this identifier, so it can be used alongside the other identifier packages of this family.

## Quick start

```csharp
using PublicProjects;

// A well-formed value passes.
IslandKennitala.Validate("120174-3399"); // null
IslandKennitala.IsValid("120174-3399"); // true

// A malformed value fails with the rule it broke.
IslandKennitala.Validate("\u00a720174-3399"); // IslandKennitalaError.Characters
```

## Tutorial

### 1. Validate what the user typed

```csharp
using PublicProjects;
using Xunit;

var typed = "120174-3399";
if (IslandKennitala.Validate(typed) is null)
{
    // Accept the value.
}
Assert.True(IslandKennitala.IsValid(typed));
```

### 2. Tell the user what is wrong

```csharp
using PublicProjects;
using Xunit;

static string Message(IslandKennitalaError error) => error switch
{
        IslandKennitalaError.Characters => "This number contains characters that are not allowed.",
        IslandKennitalaError.Length => "This number has the wrong number of characters.",
        IslandKennitalaError.Checksum => "This number looks mistyped: its check digit does not match.",
        IslandKennitalaError.Date => "The date of birth in this number is not a real date.",
        IslandKennitalaError.Structure => "This number does not follow the issuing rules.",
    _ => "This number is not valid.",
};

var error = IslandKennitala.Validate("\u00a720174-3399");
Assert.Equal("This number contains characters that are not allowed.", error is { } e ? Message(e) : "");
```

### 3. Keep the validated value

```csharp
using PublicProjects;
using Xunit;

static string Record(IslandKennitala id) => $"stored {id.Value.Length} characters";

var id = IslandKennitala.Parse("120174-3399");
Assert.Equal("1201743399", id.Value);
Assert.Equal("stored 10 characters", Record(id));
```

### 4. Normalize before storing

```csharp
using PublicProjects;
using Xunit;

Assert.Equal("1201743399", IslandKennitala.Compact("120174-3399"));
```

### 5. Check many values at once

```csharp
using PublicProjects;
using Xunit;

string[] inputs = ["120174-3399", "\u00a720174-3399", ""];
var accepted = inputs.Where(IslandKennitala.IsValid).ToArray();
Assert.Equal(new[] { "120174-3399" }, accepted);

var problems = inputs.Select(IslandKennitala.Validate).Where(error => error is not null).ToArray();
Assert.Equal(2, problems.Length);
```

### 6. Catch an invalid value

```csharp
using PublicProjects;
using Xunit;

var thrown = Assert.Throws<IslandKennitalaException>(() => IslandKennitala.Parse("\u00a720174-3399"));
Assert.Equal(IslandKennitalaError.Characters, thrown.Error);
Assert.False(IslandKennitala.TryParse("\u00a720174-3399", out _));
```

## Examples

Every row below is a test in this package.

| Input | Result |
|---|---|
| `120174-3399` | `null` |
| `010130-2989` | `null` |
| `010130-2999` | `IslandKennitalaError.Checksum` |
| `010130-2985` | `IslandKennitalaError.Structure` |
| `320130-2989` | `IslandKennitalaError.Date` |
| `010130-298` | `IslandKennitalaError.Length` |
| `010130-298x` | `IslandKennitalaError.Characters` |
| `5201740019` | `null` |
| `2902000080` | `null` |
| `1201740709` | `IslandKennitalaError.Checksum` |
| `1201743391` | `IslandKennitalaError.Structure` |
| `2902000088` | `IslandKennitalaError.Date` |
| `§20174-3399` | `IslandKennitalaError.Characters` |

## Format

10 digits where the first 6 are the date of birth (DDMMYY).

## Validation rules

Ten digits: DDMMYY (a company's day has 40 added), two random digits, a check digit, and a century digit (8 for the 1800s, 9 for the 1900s, 0 for the 2000s). The check is 11 minus the first eight digits times 3 2 7 6 5 4 3 2 modulo 11 (11 gives 0; 10 is never issued).

The rules run in order, and the first one broken is reported:

| Kind | Meaning for this identifier | Example input |
|---|---|---|
| `IslandKennitalaError.Characters` | a character outside the identifier's alphabet, such as a letter where only digits belong, a lower-case letter, or a symbol | `010130-298x` |
| `IslandKennitalaError.Length` | too few or too many characters once separators are removed | `010130-298` |
| `IslandKennitalaError.Structure` | a rule of the scheme is broken, such as an unassigned prefix, a reserved block, a region code that does not exist, or a serial that is never issued | `010130-2985` |
| `IslandKennitalaError.Date` | the embedded date of birth is not a real calendar date | `320130-2989` |
| `IslandKennitalaError.Checksum` | the check digit or check letter does not match the rest of the number, which usually means a typing mistake | `010130-2999` |

Nothing is repaired: a value is never trimmed, padded, re-cased or guessed. A value that breaks a
rule is reported, so the person who typed it can correct it.

## API

| Item | Purpose |
|---|---|
| `IslandKennitala.Validate(string) : IslandKennitalaError?` | Check a value; on failure, name the rule it broke. |
| `IslandKennitala.IsValid(string?) : bool` | Check a value when only yes or no matters. |
| `IslandKennitala.Compact(string) : string` | The normalized form that is validated and stored. |
| `IslandKennitala` | A validated value: `Parse` (throws), `TryParse`, `Value`, `ToString`, equality; implements `IParsable`. |
| `IslandKennitalaError` | `Characters`, `Length`, `Checksum`, `Date`, `Structure`. |
| `IslandKennitala.Describe(IslandKennitalaError) : string` | A fixed description of each error kind. |
| `IslandKennitalaException` | Thrown by `Parse`; `Error` names the rule. Extends `FormatException`. |

A null string is a programming error, not invalid data: `Validate`, `Compact` and `Parse` throw `ArgumentNullException`, while `IsValid` and `TryParse` return false. Full documentation is in the XML documentation comments.

## Design

- **Specification first.** [spec/index.md](spec/index.md) is the contract. A change to a rule
  changes the spec, the code, the XML documentation and the tests together.
- **Report, never repair.** Invalid input is reported, not corrected.
- **Total.** Validation returns for every string, including empty strings and any Unicode. A
  test feeds it multi-byte characters at every position.
- **Standalone.** No runtime dependencies, and no code shared with the other identifier
  packages in its family: it carries its own copy of every helper it uses.
- **Strict.** Nullable reference types, warnings as errors, and the recommended .NET analyzers; trimming- and AOT-compatible.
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
dotnet test     # unit tests, worked examples and the README examples
dotnet pack -c Release
```

## References

- [Kennitala](https://en.wikipedia.org/wiki/Kennitala)
- [Specification](spec/index.md)
- Lily Design System `island-kennitala-input` and `island-kennitala-view` components, whose documented format
  and validator this package follows.

## License

MIT, Apache-2.0, BSD-3-Clause, GPL-2.0-only, GPL-3.0-only, OGL-UK-3.0, CC-BY-SA-4.0; see [LICENSE.md](LICENSE.md).
