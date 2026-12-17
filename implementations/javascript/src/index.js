/**
 * # Personal Identity Code (Kennitala) — Iceland
 *
 * Validate the Personal Identity Code (Kennitala) of Iceland (Kennitala).
 *
 * Ten-digit identifier in the form DDMMYY-RRCC: the first six digits are the date of birth, the
 * next two are a random serial, then a Modulus-11 check digit, and a final digit denoting the
 * century of birth (9 for 19th, 0 for 20th, 1 for 21st).
 *
 * **Where to find it:** Icelandic National Registry (Þjóðskrá Íslands) record, national ID card,
 * passport, driving licence, and all official forms and contracts.
 *
 * | | |
 * |---|---|
 * | Country | Iceland (Ísland), ISO 3166 code `IS` |
 * | Identifier | Personal Identity Code (Kennitala) |
 * | Native name | Kennitala |
 * | Check digit | yes, verified by this package |
 *
 * ## Format
 *
 * 10 digits where the first 6 are the date of birth (DDMMYY).
 *
 * ## Validation rules
 *
 * Ten digits: DDMMYY (a company's day has 40 added), two random digits, a check digit, and a
 * century digit (8 for the 1800s, 9 for the 1900s, 0 for the 2000s). The check is 11 minus the
 * first eight digits times 3 2 7 6 5 4 3 2 modulo 11 (11 gives 0; 10 is never issued).
 *
 * The rules are tried in order and the first one broken is reported:
 *
 * - `"Characters"`: a character outside the identifier's alphabet, such as a letter where only digits belong, a lower-case letter, or a symbol.
 * - `"Length"`: too few or too many characters once separators are removed.
 * - `"Structure"`: a rule of the scheme is broken, such as an unassigned prefix, a reserved block, a region code that does not exist, or a serial that is never issued.
 * - `"Date"`: the embedded date of birth is not a real calendar date.
 * - `"Checksum"`: the check digit or check letter does not match the rest of the number, which usually means a typing mistake.
 *
 * Nothing is repaired: a value is never trimmed to length, padded, re-cased or guessed. A value
 * that passes is well formed; it does not prove that the identifier was issued.
 *
 * ## Example
 *
 * ```js
 * import { validate, IslandKennitala } from "@publicprojects/island-kennitala-with-javascript";
 *
 * validate("120174-3399"); // { valid: true }
 * IslandKennitala.parse("120174-3399").value; // "1201743399"
 * ```
 *
 * This package is the JavaScript twin of the Rust crate `island-kennitala`: same rules, same error
 * kinds, same worked examples. The contract is in `spec/index.md`.
 *
 * @module
 */

/**
 * The rule an identifier broke. The kinds are the same in every identifier package of this
 * family, and match the Rust crates' `Error` variants.
 *
 * - `"Characters"`: reported for a character outside the identifier's alphabet, such as a letter where only digits belong, a lower-case letter, or a symbol.
 * - `"Length"`: reported for too few or too many characters once separators are removed.
 * - `"Checksum"`: reported for the check digit or check letter does not match the rest of the number, which usually means a typing mistake.
 * - `"Date"`: reported for the embedded date of birth is not a real calendar date.
 * - `"Structure"`: reported for a rule of the scheme is broken, such as an unassigned prefix, a reserved block, a region code that does not exist, or a serial that is never issued.
 *
 * @typedef {"Characters" | "Length" | "Checksum" | "Date" | "Structure"} ErrorKind
 */

/**
 * The result of {@link validate}: valid, or invalid with the first rule broken.
 *
 * @typedef {{ readonly valid: true } | { readonly valid: false; readonly error: ErrorKind }} ValidationResult
 */

/**
 * A short lower-case description of each {@link ErrorKind}, the same text as the Rust crate's
 * `Display`. Suitable for a log line or as the basis of a user-facing message; it never contains
 * any part of the input.
 *
 * @example
 * ```js
 * ERROR_MESSAGES.Checksum; // "the check digit or check letter does not match"
 * ```
 *
 * @type {Readonly<Record<ErrorKind, string>>}
 */
export const ERROR_MESSAGES = Object.freeze({
    Characters: "characters that cannot appear in this identifier",
    Length: "the wrong number of characters",
    Checksum: "the check digit or check letter does not match",
    Date: "an embedded date that is not a real calendar date",
    Structure: "a structural rule of the scheme is broken",
});

