# island-kennitala-with-java

Validate the **Personal Identity Code (Kennitala)** of **Iceland** — Kennitala (Ísland) — in Java.

- No runtime dependencies.
- One function to check a value, one type to carry a checked value.
- Every error names the rule that failed.
- Rules and worked examples are written down in a [specification](spec/index.md).
- The Java twin of the Rust crate [`island-kennitala`](https://github.com/publicprojects-io/island-kennitala/tree/main/implementations/rust): same rules, same results.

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

Maven:

```xml
<dependency>
  <groupId>io.publicprojects</groupId>
  <artifactId>island-kennitala-with-java</artifactId>
  <version>0.1.0</version>
</dependency>
```

Gradle:

```kotlin
implementation("io.publicprojects:island-kennitala-with-java:0.1.0")
```

The package needs Java 17 or later. Its Java package is `io.publicprojects.island_kennitala` (the JPMS module has the same name), so it can be used alongside the other identifier packages of this family.

## Quick start

```java
import io.publicprojects.island_kennitala.IslandKennitala;

// A well-formed value passes.
IslandKennitala.validate("120174-3399"); // Optional.empty
IslandKennitala.isValid("120174-3399"); // true

// A malformed value fails with the rule it broke.
IslandKennitala.validate("\u00a720174-3399"); // Optional[CHARACTERS]
```

## Tutorial

### 1. Validate what the user typed

```java
import io.publicprojects.island_kennitala.IslandKennitala;
import io.publicprojects.island_kennitala.ErrorKind;
import io.publicprojects.island_kennitala.IdentifierException;
import java.util.List;
import java.util.Optional;
import static org.junit.jupiter.api.Assertions.*;

String typed = "120174-3399";
if (IslandKennitala.validate(typed).isEmpty()) {
    // Accept the value.
}
assertTrue(IslandKennitala.isValid(typed));
```

### 2. Tell the user what is wrong

```java
import io.publicprojects.island_kennitala.IslandKennitala;
import io.publicprojects.island_kennitala.ErrorKind;
import io.publicprojects.island_kennitala.IdentifierException;
import java.util.List;
import java.util.Optional;
import static org.junit.jupiter.api.Assertions.*;

java.util.function.Function<ErrorKind, String> message = error -> switch (error) {
        case CHARACTERS -> "This number contains characters that are not allowed.";
        case LENGTH -> "This number has the wrong number of characters.";
        case CHECKSUM -> "This number looks mistyped: its check digit does not match.";
        case DATE -> "The date of birth in this number is not a real date.";
        case STRUCTURE -> "This number does not follow the issuing rules.";
};

Optional<ErrorKind> error = IslandKennitala.validate("\u00a720174-3399");
assertEquals("This number contains characters that are not allowed.", error.map(message).orElse(""));
```

### 3. Keep the validated value

```java
import io.publicprojects.island_kennitala.IslandKennitala;
import io.publicprojects.island_kennitala.ErrorKind;
import io.publicprojects.island_kennitala.IdentifierException;
import java.util.List;
import java.util.Optional;
import static org.junit.jupiter.api.Assertions.*;

IslandKennitala id = IslandKennitala.parse("120174-3399");
assertEquals("1201743399", id.value());
assertEquals("stored 10 characters", "stored " + id.value().length() + " characters");
```

### 4. Normalize before storing

```java
import io.publicprojects.island_kennitala.IslandKennitala;
import io.publicprojects.island_kennitala.ErrorKind;
import io.publicprojects.island_kennitala.IdentifierException;
import java.util.List;
import java.util.Optional;
import static org.junit.jupiter.api.Assertions.*;

assertEquals("1201743399", IslandKennitala.compact("120174-3399"));
```

### 5. Check many values at once

```java
import io.publicprojects.island_kennitala.IslandKennitala;
import io.publicprojects.island_kennitala.ErrorKind;
import io.publicprojects.island_kennitala.IdentifierException;
import java.util.List;
import java.util.Optional;
import static org.junit.jupiter.api.Assertions.*;

List<String> inputs = List.of("120174-3399", "\u00a720174-3399", "");
List<String> accepted = inputs.stream().filter(IslandKennitala::isValid).toList();
assertEquals(List.of("120174-3399"), accepted);

long problems = inputs.stream().map(IslandKennitala::validate).filter(Optional::isPresent).count();
assertEquals(2, problems);
```

### 6. Catch an invalid value

```java
import io.publicprojects.island_kennitala.IslandKennitala;
import io.publicprojects.island_kennitala.ErrorKind;
import io.publicprojects.island_kennitala.IdentifierException;
import java.util.List;
import java.util.Optional;
import static org.junit.jupiter.api.Assertions.*;

IdentifierException thrown = assertThrows(IdentifierException.class, () -> IslandKennitala.parse("\u00a720174-3399"));
assertEquals(ErrorKind.CHARACTERS, thrown.kind());
assertTrue(IslandKennitala.tryParse("\u00a720174-3399").isEmpty());
```

## Examples

Every row below is a test in this package.

| Input | Result |
|---|---|
| `120174-3399` | `Optional.empty()` |
| `010130-2989` | `Optional.empty()` |
| `010130-2999` | `Optional.of(ErrorKind.CHECKSUM)` |
| `010130-2985` | `Optional.of(ErrorKind.STRUCTURE)` |
| `320130-2989` | `Optional.of(ErrorKind.DATE)` |
| `010130-298` | `Optional.of(ErrorKind.LENGTH)` |
| `010130-298x` | `Optional.of(ErrorKind.CHARACTERS)` |
| `5201740019` | `Optional.empty()` |
| `2902000080` | `Optional.empty()` |
| `1201740709` | `Optional.of(ErrorKind.CHECKSUM)` |
| `1201743391` | `Optional.of(ErrorKind.STRUCTURE)` |
| `2902000088` | `Optional.of(ErrorKind.DATE)` |
| `§20174-3399` | `Optional.of(ErrorKind.CHARACTERS)` |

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
| `IslandKennitala.validate(String) : Optional<ErrorKind>` | Check a value; on failure, name the rule it broke. |
| `IslandKennitala.isValid(String) : boolean` | Check a value when only yes or no matters. |
| `IslandKennitala.compact(String) : String` | The normalized form that is validated and stored. |
| `IslandKennitala` | A validated value: `parse` (throws), `tryParse` (returns `Optional`), `value`, `toString`, `equals`, `hashCode`, `compareTo`. |
| `ErrorKind` | `CHARACTERS`, `LENGTH`, `CHECKSUM`, `DATE`, `STRUCTURE`; `description()` gives a fixed description. |
| `IdentifierException` | Thrown by `parse`; `kind()` names the rule. Extends `IllegalArgumentException`. |

A null string is a programming error, not invalid data: every method throws `NullPointerException` for it. Full documentation is in the Javadoc.

## Design

- **Specification first.** [spec/index.md](spec/index.md) is the contract. A change to a rule
  changes the spec, the code, the Javadoc and the tests together.
- **Report, never repair.** Invalid input is reported, not corrected.
- **Total.** Validation returns for every string, including empty strings and any Unicode. A
  test feeds it multi-byte characters at every position.
- **Standalone.** No runtime dependencies, and no code shared with the other identifier
  packages in its family: it carries its own copy of every helper it uses.
- **Strict.** Compiled with `-Xlint:all -Werror`; the class is final and immutable.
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
mvn verify        # compile with all lint warnings as errors, then run the tests
mvn javadoc:javadoc
```

## References

- [Kennitala](https://en.wikipedia.org/wiki/Kennitala)
- [Specification](spec/index.md)
- Lily Design System `island-kennitala-input` and `island-kennitala-view` components, whose documented format
  and validator this package follows.

## License

MIT, Apache-2.0, BSD-3-Clause, GPL-2.0-only, GPL-3.0-only, OGL-UK-3.0, CC-BY-SA-4.0; see [LICENSE.md](LICENSE.md).
