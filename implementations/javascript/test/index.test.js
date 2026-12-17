import assert from "node:assert/strict";
import { describe, test } from "node:test";

import { compact, ERROR_MESSAGES, IdentifierError, IslandKennitala, isValid, validate } from "../src/index.js";

/** @typedef {import("../src/index.js").ValidationResult} ValidationResult */

/**
 * Every worked example in spec/index.md, with its documented result.
 *
 * @type {ReadonlyArray<readonly [string, ValidationResult]>}
 */
const WORKED = [
    ["120174-3399", { valid: true }],
    ["010130-2989", { valid: true }],
    ["010130-2999", { valid: false, error: "Checksum" }],
    ["010130-2985", { valid: false, error: "Structure" }],
    ["320130-2989", { valid: false, error: "Date" }],
    ["010130-298", { valid: false, error: "Length" }],
    ["010130-298x", { valid: false, error: "Characters" }],
    ["5201740019", { valid: true }],
    ["2902000080", { valid: true }],
    ["1201740709", { valid: false, error: "Checksum" }],
    ["1201743391", { valid: false, error: "Structure" }],
    ["2902000088", { valid: false, error: "Date" }],
    ["§20174-3399", { valid: false, error: "Characters" }],
];

describe("@publicprojects/island-kennitala-with-javascript", () => {
    test("the documented example is valid, and every constructor agrees with validate", () => {
        assert.deepEqual(validate("120174-3399"), { valid: true });
        assert.equal(isValid("120174-3399"), true);
        const id = IslandKennitala.parse("120174-3399");
        assert.equal(id.value, compact("120174-3399"));
        assert.equal(id.value, "1201743399");
        assert.equal(String(id), id.value);
        assert.equal(JSON.parse(JSON.stringify(id)), id.value);
        assert.equal(IslandKennitala.tryParse("120174-3399")?.equals(id), true);
        assert.equal(IslandKennitala.parse(compact("120174-3399")).equals(id), true);
        assert.equal(id.equals(null), false);
        assert.equal(id.equals(undefined), false);
        assert.equal(id.equals(id.value), false);
        assert.equal(id.equals({}), false);
    });

    for (const [value, expected] of WORKED) {
        test(`worked example ${JSON.stringify(value)}`, () => {
            assert.deepEqual(validate(value), expected);
            assert.equal(isValid(value), expected.valid);
            if (expected.valid) {
                assert.equal(IslandKennitala.parse(value).value, compact(value));
            } else {
                assert.throws(() => IslandKennitala.parse(value), { name: "IdentifierError", kind: expected.error });
                assert.equal(IslandKennitala.tryParse(value), undefined);
            }
        });
    }

    test("compact is idempotent, and validating a value or its compact form agrees", () => {
        for (const [value] of WORKED) {
            const once = compact(value);
            assert.equal(compact(once), once);
            assert.deepEqual(validate(once), validate(value));
        }
    });

    test("validation is total: no string throws", () => {
        const example = [..."120174-3399"];
        for (let i = 0; i < example.length; i++) {
            for (const replacement of ["é", "€", "𝟘", "\u0000", "a", "Z", "-", " "]) {
                const chars = [...example];
                chars[i] = replacement;
                assert.doesNotThrow(() => validate(chars.join("")));
                assert.doesNotThrow(() => compact(chars.join("")));
            }
        }
        for (let i = 0; i + 1 < example.length; i++) {
            for (const replacement of ["é", "ß", "Ñ", "𝟘"]) {
                const chars = [...example];
                chars.splice(i, 2, replacement);
                assert.doesNotThrow(() => validate(chars.join("")));
            }
        }
        for (let n = 0; n < 40; n++) {
            for (const c of ["0", "9", "A", "é", "€", "§"]) {
                assert.doesNotThrow(() => validate(c.repeat(n)));
            }
        }
        // A lone surrogate is a JavaScript string too.
        assert.doesNotThrow(() => validate("\ud800" + "120174-3399"));
    });

    test("errors name the rule and never echo the input", () => {
        assert.deepEqual(validate("§20174-3399"), { valid: false, error: "Characters" });
        assert.throws(() => IslandKennitala.parse("§20174-3399"), IdentifierError);
        try {
            IslandKennitala.parse("§20174-3399");
            assert.fail("expected an IdentifierError");
        } catch (error) {
            assert.ok(error instanceof IdentifierError);
            assert.equal(error.kind, "Characters");
            assert.equal(error.message, ERROR_MESSAGES.Characters);
            assert.equal(error.message.includes("§"), false);
        }
        assert.equal(IslandKennitala.tryParse("§20174-3399"), undefined);
        assert.equal(ERROR_MESSAGES.Checksum, "the check digit or check letter does not match");
        assert.equal(Object.isFrozen(ERROR_MESSAGES), true);
    });

    test("a value that is not a string is a programming error", () => {
        // @ts-expect-error: a number is not a string.
        assert.throws(() => validate(42), { name: "TypeError", message: /^validate:/ });
        // @ts-expect-error: a number is not a string.
        assert.throws(() => isValid(42), { name: "TypeError", message: /^isValid:/ });
        // @ts-expect-error: null is not a string.
        assert.throws(() => compact(null), { name: "TypeError", message: /^compact:/ });
        // @ts-expect-error: undefined is not a string.
        assert.throws(() => IslandKennitala.parse(undefined), { name: "TypeError", message: /^IslandKennitala\.parse:/ });
        // @ts-expect-error: undefined is not a string.
        assert.throws(() => IslandKennitala.tryParse(undefined), { name: "TypeError", message: /^IslandKennitala\.tryParse:/ });
    });

    test("the constructor is private", () => {
        // @ts-expect-error: the constructor is private.
        assert.throws(() => new IslandKennitala(Symbol("IslandKennitala"), "120174-3399"), TypeError);
    });
});

describe("@publicprojects/island-kennitala-with-javascript: scheme-specific cases", () => {
    test("checks organisation day century and ten", () => {
        assert.deepEqual(validate("5201740019"), { valid: true });
        assert.deepEqual(validate("2902000080"), { valid: true });
        assert.deepEqual(validate("1201740709"), { valid: false, error: "Checksum" });
        assert.deepEqual(validate("1201743391"), { valid: false, error: "Structure" });
        assert.deepEqual(validate("2902000088"), { valid: false, error: "Date" });
    });
});
