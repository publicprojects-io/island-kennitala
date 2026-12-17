import { describe, expect, test } from "vitest";

import { compact, ERROR_MESSAGES, IdentifierError, isValid, validate, IslandKennitala, type ValidationResult } from "../src/index.js";

/** Every worked example in spec/index.md, with its documented result. */
const WORKED: ReadonlyArray<readonly [string, ValidationResult]> = [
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

describe("@publicprojects/island-kennitala-with-typescript", () => {
    test("the documented example is valid, and every constructor agrees with validate", () => {
        expect(validate("120174-3399")).toEqual({ valid: true });
        expect(isValid("120174-3399")).toBe(true);
        const id = IslandKennitala.parse("120174-3399");
        expect(id.value).toBe(compact("120174-3399"));
        expect(id.value).toBe("1201743399");
        expect(String(id)).toBe(id.value);
        expect(JSON.parse(JSON.stringify(id))).toBe(id.value);
        expect(IslandKennitala.tryParse("120174-3399")?.equals(id)).toBe(true);
        expect(id.equals(id)).toBe(true);
        expect(id.equals(IslandKennitala.parse(compact("120174-3399")))).toBe(true);
        expect(id.equals(null)).toBe(false);
        expect(id.equals(undefined)).toBe(false);
        expect(id.equals(id.value)).toBe(false);
        expect(id.equals({})).toBe(false);
    });

    test.each(WORKED)("worked example %j", (value, expected) => {
        expect(validate(value)).toEqual(expected);
        expect(isValid(value)).toBe(expected.valid);
        if (expected.valid) {
            expect(IslandKennitala.parse(value).value).toBe(compact(value));
        } else {
            expect(() => IslandKennitala.parse(value)).toThrow(IdentifierError);
            try {
                IslandKennitala.parse(value);
            } catch (error) {
                expect((error as IdentifierError).kind).toBe(expected.error);
            }
            expect(IslandKennitala.tryParse(value)).toBeUndefined();
        }
    });

    test("compact is idempotent, and validating a value or its compact form agrees", () => {
        for (const [value] of WORKED) {
            const once = compact(value);
            expect(compact(once)).toBe(once);
            expect(validate(once)).toEqual(validate(value));
        }
    });

    test("validation is total: no string throws", () => {
        const example = [..."120174-3399"];
        for (let i = 0; i < example.length; i++) {
            for (const replacement of ["é", "€", "𝟘", "\u0000", "a", "Z", "-", " "]) {
                const chars = [...example];
                chars[i] = replacement;
                expect(() => validate(chars.join(""))).not.toThrow();
                expect(() => compact(chars.join(""))).not.toThrow();
            }
        }
        for (let i = 0; i + 1 < example.length; i++) {
            for (const replacement of ["é", "ß", "Ñ"]) {
                const chars = [...example];
                chars.splice(i, 2, replacement);
                expect(() => validate(chars.join(""))).not.toThrow();
            }
        }
        for (let n = 0; n < 40; n++) {
            for (const c of ["0", "9", "A", "é", "€", "§"]) {
                expect(() => validate(c.repeat(n))).not.toThrow();
            }
        }
        expect(() => validate("\ud800" + "120174-3399")).not.toThrow();
    });

    test("errors name the rule and never echo the input", () => {
        const result = validate("§20174-3399");
        expect(result).toEqual({ valid: false, error: "Characters" });
        expect(() => IslandKennitala.parse("§20174-3399")).toThrow(IdentifierError);
        try {
            IslandKennitala.parse("§20174-3399");
        } catch (error) {
            expect(error).toBeInstanceOf(IdentifierError);
            expect((error as IdentifierError).kind).toBe("Characters");
            expect((error as IdentifierError).message).toBe(ERROR_MESSAGES.Characters);
            expect((error as IdentifierError).message).not.toContain("§");
        }
        expect(IslandKennitala.tryParse("§20174-3399")).toBeUndefined();
        expect(ERROR_MESSAGES.Checksum).toBe("the check digit or check letter does not match");
        expect(Object.isFrozen(ERROR_MESSAGES)).toBe(true);
    });

    test("a value that is not a string is a programming error", () => {
        expect(() => validate(42 as unknown as string)).toThrow(/^validate:/);
        expect(() => isValid(42 as unknown as string)).toThrow(/^isValid:/);
        expect(() => compact(null as unknown as string)).toThrow(/^compact:/);
        expect(() => IslandKennitala.parse(undefined as unknown as string)).toThrow(/^IslandKennitala\.parse:/);
        expect(() => IslandKennitala.tryParse(undefined as unknown as string)).toThrow(/^IslandKennitala\.tryParse:/);
    });
});

describe("@publicprojects/island-kennitala-with-typescript: scheme-specific cases", () => {
    test("checks organisation day century and ten", () => {
        expect(validate("5201740019")).toEqual({ valid: true });
        expect(validate("2902000080")).toEqual({ valid: true });
        expect(validate("1201740709")).toEqual({ valid: false, error: "Checksum" });
        expect(validate("1201743391")).toEqual({ valid: false, error: "Structure" });
        expect(validate("2902000088")).toEqual({ valid: false, error: "Date" });
    });
});
