/**
 * @file island_kennitala.h
 * @brief Validate the Personal Identity Code (Kennitala) of Iceland (Kennitala).
 *
 * Ten-digit identifier in the form DDMMYY-RRCC: the first six digits are the date of birth, the
 * next two are a random serial, then a Modulus-11 check digit, and a final digit denoting the
 * century of birth (9 for 19th, 0 for 20th, 1 for 21st).
 *
 * Ten digits: DDMMYY (a company's day has 40 added), two random digits, a check digit, and a
 * century digit (8 for the 1800s, 9 for the 1900s, 0 for the 2000s). The check is 11 minus the
 * first eight digits times 3 2 7 6 5 4 3 2 modulo 11 (11 gives 0; 10 is never issued).
 *
 * The rules are tried in order and the first one broken is reported:
 *
 * - ISLAND_KENNITALA_CHARACTERS: a character outside the identifier's alphabet, such as a letter
 *   where only digits belong, a lower-case letter, or a symbol.
 * - ISLAND_KENNITALA_LENGTH: too few or too many characters once separators are removed.
 * - ISLAND_KENNITALA_STRUCTURE: a rule of the scheme is broken, such as an unassigned prefix, a
 *   reserved block, a region code that does not exist, or a serial that is never issued.
 * - ISLAND_KENNITALA_DATE: the embedded date of birth is not a real calendar date.
 * - ISLAND_KENNITALA_CHECKSUM: the check digit or check letter does not match the rest of the
 *   number, which usually means a typing mistake.
 *
 * Nothing is repaired: a value is never trimmed to length, padded, re-cased or guessed. A value
 * that passes is well formed; it does not prove that the identifier was issued.
 *
 * Strings are NUL-terminated and read as bytes (UTF-8), exactly as the Rust crate reads its
 * &str. Every function is total: it returns for any string of any length and any bytes, never
 * reads or writes out of bounds, and keeps no state, so it is safe to call from any thread.
 *
 * This library is the C twin of the Rust crate island-kennitala: same rules, same error kinds, same
 * worked examples. The contract is in spec/index.md.
 */
#ifndef ISLAND_KENNITALA_H
#define ISLAND_KENNITALA_H

#include <stdbool.h>
#include <stddef.h>

