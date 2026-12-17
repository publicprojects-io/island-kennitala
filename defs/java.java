// ==== island-kennitala
private static ErrorKind validateCompact(String s) {
    // Only digits (else CHARACTERS), exactly ten (else LENGTH).
    ErrorKind shape = checkDigits(s, 10);
    if (shape != null) {
        return shape;
    }
    // Digit values: d[0..6] DDMMYY, d[6..8] random, d[8] check digit, d[9] century.
    int[] d = digitsOf(s);
    // The last digit gives the century: 8 the 1800s, 9 the 1900s, 0 the 2000s. Any other
    // value is not used (STRUCTURE).
    int century;
    switch (d[9]) {
        case 8 -> century = 1800;
        case 9 -> century = 1900;
        case 0 -> century = 2000;
        default -> {
            return ErrorKind.STRUCTURE;
        }
    }
    // Positions 1-2 are the day of birth, or for an organisation the day of founding plus 40.
    int day = field(s.substring(0, 2));
    // Remove the organisation offset to get the real day.
    if (day > 40) {
        day -= 40;
    }
    // Positions 5-6 year and 3-4 month; the full date must exist (else DATE).
    if (!isCalendarDate(century + field(s.substring(4, 6)), field(s.substring(2, 4)), day)) {
        return ErrorKind.DATE;
    }
    // Weights 3 2 7 6 5 4 3 2 over the first eight digits; the check is 11 minus the
    // remainder modulo 11, with 11 written as 0.
    int n = 11 - weightedSum(d, new int[] {3, 2, 7, 6, 5, 4, 3, 2}) % 11;
    int check = n == 11 ? 0 : n;
    // A check of 10 is never issued; otherwise the ninth digit must match (else CHECKSUM).
    return check != 10 && check == d[8] ? null : ErrorKind.CHECKSUM;
}
// TESTS
@Test
void checksOrganisationDayCenturyAndTen() {
    expect("5201740019", null);
    expect("2902000080", null);
    expect("1201740709", ErrorKind.CHECKSUM);
    expect("1201743391", ErrorKind.STRUCTURE);
    expect("2902000088", ErrorKind.DATE);
}
