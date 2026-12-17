"""
Validate the Personal Identity Code (Kennitala) of Iceland (Kennitala).

Ten-digit identifier in the form DDMMYY-RRCC: the first six digits are the date of birth, the next
two are a random serial, then a Modulus-11 check digit, and a final digit denoting the century of
birth (9 for 19th, 0 for 20th, 1 for 21st).

Ten digits: DDMMYY (a company's day has 40 added), two random digits, a check digit, and a century
digit (8 for the 1800s, 9 for the 1900s, 0 for the 2000s). The check is 11 minus the first eight
digits times 3 2 7 6 5 4 3 2 modulo 11 (11 gives 0; 10 is never issued).

The rules are tried in order and the first one broken is reported:

- ``CHARACTERS``: a character outside the identifier's alphabet, such as a letter where only digits
  belong, a lower-case letter, or a symbol.
- ``LENGTH``: too few or too many characters once separators are removed.
- ``STRUCTURE``: a rule of the scheme is broken, such as an unassigned prefix, a reserved block, a
  region code that does not exist, or a serial that is never issued.
- ``DATE``: the embedded date of birth is not a real calendar date.
- ``CHECKSUM``: the check digit or check letter does not match the rest of the number, which usually
  means a typing mistake.

Nothing is repaired: a value is never trimmed to length, padded, re-cased or guessed. A value
that passes is well formed; it does not prove that the identifier was issued.

Example::

    from publicprojects_island_kennitala import (
        IslandKennitala,
        validate,
    )

    validate("120174-3399")  # None
    number = IslandKennitala.parse("120174-3399")
    number.value  # "1201743399"

This package is the Python twin of the Rust crate island-kennitala: same rules, same error kinds,
same worked examples. The contract is in spec/index.md.
"""

from __future__ import annotations

import enum
import functools
from typing import final

__all__ = [
    "ErrorKind",
    "IdentifierError",
    "IslandKennitala",
    "compact",
    "is_valid",
    "validate",
]

__version__ = "0.1.0"


class ErrorKind(enum.Enum):
    """
    Why an identifier failed validation: which rule it broke.

    :func:`validate` reports the first rule broken. The members are the same in every
    identifier package of this family, and match the Rust crates' ``Error`` variants; a
    member's value is the Rust variant name. A member carries no part of the rejected input,
    so it is safe to log.
    """

    #: Characters that cannot appear in this identifier. For this identifier: a character outside
    #: the identifier's alphabet, such as a letter where only digits belong, a lower-case letter, or
    #: a symbol.
    CHARACTERS = "Characters"

    #: The wrong number of characters. For this identifier: too few or too many characters once
    #: separators are removed.
    LENGTH = "Length"

    #: The check digit or check letter does not match. For this identifier: the check digit or check
    #: letter does not match the rest of the number, which usually means a typing mistake.
    CHECKSUM = "Checksum"

    #: An embedded date of birth that is not a real calendar date. For this identifier: the embedded
    #: date of birth is not a real calendar date.
    DATE = "Date"

    #: Another structural rule of the scheme (an unassigned prefix, a reserved block, an impossible
    #: serial). For this identifier: a rule of the scheme is broken, such as an unassigned prefix, a
    #: reserved block, a region code that does not exist, or a serial that is never issued.
    STRUCTURE = "Structure"

    @property
    def description(self) -> str:
        """
        A short lower-case description of the rule, the same text as the Rust crate's
        ``Display``. It never contains any part of the input.
        """
        return _DESCRIPTIONS[self]


_DESCRIPTIONS: dict[ErrorKind, str] = {
    ErrorKind.CHARACTERS: "characters that cannot appear in this identifier",
    ErrorKind.LENGTH: "the wrong number of characters",
    ErrorKind.CHECKSUM: "the check digit or check letter does not match",
    ErrorKind.DATE: "an embedded date that is not a real calendar date",
    ErrorKind.STRUCTURE: "a structural rule of the scheme is broken",
}


class IdentifierError(ValueError):
    """
    Raised by :meth:`IslandKennitala.parse` for a value that :func:`validate` rejects.

    Its :attr:`kind` names the rule broken and its message is that rule's
    :attr:`ErrorKind.description`; neither contains any part of the input, so it is safe to log.
    """

    kind: ErrorKind
    """The rule the value broke."""

    def __init__(self, kind: ErrorKind) -> None:
        super().__init__(kind.description)
        self.kind = kind

    def __reduce__(self) -> tuple[type[IdentifierError], tuple[ErrorKind]]:
        return (IdentifierError, (self.kind,))


def _require_str(value: object) -> None:
    """Raise TypeError for a value that is not a string, without echoing the value."""
    if not isinstance(value, str):
        raise TypeError(f"expected str, got {type(value).__name__}")


def validate(value: str) -> ErrorKind | None:
    """
    Validate a Personal Identity Code (Kennitala) (Iceland). The value is first reduced to its
    compact form; the rules then run in order and the first one broken is returned.

    Returns None when every rule passes. A passing value is well formed; it is not proof that
    the identifier was issued.

    :raises TypeError: if ``value`` is not a ``str``.
    """
    _require_str(value)
    # Separators are removed first, then the identifier's own rules run on what remains.
    return _validate_compact(_compact_unchecked(value))


def is_valid(value: str) -> bool:
    """
    True when :func:`validate` accepts the identifier.

    :raises TypeError: if ``value`` is not a ``str``.
    """
    return validate(value) is None