#ifdef __cplusplus
extern "C" {
#endif

/**
 * The result of validation: ISLAND_KENNITALA_OK, or why the identifier failed (which rule it
 * broke).
 *
 * The error kinds are the same in every identifier library of this family, and match the Rust
 * crates' Error variants. Describe one with island_kennitala_describe(); the description never
 * contains any part of the input, so it is safe to log.
 */
typedef enum island_kennitala_result {
    /** Every rule passes: the value is well formed. */
    ISLAND_KENNITALA_OK = 0,
    /**
     * Characters: Characters that cannot appear in this identifier. For this identifier: a
     * character outside the identifier's alphabet, such as a letter where only digits belong, a
     * lower-case letter, or a symbol.
     */
    ISLAND_KENNITALA_CHARACTERS = 1,
    /**
     * Length: The wrong number of characters. For this identifier: too few or too many characters
     * once separators are removed.
     */
    ISLAND_KENNITALA_LENGTH = 2,
    /**
     * Checksum: The check digit or check letter does not match. For this identifier: the check
     * digit or check letter does not match the rest of the number, which usually means a typing
     * mistake.
     */
    ISLAND_KENNITALA_CHECKSUM = 3,
    /**
     * Date: An embedded date of birth that is not a real calendar date. For this identifier: the
     * embedded date of birth is not a real calendar date.
     */
    ISLAND_KENNITALA_DATE = 4,
    /**
     * Structure: Another structural rule of the scheme (an unassigned prefix, a reserved block, an
     * impossible serial). For this identifier: a rule of the scheme is broken, such as an
     * unassigned prefix, a reserved block, a region code that does not exist, or a serial that is
     * never issued.
     */
    ISLAND_KENNITALA_STRUCTURE = 5,
} island_kennitala_result;

/**
 * The size of island_kennitala_value::compact: longer than the compact form of any valid value.
 */
#define ISLAND_KENNITALA_VALUE_CAPACITY 64

/**
 * A Personal Identity Code (Kennitala) (Iceland) that has passed island_kennitala_validate(), held
 * in its compact form. Make one with island_kennitala_parse(); two spellings of one identifier give
 * equal compact strings (compare them with strcmp).
 */
typedef struct island_kennitala_value {
    /** The compact form, NUL-terminated. */
    char compact[ISLAND_KENNITALA_VALUE_CAPACITY];
} island_kennitala_value;

/**
 * Validates a Personal Identity Code (Kennitala) (Iceland). The value is first reduced to its
 * compact form (see island_kennitala_compact()); the rules then run in order and the first one
 * broken is returned. A passing value is well formed; it is not proof that the identifier was
 * issued.
 *
 * @param value A NUL-terminated string, read as UTF-8 bytes. NULL is rejected as
 *              ISLAND_KENNITALA_CHARACTERS.
 * @return ISLAND_KENNITALA_OK when every rule passes, otherwise the kind of the first rule broken.
 */
island_kennitala_result island_kennitala_validate(const char *value);

/**
 * True when island_kennitala_validate() returns ISLAND_KENNITALA_OK.
 *
 * @param value A NUL-terminated string, or NULL (which is not valid).
 */
bool island_kennitala_is_valid(const char *value);

/**
 * As island_kennitala_validate(), for a string given by its bytes and length rather than
 * NUL-terminated, so
 * it may contain NUL bytes (which no identifier allows).
 *
 * @param value  The bytes of the string; NULL is rejected as ISLAND_KENNITALA_CHARACTERS.
 * @param length The number of bytes.
 */
island_kennitala_result island_kennitala_validate_n(const char *value, size_t length);

/**
 * True when island_kennitala_validate_n() returns ISLAND_KENNITALA_OK.
 *
 * @param value  The bytes of the string, or NULL (which is not valid).
 * @param length The number of bytes.
 */
bool island_kennitala_is_valid_n(const char *value, size_t length);

/**
 * Writes the form that is validated and stored. The identifier with its separators (space, dot,
 * dash, slash) removed; nothing else is touched. It never fails: validation, not normalization,
 * decides whether a value is acceptable. Applying it twice gives the same result as applying it
 * once.
 *
 * It behaves like snprintf: it returns the length of the whole compact form (without the NUL)
 * and, when out_size is not zero, writes as much of it as fits in out_size - 1 bytes followed by
 * a NUL. The result was cut short exactly when the return value is out_size or more; a cut may
 * fall inside a multi-byte character. Nothing is written when out_size is zero.
 *
 * @param value    A NUL-terminated string; NULL compacts to the empty string.
 * @param out      The buffer to write to; may be NULL (nothing is written).
 * @param out_size The size of out in bytes.
 * @return The length of the compact form, which may be more than out_size - 1.
 */
size_t island_kennitala_compact(const char *value, char *out, size_t out_size);

/**
 * As island_kennitala_compact(), for a string given by its bytes and length rather than
 * NUL-terminated. A NUL
 * byte in the value is kept in the compact form like any other non-separator byte, so use the
 * returned length rather than strlen on the result.
 *
 * @param value    The bytes of the string; NULL compacts to the empty string.
 * @param length   The number of bytes.
 * @param out      The buffer to write to; may be NULL (nothing is written).
 * @param out_size The size of out in bytes.
 * @return The length of the compact form, which may be more than out_size - 1.
 */
size_t island_kennitala_compact_n(const char *value, size_t length, char *out, size_t out_size);

/**
 * Validates the value as island_kennitala_validate() does and, when it is valid, keeps its compact
 * form.
 *
 * @param value A NUL-terminated string, or NULL (rejected as ISLAND_KENNITALA_CHARACTERS).
 * @param out   Receives the compact form when the result is ISLAND_KENNITALA_OK, and the empty
 *              string
 *              otherwise; NULL is rejected as ISLAND_KENNITALA_CHARACTERS.
 * @return The same result as island_kennitala_validate().
 */
island_kennitala_result island_kennitala_parse(const char *value, island_kennitala_value *out);

/**
 * A short lower-case description of a result, the same text as the Rust crate's Display for
 * the matching Error (and "valid" for ISLAND_KENNITALA_OK). It never contains any part of the
 * input.
 *
 * @param result A island_kennitala_result value.
 * @return A static string; "unknown result" for a value outside the enum.
 */
const char *island_kennitala_describe(island_kennitala_result result);

#ifdef __cplusplus
}
#endif

#endif /* ISLAND_KENNITALA_H */
