<?php

declare(strict_types=1);

namespace PublicProjects\IslandKennitala\Tests;

use PHPUnit\Framework\Attributes\DataProvider;
use PHPUnit\Framework\TestCase;
use PublicProjects\IslandKennitala\ErrorKind;
use PublicProjects\IslandKennitala\IdentifierException;
use PublicProjects\IslandKennitala\IslandKennitala;

final class IslandKennitalaTest extends TestCase
{
    /**
     * Every worked example in spec/index.md, with its documented result (null when valid).
     *
     * @return list<array{string, ?ErrorKind}>
     */
    public static function worked(): array
    {
        return [
            ['120174-3399', null],
            ['010130-2989', null],
            ['010130-2999', ErrorKind::Checksum],
            ['010130-2985', ErrorKind::Structure],
            ['320130-2989', ErrorKind::Date],
            ['010130-298', ErrorKind::Length],
            ['010130-298x', ErrorKind::Characters],
            ['5201740019', null],
            ['2902000080', null],
            ['1201740709', ErrorKind::Checksum],
            ['1201743391', ErrorKind::Structure],
            ['2902000088', ErrorKind::Date],
            ['§20174-3399', ErrorKind::Characters],
        ];
    }

    /**
     * Asserts the result of validate for one value; a null expected kind means valid.
     */
    private function expect(string $value, ?ErrorKind $expected): void
    {
        self::assertSame($expected, IslandKennitala::validate($value), $value);
    }

    public function testExampleIsValidAndEveryConstructorAgrees(): void
    {
        $this->expect('120174-3399', null);
        self::assertTrue(IslandKennitala::isValid('120174-3399'));
        $id = IslandKennitala::parse('120174-3399');
        self::assertSame(IslandKennitala::compact('120174-3399'), $id->value());
        self::assertSame('1201743399', $id->value());
        self::assertSame($id->value(), (string) $id);
        $again = IslandKennitala::tryParse('120174-3399');
        self::assertNotNull($again);
        self::assertTrue($id->equals($again));
        self::assertTrue($id->equals(IslandKennitala::parse(IslandKennitala::compact('120174-3399'))));
        self::assertFalse($id->equals($id->value()));
        self::assertSame('"1201743399"', json_encode($id, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES));
    }

    #[DataProvider('worked')]
    public function testWorkedExamples(string $value, ?ErrorKind $expected): void
    {
        $this->expect($value, $expected);
        self::assertSame($expected === null, IslandKennitala::isValid($value));
        if ($expected === null) {
            self::assertSame(IslandKennitala::compact($value), IslandKennitala::parse($value)->value());
        } else {
            try {
                IslandKennitala::parse($value);
                self::fail('parse accepted an invalid value');
            } catch (IdentifierException $e) {
                self::assertSame($expected, $e->kind());
            }
            self::assertNull(IslandKennitala::tryParse($value));
        }
    }

    #[DataProvider('worked')]
    public function testCompactIsIdempotent(string $value, ?ErrorKind $expected): void
    {
        $once = IslandKennitala::compact($value);
        self::assertSame($once, IslandKennitala::compact($once));
        $this->expect($once, $expected);
    }

    public function testValidationIsTotal(): void
    {
        $chars = preg_split('//u', '120174-3399', -1, PREG_SPLIT_NO_EMPTY);
        self::assertIsArray($chars);
        $n = count($chars);
        $values = [];
        for ($i = 0; $i < $n; $i++) {
            foreach (['é', '€', '𝟘', "\0", 'a', 'Z', '-', ' '] as $replacement) {
                $copy = $chars;
                $copy[$i] = $replacement;
                $values[] = implode('', $copy);
            }
        }
        for ($i = 0; $i + 1 < $n; $i++) {
            foreach (['é', 'ß', 'Ñ', '𝟘'] as $replacement) {
                $values[] = implode('', array_slice($chars, 0, $i)) . $replacement . implode('', array_slice($chars, $i + 2));
            }
        }
        for ($k = 0; $k < 40; $k++) {
            foreach (['0', '9', 'A', 'é', '€', '§'] as $c) {
                $values[] = str_repeat($c, $k);
            }
        }
        // Invalid UTF-8 is a PHP string too.
        $values[] = "\xff\xfe";
        foreach ($values as $value) {
            $result = IslandKennitala::validate($value);
            self::assertSame($result === null, IslandKennitala::isValid($value));
            $once = IslandKennitala::compact($value);
            self::assertSame($once, IslandKennitala::compact($once));
            self::assertSame($result, IslandKennitala::validate($once));
        }
    }

    public function testErrorsNameTheRuleAndNeverEchoTheInput(): void
    {
        $this->expect('§20174-3399', ErrorKind::Characters);
        try {
            IslandKennitala::parse('§20174-3399');
            self::fail('parse accepted an invalid value');
        } catch (IdentifierException $e) {
            self::assertSame(ErrorKind::Characters, $e->kind());
            self::assertSame(ErrorKind::Characters->description(), $e->getMessage());
            self::assertStringNotContainsString('§', $e->getMessage());
        }
        self::assertSame('the check digit or check letter does not match', ErrorKind::Checksum->description());
        self::assertSame(
            [ErrorKind::Characters, ErrorKind::Length, ErrorKind::Checksum, ErrorKind::Date, ErrorKind::Structure],
            ErrorKind::cases(),
        );
        foreach (ErrorKind::cases() as $kind) {
            self::assertSame($kind->name, $kind->value);
        }
    }

    // Scheme-specific cases, ported from the Rust crate's tests.

    public function testChecksOrganisationDayCenturyAndTen(): void
    {
        $this->expect('5201740019', null);
        $this->expect('2902000080', null);
        $this->expect('1201740709', ErrorKind::Checksum);
        $this->expect('1201743391', ErrorKind::Structure);
        $this->expect('2902000088', ErrorKind::Date);
    }
}
