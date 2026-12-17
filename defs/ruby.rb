# ==== island-kennitala
def validate_compact(s)
  # Only digits (else Characters), exactly ten (else Length).
  shape = check_digits(s, 10)
  return shape if shape

  # Digit values: d[0..6] DDMMYY, d[6..8] random, d[8] check digit, d[9] century.
  d = digits_of(s)
  # The last digit gives the century: 8 the 1800s, 9 the 1900s, 0 the 2000s. Any other
  # value is not used (Structure).
  century =
    case d[9]
    when 8 then 1800
    when 9 then 1900
    when 0 then 2000
    else return :structure
    end
  # Positions 1-2 are the day of birth, or for an organisation the day of founding plus 40.
  day = field(s[0...2])
  # Remove the organisation offset to get the real day.
  day -= 40 if day > 40
  # Positions 5-6 year and 3-4 month; the full date must exist (else Date).
  return :date unless is_calendar_date(century + field(s[4...6]), field(s[2...4]), day)

  # Weights 3 2 7 6 5 4 3 2 over the first eight digits; the check is 11 minus the
  # remainder modulo 11, with 11 written as 0.
  check = 11 - (weighted_sum(d, [3, 2, 7, 6, 5, 4, 3, 2]) % 11)
  check = 0 if check == 11
  # A check of 10 is never issued; otherwise the ninth digit must match (else Checksum).
  check != 10 && check == d[8] ? nil : :checksum
end
# TESTS
def test_checks_organisation_day_century_and_ten
  assert_kind "5201740019", nil
  assert_kind "2902000080", nil
  assert_kind "1201740709", :checksum
  assert_kind "1201743391", :structure
  assert_kind "2902000088", :date
end
