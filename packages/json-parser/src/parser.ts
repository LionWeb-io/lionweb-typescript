import { JsonParseIssue, JsonParseResult } from "./types.js"

/**
 * Sentinel returned by parse functions when no value could be recovered at all.
 * (Distinct from `null`, which is a legitimate JSON value.)
 */
const FAILED = Symbol("failed")
type Failed = typeof FAILED

/**
 * Parses JSON text into a JavaScript value, recovering from (typical) errors in the JSON.
 *
 * Instead of throwing on the first problem, the parser recovers and continues, and reports
 * every problem it encountered as a {@link JsonParseIssue} with a 1-based line and column number.
 *
 * Typical errors it recovers from include: trailing commas, missing commas between members
 * or elements, missing colons, single-quoted or unterminated strings, unquoted keys, comments,
 * missing closing `}` or `]`, leading zeros or leading `+` in numbers, unknown literals,
 * and unexpected characters.
 *
 * @param text the JSON text to parse
 */
export function parseJson(text: string): JsonParseResult {
    return new Parser(text).parse()
}

class Parser {
    private pos = 0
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

    // ----- low-level cursor helpers -----

    private atEnd(): boolean {
        return this.pos >= this.text.length
    }

    private peek(offset = 0): string {
        return this.text[this.pos + offset] ?? ""
    }

    private advance(): string {
        const ch = this.text[this.pos++]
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

    // ----- trivia: whitespace and (invalid-in-JSON, but recovered) comments -----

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

    // ----- values -----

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

    private parseNumber(): unknown {
        const { line, column } = this
        let text = ""
        if (this.peek() === "-") {
            text += this.advance()
        } else if (this.peek() === "+") {
            this.report("A leading '+' is not allowed in JSON numbers", line, column)
            text += this.advance()
        }
        const intPart = this.scanDigits()
        text += intPart
        if (intPart.length === 0 && this.peek() !== ".") {
            this.report(`Invalid number '${text === "" ? this.peek() : text}'`, line, column)
            if (!this.atEnd()) this.advance()
            return null
        }
        if (intPart.length === 0 && this.peek() === ".") {
            this.report("A number cannot start with '.'", line, column)
        }
        if (intPart.length > 1 && intPart.startsWith("0")) {
            this.report(`Leading zeros are not allowed in JSON numbers: '${intPart}'`, line, column)
        }
        if (this.peek() === ".") {
            text += this.advance()
            const fracPart = this.scanDigits()
            text += fracPart
            if (fracPart.length === 0) {
                this.report(`Expected digits after the decimal point in '${text}'`, line, column)
            }
        }
        if (this.peek() === "e" || this.peek() === "E") {
            text += this.advance()
            if (this.peek() === "+" || this.peek() === "-") {
                text += this.advance()
            }
            const expPart = this.scanDigits()
            text += expPart
            if (expPart.length === 0) {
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

    private scanDigits(): string {
        let digits = ""
        while (!this.atEnd() && this.isDigit(this.peek())) {
            digits += this.advance()
        }
        return digits
    }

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
                const esc = this.advance()
                switch (esc) {
                    case '"':
                    case "'":
                    case "\\":
                    case "/":
                        result += esc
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
                        this.report(`Invalid escape sequence '\\${esc}'`, this.line, this.column - 1)
                        result += esc
                }
                continue
            }
            result += this.advance()
        }
        return result
    }

    // ----- containers -----

    private parseObject(): Record<string, unknown> {
        this.advance() // consume '{'
        const obj: Record<string, unknown> = {}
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
            const key = this.parseKey()
            if (key === FAILED) {
                this.skipToSyncPoint()
                continue
            }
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
            const sep = this.peek()
            if (sep === ",") {
                this.advance()
                this.skipTrivia()
                if (this.peek() === "}") {
                    this.report("Trailing comma in object is not allowed in JSON", this.line, this.column)
                    this.advance()
                    return obj
                }
                continue
            }
            if (sep === "}") {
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

    private parseKey(): string | Failed {
        const ch = this.peek()
        if (ch === '"' || ch === "'") {
            return this.parseString()
        }
        if (/[A-Za-z_$]/.test(ch)) {
            const { line, column } = this
            let key = ""
            while (!this.atEnd() && /[A-Za-z0-9_$-]/.test(this.peek())) {
                key += this.advance()
            }
            this.report(`Unquoted key '${key}' is not allowed in JSON: use double quotes`, line, column)
            return key
        }
        this.report(`Expected a key in an object, but found '${ch}'`)
        return FAILED
    }

    private parseArray(): unknown[] {
        this.advance() // consume '['
        const arr: unknown[] = []
        while (true) {
            this.skipTrivia()
            if (this.atEnd()) {
                this.report("Reached the end of the input while parsing an array: missing ']'")
                return arr
            }
            const ch = this.peek()
            if (ch === "]") {
                this.advance()
                return arr
            }
            if (ch === ",") {
                this.report("Unexpected ',' in array")
                this.advance()
                continue
            }
            const value = this.parseValue()
            if (value !== FAILED) {
                arr.push(value)
            }
            this.skipTrivia()
            if (this.atEnd()) {
                this.report("Reached the end of the input while parsing an array: missing ']'")
                return arr
            }
            const sep = this.peek()
            if (sep === ",") {
                this.advance()
                this.skipTrivia()
                if (this.peek() === "]") {
                    this.report("Trailing comma in array is not allowed in JSON", this.line, this.column)
                    this.advance()
                    return arr
                }
                continue
            }
            if (sep === "]") {
                this.advance()
                return arr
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
    private skipToSyncPoint(): void {
        while (!this.atEnd() && !this.canStartKey(this.peek()) && this.peek() !== "," && this.peek() !== "}" && this.peek() !== "]") {
            this.advance()
        }
    }
}
