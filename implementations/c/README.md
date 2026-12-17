# island-kennitala-with-c

Validate the **Personal Identity Code (Kennitala)** of **Iceland** — Kennitala (Ísland) — in C.

- No runtime dependencies.
- One function to check a value, one type to carry a checked value.
- Every error names the rule that failed.
- Rules and worked examples are written down in a [specification](spec/index.md).
- The C twin of the Rust crate [`island-kennitala`](https://github.com/publicprojects-io/island-kennitala/tree/main/implementations/rust): same rules, same results.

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

Copy `include/island_kennitala.h` and `src/island_kennitala.c` into your project, or build the static library:

```sh
make            # build/libisland_kennitala.a
make test       # unit tests, worked examples, README examples, and a sanitizer run
```

or with CMake:

```sh
cmake -S . -B build/cmake && cmake --build build/cmake && ctest --test-dir build/cmake
```

The library needs a C11 compiler and nothing else: no allocation in the common case, no global state, no locale. Include it as `#include "island_kennitala.h"`.

## Quick start

```c
#include "island_kennitala.h"

/* A well-formed value passes. */
island_kennitala_validate("120174-3399"); /* ISLAND_KENNITALA_OK */
island_kennitala_is_valid("120174-3399"); /* true */

/* A malformed value fails with the rule it broke. */
island_kennitala_validate("§20174-3399"); /* ISLAND_KENNITALA_CHARACTERS */
```

## Tutorial

### 1. Validate what the user typed

```c
#include <assert.h>
#include "island_kennitala.h"

void example_validate(void) {
    const char *typed = "120174-3399";
    if (island_kennitala_validate(typed) == ISLAND_KENNITALA_OK) {
        /* Accept the value. */
    }
    assert(island_kennitala_is_valid(typed));
}
```

### 2. Tell the user what is wrong

```c
#include <assert.h>
#include <string.h>
#include "island_kennitala.h"

static const char *message(island_kennitala_result result) {
    switch (result) {
    case ISLAND_KENNITALA_OK:
        return "";
    case ISLAND_KENNITALA_CHARACTERS:
        return "This number contains characters that are not allowed.";
    case ISLAND_KENNITALA_LENGTH:
        return "This number has the wrong number of characters.";
    case ISLAND_KENNITALA_CHECKSUM:
        return "This number looks mistyped: its check digit does not match.";
    case ISLAND_KENNITALA_DATE:
        return "The date of birth in this number is not a real date.";
    case ISLAND_KENNITALA_STRUCTURE:
        return "This number does not follow the issuing rules.";
    }
    return "This number is not valid.";
}

void example_message(void) {
    assert(strcmp(message(island_kennitala_validate("§20174-3399")), "This number contains characters that are not allowed.") == 0);
}
```

### 3. Keep the validated value

```c
#include <assert.h>
#include <string.h>
#include "island_kennitala.h"

void example_parse(void) {
    island_kennitala_value id;
    if (island_kennitala_parse("120174-3399", &id) == ISLAND_KENNITALA_OK) {
        /* id.compact holds the compact form, ready to store. */
        assert(strcmp(id.compact, "1201743399") == 0);
    }
}
```

### 4. Normalize before storing

```c
#include <assert.h>
#include <string.h>
#include "island_kennitala.h"

void example_compact(void) {
    char out[64];
    /* Returns the length the compact form needs, like snprintf. */
    size_t needed = island_kennitala_compact("120174-3399", out, sizeof out);
    assert(needed < sizeof out);
    assert(strcmp(out, "1201743399") == 0);
}
```

### 5. Check many values at once

```c
#include <assert.h>
#include "island_kennitala.h"

void example_many(void) {
    const char *inputs[] = {"120174-3399", "§20174-3399", ""};
    size_t accepted = 0;
    size_t problems = 0;
    for (size_t i = 0; i < sizeof inputs / sizeof inputs[0]; i++) {
        if (island_kennitala_is_valid(inputs[i])) {
            accepted++;
        } else {
            problems++;
        }
    }
    assert(accepted == 1 && problems == 2);
}
```

### 6. Describe an invalid value

```c
#include <assert.h>
#include <string.h>
#include "island_kennitala.h"

void example_describe(void) {
    island_kennitala_result result = island_kennitala_validate("§20174-3399");
    assert(result == ISLAND_KENNITALA_CHARACTERS);
    /* The description names the rule; it never contains any part of the input. */
    assert(strcmp(island_kennitala_describe(result), "characters that cannot appear in this identifier") == 0);
}
```

## Examples

Every row below is a test in this package.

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

## Format

10 digits where the first 6 are the date of birth (DDMMYY).

## Validation rules

Ten digits: DDMMYY (a company's day has 40 added), two random digits, a check digit, and a century digit (8 for the 1800s, 9 for the 1900s, 0 for the 2000s). The check is 11 minus the first eight digits times 3 2 7 6 5 4 3 2 modulo 11 (11 gives 0; 10 is never issued).

The rules run in order, and the first one broken is reported:

| Kind | Meaning for this identifier | Example input |
|---|---|---|
| `ISLAND_KENNITALA_CHARACTERS` | a character outside the identifier's alphabet, such as a letter where only digits belong, a lower-case letter, or a symbol | `010130-298x` |
| `ISLAND_KENNITALA_LENGTH` | too few or too many characters once separators are removed | `010130-298` |
| `ISLAND_KENNITALA_STRUCTURE` | a rule of the scheme is broken, such as an unassigned prefix, a reserved block, a region code that does not exist, or a serial that is never issued | `010130-2985` |
| `ISLAND_KENNITALA_DATE` | the embedded date of birth is not a real calendar date | `320130-2989` |
| `ISLAND_KENNITALA_CHECKSUM` | the check digit or check letter does not match the rest of the number, which usually means a typing mistake | `010130-2999` |

Nothing is repaired: a value is never trimmed, padded, re-cased or guessed. A value that breaks a
rule is reported, so the person who typed it can correct it.

## API

| Item | Purpose |
|---|---|
| `island_kennitala_result island_kennitala_validate(const char *value)` | Check a value: `ISLAND_KENNITALA_OK`, or the kind of the first rule it broke. |
| `bool island_kennitala_is_valid(const char *value)` | Check a value when only yes or no matters. |
| `size_t island_kennitala_compact(const char *value, char *out, size_t out_size)` | Write the normalized form that is validated and stored; returns the length it needs, like `snprintf`. |
| `island_kennitala_validate_n`, `island_kennitala_is_valid_n`, `island_kennitala_compact_n` | The same, for a string given by pointer and length (which may hold NUL bytes). |
| `island_kennitala_result island_kennitala_parse(const char *value, island_kennitala_value *out)` | Validate and keep the compact form in a `island_kennitala_value`. |
| `const char *island_kennitala_describe(island_kennitala_result result)` | A short description of the rule, which never contains any part of the input. |
| `island_kennitala_result` | `ISLAND_KENNITALA_OK` (0), `ISLAND_KENNITALA_CHARACTERS`, `ISLAND_KENNITALA_LENGTH`, `ISLAND_KENNITALA_CHECKSUM`, `ISLAND_KENNITALA_DATE`, `ISLAND_KENNITALA_STRUCTURE`. |

Every function is total over NUL-terminated strings, of any length and any bytes, and never reads or writes out of bounds. A `NULL` value is rejected as `ISLAND_KENNITALA_CHARACTERS` (and compacts to the empty string). Every public symbol starts with `island_kennitala_` or `ISLAND_KENNITALA_`, so this library links together with the other libraries of its family. Full documentation is in the Doxygen comments of `include/island_kennitala.h`.

## Design

- **Specification first.** [spec/index.md](spec/index.md) is the contract. A change to a rule
  changes the spec, the code, the Doxygen comments and the tests together.
- **Report, never repair.** Invalid input is reported, not corrected.
- **Total.** Validation returns for every string, including empty strings and any Unicode. A
  test feeds it multi-byte characters at every position.
- **Standalone.** No runtime dependencies, and no code shared with the other identifier
  packages in its family: it carries its own copy of every helper it uses.
- **Strict.** Built with `-std=c11 -Wall -Wextra -Wpedantic -Werror -Wconversion -Wsign-conversion`, and tested under AddressSanitizer and UndefinedBehaviorSanitizer; byte-level ASCII tests, as the Rust crate's.
- **No allocation in the common case.** The compact form is built in a 256-byte stack buffer; only a compact form longer than that (far beyond any identifier) is built on the heap, so even a very long string gets exactly the Rust crate's answer.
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
make test    # unit tests, worked examples, README examples, sanitizer run
make clean
```

## References

- [Kennitala](https://en.wikipedia.org/wiki/Kennitala)
- [Specification](spec/index.md)
- Lily Design System `island-kennitala-input` and `island-kennitala-view` components, whose documented format
  and validator this package follows.

## License

MIT, Apache-2.0, BSD-3-Clause, GPL-2.0-only, GPL-3.0-only, OGL-UK-3.0, CC-BY-SA-4.0; see [LICENSE.md](LICENSE.md).
