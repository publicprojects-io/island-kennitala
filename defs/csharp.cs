// ==== island-kennitala
private static E? ValidateCompact(string s)
{
    // Only digits (else Characters), exactly ten (else Length).
    if (CheckDigits(s, 10) is { } shape)
    {
        return shape;
    }
    // Digit values: d[0..6] DDMMYY, d[6..8] random, d[8] check digit, d[9] century.
    var d = DigitsOf(s);
    // The last digit gives the century: 8 the 1800s, 9 the 1900s, 0 the 2000s. Any other
    // value is not used (Structure).
    int century;
    switch (d[9])
    {
        case 8:
            century = 1800;
            break;
        case 9:
            century = 1900;
            break;
        case 0:
            century = 2000;
            break;
        default:
            return E.Structure;
    }
    // Positions 1-2 are the day of birth, or for an organisation the day of founding plus 40.
    var day = Field(s[0..2]);
    // Remove the organisation offset to get the real day.
    if (day > 40)
    {
        day -= 40;
    }
    // Positions 5-6 year and 3-4 month; the full date must exist (else Date).
    if (!IsCalendarDate(century + Field(s[4..6]), Field(s[2..4]), day))
    {
        return E.Date;
    }
    // Weights 3 2 7 6 5 4 3 2 over the first eight digits; the check is 11 minus the
    // remainder modulo 11, with 11 written as 0.
    var check = 11 - WeightedSum(d, [3, 2, 7, 6, 5, 4, 3, 2]) % 11;
    if (check == 11)
    {
        check = 0;
    }
    // A check of 10 is never issued; otherwise the ninth digit must match (else Checksum).
    return check != 10 && check == d[8] ? null : E.Checksum;
}
// TESTS
/// <summary>Checks organisation day century and ten.</summary>
[Fact]
public void ChecksOrganisationDayCenturyAndTen()
{
    Assert.Null(Id.Validate("5201740019"));
    Assert.Null(Id.Validate("2902000080"));
    Assert.Equal(E.Checksum, Id.Validate("1201740709"));
    Assert.Equal(E.Structure, Id.Validate("1201743391"));
    Assert.Equal(E.Date, Id.Validate("2902000088"));
}
