import { JsonParseIssue, JsonParseResult } from "./types.js"

/**
 * Sentinel returned by parse functions when no value could be recovered at all.
 * (Distinct from `null`, which is a legitimate JSON value.)
 */
const FAILED = Symbol("failed")
type Failed = typeof FAILED

/**
 * Parses JSON text into a JavaScript value, recovering from and reporting (typical) errors in the JSON.
 * Instead of throwing on the first problem, the parser recovers and continues,
 * and reports every problem it encountered as a {@link JsonParseIssue} with a line and column number.
 *
 * Typical errors it recovers from include:
 *  - trailing commas,
 *  - missing commas between members or elements,
 *  - missing colons,
 *  - single-quoted or unterminated strings,
 *  - unquoted keys,
 *  - comments,
 *  - missing closing `}` or `]`,
 *  - leading zeros or leading `+` in numbers,
 *  - unknown literals,
 *  - and unexpected characters.
 *
 * *Note*: the intended purpose is _debugging_ and validation.
 * Especially being able to spot duplicate keys in an object is useful,
 * because typically, the last key “wins”, leading to confusion and much suffering.
 *
 * @param text the JSON text to parse
 */
export const parseJsonWithErrorRecoveryAndReporting = (text: string): JsonParseResult => {
    return new Parser(text).parse()
}

class Parser {

    private position = 0
    private line = 1
    private column = 1

    private readonly issues: JsonParseIssue[] = []

    constructor(private readonly text: string) {}

    parse(): JsonParseResult {
        this.skipTrivia()
        if (this.atEnd()) {
            this.report("Empty input: expected a JSON value")
            return { value: null, issues: this.issues }
        }
        const value = this.parseValue()
        this.skipTrivia()
        if (!this.atEnd()) {
            this.report(`Unexpected content after the top-level JSON value: '${this.peek()}'`)
        }
        return { value: value === FAILED ? null : value, issues: this.issues }
    }

    private atEnd(): boolean {
        return this.position >= this.text.length
    }

    private peek(offset = 0): string {
        return this.text[this.position + offset] ?? ""
    }

    /**
     * Consumes and returns the character at the current position,
     * updating the line and column tracking.
     *
     * @returns the consumed character
     */
    private advance(): string {
        const ch = this.text[this.position++]
        if (ch === "\n") {
            this.line++
            this.column = 1
        } else {
            this.column++
        }
        return ch
    }

    private report(message: string, line = this.line, column = this.column): void {
        this.issues.push({ message, line, column })
    }

    private isDigit(ch: string): boolean {
        return ch >= "0" && ch <= "9"
    }

    private isWordChar(ch: string): boolean {
        return /[A-Za-z0-9_$]/.test(ch)
    }

    /**
     * Checks whether the given character can begin a JSON value
     * (an object, array, string, number, or literal).
     *
     * @param ch the character to test
     * @returns `true` if the character can start a value
     */
    private canStartValue(ch: string): boolean {
        return (
            ch === "{" ||
            ch === "[" ||
            ch === '"' ||
            ch === "'" ||
            ch === "-" ||
            ch === "+" ||
            ch === "." ||
            this.isDigit(ch) ||
            /[A-Za-z_$]/.test(ch)
        )
    }

    private canStartKey(ch: string): boolean {
        return ch === '"' || ch === "'" || /[A-Za-z_$]/.test(ch)
    }

