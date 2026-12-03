defmodule PublicProjects.IslandKennitalaTest do
  use ExUnit.Case, async: true

  import PublicProjects.IslandKennitala
  alias PublicProjects.IslandKennitala

  doctest IslandKennitala

  # The README's examples, run as doctests so that the README cannot drift from the code.
  doctest_file(Path.expand("../README.md", __DIR__))

  # Every worked example in spec/index.md, with its documented result.
  @worked [
    {"120174-3399", :ok},
    {"010130-2989", :ok},
    {"010130-2999", :checksum},
    {"010130-2985", :structure},
    {"320130-2989", :date},
    {"010130-298", :length},
    {"010130-298x", :characters},
    {"5201740019", :ok},
    {"2902000080", :ok},
    {"1201740709", :checksum},
    {"1201743391", :structure},
    {"2902000088", :date},
    {"§20174-3399", :characters}
  ]

  # Asserts the result of validate/1 for one value; :ok means valid, otherwise the kind.
  defp expect(value, :ok), do: assert(validate(value) == :ok)
  defp expect(value, kind), do: assert(validate(value) == {:error, kind})

  test "example is valid and every constructor agrees" do
    expect("120174-3399", :ok)
    assert valid?("120174-3399")
    assert {:ok, id} = parse("120174-3399")
    assert to_string(id) == compact("120174-3399")
    assert to_string(id) == "1201743399"
    assert "#{id}" == "1201743399"
    assert parse(compact("120174-3399")) == {:ok, id}
    assert parse!("120174-3399") == id
  end

  test "worked examples" do
    for {value, want} <- @worked do
      expect(value, want)
      assert valid?(value) == (want == :ok)

      case want do
        :ok -> assert parse(value) == {:ok, %IslandKennitala{value: compact(value)}}
        kind -> assert parse(value) == {:error, kind}
      end
    end
  end

  test "compact is idempotent" do
    for {value, want} <- @worked do
      once = compact(value)
      assert compact(once) == once
      expect(once, want)
    end
  end

  test "validation is total" do
    chars = String.codepoints("120174-3399")

    for i <- 0..(length(chars) - 1), r <- ["é", "€", "𝟘", <<0>>, "a", "Z", "-", " "] do
      value = chars |> List.replace_at(i, r) |> Enum.join()
      assert validate(value) == :ok or match?({:error, _}, validate(value))
      assert is_binary(compact(value))
    end

    for i <- 0..(length(chars) - 2)//1, r <- ["é", "ß", "Ñ", "𝟘"] do
      value = Enum.join(Enum.take(chars, i)) <> r <> Enum.join(Enum.drop(chars, i + 2))
      assert validate(value) == :ok or match?({:error, _}, validate(value))
    end

    for n <- 0..39, c <- ["0", "9", "A", "é", "€", "§"] do
      value = String.duplicate(c, n)
      assert validate(value) == :ok or match?({:error, _}, validate(value))
    end

    # An invalid UTF-8 binary is a binary too.
    assert match?({:error, _}, validate(<<0xFF, 0xFE>>))
  end

  test "a non-binary argument is a FunctionClauseError" do
    assert_raise FunctionClauseError, fn -> apply(IslandKennitala, :validate, [nil]) end
    assert_raise FunctionClauseError, fn -> apply(IslandKennitala, :compact, [123]) end
  end

  test "errors name the rule and never echo the input" do
    assert validate("§20174-3399") == {:error, :characters}
    error = assert_raise IslandKennitala.Error, fn -> parse!("§20174-3399") end
    assert error.kind == :characters
    assert Exception.message(error) == "characters that cannot appear in this identifier"
    refute String.contains?(Exception.message(error), "§")
    assert describe(:checksum) == "the check digit or check letter does not match"

    for kind <- [:characters, :length, :checksum, :date, :structure] do
      assert is_binary(describe(kind))
    end
  end

  # Scheme-specific cases, ported from the Rust crate's tests.

  test "checks organisation day century and ten" do
    expect("5201740019", :ok)
    expect("2902000080", :ok)
    expect("1201740709", :checksum)
    expect("1201743391", :structure)
    expect("2902000088", :date)
  end
end
