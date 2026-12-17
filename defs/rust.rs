// ==== island-kennitala
// EXAMPLE: "120174-3399"
/// Ten digits: DDMMYY (a company's day has 40 added), two random digits, a check digit, and a
/// century digit (8 for the 1800s, 9 for the 1900s, 0 for the 2000s). The check is 11 minus the
/// first eight digits times 3 2 7 6 5 4 3 2 modulo 11 (11 gives 0; 10 is never issued).
fn validate_compact(s: &str) -> Result<(), E> {
    // Only digits (else Characters), exactly ten (else Length).
    check_digits(s, &[10])?;
    // Digit values: d[0..6] DDMMYY, d[6..8] random, d[8] check digit, d[9] century.
    let d = digits_of(s);
    // The last digit gives the century: 8 the 1800s, 9 the 1900s, 0 the 2000s. Any other
    // value is not used (Structure).
    let century = match d[9] {
        8 => 1800,
        9 => 1900,
        0 => 2000,
        _ => return Err(E::Structure),
    };
    // Positions 1-2 are the day of birth, or for an organisation the day of founding plus 40.
    let mut day = field(&s[0..2]);
    // Remove the organisation offset to get the real day.
    if day > 40 {
        day -= 40;
    }
    // Positions 5-6 year and 3-4 month; the full date must exist (else Date).
    if !is_calendar_date(century + field(&s[4..6]), field(&s[2..4]), day) {
        return Err(E::Date);
    }
    // Weights 3 2 7 6 5 4 3 2 over the first eight digits; the check is 11 minus the
    // remainder modulo 11, with 11 written as 0.
    let check = match 11 - weighted_sum(&d, &[3, 2, 7, 6, 5, 4, 3, 2]) % 11 {
        11 => 0,
        n => n,
    };
    // A check of 10 is never issued; otherwise the ninth digit must match (else Checksum).
    if check != 10 && check == d[8] { Ok(()) } else { Err(E::Checksum) }
}
// TESTS
#[test]
fn checks_organisation_day_century_and_ten() {
    assert_eq!(validate("5201740019"), Ok(()));
    assert_eq!(validate("2902000080"), Ok(()));
    assert_eq!(validate("1201740709"), Err(E::Checksum));
    assert_eq!(validate("1201743391"), Err(E::Structure));
    assert_eq!(validate("2902000088"), Err(E::Date));
}