    /**
     * Skips whitespace, and consumes and reports comments, which are not allowed in JSON.
     * Recovers from line comments, block comments, and unterminated block comments.
     */
    private skipTrivia(): void {
        while (!this.atEnd()) {
            const ch = this.peek()
            if (ch === " " || ch === "\t" || ch === "\r" || ch === "\n" || ch === "\uFEFF") {
                this.advance()
                continue
            }
            if (ch === "/" && this.peek(1) === "/") {
                const { line, column } = this
                this.advance()
                this.advance()
                while (!this.atEnd() && this.peek() !== "\n") this.advance()
                this.report("Line comments are not allowed in JSON", line, column)
                continue
            }
            if (ch === "/" && this.peek(1) === "*") {
                const { line, column } = this
                this.advance()
                this.advance()
                let closed = false
                while (!this.atEnd()) {
                    if (this.peek() === "*" && this.peek(1) === "/") {
                        this.advance()
                        this.advance()
                        closed = true
                        break
                    }
                    this.advance()
                }
                this.report("Block comments are not allowed in JSON", line, column)
                if (!closed) {
                    this.report("Unterminated block comment", line, column)
                }
                continue
            }
            break
        }
    }

    /**
     * Parses a single JSON value at the current position,
     * dispatching to the appropriate parse method based on the leading character.
     * On failure, reports the problem and returns the `FAILED` sentinel.
     *
     * @returns the parsed value, or the `FAILED` sentinel if no value could be recovered
     */
    private parseValue(): unknown | Failed {
        this.skipTrivia()
        if (this.atEnd()) {
            this.report("Expected a value, but reached the end of the input")
            return FAILED
        }
        const ch = this.peek()
        if (ch === "{") return this.parseObject()
        if (ch === "[") return this.parseArray()
        if (ch === '"' || ch === "'") return this.parseString()
        if (ch === "-" || ch === "+" || ch === "." || this.isDigit(ch)) return this.parseNumber()
        if (this.isWordChar(ch)) return this.parseWord()
        this.report(`Unexpected character '${ch}': expected a value`)
        this.advance()
        return FAILED
    }

    /**
     * Parses a word literal (`true`, `false`, or `null`) starting at the current position.
     * Unknown words are reported and recovered from on a best-effort basis from their first letter.
     *
     * @returns the parsed literal value
     */
    private parseWord(): unknown {
        const { line, column } = this
        let word = ""
        while (!this.atEnd() && this.isWordChar(this.peek())) {
            word += this.advance()
        }
        if (word === "true") return true
        if (word === "false") return false
        if (word === "null") return null
        this.report(`Unknown literal '${word}'`, line, column)
        // best-effort recovery based on the first letter
        if (word.startsWith("t")) return true
        if (word.startsWith("f")) return false
        return null
    }

    /**
     * Parses a JSON number at the current position,
     * recovering from common mistakes such as:
     *  - a leading `+`, leading zeros,
     *  - a leading decimal point,
     *  - missing digits in the fractional or exponent part.
     *
     * @returns the parsed number, or `null` if the scanned text is not a valid number
     */
    private parseNumber(): unknown {
        const { line, column } = this
        let text = ""
        if (this.peek() === "-") {
            text += this.advance()
        } else if (this.peek() === "+") {
            this.report("A leading '+' is not allowed in JSON numbers", line, column)
            text += this.advance()
        }
        const integerPart = this.scanDigits()
        text += integerPart
        if (integerPart.length === 0 && this.peek() !== ".") {
            this.report(`Invalid number '${text === "" ? this.peek() : text}'`, line, column)
            if (!this.atEnd()) this.advance()
            return null
        }
        if (integerPart.length === 0 && this.peek() === ".") {
            this.report("A number cannot start with '.'", line, column)
        }
        if (integerPart.length > 1 && integerPart.startsWith("0")) {
            this.report(`Leading zeros are not allowed in JSON numbers: '${integerPart}'`, line, column)
        }
        if (this.peek() === ".") {
            text += this.advance()
            const fractionalPart = this.scanDigits()
            text += fractionalPart
            if (fractionalPart.length === 0) {
                this.report(`Expected digits after the decimal point in '${text}'`, line, column)
            }
        }
        if (this.peek() === "e" || this.peek() === "E") {
            text += this.advance()
            if (this.peek() === "+" || this.peek() === "-") {
                text += this.advance()
            }
            const exponentPart = this.scanDigits()
            text += exponentPart
            if (exponentPart.length === 0) {
                this.report(`Expected digits in the exponent of '${text}'`, line, column)
            }
        }
        const value = Number(text)
        if (Number.isNaN(value)) {
            this.report(`Invalid number '${text}'`, line, column)
            return null
        }
        return value
    }

