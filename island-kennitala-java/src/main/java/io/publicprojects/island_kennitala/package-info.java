/**
 * Validate the Personal Identity Code (Kennitala) of Iceland (Kennitala).
 *
 * <p>Ten-digit identifier in the form DDMMYY-RRCC: the first six digits are the date of birth, the
 * next two are a random serial, then a Modulus-11 check digit, and a final digit denoting the
 * century of birth (9 for 19th, 0 for 20th, 1 for 21st).
 *
 * <p>Ten digits: DDMMYY (a company's day has 40 added), two random digits, a check digit, and a
 * century digit (8 for the 1800s, 9 for the 1900s, 0 for the 2000s). The check is 11 minus the
 * first eight digits times 3 2 7 6 5 4 3 2 modulo 11 (11 gives 0; 10 is never issued).
 *
 * <p>The rules are tried in order and the first one broken is reported:
 *
 * <ul>
 *   <li>{@link ErrorKind#CHARACTERS}: a character outside the identifier's alphabet, such as a letter where only digits belong, a lower-case letter, or a symbol.</li>
 *   <li>{@link ErrorKind#LENGTH}: too few or too many characters once separators are removed.</li>
 *   <li>{@link ErrorKind#STRUCTURE}: a rule of the scheme is broken, such as an unassigned prefix, a reserved block, a region code that does not exist, or a serial that is never issued.</li>
 *   <li>{@link ErrorKind#DATE}: the embedded date of birth is not a real calendar date.</li>
 *   <li>{@link ErrorKind#CHECKSUM}: the check digit or check letter does not match the rest of the number, which usually means a typing mistake.</li>
 * </ul>
 *
 * <p>Nothing is repaired: a value is never trimmed to length, padded, re-cased or guessed. A
 * value that passes is well formed; it does not prove that the identifier was issued.
 *
 * <p>This package is the Java twin of the Rust crate {@code island-kennitala}: same rules, same error
 * kinds, same worked examples. The contract is in {@code spec/index.md}.
 */
package io.publicprojects.island_kennitala;
