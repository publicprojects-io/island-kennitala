<?php

declare(strict_types=1);

namespace PublicProjects\IslandKennitala;

use JsonSerializable;
use Stringable;

/**
 * A Personal Identity Code (Kennitala) (Iceland) that has passed validate(), held in its compact
 * form, together with the static methods that validate one.
 *
 * Kennitala (Ísland). Ten digits: DDMMYY (a company's day has 40 added), two random digits, a check
 * digit, and a century digit (8 for the 1800s, 9 for the 1900s, 0 for the 2000s). The check is 11
 * minus the first eight digits times 3 2 7 6 5 4 3 2 modulo 11 (11 gives 0; 10 is never issued).
 *
 * The constructor is private: the only ways to make a value are parse() and tryParse(), and both
 * validate first, so holding one proves the value is well formed. Equality uses the compact
 * form, so two spellings of the same identifier are equal.
 *
 * Nothing is repaired: a value is never trimmed to length, padded, re-cased or guessed. A value
 * that passes is well formed; it does not prove that the identifier was issued.
 *
 * This package is the PHP twin of the Rust crate island-kennitala: same rules, same error kinds,
 * same worked examples. The contract is in spec/index.md.
 *
 * ```php
 * IslandKennitala::validate('120174-3399'); // null
 * IslandKennitala::parse('120174-3399')->value(); // '1201743399'
 * ```
 */
final class IslandKennitala implements JsonSerializable, Stringable
{
    private function __construct(private readonly string $value)
    {
    }

    /**
     * Validates a Personal Identity Code (Kennitala) (Iceland). The value is first reduced to its
     * compact() form; the rules then run in order and the first one broken is returned. The errors
     * this identifier can report, in that order:
     *
     * - ErrorKind::Characters: a character outside the identifier's alphabet, such as a letter where only digits belong, a lower-case letter, or a symbol.
     * - ErrorKind::Length: too few or too many characters once separators are removed.
     * - ErrorKind::Structure: a rule of the scheme is broken, such as an unassigned prefix, a reserved block, a region code that does not exist, or a serial that is never issued.
     * - ErrorKind::Date: the embedded date of birth is not a real calendar date.
     * - ErrorKind::Checksum: the check digit or check letter does not match the rest of the number, which usually means a typing mistake.
     *
     * @param string $value the identifier as typed or stored, with or without separators
     * @return ErrorKind|null null when every rule passes, otherwise the first rule broken. A
     *     passing value is well formed; it is not proof that the identifier was issued.
     */
    public static function validate(string $value): ?ErrorKind
    {
        // Separators are removed first, then the identifier's own rules run on what remains.
        return self::validateCompact(self::compactUnchecked($value));
    }

    /**
     * True when validate() accepts the identifier.
     *
     * @param string $value the identifier as typed or stored
     */
    public static function isValid(string $value): bool
    {
        return self::validate($value) === null;
    }

    /**
     * The identifier with its separators (space, dot, dash, slash) removed; nothing else is
     * touched.
     *
     * validate() calls this first, and IslandKennitala stores its result. It never fails on a string:
     * validation, not normalization, decides whether a value is acceptable. Applying it twice
     * gives the same result as applying it once.
     *
     * @param string $value the identifier as typed or stored
     */
    public static function compact(string $value): string
    {
        return self::compactUnchecked($value);
    }

    /**
     * Validates the identifier and keeps its compact() form.
     *
     * @param string $value the identifier as typed or stored
     * @throws IdentifierException naming the first rule broken
     */
    public static function parse(string $value): self
    {
        $error = self::validate($value);
        if ($error !== null) {
            throw new IdentifierException($error);
        }
        return new self(self::compactUnchecked($value));
    }

    /**
     * Like parse(), but returns null instead of throwing for an invalid value.
     *
     * @param string $value the identifier as typed or stored
     */
    public static function tryParse(string $value): ?self
    {
        return self::isValid($value) ? new self(self::compactUnchecked($value)) : null;
    }

    /**
     * The identifier in its compact() form.
     */
    public function value(): string
    {
        return $this->value;
    }

    /**
     * True when $other is a IslandKennitala holding the same compact form.
     */
    public function equals(mixed $other): bool
    {
        return $other instanceof self && $other->value === $this->value;
    }

    /**
     * The compact() form, without separators.
     */
    public function __toString(): string
    {
        return $this->value;
    }

    /**
     * The compact() form, so json_encode() writes the identifier as a string.
     */
    public function jsonSerialize(): string
    {
        return $this->value;
    }

    // -----------------------------------------------------------------------------------------
    // The validator. It receives the compact form and applies the scheme's rules in order,
    // returning the first rule broken, or null when every rule passes. It returns exactly what
    // the Rust crate's validator returns for the same input.