    /**
     * Consumes and returns the run of consecutive digits starting at the current position.
     *
     * @returns the scanned digits, possibly an empty string
     */
    private scanDigits(): string {
        let digits = ""
        while (!this.atEnd() && this.isDigit(this.peek())) {
            digits += this.advance()
        }
        return digits
    }

    /**
     * Parses a quoted string at the current position.
     * Single-quoted strings are accepted but reported as an error,
     * and the parser recovers from:
     *  - unterminated strings,
     *  - invalid escape sequences,
     *  - invalid Unicode escape sequences.
     *
     * @returns the decoded string contents, without the surrounding quotes
     */
    private parseString(): string {
        const { line, column } = this
        const quote = this.advance()
        if (quote === "'") {
            this.report("Single-quoted strings are not allowed in JSON: use double quotes", line, column)
        }
        let result = ""
        while (true) {
            if (this.atEnd()) {
                this.report("Unterminated string: reached the end of the input before the closing quote", line, column)
                break
            }
            const ch = this.peek()
            if (ch === quote) {
                this.advance()
                break
            }
            if (ch === "\n") {
                this.report("Unterminated string: newline before the closing quote", this.line, this.column)
                break
            }
            if (ch === "\\") {
                this.advance()
                if (this.atEnd()) {
                    this.report("Unterminated escape sequence at the end of the input")
                    break
                }
                const escapeCh = this.advance()
                switch (escapeCh) {
                    case '"':
                    case "'":
                    case "\\":
                    case "/":
                        result += escapeCh
                        break
                    case "b":
                        result += "\b"
                        break
                    case "f":
                        result += "\f"
                        break
                    case "n":
                        result += "\n"
                        break
                    case "r":
                        result += "\r"
                        break
                    case "t":
                        result += "\t"
                        break
                    case "u": {
                        const { line: escLine, column: escColumn } = this
                        let hex = ""
                        for (let i = 0; i < 4 && !this.atEnd(); i++) {
                            hex += this.advance()
                        }
                        if (/^[0-9a-fA-F]{4}$/.test(hex)) {
                            result += String.fromCharCode(parseInt(hex, 16))
                        } else {
                            this.report(`Invalid unicode escape sequence '\\u${hex}'`, escLine, escColumn)
                            result += "u"
                        }
                        break
                    }
                    default:
                        this.report(`Invalid escape sequence '\\${escapeCh}'`, this.line, this.column - 1)
                        result += escapeCh
                }
                continue
            }
            result += this.advance()
        }
        return result
    }

    /**
     * Parses a JSON object starting at the current `{`, recovering from:
     *  - unexpected commas,
     *  - duplicate keys,
     *  - missing colons,
     *  - missing commas between members,
     *  - trailing commas,
     *  - a missing closing `}`.
     * Members whose value fails to parse are set to `null`.
     *
     * @returns the parsed object
     */
    private parseObject(): Record<string, unknown> {
        this.advance() // consume '{'
        const obj: Record<string, unknown> = {}
        const seenKeys = new Set<string>()
        while (true) {
            this.skipTrivia()
            if (this.atEnd()) {
                this.report("Reached the end of the input while parsing an object: missing '}'")
                return obj
            }
            const ch = this.peek()
            if (ch === "}") {
                this.advance()
                return obj
            }
            if (ch === ",") {
                this.report("Unexpected ',' in object")
                this.advance()
                continue
            }
            const keyResult = this.parseKey()
            if (keyResult === FAILED) {
                this.skipToObjectSyncPoint()
                continue
            }
            const { key, line: keyLine, column: keyColumn } = keyResult
            if (seenKeys.has(key)) {
                this.report(`Duplicate key '${key}' in object`, keyLine, keyColumn)
            }
            seenKeys.add(key)
            this.skipTrivia()
            if (this.peek() === ":") {
                this.advance()
            } else {
                this.report(`Expected ':' after the key '${key}'`)
            }
            const value = this.parseValue()
            obj[key] = value === FAILED ? null : value
            this.skipTrivia()
            if (this.atEnd()) {
                this.report("Reached the end of the input while parsing an object: missing '}'")
                return obj
            }
            const separator = this.peek()
            if (separator === ",") {
                this.advance()
                this.skipTrivia()
                if (this.peek() === "}") {
                    this.report("Trailing comma in object is not allowed in JSON", this.line, this.column)
                    this.advance()
                    return obj
                }
                continue
            }
            if (separator === "}") {
                this.advance()
                return obj
            }
            this.report("Expected ',' or '}' after a member of an object")
            if (this.canStartKey(this.peek())) {
                continue // assume a comma was omitted between members
            }
            this.advance() // skip the offending character and retry
        }
    }

