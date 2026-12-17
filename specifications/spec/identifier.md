---
title: "Identifier: Personal Identity Code (Kennitala) (Iceland)"
identifier: island-kennitala
version: 0.1.1
status: accepted
---

# Identifier: Personal Identity Code (Kennitala) (Iceland)

| | |
|---|---|
| Country | Iceland |
| Country (native) | Ísland |
| ISO 3166 code | `IS` |
| Identifier | Personal Identity Code (Kennitala) |
| Native name | Kennitala |
| Check digit | yes, verified by `validate` |
| Error kinds reported | `Characters`, `Length`, `Structure`, `Date`, `Checksum` |

## Description

Ten-digit identifier in the form DDMMYY-RRCC: the first six digits are the date of birth, the next two are a random serial, then a Modulus-11 check digit, and a final digit denoting the century of birth (9 for 19th, 0 for 20th, 1 for 21st).

## Where it is found

Icelandic National Registry (Þjóðskrá Íslands) record, national ID card, passport, driving licence, and all official forms and contracts.

## Validation is not verification

A value that passes `validate` is well formed. Only the issuing authority can say whether it was
issued, whether it is current, and to whom it belongs.

## References

- [Kennitala](https://en.wikipedia.org/wiki/Kennitala)
- Lily Design System `island-kennitala-input` and `island-kennitala-view` components, whose documented format
  and validator the family follows.
- The reference implementation, the Rust crate [`island-kennitala`](https://github.com/publicprojects-io/island-kennitala/tree/main/implementations/rust).
