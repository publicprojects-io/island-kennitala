# island-kennitala-with-kotlin

Validate the **Personal Identity Code (Kennitala)** of **Iceland** — Kennitala (Ísland) — in Kotlin.

- No runtime dependencies.
- One function to check a value, one type to carry a checked value.
- Every error names the rule that failed.
- Rules and worked examples are written down in a [specification](spec/index.md).
- The Kotlin twin of the Rust crate [`island-kennitala`](https://github.com/publicprojects-io/island-kennitala/tree/main/implementations/rust): same rules, same results.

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

Gradle (Kotlin DSL):

```kotlin
implementation("io.publicprojects:island-kennitala-with-kotlin:0.1.0")
```

Maven:

```xml
<dependency>
  <groupId>io.publicprojects</groupId>
  <artifactId>island-kennitala-with-kotlin</artifactId>
  <version>0.1.0</version>
</dependency>
```

The package targets the JVM, Java 17 or later, and its only runtime dependency is the Kotlin standard library. Its Kotlin package is `io.publicprojects.island_kennitala`, so it can be used alongside the other identifier packages of this family. It is usable from Java too: the companion functions are `@JvmStatic`.

## Quick start

```kotlin
import io.publicprojects.island_kennitala.IslandKennitala

// A well-formed value passes.
IslandKennitala.validate("120174-3399") // null
IslandKennitala.isValid("120174-3399") // true

// A malformed value fails with the rule it broke.
IslandKennitala.validate("\u00a720174-3399") // ErrorKind.CHARACTERS
```

## Tutorial

### 1. Validate what the user typed

```kotlin
import io.publicprojects.island_kennitala.IslandKennitala
import io.publicprojects.island_kennitala.ErrorKind
import io.publicprojects.island_kennitala.IdentifierException
import kotlin.test.*

val typed = "120174-3399"
if (IslandKennitala.validate(typed) == null) {
    // Accept the value.
}
assertTrue(IslandKennitala.isValid(typed))
```

### 2. Tell the user what is wrong

```kotlin
import io.publicprojects.island_kennitala.IslandKennitala
import io.publicprojects.island_kennitala.ErrorKind
import io.publicprojects.island_kennitala.IdentifierException
import kotlin.test.*

fun message(error: ErrorKind): String = when (error) {
    ErrorKind.CHARACTERS -> "This number contains characters that are not allowed."
    ErrorKind.LENGTH -> "This number has the wrong number of characters."
    ErrorKind.CHECKSUM -> "This number looks mistyped: its check digit does not match."
    ErrorKind.DATE -> "The date of birth in this number is not a real date."
    ErrorKind.STRUCTURE -> "This number does not follow the issuing rules."
}

val error = IslandKennitala.validate("\u00a720174-3399")
assertEquals("This number contains characters that are not allowed.", error?.let { message(it) })
```

### 3. Keep the validated value

```kotlin
import io.publicprojects.island_kennitala.IslandKennitala
import io.publicprojects.island_kennitala.ErrorKind
import io.publicprojects.island_kennitala.IdentifierException
import kotlin.test.*

val id = IslandKennitala.parse("120174-3399")
assertEquals("1201743399", id.value)
assertEquals("stored 10 characters", "stored ${id.value.length} characters")
```

### 4. Normalize before storing

```kotlin
import io.publicprojects.island_kennitala.IslandKennitala
import io.publicprojects.island_kennitala.ErrorKind
import io.publicprojects.island_kennitala.IdentifierException
import kotlin.test.*

assertEquals("1201743399", IslandKennitala.compact("120174-3399"))
```

### 5. Check many values at once

```kotlin
import io.publicprojects.island_kennitala.IslandKennitala
import io.publicprojects.island_kennitala.ErrorKind
import io.publicprojects.island_kennitala.IdentifierException
import kotlin.test.*

val inputs = listOf("120174-3399", "\u00a720174-3399", "")
val accepted = inputs.filter { IslandKennitala.isValid(it) }
assertEquals(listOf("120174-3399"), accepted)

val problems = inputs.mapNotNull { IslandKennitala.validate(it) }
assertEquals(2, problems.size)
```

### 6. Catch an invalid value

```kotlin
import io.publicprojects.island_kennitala.IslandKennitala
import io.publicprojects.island_kennitala.ErrorKind
import io.publicprojects.island_kennitala.IdentifierException
import kotlin.test.*

val thrown = assertFailsWith<IdentifierException> { IslandKennitala.parse("\u00a720174-3399") }
assertEquals(ErrorKind.CHARACTERS, thrown.kind)
assertNull(IslandKennitala.parseOrNull("\u00a720174-3399"))
```

## Examples

Every row below is a test in this package.

| Input | Result |
|---|---|
| `120174-3399` | `null` |
| `010130-2989` | `null` |
| `010130-2999` | `ErrorKind.CHECKSUM` |
| `010130-2985` | `ErrorKind.STRUCTURE` |
| `320130-2989` | `ErrorKind.DATE` |
| `010130-298` | `ErrorKind.LENGTH` |
| `010130-298x` | `ErrorKind.CHARACTERS` |
| `5201740019` | `null` |
| `2902000080` | `null` |
| `1201740709` | `ErrorKind.CHECKSUM` |
| `1201743391` | `ErrorKind.STRUCTURE` |
| `2902000088` | `ErrorKind.DATE` |
| `§20174-3399` | `ErrorKind.CHARACTERS` |

## Format

10 digits where the first 6 are the date of birth (DDMMYY).

## Validation rules

Ten digits: DDMMYY (a company's day has 40 added), two random digits, a check digit, and a century digit (8 for the 1800s, 9 for the 1900s, 0 for the 2000s). The check is 11 minus the first eight digits times 3 2 7 6 5 4 3 2 modulo 11 (11 gives 0; 10 is never issued).

The rules run in order, and the first one broken is reported:

| Kind | Meaning for this identifier | Example input |
|---|---|---|
| `ErrorKind.CHARACTERS` | a character outside the identifier's alphabet, such as a letter where only digits belong, a lower-case letter, or a symbol | `010130-298x` |
| `ErrorKind.LENGTH` | too few or too many characters once separators are removed | `010130-298` |
| `ErrorKind.STRUCTURE` | a rule of the scheme is broken, such as an unassigned prefix, a reserved block, a region code that does not exist, or a serial that is never issued | `010130-2985` |
| `ErrorKind.DATE` | the embedded date of birth is not a real calendar date | `320130-2989` |
| `ErrorKind.CHECKSUM` | the check digit or check letter does not match the rest of the number, which usually means a typing mistake | `010130-2999` |

Nothing is repaired: a value is never trimmed, padded, re-cased or guessed. A value that breaks a
rule is reported, so the person who typed it can correct it.

## API

| Item | Purpose |
|---|---|
| `IslandKennitala.validate(value: String): ErrorKind?` | Check a value; on failure, name the rule it broke (`null` means valid). |
| `IslandKennitala.isValid(value: String): Boolean` | Check a value when only yes or no matters. |
| `IslandKennitala.compact(value: String): String` | The normalized form that is validated and stored. |
| `IslandKennitala` | A validated value: `parse` (throws), `parseOrNull`, `value`, `toString`, `equals`, `hashCode`, `compareTo`. |
| `ErrorKind` | `CHARACTERS`, `LENGTH`, `CHECKSUM`, `DATE`, `STRUCTURE`; `description` gives a fixed description. |
| `IdentifierException` | Thrown by `parse`; `kind` names the rule. Extends `IllegalArgumentException`. |

Parameters are non-null `String`s; a Java caller passing null gets a `NullPointerException`, a programming error rather than invalid data. Full documentation is in the KDoc.

## Design

- **Specification first.** [spec/index.md](spec/index.md) is the contract. A change to a rule
  changes the spec, the code, the KDoc and the tests together.
- **Report, never repair.** Invalid input is reported, not corrected.
- **Total.** Validation returns for every string, including empty strings and any Unicode. A
  test feeds it multi-byte characters at every position.
- **Standalone.** No runtime dependencies, and no code shared with the other identifier
  packages in its family: it carries its own copy of every helper it uses.
- **Strict.** Compiled with all warnings as errors; `IslandKennitala` is a final, immutable class (a plain class rather than a value class, so that Java callers see ordinary, unmangled method names).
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
mvn verify        # compile with all warnings (and -Wextra checks) as errors, then run the tests
```

## References

- [Kennitala](https://en.wikipedia.org/wiki/Kennitala)
- [Specification](spec/index.md)
- Lily Design System `island-kennitala-input` and `island-kennitala-view` components, whose documented format
  and validator this package follows.

## License

MIT, Apache-2.0, BSD-3-Clause, GPL-2.0-only, GPL-3.0-only, OGL-UK-3.0, CC-BY-SA-4.0; see [LICENSE.md](LICENSE.md).
