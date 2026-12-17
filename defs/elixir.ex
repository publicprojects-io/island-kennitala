# ==== island-kennitala
defp validate_compact(s) do
  # Only digits (else Characters), exactly ten (else Length).
  with :ok <- check_digits(s, [10]) do
    # Digit values: d[0..6] DDMMYY, d[6..8] random, d[8] check digit, d[9] century.
    d = digits_of(s)
    # The last digit gives the century: 8 the 1800s, 9 the 1900s, 0 the 2000s. Any other
    # value is not used (Structure).
    century =
      case Enum.at(d, 9) do
        8 -> 1800
        9 -> 1900
        0 -> 2000
        _ -> nil
      end

    # Positions 1-2 are the day of birth, or for an organisation the day of founding plus 40.
    day = field(binary_part(s, 0, 2))
    # Remove the organisation offset to get the real day.
    day = if day > 40, do: day - 40, else: day

    cond do
      century == nil ->
        {:error, :structure}

      # Positions 5-6 year and 3-4 month; the full date must exist (else Date).
      not is_calendar_date(century + field(binary_part(s, 4, 2)), field(binary_part(s, 2, 2)), day) ->
        {:error, :date}

      true ->
        # Weights 3 2 7 6 5 4 3 2 over the first eight digits; the check is 11 minus the
        # remainder modulo 11, with 11 written as 0.
        check =
          case 11 - rem(weighted_sum(d, [3, 2, 7, 6, 5, 4, 3, 2]), 11) do
            11 -> 0
            n -> n
          end

        # A check of 10 is never issued; otherwise the ninth digit must match (else Checksum).
        if check != 10 and check == Enum.at(d, 8), do: :ok, else: {:error, :checksum}
    end
  end
end
# TESTS
test "checks organisation day century and ten" do
  expect("5201740019", :ok)
  expect("2902000080", :ok)
  expect("1201740709", :checksum)
  expect("1201743391", :structure)
  expect("2902000088", :date)
end