    /**
     * Parses an object key at the current position.
     * Quoted keys are parsed as strings.
     * Unquoted keys are accepted but reported as an error.
     *
     * @returns the key together with its start position,
     * or the `FAILED` sentinel if no key could be parsed
     */
    private parseKey(): { key: string; line: number; column: number } | Failed {
        const { line, column } = this
        const ch = this.peek()
        if (ch === '"' || ch === "'") {
            return { key: this.parseString(), line, column }
        }
        if (/[A-Za-z_$]/.test(ch)) {
            let key = ""
            while (!this.atEnd() && /[A-Za-z0-9_$-]/.test(this.peek())) {
                key += this.advance()
            }
            this.report(`Unquoted key '${key}' is not allowed in JSON: use double quotes`, line, column)
            return { key, line, column }
        }
        this.report(`Expected a key in an object, but found '${ch}'`)
        return FAILED
    }

    /**
     * Parses a JSON array starting at the current `[`, recovering from:
     *  - unexpected commas,
     *  - missing commas between elements,
     *  - trailing commas,
     *  - a missing closing `]`.
     * Elements that fail to parse are skipped.
     *
     * @returns the parsed array
     */
    private parseArray(): unknown[] {
        this.advance() // consume '['
        const array: unknown[] = []
        while (true) {
            this.skipTrivia()
            if (this.atEnd()) {
                this.report("Reached the end of the input while parsing an array: missing ']'")
                return array
            }
            const ch = this.peek()
            if (ch === "]") {
                this.advance()
                return array
            }
            if (ch === ",") {
                this.report("Unexpected ',' in array")
                this.advance()
                continue
            }
            const value = this.parseValue()
            if (value !== FAILED) {
                array.push(value)
            }
            this.skipTrivia()
            if (this.atEnd()) {
                this.report("Reached the end of the input while parsing an array: missing ']'")
                return array
            }
            const nextCh = this.peek()
            if (nextCh === ",") {
                this.advance()
                this.skipTrivia()
                if (this.peek() === "]") {
                    this.report("Trailing comma in array is not allowed in JSON", this.line, this.column)
                    this.advance()
                    return array
                }
                continue
            }
            if (nextCh === "]") {
                this.advance()
                return array
            }
            this.report("Expected ',' or ']' after an element of an array")
            if (this.canStartValue(this.peek())) {
                continue // assume a comma was omitted between elements
            }
            this.advance() // skip the offending character and retry
        }
    }

    /**
     * Skips characters until a plausible synchronization point for an object member
     * (a key start, a separator, or the end of the input).
     */
    private skipToObjectSyncPoint(): void {
        while (!(
               this.atEnd()
            || this.canStartKey(this.peek())
            || this.peek() === ","
            || this.peek() === "}"
            || this.peek() === "]"
        )) {
            this.advance()
        }
    }

}

