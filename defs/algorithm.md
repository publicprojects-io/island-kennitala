## Steps

The input `s` is the compact form of the value (see [Normalization](format.md#normalization)).

1. **Characters and length.** Every character of `s` must be an ASCII digit, else report
   `Characters`; `len(s)` must be 10, else report `Length`. This is `check_digits(s, [10])`.
2. **Century digit.** `d = digits_of(s)`. `d[9]` gives the century: 8 the 1800s, 9 the 1900s,
   0 the 2000s; any other digit, report `Structure`.
3. **Date.** `day = field(s[0..2])`; if `day > 40` (an organisation) subtract 40.
   `is_calendar_date(century + field(s[4..6]), field(s[2..4]), day)` must hold, else report
   `Date`.
4. **Check digit.** `check = 11 - weighted_sum(d, [3, 2, 7, 6, 5, 4, 3, 2]) mod 11` over `d[0]`
   to `d[7]`, with 11 written as 0. If the check is 10 (never issued) or differs from `d[8]`,
   report `Checksum`.
5. Accept.

## Pseudocode

```text
function validate_compact(s):
    check_digits(s, [10])                                      # Characters, Length
    d = digits_of(s)
    if d[9] == 8: century = 1800
    else if d[9] == 9: century = 1900
    else if d[9] == 0: century = 2000
    else: report Structure                                     # Structure
    day = field(s[0..2])
    if day > 40: day = day - 40
    if not is_calendar_date(century + field(s[4..6]), field(s[2..4]), day):
        report Date                                            # Date
    check = 11 - weighted_sum(d, [3, 2, 7, 6, 5, 4, 3, 2]) mod 11
    if check == 11: check = 0
    if check == 10 or check != d[8]:
        report Checksum                                        # Checksum
    accept
```

## Notes

- Layout: `s[0..6]` DDMMYY, `s[6..8]` random digits, `s[8]` check digit, `s[9]` century.
- Day 40 stays 40 and is `Date`; 41-71 are organisation days 1-31.
- Non-ASCII input fails step 1, so it is always `Characters`; so is the empty string.
