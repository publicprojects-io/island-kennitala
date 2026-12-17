// ==== island-kennitala
inline std::optional<error_kind> validate_compact(std::string_view s) {
    // Only digits (else Characters), exactly ten (else Length).
    if (auto e = check_digits(s, {10})) {
        return e;
    }
    // Digit values: d[0..6] DDMMYY, d[6..8] random, d[8] check digit, d[9] century.
    const auto d = digits_of(s);
    // The last digit gives the century: 8 the 1800s, 9 the 1900s, 0 the 2000s. Any other
    // value is not used (Structure).
    long long century = 0;
    switch (d[9]) {
    case 8: century = 1800; break;
    case 9: century = 1900; break;
    case 0: century = 2000; break;
    default: return error_kind::structure;
    }
    // Positions 1-2 are the day of birth, or for an organisation the day of founding plus 40.
    long long day = field(s.substr(0, 2));
    // Remove the organisation offset to get the real day.
    if (day > 40) {
        day -= 40;
    }
    // Positions 5-6 year and 3-4 month; the full date must exist (else Date).
    if (!is_calendar_date(century + field(s.substr(4, 2)), field(s.substr(2, 2)), day)) {
        return error_kind::date;
    }
    // Weights 3 2 7 6 5 4 3 2 over the first eight digits; the check is 11 minus the
    // remainder modulo 11, with 11 written as 0.
    long long check = 11 - weighted_sum(d, {3, 2, 7, 6, 5, 4, 3, 2}) % 11;
    if (check == 11) {
        check = 0;
    }
    // A check of 10 is never issued; otherwise the ninth digit must match (else Checksum).
    if (check != 10 && check == d[8]) {
        return std::nullopt;
    }
    return error_kind::checksum;
}
// TESTS
void test_checks_organisation_day_century_and_ten() {
    expect("5201740019", std::nullopt);
    expect("2902000080", std::nullopt);
    expect("1201740709", error_kind::checksum);
    expect("1201743391", error_kind::structure);
    expect("2902000088", error_kind::date);
}