/**
 * Thrown by {@link IslandKennitala.parse} for a value that {@link validate} rejects. Its `kind` names
 * the rule broken and its `message` is {@link ERROR_MESSAGES}`[kind]`; neither contains any
 * part of the input, so it is safe to log.
 *
 * @example
 * ```js
 * try {
 *     IslandKennitala.parse("§20174-3399");
 * } catch (error) {
 *     if (error instanceof IdentifierError) error.kind; // "Characters"
 * }
 * ```
 */
export class IdentifierError extends Error {
    /**
     * @param {ErrorKind} kind - The rule the value broke.
     */
    constructor(kind) {
        super(ERROR_MESSAGES[kind]);
        this.name = "IdentifierError";
        /**
         * The rule the value broke.
         *
         * @readonly
         * @type {ErrorKind}
         */
        this.kind = kind;
    }
}

/**
 * The one valid result, shared because it carries no data.
 *
 * @type {ValidationResult}
 */
const VALID = Object.freeze({ valid: true });

/**
 * A value that is not a string is a programming error, not invalid data, so it throws.
 *
 * @param {unknown} value - The argument to check.
 * @param {string} name - The function name, for the error message.
 * @returns {string} The value, now known to be a string.
 * @throws {TypeError} when `value` is not a string.
 */
function requireString(value, name) {
    if (typeof value !== "string") {
        throw new TypeError(`${name}: expected a string, got ${typeof value}`);
    }
    return value;
}

/**
 * Validates a Personal Identity Code (Kennitala) (Iceland).
 *
 * Ten digits: DDMMYY (a company's day has 40 added), two random digits, a check digit, and a
 * century digit (8 for the 1800s, 9 for the 1900s, 0 for the 2000s). The check is 11 minus the
 * first eight digits times 3 2 7 6 5 4 3 2 modulo 11 (11 gives 0; 10 is never issued).
 *
 * The value is first reduced to its {@link compact} form; the rules then run in order and the
 * first one broken is returned. The errors this identifier can report, in that order:
 *
 * - `"Characters"`: a character outside the identifier's alphabet, such as a letter where only digits belong, a lower-case letter, or a symbol.
 * - `"Length"`: too few or too many characters once separators are removed.
 * - `"Structure"`: a rule of the scheme is broken, such as an unassigned prefix, a reserved block, a region code that does not exist, or a serial that is never issued.
 * - `"Date"`: the embedded date of birth is not a real calendar date.
 * - `"Checksum"`: the check digit or check letter does not match the rest of the number, which usually means a typing mistake.
 *
 * @example
 * ```js
 * validate("120174-3399"); // { valid: true }
 * validate("§20174-3399"); // { valid: false, error: "Characters" }
 * ```
 *
 * @param {string} value - The identifier as typed or stored, with or without separators.
 * @returns {ValidationResult} `{ valid: true }`, or `{ valid: false, error }` naming the first
 *   rule broken. A valid value is well formed; it is not proof that the identifier was issued.
 * @throws {TypeError} when `value` is not a string.
 */
export function validate(value) {
    // Separators are removed first, then the identifier's own rules run on what remains.
    const error = validateCompact(compactUnchecked(requireString(value, "validate")));
    return error === null ? VALID : Object.freeze({ valid: false, error });
}

/**
 * True when {@link validate} accepts the identifier. Use it where only a yes or no is needed,
 * such as filtering a list; use {@link validate} when the reason matters.
 *
 * @example
 * ```js
 * isValid("120174-3399"); // true
 * isValid(""); // false
 * ```
 *
 * @param {string} value - The identifier as typed or stored.
 * @returns {boolean} Whether the identifier is well formed.
 * @throws {TypeError} when `value` is not a string.
 */
export function isValid(value) {
    return validateCompact(compactUnchecked(requireString(value, "isValid"))) === null;
}

/**
 * The identifier with its separators (space, dot, dash, slash) removed; nothing else is touched.
 *
 * {@link validate} calls this first, and {@link IslandKennitala} stores its result. It never fails on
 * a string: validation, not normalization, decides whether a value is acceptable. Applying it
 * twice gives the same result as applying it once.
 *
 * @example
 * ```js
 * compact("120174-3399"); // "1201743399"
 * ```
 *
 * @param {string} value - The identifier as typed or stored.
 * @returns {string} The compact form.
 * @throws {TypeError} when `value` is not a string.
 */
