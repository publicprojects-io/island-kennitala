// ==== island-kennitala
private func validateCompact(_ s: [UInt8]) -> ErrorKind? {
    // Only digits (else Characters), exactly ten (else Length).
    if let e = checkDigits(s, 10) {
        return e
    }
    // Digit values: d[0..6] DDMMYY, d[6..8] random, d[8] check digit, d[9] century.
    let d = digitsOf(s)
    // The last digit gives the century: 8 the 1800s, 9 the 1900s, 0 the 2000s. Any other
    // value is not used (Structure).
    let century: Int
    switch d[9] {
    case 8:
        century = 1800
    case 9:
        century = 1900
    case 0:
        century = 2000
    default:
        return .structure
    }
    // Positions 1-2 are the day of birth, or for an organisation the day of founding plus 40.
    var day = field(s[0..<2])
    // Remove the organisation offset to get the real day.
    if day > 40 {
        day -= 40
    }
    // Positions 5-6 year and 3-4 month; the full date must exist (else Date).
    if !isCalendarDate(century + field(s[4..<6]), field(s[2..<4]), day) {
        return .date
    }
    // Weights 3 2 7 6 5 4 3 2 over the first eight digits; the check is 11 minus the
    // remainder modulo 11, with 11 written as 0.
    let n = 11 - weightedSum(d, [3, 2, 7, 6, 5, 4, 3, 2]) % 11
    let check = n == 11 ? 0 : n
    // A check of 10 is never issued; otherwise the ninth digit must match (else Checksum).
    return check != 10 && check == d[8] ? nil : .checksum
}
// TESTS
func testChecksOrganisationDayCenturyAndTen() {
    expect("5201740019", nil)
    expect("2902000080", nil)
    expect("1201740709", .checksum)
    expect("1201743391", .structure)
    expect("2902000088", .date)
}
