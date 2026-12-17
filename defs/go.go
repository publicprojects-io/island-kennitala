// ==== island-kennitala
func validateCompact(s string) ErrorKind {
	// Only digits (else Characters), exactly ten (else Length).
	if e := checkDigits(s, 10); e != none {
		return e
	}
	// Digit values: d[0..6] DDMMYY, d[6..8] random, d[8] check digit, d[9] century.
	d := digitsOf(s)
	// The last digit gives the century: 8 the 1800s, 9 the 1900s, 0 the 2000s. Any other
	// value is not used (Structure).
	var century int
	switch d[9] {
	case 8:
		century = 1800
	case 9:
		century = 1900
	case 0:
		century = 2000
	default:
		return Structure
	}
	// Positions 1-2 are the day of birth, or for an organisation the day of founding plus 40.
	day := field(s[0:2])
	// Remove the organisation offset to get the real day.
	if day > 40 {
		day -= 40
	}
	// Positions 5-6 year and 3-4 month; the full date must exist (else Date).
	if !isCalendarDate(century+field(s[4:6]), field(s[2:4]), day) {
		return Date
	}
	// Weights 3 2 7 6 5 4 3 2 over the first eight digits; the check is 11 minus the
	// remainder modulo 11, with 11 written as 0.
	check := 11 - weightedSum(d, []int{3, 2, 7, 6, 5, 4, 3, 2})%11
	if check == 11 {
		check = 0
	}
	// A check of 10 is never issued; otherwise the ninth digit must match (else Checksum).
	if check != 10 && check == d[8] {
		return none
	}
	return Checksum
}
// TESTS
func TestChecksOrganisationDayCenturyAndTen(t *testing.T) {
	expect(t, "5201740019", none)
	expect(t, "2902000080", none)
	expect(t, "1201740709", Checksum)
	expect(t, "1201743391", Structure)
	expect(t, "2902000088", Date)
}