export function compact(value) {
    return compactUnchecked(requireString(value, "compact"));
}

/** Proves that a call to the {@link IslandKennitala} constructor comes from this module. */
const CONSTRUCT = Symbol("IslandKennitala");

/**
 * A Personal Identity Code (Kennitala) (Iceland) that has passed {@link validate}, held in its
 * {@link compact} form.
 *
 * The constructor is private: the only ways to make one are {@link IslandKennitala.parse} and
 * {@link IslandKennitala.tryParse}, and both validate first, so holding a `IslandKennitala` proves the value
 * is well formed. Two spellings of one identifier give equal values.
 *
 * @example
 * ```js
 * const id = IslandKennitala.parse("120174-3399");
 * id.value; // "1201743399"
 * String(id); // "1201743399"
 * JSON.stringify({ id }); // "{\"id\":\"1201743399\"}"
 * ```
 */
export class IslandKennitala {
    /** @type {string} */
    #value;

    /**
     * Private: use {@link IslandKennitala.parse} or {@link IslandKennitala.tryParse}.
     *
     * @private
     * @param {symbol} token - The module's private construction token.
     * @param {string} value - The compact form of a valid identifier.
     * @throws {TypeError} when called from outside this module.
     */
    constructor(token, value) {
        if (token !== CONSTRUCT) {
            throw new TypeError("IslandKennitala: use IslandKennitala.parse or IslandKennitala.tryParse");
        }
        this.#value = value;
    }

    /**
     * Validates the identifier and keeps its {@link compact} form.
     *
     * @example
     * ```js
     * IslandKennitala.parse("120174-3399").value; // "1201743399"
     * ```
     *
     * @param {string} value - The identifier as typed or stored.
     * @returns {IslandKennitala} The validated identifier.
     * @throws {IdentifierError} naming the first rule broken; see {@link validate}.
     * @throws {TypeError} when `value` is not a string.
     */
    static parse(value) {
        const normalized = compactUnchecked(requireString(value, "IslandKennitala.parse"));
        const error = validateCompact(normalized);
        if (error !== null) throw new IdentifierError(error);
        return new IslandKennitala(CONSTRUCT, normalized);
    }

    /**
     * Like {@link IslandKennitala.parse}, but returns `undefined` instead of throwing for an invalid
     * value.
     *
     * @example
     * ```js
     * IslandKennitala.tryParse("§20174-3399"); // undefined
     * ```
     *
     * @param {string} value - The identifier as typed or stored.
     * @returns {IslandKennitala | undefined} The validated identifier, or `undefined` when it is invalid.
     * @throws {TypeError} when `value` is not a string.
     */
    static tryParse(value) {
        const normalized = compactUnchecked(requireString(value, "IslandKennitala.tryParse"));
        return validateCompact(normalized) === null ? new IslandKennitala(CONSTRUCT, normalized) : undefined;
    }

    /**
     * The identifier in its {@link compact} form.
     *
     * @returns {string}
     */
    get value() {
        return this.#value;
    }

    /**
     * True when both hold the same identifier (compared in {@link compact} form).
     *
     * @param {unknown} other - The identifier to compare with.
     * @returns {boolean}
     */
    equals(other) {
        return other instanceof IslandKennitala && this.#value === other.#value;
    }

    /**
     * The {@link compact} form, without separators.
     *
     * @returns {string}
     */
    toString() {
        return this.#value;
    }

    /**
     * The {@link compact} form, so `JSON.stringify` writes the identifier as a string.
     *
     * @returns {string}
     */
    toJSON() {
        return this.#value;
    }
}

// ---------------------------------------------------------------------------------------------
// The validator. It receives the compact form and applies the scheme's rules in order,
// returning the first rule broken, or null when every rule passes. It returns exactly what the
// Rust crate's validator returns for the same input.

/**
 * The scheme's rules, applied in order to the compact form: the first rule broken, or `null`
 * when every rule passes. Returns exactly what the Rust crate's `validate_compact` returns.
 *
 * @param {string} s
 * @returns {ErrorKind | null}
 */
