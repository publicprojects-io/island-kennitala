import Foundation
import XCTest
import PublicProjectsIslandKennitala

final class IslandKennitalaTests: XCTestCase {
    /// Every worked example in spec/index.md, with its documented result (nil when valid).
    let worked: [(String, ErrorKind?)] = [
        ("120174-3399", nil),
        ("010130-2989", nil),
        ("010130-2999", .checksum),
        ("010130-2985", .structure),
        ("320130-2989", .date),
        ("010130-298", .length),
        ("010130-298x", .characters),
        ("5201740019", nil),
        ("2902000080", nil),
        ("1201740709", .checksum),
        ("1201743391", .structure),
        ("2902000088", .date),
        ("§20174-3399", .characters),
    ]

    /// Asserts the result of `validate` for one value; nil means valid.
    func expect(_ value: String, _ want: ErrorKind?, file: StaticString = #filePath, line: UInt = #line) {
        XCTAssertEqual(IslandKennitala.validate(value), want, "validate(\(value.debugDescription))", file: file, line: line)
    }

    /// Asserts that two strings have the same UTF-8 bytes (String == would allow canonical
    /// equivalents).
    func sameBytes(_ a: String, _ b: String, file: StaticString = #filePath, line: UInt = #line) {
        XCTAssertEqual(Array(a.utf8), Array(b.utf8), "\(a.debugDescription) != \(b.debugDescription)", file: file, line: line)
    }

    func testExampleIsValidAndEveryConstructorAgrees() throws {
        expect("120174-3399", nil)
        XCTAssertTrue(IslandKennitala.isValid("120174-3399"))
        let id = try IslandKennitala.parse("120174-3399")
        sameBytes(id.value, IslandKennitala.compact("120174-3399"))
        sameBytes(id.value, "1201743399")
        sameBytes(id.description, id.value)
        XCTAssertEqual(IslandKennitala("120174-3399"), id)
        XCTAssertEqual(IslandKennitala(id.description), id)
        XCTAssertEqual(try IslandKennitala.parse(IslandKennitala.compact("120174-3399")), id, "two spellings of one identifier differ")
        XCTAssertEqual(Set([id, try IslandKennitala.parse(IslandKennitala.compact("120174-3399"))]).count, 1)
        XCTAssertFalse(id < id)
        let data = try JSONEncoder().encode([id])
        let encoder = JSONEncoder()
        encoder.outputFormatting = .withoutEscapingSlashes
        XCTAssertEqual(String(decoding: try encoder.encode([id]), as: UTF8.self), "[\"1201743399\"]")
        XCTAssertEqual(try JSONDecoder().decode([IslandKennitala].self, from: data), [id])
        XCTAssertThrowsError(try JSONDecoder().decode([IslandKennitala].self, from: Data("[\"§20174-3399\"]".utf8)))
    }

    func testWorkedExamples() {
        for (value, want) in worked {
            expect(value, want)
            XCTAssertEqual(IslandKennitala.isValid(value), want == nil, "isValid(\(value.debugDescription)) disagrees with validate")
            XCTAssertEqual(IslandKennitala(value) == nil, want != nil)
            do {
                let id = try IslandKennitala.parse(value)
                XCTAssertNil(want, "parse(\(value.debugDescription)) accepted")
                sameBytes(id.value, IslandKennitala.compact(value))
            } catch {
                XCTAssertEqual(error as? ErrorKind, want, "parse(\(value.debugDescription)) threw \(error)")
            }
        }
    }

    func testCompactIsIdempotent() {
        for (value, want) in worked {
            let once = IslandKennitala.compact(value)
            sameBytes(IslandKennitala.compact(once), once)
            expect(once, want)
        }
    }

    func testValidationIsTotal() {
        let scalars = Array("120174-3399".unicodeScalars)
        let replacements: [Unicode.Scalar] = ["é", "€", "𝟘", "\u{0}", "a", "Z", "-", " ", "\u{301}"]
        for i in scalars.indices {
            for r in replacements {
                var copied = scalars
                copied[i] = r
                let value = String(String.UnicodeScalarView(copied))
                _ = IslandKennitala.validate(value)
                _ = IslandKennitala.compact(value)
                _ = IslandKennitala(value)
            }
        }
        for i in 0..<max(scalars.count - 1, 0) {
            for r in ["é", "ß", "Ñ", "𝟘", "e\u{301}", "🇬🇧"] {
                let value = String(String.UnicodeScalarView(scalars[..<i])) + r + String(String.UnicodeScalarView(scalars[(i + 2)...]))
                _ = IslandKennitala.validate(value)
            }
        }
        for n in 0..<40 {
            for c in ["0", "9", "A", "é", "€", "§"] {
                _ = IslandKennitala.validate(String(repeating: c, count: n))
            }
        }
        // Swift strings are always valid Unicode; decoding invalid UTF-8 gives U+FFFD.
        _ = IslandKennitala.validate(String(decoding: [0xFF, 0xFE], as: UTF8.self))
    }

    func testErrorsNameTheRuleAndNeverEchoTheInput() {
        let error = IslandKennitala.validate("§20174-3399")
        XCTAssertEqual(error, .characters)
        XCTAssertEqual(error?.description, "characters that cannot appear in this identifier")
        XCTAssertFalse(String(describing: error).contains("§"))
        XCTAssertEqual(ErrorKind.checksum.description, "the check digit or check letter does not match")
        XCTAssertEqual(ErrorKind.allCases.map(\.rawValue), ["Characters", "Length", "Checksum", "Date", "Structure"])
    }

    // Scheme-specific cases, ported from the Rust crate's tests.

    func testChecksOrganisationDayCenturyAndTen() {
        expect("5201740019", nil)
        expect("2902000080", nil)
        expect("1201740709", .checksum)
        expect("1201743391", .structure)
        expect("2902000088", .date)
    }
}
