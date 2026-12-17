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
 * @packageDocumentation
 */

/**
 * The rule an identifier broke. The kinds are the same in every identifier package of this
 * family, and match the Rust crates' `Error` variants.
 */
export type ErrorKind = "Characters" | "Length" | "Checksum" | "Date" | "Structure";

/** The result of {@link validate}: valid, or invalid with the first rule broken. */
export type ValidationResult =
    | { readonly valid: true }
    | { readonly valid: false; readonly error: ErrorKind };

/**
 * A short lower-case description of each {@link ErrorKind}, the same text as the Rust crate's
 * `Display`. It never contains any part of the input.
 */
export declare const ERROR_MESSAGES: {
    readonly Characters: "characters that cannot appear in this identifier";
    readonly Length: "the wrong number of characters";
    readonly Checksum: "the check digit or check letter does not match";
    readonly Date: "an embedded date that is not a real calendar date";
    readonly Structure: "a structural rule of the scheme is broken";
};

/**
 * Thrown by {@link IslandKennitala.parse} for a value that {@link validate} rejects. Its `kind` names
 * the rule broken and its `message` is {@link ERROR_MESSAGES}`[kind]`; neither contains any
 * part of the input, so it is safe to log.
 */
export declare class IdentifierError extends Error {
    /** The rule the value broke. */
    readonly kind: ErrorKind;
    /** @param kind - The rule the value broke. */
    constructor(kind: ErrorKind);
}

/**
 * Validates a Personal Identity Code (Kennitala) (Iceland): `{ valid: true }`, or
 * `{ valid: false, error }` naming the first rule broken.
 *
 * @param value - The identifier as typed or stored, with or without separators.
 * @throws TypeError when `value` is not a string.
 *
 * @example
 * ```ts
 * validate("120174-3399"); // { valid: true }
 * validate("§20174-3399"); // { valid: false, error: "Characters" }
 * ```
 */
export declare function validate(value: string): ValidationResult;

/**
 * True when {@link validate} accepts the identifier.
 *
 * @param value - The identifier as typed or stored.
 * @throws TypeError when `value` is not a string.
 */
export declare function isValid(value: string): boolean;

/**
 * The identifier with its separators (space, dot, dash, slash) removed; nothing else is touched.
 *
 * @param value - The identifier as typed or stored.
 * @throws TypeError when `value` is not a string.
 *
 * @example
 * ```ts
 * compact("120174-3399"); // "1201743399"
 * ```
 */
export declare function compact(value: string): string;

/**
 * A Personal Identity Code (Kennitala) (Iceland) that has passed {@link validate}, held in its
 * {@link compact} form. Make one with {@link IslandKennitala.parse} or {@link IslandKennitala.tryParse}.
 */
export declare class IslandKennitala {
    #private;
    private constructor();
    /**
     * Validates the identifier and keeps its {@link compact} form.
     *
     * @throws {@link IdentifierError} naming the first rule broken.
     * @throws TypeError when `value` is not a string.
     */
    static parse(value: string): IslandKennitala;
    /**
     * Like {@link IslandKennitala.parse}, but returns `undefined` instead of throwing for an
     * invalid value.
     *
     * @throws TypeError when `value` is not a string.
     */
    static tryParse(value: string): IslandKennitala | undefined;
    /** The identifier in its {@link compact} form. */
    get value(): string;
    /** True when both hold the same identifier (compared in {@link compact} form). */
    equals(other: unknown): boolean;
    /** The {@link compact} form, without separators. */
    toString(): string;
    /** The {@link compact} form, so `JSON.stringify` writes the identifier as a string. */
    toJSON(): string;
}
