// ==== island-kennitala
static E validate_compact(const char *s, size_t n) {
    // Only digits (else Characters), exactly ten (else Length).
    E r = check_digits(s, n, (const size_t[]){10}, 1);
    if (r != E_OK) {
        return r;
    }
    // Digit values: d[0..6] DDMMYY, d[6..8] random, d[8] check digit, d[9] century.
    uint32_t d[10];
    digits_of(s, n, d);
    // The last digit gives the century: 8 the 1800s, 9 the 1900s, 0 the 2000s. Any other
    // value is not used (Structure).
    uint32_t century;
    switch (d[9]) {
    case 8: century = 1800; break;
    case 9: century = 1900; break;
    case 0: century = 2000; break;
    default: return E_STRUCTURE;
    }
    // Positions 1-2 are the day of birth, or for an organisation the day of founding plus 40.
    uint32_t day = field(s, 2);
    // Remove the organisation offset to get the real day.
    if (day > 40) {
        day -= 40;
    }
    // Positions 5-6 year and 3-4 month; the full date must exist (else Date).
    if (!is_calendar_date(century + field(s + 4, 2), field(s + 2, 2), day)) {
        return E_DATE;
    }
    // Weights 3 2 7 6 5 4 3 2 over the first eight digits; the check is 11 minus the
    // remainder modulo 11, with 11 written as 0.
    uint32_t check = 11 - weighted_sum(d, 10, (const uint32_t[]){3, 2, 7, 6, 5, 4, 3, 2}, 8) % 11;
    if (check == 11) {
        check = 0;
    }
    // A check of 10 is never issued; otherwise the ninth digit must match (else Checksum).
    return check != 10 && check == d[8] ? E_OK : E_CHECKSUM;
}
// TESTS
static void test_checks_organisation_day_century_and_ten(void) {
    expect("5201740019", E_OK);
    expect("2902000080", E_OK);
    expect("1201740709", E_CHECKSUM);
    expect("1201743391", E_STRUCTURE);
    expect("2902000088", E_DATE);
}