function validateCompact(s) {
    // Only digits (else Characters), exactly ten (else Length).
    const e = checkDigits(s, [10]);
    if (e) return e;
    // Digit values: d[0..6] DDMMYY, d[6..8] random, d[8] check digit, d[9] century.
    const d = digitsOf(s);
    // The last digit gives the century: 8 the 1800s, 9 the 1900s, 0 the 2000s. Any other
    // value is not used (Structure).
    let century;
    switch (d[9]) {
        case 8:
            century = 1800;
            break;
        case 9:
            century = 1900;
            break;
        case 0:
            century = 2000;
            break;
        default:
            return "Structure";
    }
    // Positions 1-2 are the day of birth, or for an organisation the day of founding plus 40.
    let day = field(s.slice(0, 2));
    // Remove the organisation offset to get the real day.
    if (day > 40) day -= 40;
    // Positions 5-6 year and 3-4 month; the full date must exist (else Date).
    if (!isCalendarDate(century + field(s.slice(4, 6)), field(s.slice(2, 4)), day)) return "Date";
    // Weights 3 2 7 6 5 4 3 2 over the first eight digits; the check is 11 minus the
    // remainder modulo 11, with 11 written as 0.
    const n = 11 - (weightedSum(d, [3, 2, 7, 6, 5, 4, 3, 2]) % 11);
    const check = n === 11 ? 0 : n;
    // A check of 10 is never issued; otherwise the ninth digit must match (else Checksum).
    return check !== 10 && check === d[8] ? null : "Checksum";
}

/**
 * Separators removed; see the exported `compact`.
 *
 * @param {string} value
 * @returns {string}
 */
function compactUnchecked(value) {
    return stripSeparators(value);
}

// ---------------------------------------------------------------------------------------------
// Private helpers. Each identifier package carries its own copy of the helpers it uses, so the
// packages share no code and have no dependencies.

/**
 * The identifier with its separators (space, dot, dash, slash) removed; nothing else is touched.
 *
 * @param {string} value
 * @returns {string}
 */
function stripSeparators(value) {
    return value.replace(/[ .\-/]/g, "");
}

/**
 * True when `s` is non-empty and every character is an ASCII digit.
 *
 * @param {string} s
 * @returns {boolean}
 */
function isDigits(s) {
    return /^[0-9]+$/.test(s);
}

/**
 * Every character a digit (else `"Characters"`), and one of the allowed lengths (else
 * `"Length"`); `null` when both hold.
 *
 * @param {string} s
 * @param {readonly number[]} lengths
 * @returns {ErrorKind | null}
 */
function checkDigits(s, lengths) {
    if (!isDigits(s)) return "Characters";
    if (!lengths.includes(s.length)) return "Length";
    return null;
}

/**
 * The value of each character of an all-digit string.
 *
 * @param {string} s
 * @returns {number[]}
 */
function digitsOf(s) {
    return Array.from(s, (c) => c.charCodeAt(0) - 48);
}

/**
 * The decimal value of an all-digit string (callers keep it under 16 digits, where it is
 * exact). Like the Rust `u64`, a value too large saturates, here at 2^64, so it never becomes
 * `Infinity`.
 *
 * @param {string} s
 * @returns {number}
 */
function number(s) {
    let n = 0;
    for (let i = 0; i < s.length; i++) n = Math.min(n * 10 + (s.charCodeAt(i) - 48), 2 ** 64);
    return n;
}

/**
 * The decimal value of a short all-digit field (a day, a month, a year). Like the Rust `u32`, a
 * value too large saturates at 2^32 - 1.
 *
 * @param {string} s
 * @returns {number}
 */
function field(s) {
    return Math.min(number(s), 4294967295);
}

/**
 * The sum of each digit times its weight, over as many digits as both lists have.
 *
 * @param {readonly number[]} digits
 * @param {readonly number[]} weights
 * @returns {number}
 */
function weightedSum(digits, weights) {
    let sum = 0;
    const n = Math.min(digits.length, weights.length);
    for (let i = 0; i < n; i++) sum += (digits[i] ?? 0) * (weights[i] ?? 0);
    return sum;
}

/**
 * True when year, month (1 to 12) and day name a real calendar day; the year is a full year.
 *
 * @param {number} year
 * @param {number} month
 * @param {number} day
 * @returns {boolean}
 */
function isCalendarDate(year, month, day) {
    const leap = (year % 4 === 0 && year % 100 !== 0) || year % 400 === 0;
    let last;
    if ([1, 3, 5, 7, 8, 10, 12].includes(month)) last = 31;
    else if ([4, 6, 9, 11].includes(month)) last = 30;
    else if (month === 2) last = leap ? 29 : 28;
    else return false;
    return day >= 1 && day <= last;
}
