// ==== island-kennitala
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
// TESTS
public function testChecksOrganisationDayCenturyAndTen(): void
{
    $this->expect('5201740019', null);
    $this->expect('2902000080', null);
    $this->expect('1201740709', ErrorKind::Checksum);
    $this->expect('1201743391', ErrorKind::Structure);
    $this->expect('2902000088', ErrorKind::Date);
}
