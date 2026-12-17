# ==== island-kennitala
def _validate_compact(s: str) -> ErrorKind | None:
    # Only digits (else Characters), exactly ten (else Length).
    shape = _check_digits(s, 10)
    if shape is not None:
        return shape
    # Digit values: d[0:6] DDMMYY, d[6:8] random, d[8] check digit, d[9] century.
    d = _digits_of(s)
    # The last digit gives the century: 8 the 1800s, 9 the 1900s, 0 the 2000s. Any other
    # value is not used (Structure).
    if d[9] == 8:
        century = 1800
    elif d[9] == 9:
        century = 1900
    elif d[9] == 0:
        century = 2000
    else:
        return ErrorKind.STRUCTURE
    # Positions 1-2 are the day of birth, or for an organisation the day of founding plus 40.
    day = _field(s[0:2])
    # Remove the organisation offset to get the real day.
    if day > 40:
        day -= 40
    # Positions 5-6 year and 3-4 month; the full date must exist (else Date).
    if not _is_calendar_date(century + _field(s[4:6]), _field(s[2:4]), day):
        return ErrorKind.DATE
    # Weights 3 2 7 6 5 4 3 2 over the first eight digits; the check is 11 minus the
    # remainder modulo 11, with 11 written as 0.
    check = 11 - _weighted_sum(d, [3, 2, 7, 6, 5, 4, 3, 2]) % 11
    if check == 11:
        check = 0
    # A check of 10 is never issued; otherwise the ninth digit must match (else Checksum).
    return None if check != 10 and check == d[8] else ErrorKind.CHECKSUM
# TESTS
def test_checks_organisation_day_century_and_ten() -> None:
    expect("5201740019", None)
    expect("2902000080", None)
    expect("1201740709", ErrorKind.CHECKSUM)
    expect("1201743391", ErrorKind.STRUCTURE)
    expect("2902000088", ErrorKind.DATE)
