// ==== island-kennitala
/// The longest compact form a valid value can have.
const max_compact_length: usize = 10;

fn validateCompact(s: []const u8) ?ErrorKind {
    // Only digits (else Characters), exactly ten (else Length).
    if (checkDigits(s, &.{10})) |e| return e;
    // Digit values: d[0..6] DDMMYY, d[6..8] random, d[8] check digit, d[9] century.
    var buf: [10]i64 = undefined;
    const d = digitsOf(s, &buf);
    // The last digit gives the century: 8 the 1800s, 9 the 1900s, 0 the 2000s. Any other
    // value is not used (Structure).
    const century: i64 = switch (d[9]) {
        8 => 1800,
        9 => 1900,
        0 => 2000,
        else => return .structure,
    };
    // Positions 1-2 are the day of birth, or for an organisation the day of founding plus 40.
    var day = field(s[0..2]);
    // Remove the organisation offset to get the real day.
    if (day > 40) day -= 40;
    // Positions 5-6 year and 3-4 month; the full date must exist (else Date).
    if (!isCalendarDate(century + field(s[4..6]), field(s[2..4]), day)) return .date;
    // Weights 3 2 7 6 5 4 3 2 over the first eight digits; the check is 11 minus the
    // remainder modulo 11, with 11 written as 0.
    const n = 11 - @mod(weightedSum(d, &.{ 3, 2, 7, 6, 5, 4, 3, 2 }), 11);
    const check = if (n == 11) 0 else n;
    // A check of 10 is never issued; otherwise the ninth digit must match (else Checksum).
    if (check != 10 and check == d[8]) return null;
    return .checksum;
}
// TESTS
test "checks_organisation_day_century_and_ten" {
    try expect("5201740019", null);
    try expect("2902000080", null);
    try expect("1201740709", .checksum);
    try expect("1201743391", .structure);
    try expect("2902000088", .date);
}
