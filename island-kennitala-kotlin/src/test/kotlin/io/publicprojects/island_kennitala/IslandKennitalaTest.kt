package io.publicprojects.island_kennitala

import io.publicprojects.island_kennitala.IslandKennitala.Companion.compact
import io.publicprojects.island_kennitala.IslandKennitala.Companion.isValid
import io.publicprojects.island_kennitala.IslandKennitala.Companion.parse
import io.publicprojects.island_kennitala.IslandKennitala.Companion.parseOrNull
import io.publicprojects.island_kennitala.IslandKennitala.Companion.validate
import kotlin.test.Test
import kotlin.test.assertEquals
import kotlin.test.assertFailsWith
import kotlin.test.assertFalse
import kotlin.test.assertNotNull
import kotlin.test.assertNull
import kotlin.test.assertTrue

class IslandKennitalaTest {
    /** Every worked example in spec/index.md, with its documented result (null when valid). */
    private val worked: List<Pair<String, ErrorKind?>> = listOf(
            "120174-3399" to null,
            "010130-2989" to null,
            "010130-2999" to ErrorKind.CHECKSUM,
            "010130-2985" to ErrorKind.STRUCTURE,
            "320130-2989" to ErrorKind.DATE,
            "010130-298" to ErrorKind.LENGTH,
            "010130-298x" to ErrorKind.CHARACTERS,
            "5201740019" to null,
            "2902000080" to null,
            "1201740709" to ErrorKind.CHECKSUM,
            "1201743391" to ErrorKind.STRUCTURE,
            "2902000088" to ErrorKind.DATE,
            "\u00a720174-3399" to ErrorKind.CHARACTERS,
    )

    /** Asserts the result of validate for one value; a null expected kind means valid. */
    private fun expect(value: String, expected: ErrorKind?) {
        assertEquals(expected, validate(value), value)
    }

    @Test
    fun exampleIsValidAndEveryConstructorAgrees() {
        expect("120174-3399", null)
        assertTrue(isValid("120174-3399"))
        val id = parse("120174-3399")
        assertEquals(compact("120174-3399"), id.value)
        assertEquals("1201743399", id.value)
        assertEquals(id.value, id.toString())
        assertEquals(id, parseOrNull("120174-3399"))
        assertEquals(id.hashCode(), assertNotNull(parseOrNull("120174-3399")).hashCode())
        assertEquals(0, id.compareTo(parse("120174-3399")))
    }

    @Test
    fun workedExamples() {
        for ((value, expected) in worked) {
            expect(value, expected)
            assertEquals(expected == null, isValid(value), value)
            if (expected == null) {
                assertEquals(compact(value), parse(value).value, value)
            } else {
                val thrown = assertFailsWith<IdentifierException>(value) { parse(value) }
                assertEquals(expected, thrown.kind, value)
                assertNull(parseOrNull(value), value)
            }
        }
    }

    @Test
    fun compactIsIdempotent() {
        for ((value, expected) in worked) {
            val once = compact(value)
            assertEquals(once, compact(once), value)
            expect(once, expected)
        }
    }

    @Test
    fun validationIsTotal() {
        val chars = "120174-3399".codePoints().toArray().map { String(Character.toChars(it)) }
        for (i in chars.indices) {
            for (replacement in listOf("\u00e9", "\u20ac", "\ud835\udfd8", "\u0000", "a", "Z", "-", " ")) {
                val value = chars.toMutableList().also { it[i] = replacement }.joinToString("")
                validate(value)
                compact(value)
            }
        }
        for (i in 0 until chars.size - 1) {
            for (replacement in listOf("\u00e9", "\u00df", "\u00d1", "\ud835\udfd8")) {
                val value = chars.subList(0, i).joinToString("") + replacement +
                    chars.subList(i + 2, chars.size).joinToString("")
                validate(value)
            }
        }
        for (n in 0 until 40) {
            for (c in listOf("0", "9", "A", "\u00e9", "\u20ac", "\u00a7")) {
                validate(c.repeat(n))
            }
        }
    }

    @Test
    fun errorsNameTheRuleAndNeverEchoTheInput() {
        expect("\u00a720174-3399", ErrorKind.CHARACTERS)
        val thrown = assertFailsWith<IdentifierException> { parse("\u00a720174-3399") }
        assertEquals(ErrorKind.CHARACTERS, thrown.kind)
        assertEquals(ErrorKind.CHARACTERS.description, thrown.message)
        assertFalse(assertNotNull(thrown.message).contains("\u00a7"))
        assertEquals("the check digit or check letter does not match", ErrorKind.CHECKSUM.description)
        assertEquals(
            listOf(ErrorKind.CHARACTERS, ErrorKind.LENGTH, ErrorKind.CHECKSUM, ErrorKind.DATE, ErrorKind.STRUCTURE),
            ErrorKind.entries.toList(),
        )
    }

    // Scheme-specific cases, ported from the Rust crate's tests.

    @Test
    fun checksOrganisationDayCenturyAndTen() {
        expect("5201740019", null)
        expect("2902000080", null)
        expect("1201740709", ErrorKind.CHECKSUM)
        expect("1201743391", ErrorKind.STRUCTURE)
        expect("2902000088", ErrorKind.DATE)
    }
}
