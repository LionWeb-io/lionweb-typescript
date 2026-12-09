import { type JsonParseIssue, parseJsonWithErrorRecoveryAndReporting } from "@lionweb/json-parser"
import { expect } from "chai"

/**
 * Asserts that the issue matches the given line and column,
 * with a message containing the given text.
 */
const expectIssue = (issue: JsonParseIssue, line: number, column: number, messageContains: string) => {
    expect(issue.line).to.equal(line)
    expect(issue.column).to.equal(column)
    expect(issue.message).to.contain(messageContains)
}

/**
 * Asserts that exactly one issue was reported, matching the given data.
 */
const expectSingleIssue = (issues: JsonParseIssue[], line: number, column: number, messageContains: string) => {
    expect(issues).to.have.lengthOf(1)
    expectIssue(issues[0], line, column, messageContains)
}


describe("parseJson", () => {

    describe("valid JSON", () => {

        it("parses without issues, matching JSON.parse", () => {
            const text = `{
                "name": "lionweb",
                "count": 42,
                "ratio": 0.5,
                "exp": 1.5e3,
                "negative": -7,
                "ok": true,
                "no": false,
                "nothing": null,
                "list": [1, "two", false, null],
                "nested": { "a": { "b": [] } },
                "escaped": "line\\nbreak \\"quoted\\" \\u0041"
            }`
            const { value, issues } = parseJsonWithErrorRecoveryAndReporting(text)
            expect(issues).to.deep.equal([])
            expect(value).to.deep.equal(JSON.parse(text))
        })

        it("parses primitive top-level values", () => {
            expect(parseJsonWithErrorRecoveryAndReporting("42")).to.deep.equal({ value: 42, issues: [] })
            expect(parseJsonWithErrorRecoveryAndReporting('"hello"')).to.deep.equal({ value: "hello", issues: [] })
            expect(parseJsonWithErrorRecoveryAndReporting("true")).to.deep.equal({ value: true, issues: [] })
            expect(parseJsonWithErrorRecoveryAndReporting("null")).to.deep.equal({ value: null, issues: [] })
        })

    })

    describe("error recovery with issues", () => {

        it("reports a trailing comma in an object with its position", () => {
            const { value, issues } = parseJsonWithErrorRecoveryAndReporting('{ "a": 1, }')
            expect(value).to.deep.equal({ a: 1 })
            expectSingleIssue(issues, 1, 11, "Trailing comma")
        })

        it("reports a trailing comma in an array", () => {
            const { value, issues } = parseJsonWithErrorRecoveryAndReporting("[1, 2, 3,]")
            expect(value).to.deep.equal([1, 2, 3])
            expectSingleIssue(issues, 1, 10, "Trailing comma")
        })

        it("recovers from a missing comma between object members, reporting the correct line and column", () => {
            const { value, issues } = parseJsonWithErrorRecoveryAndReporting('{\n  "a": 1\n  "b": 2\n}')
            expect(value).to.deep.equal({ a: 1, b: 2 })
            expectSingleIssue(issues, 3, 3, "',' or '}'")
        })

        it("recovers from a missing comma between array elements", () => {
            const { value, issues } = parseJsonWithErrorRecoveryAndReporting("[1, 2 3]")
            expect(value).to.deep.equal([1, 2, 3])
            expectSingleIssue(issues, 1, 7, "',' or ']'")
        })

        it("recovers from a missing colon", () => {
            const { value, issues } = parseJsonWithErrorRecoveryAndReporting('{"a" 1}')
            expect(value).to.deep.equal({ a: 1 })
            expectSingleIssue(issues, 1, 6, "':'")
        })

        it("accepts single-quoted strings but reports them", () => {
            const { value, issues } = parseJsonWithErrorRecoveryAndReporting("{ a: 'x' }")
            expect(value).to.deep.equal({ a: "x" })
            expect(issues).to.have.lengthOf(2)
            expect(issues[0].message).to.contain("Unquoted key 'a'")
            expect(issues[1].message).to.contain("Single-quoted")
        })

        it("accepts unquoted keys but reports them", () => {
            const { value, issues } = parseJsonWithErrorRecoveryAndReporting("{ a: 1 }")
            expect(value).to.deep.equal({ a: 1 })
            expectSingleIssue(issues, 1, 3, "Unquoted key 'a'")
        })

        it("recovers from line and block comments, reporting them with position", () => {
            const { value, issues } = parseJsonWithErrorRecoveryAndReporting('// intro\n{\n  /* inline */ "a": 1\n}')
            expect(value).to.deep.equal({ a: 1 })
            expect(issues.map(i => `${i.line}:${i.column}`)).to.deep.equal(["1:1", "3:3"])
        })

        it("recovers from a missing closing brace at the end of the input", () => {
            const { value, issues } = parseJsonWithErrorRecoveryAndReporting('{"a": 1')
            expect(value).to.deep.equal({ a: 1 })
            expectSingleIssue(issues, 1, 8, "missing '}'")
        })

        it("recovers from a missing closing bracket at the end of the input", () => {
            const { value, issues } = parseJsonWithErrorRecoveryAndReporting("[1, 2")
            expect(value).to.deep.equal([1, 2])
            expectSingleIssue(issues, 1, 6, "missing ']'")
        })

        it("recovers from unknown literals with a best-effort value", () => {
            const { value, issues } = parseJsonWithErrorRecoveryAndReporting('{"a": tru, "b": nul}')
            expect(value).to.deep.equal({ a: true, b: null })
            expect(issues.map(i => i.message)).to.deep.equal(["Unknown literal 'tru'", "Unknown literal 'nul'"])
        })

        it("reports invalid numbers but recovers their value where possible", () => {
            const { value, issues } = parseJsonWithErrorRecoveryAndReporting('{"a": 01, "b": .5, "c": +2, "d": 1.}')
            expect(value).to.deep.equal({ a: 1, b: 0.5, c: 2, d: 1 })
            expect(issues).to.have.lengthOf(4)
            expect(issues.map(i => i.line)).to.deep.equal([1, 1, 1, 1])
            expect(issues.map(i => i.column)).to.deep.equal([7, 16, 25, 34])
        })

        it("recovers from an unterminated string", () => {
            const { value, issues } = parseJsonWithErrorRecoveryAndReporting('{"a": "oops')
            expect(value).to.deep.equal({ a: "oops" })
            expect(issues).to.have.lengthOf(2)
            expectIssue(issues[0], 1, 7, "Unterminated string")
            expectIssue(issues[1], 1, 12, "missing '}'")
        })

        it("reports an invalid escape sequence but keeps the escaped character", () => {
            const { value, issues } = parseJsonWithErrorRecoveryAndReporting('"a\\qb"')
            expect(value).to.equal("aqb")
            expectSingleIssue(issues, 1, 4, "Invalid escape sequence '\\q'")
        })

        it("reports an unexpected character and skips it", () => {
            const { value, issues } = parseJsonWithErrorRecoveryAndReporting("[1, @, 2]")
            expect(value).to.deep.equal([1, 2])
            expectSingleIssue(issues, 1, 5, "Unexpected character '@'")
        })

        it("reports empty input", () => {
            const { value, issues } = parseJsonWithErrorRecoveryAndReporting("   ")
            expect(value).to.equal(null)
            expectSingleIssue(issues, 1, 4, "Empty input")
        })

        it("reports content after the top-level value", () => {
            const { value, issues } = parseJsonWithErrorRecoveryAndReporting('{"a": 1} {"b": 2}')
            expect(value).to.deep.equal({ a: 1 })
            expectSingleIssue(issues, 1, 10, "after the top-level JSON value")
        })

        it("reports issues on the correct line and column in multi-line input", () => {
            const { issues } = parseJsonWithErrorRecoveryAndReporting('{\n    "a": 1,\n    "b": 2,\n}')
            expectSingleIssue(issues, 4, 1, "Trailing comma")
        })

    })

    describe("duplicate keys", () => {

        it("reports a duplicate key with its position, keeping the last value (like JSON.parse)", () => {
            const { value, issues } = parseJsonWithErrorRecoveryAndReporting('{"a": 1, "a": 2}')
            expect(value).to.deep.equal({ a: 2 })
            expectSingleIssue(issues, 1, 10, "Duplicate key 'a'")
        })

        it("reports the duplicate key on the correct line and column in multi-line input", () => {
            const { value, issues } = parseJsonWithErrorRecoveryAndReporting('{\n    "a": 1,\n    "b": 2,\n    "a": 3\n}')
            expect(value).to.deep.equal({ a: 3, b: 2 })
            expectSingleIssue(issues, 4, 5, "Duplicate key 'a'")
        })

        it("reports each repeated occurrence of the same key", () => {
            const { value, issues } = parseJsonWithErrorRecoveryAndReporting('{"a": 1, "a": 2, "a": 3}')
            expect(value).to.deep.equal({ a: 3 })
            expect(issues).to.have.lengthOf(2)
            expect(issues[0].column).to.equal(10)
            expect(issues[1].column).to.equal(18)
            expect(issues.map(i => i.message)).to.deep.equal(["Duplicate key 'a' in object", "Duplicate key 'a' in object"])
        })

        it("detects duplicates between quoted and unquoted spellings of the same key", () => {
            const { value, issues } = parseJsonWithErrorRecoveryAndReporting('{ "a": 1, a: 2 }')
            expect(value).to.deep.equal({ a: 2 })
            expect(issues).to.have.lengthOf(2)
            const duplicate = issues.find(i => i.message.includes("Duplicate key"))!
            const unquoted = issues.find(i => i.message.includes("Unquoted key"))!
            expect(duplicate.line).to.equal(1)
            expect(duplicate.column).to.equal(11)
            expect(unquoted.line).to.equal(1)
            expect(unquoted.column).to.equal(11)
        })

        it("does not report keys of nested objects as duplicates of the outer object", () => {
            const { value, issues } = parseJsonWithErrorRecoveryAndReporting('{"a": {"a": 1}, "b": 2}')
            expect(value).to.deep.equal({ a: { a: 1 }, b: 2 })
            expect(issues).to.deep.equal([])
        })

        it("does not report distinct keys as duplicates", () => {
            const { issues } = parseJsonWithErrorRecoveryAndReporting('{"a": 1, "b": 2, "ab": 3}')
            expect(issues).to.deep.equal([])
        })

    })

})