def compact(value: str) -> str:
    """
    The identifier with its separators (space, dot, dash, slash) removed; nothing else is touched.

    :func:`validate` calls this first, and :class:`IslandKennitala` stores its result. It never
    fails on a string: validation, not normalization, decides whether a value is acceptable.
    Applying it twice gives the same result as applying it once.

    :raises TypeError: if ``value`` is not a ``str``.
    """
    _require_str(value)
    return _compact_unchecked(value)


@final
@functools.total_ordering
class IslandKennitala:
    """
    A Personal Identity Code (Kennitala) (Iceland) that has passed validate, held in its compact
    form.

    Ten digits: DDMMYY (a company's day has 40 added), two random digits, a check digit, and a
    century digit (8 for the 1800s, 9 for the 1900s, 0 for the 2000s). The check is 11 minus the
    first eight digits times 3 2 7 6 5 4 3 2 modulo 11 (11 gives 0; 10 is never issued).

    Constructing one validates first (``IslandKennitala(value)`` and :meth:`parse` raise
    :class:`IdentifierError`; :meth:`try_parse` returns None), so holding one proves the value is
    well formed. Instances are immutable. Equality, hashing and ordering use the compact form, so
    two spellings of the same identifier are equal.
    """

    __slots__ = ("_value",)

    _value: str

    def __init__(self, value: str) -> None:
        """
        Validate ``value`` and keep its compact form.

        :raises IdentifierError: naming the first rule broken.
        :raises TypeError: if ``value`` is not a ``str``.
        """
        kind = validate(value)
        if kind is not None:
            raise IdentifierError(kind)
        object.__setattr__(self, "_value", _compact_unchecked(value))

    @classmethod
    def parse(cls, value: str) -> IslandKennitala:
        """
        Validate the identifier and keep its compact form.

        :raises IdentifierError: naming the first rule broken.
        :raises TypeError: if ``value`` is not a ``str``.
        """
        return cls(value)

    @classmethod
    def try_parse(cls, value: str) -> IslandKennitala | None:
        """
        Like :meth:`parse`, but return None instead of raising for an invalid value.

        :raises TypeError: if ``value`` is not a ``str``.
        """
        return cls(value) if is_valid(value) else None

    @property
    def value(self) -> str:
        """The identifier in its compact form."""
        return self._value

    def __str__(self) -> str:
        """The compact form, without separators."""
        return self._value

    def __repr__(self) -> str:
        return f"IslandKennitala({self._value!r})"

    def __eq__(self, other: object) -> bool:
        """True when both hold the same compact form."""
        if not isinstance(other, IslandKennitala):
            return NotImplemented
        return self._value == other._value

    def __lt__(self, other: object) -> bool:
        """Orders by the compact form."""
        if not isinstance(other, IslandKennitala):
            return NotImplemented
        return self._value < other._value

    def __hash__(self) -> int:
        return hash(self._value)

    def __setattr__(self, name: str, value: object) -> None:
        raise AttributeError("IslandKennitala is immutable")

    def __delattr__(self, name: str) -> None:
        raise AttributeError("IslandKennitala is immutable")

    def __reduce__(self) -> tuple[type[IslandKennitala], tuple[str]]:
        return (IslandKennitala, (self._value,))


# ---------------------------------------------------------------------------------------------
# The validator. It receives the compact form and applies the scheme's rules in order,
# returning the first rule broken, or None when every rule passes. It returns exactly what the
# Rust crate's validator returns for the same input.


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


def _compact_unchecked(value: str) -> str:
    """Separators removed; see compact."""
    return _strip_separators(value)


# ---------------------------------------------------------------------------------------------
# Private helpers. Each identifier package carries its own copy of the helpers it uses, so the
# packages share no code and have no dependencies.


def _strip_separators(value: str) -> str:
    """The identifier with its separators (space, dot, dash, slash) removed; nothing else is
    touched."""
    return "".join(c for c in value if c not in " .-/")


def _is_digits(s: str) -> bool:
    """True when ``s`` is non-empty and every character is an ASCII digit."""
    return s != "" and all("0" <= c <= "9" for c in s)


def _check_digits(s: str, *lengths: int) -> ErrorKind | None:
    """Every character a digit (else ``CHARACTERS``), and one of the allowed lengths (else
    ``LENGTH``); None when both hold."""
    if not _is_digits(s):
        return ErrorKind.CHARACTERS
    if len(s) not in lengths:
        return ErrorKind.LENGTH
    return None


def _digits_of(s: str) -> list[int]:
    """The value of each character of an all-digit string."""
    return [ord(c) - 48 for c in s]


def _number(s: str) -> int:
    """The decimal value of an all-digit string; a value too large for a Rust u64 saturates,
    as the Rust twin's does."""
    n = 0
    for c in s:
        n = min(n * 10 + (ord(c) - 48), 18446744073709551615)
    return n


def _field(s: str) -> int:
    """The decimal value of a short all-digit field (a day, a month, a year); saturates at the
    largest Rust u32, as the Rust twin's does."""
    return min(_number(s), 4294967295)


def _weighted_sum(digits: list[int], weights: list[int]) -> int:
    """The sum of each digit times its weight, over as many digits as both lists have."""
    return sum(d * w for d, w in zip(digits, weights, strict=False))


def _is_calendar_date(year: int, month: int, day: int) -> bool:
    """True when year, month (1 to 12) and day name a real calendar day; the year is a full
    year."""
    leap = (year % 4 == 0 and year % 100 != 0) or year % 400 == 0
    if month in (1, 3, 5, 7, 8, 10, 12):
        last = 31
    elif month in (4, 6, 9, 11):
        last = 30
    elif month == 2:
        last = 29 if leap else 28
    else:
        return False
    return 1 <= day <= last