    private static function validateCompact(string $s): ?ErrorKind
    {
        // Only digits (else Characters), exactly ten (else Length).
        $e = self::checkDigits($s, [10]);
        if ($e !== null) {
            return $e;
        }
        // Digit values: d[0..6] DDMMYY, d[6..8] random, d[8] check digit, d[9] century.
        $d = self::digitsOf($s);
        // The last digit gives the century: 8 the 1800s, 9 the 1900s, 0 the 2000s. Any other
        // value is not used (Structure).
        $century = match ($d[9]) {
            8 => 1800,
            9 => 1900,
            0 => 2000,
            default => null,
        };
        if ($century === null) {
            return ErrorKind::Structure;
        }
        // Positions 1-2 are the day of birth, or for an organisation the day of founding plus 40.
        $day = self::field(substr($s, 0, 2));
        // Remove the organisation offset to get the real day.
        if ($day > 40) {
            $day -= 40;
        }
        // Positions 5-6 year and 3-4 month; the full date must exist (else Date).
        if (!self::isCalendarDate($century + self::field(substr($s, 4, 2)), self::field(substr($s, 2, 2)), $day)) {
            return ErrorKind::Date;
        }
        // Weights 3 2 7 6 5 4 3 2 over the first eight digits; the check is 11 minus the
        // remainder modulo 11, with 11 written as 0.
        $check = 11 - self::weightedSum($d, [3, 2, 7, 6, 5, 4, 3, 2]) % 11;
        if ($check === 11) {
            $check = 0;
        }
        // A check of 10 is never issued; otherwise the ninth digit must match (else Checksum).
        return $check !== 10 && $check === $d[8] ? null : ErrorKind::Checksum;
    }

    /**
     * Separators removed; see compact().
     */
    private static function compactUnchecked(string $value): string
    {
        return self::stripSeparators($value);
    }

    // -----------------------------------------------------------------------------------------
    // Private helpers. Each identifier package carries its own copy of the helpers it uses, so
    // the packages share no code and have no dependencies.

    /**
     * The identifier with its separators (space, dot, dash, slash) removed; nothing else is touched.
     */
    private static function stripSeparators(string $value): string
    {
        return str_replace([' ', '.', '-', '/'], '', $value);
    }

    /**
     * True when $s is non-empty and every byte is an ASCII digit.
     */
    private static function isDigits(string $s): bool
    {
        $n = strlen($s);
        if ($n === 0) {
            return false;
        }
        for ($i = 0; $i < $n; $i++) {
            $b = ord($s[$i]);
            if ($b < 0x30 || $b > 0x39) {
                return false;
            }
        }
        return true;
    }

    /**
     * Every byte a digit (else Characters), and one of the allowed lengths (else Length).
     *
     * @param list<int> $lengths
     */
    private static function checkDigits(string $s, array $lengths): ?ErrorKind
    {
        if (!self::isDigits($s)) {
            return ErrorKind::Characters;
        }
        if (!in_array(strlen($s), $lengths, true)) {
            return ErrorKind::Length;
        }
        return null;
    }

    /**
     * The value of each byte of an all-digit string (any other byte wraps as Rust's u8 does).
     *
     * @return list<int>
     */
    private static function digitsOf(string $s): array
    {
        $digits = [];
        $n = strlen($s);
        for ($i = 0; $i < $n; $i++) {
            $digits[] = (ord($s[$i]) - 0x30) & 0xFF;
        }
        return $digits;
    }

    /**
     * The decimal value of an all-digit string; a value too large saturates.
     */
    private static function number(string $s): int
    {
        $n = 0;
        $len = strlen($s);
        for ($i = 0; $i < $len; $i++) {
            $d = (ord($s[$i]) - 0x30) & 0xFF;
            $n = $n > intdiv(PHP_INT_MAX - $d, 10) ? PHP_INT_MAX : $n * 10 + $d;
        }
        return $n;
    }

    /**
     * The decimal value of a short all-digit field (a day, a month, a year); saturates at the
     * largest 32-bit unsigned value, as Rust's u32 does.
     */
    private static function field(string $s): int
    {
        return min(self::number($s), 0xFFFFFFFF);
    }

    /**
     * The sum of each digit times its weight, over as many digits as there are weights.
     *
     * @param list<int> $digits
     * @param list<int> $weights
     */
    private static function weightedSum(array $digits, array $weights): int
    {
        $sum = 0;
        $n = min(count($digits), count($weights));
        for ($i = 0; $i < $n; $i++) {
            $sum += $digits[$i] * $weights[$i];
        }
        return $sum;
    }

    /**
     * True when year, month (1 to 12) and day name a real calendar day; the year is a full year.
     */
    private static function isCalendarDate(int $year, int $month, int $day): bool
    {
        $leap = ($year % 4 === 0 && $year % 100 !== 0) || $year % 400 === 0;
        $last = match ($month) {
            1, 3, 5, 7, 8, 10, 12 => 31,
            4, 6, 9, 11 => 30,
            2 => $leap ? 29 : 28,
            default => 0,
        };
        return $day >= 1 && $day <= $last;
    }
}
