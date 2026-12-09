import { parseJson } from "@lionweb/json-parser"
import { expect } from "chai"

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
            const { value, issues } = parseJson(text)
            expect(issues).to.eql([])
            expect(value).to.eql(JSON.parse(text))
        })

        it("parses primitive top-level values", () => {
            expect(parseJson("42")).to.eql({ value: 42, issues: [] })
            expect(parseJson('"hello"')).to.eql({ value: "hello", issues: [] })
            expect(parseJson("true")).to.eql({ value: true, issues: [] })
            expect(parseJson("null")).to.eql({ value: null, issues: [] })
        })
    })

    describe("error recovery with issues", () => {
        it("reports a trailing comma in an object with its position", () => {
            const { value, issues } = parseJson('{ "a": 1, }')
            expect(value).to.eql({ a: 1 })
            expect(issues).to.have.lengthOf(1)
            expect(issues[0].line).to.equal(1)
            expect(issues[0].column).to.equal(11)
            expect(issues[0].message).to.contain("Trailing comma")
        })

        it("reports a trailing comma in an array", () => {
            const { value, issues } = parseJson("[1, 2, 3,]")
            expect(value).to.eql([1, 2, 3])
            expect(issues).to.have.lengthOf(1)
            expect(issues[0].message).to.contain("Trailing comma")
            expect(issues[0].line).to.equal(1)
            expect(issues[0].column).to.equal(10)
        })

        it("recovers from a missing comma between object members, reporting the correct line and column", () => {
            const { value, issues } = parseJson('{\n  "a": 1\n  "b": 2\n}')
            expect(value).to.eql({ a: 1, b: 2 })
            expect(issues).to.have.lengthOf(1)
            expect(issues[0].line).to.equal(3)
            expect(issues[0].column).to.equal(3)
            expect(issues[0].message).to.contain("',' or '}'")
        })

        it("recovers from a missing comma between array elements", () => {
            const { value, issues } = parseJson("[1, 2 3]")
            expect(value).to.eql([1, 2, 3])
            expect(issues).to.have.lengthOf(1)
            expect(issues[0].line).to.equal(1)
            expect(issues[0].column).to.equal(7)
        })

        it("recovers from a missing colon", () => {
            const { value, issues } = parseJson('{"a" 1}')
            expect(value).to.eql({ a: 1 })
            expect(issues).to.have.lengthOf(1)
            expect(issues[0].line).to.equal(1)
            expect(issues[0].column).to.equal(6)
            expect(issues[0].message).to.contain("':'")
        })

        it("accepts single-quoted strings but reports them", () => {
            const { value, issues } = parseJson("{ a: 'x' }")
            expect(value).to.eql({ a: "x" })
            expect(issues).to.have.lengthOf(2)
            expect(issues[0].message).to.contain("Unquoted key 'a'")
            expect(issues[1].message).to.contain("Single-quoted")
        })

        it("accepts unquoted keys but reports them", () => {
            const { value, issues } = parseJson("{ a: 1 }")
            expect(value).to.eql({ a: 1 })
            expect(issues).to.have.lengthOf(1)
            expect(issues[0].line).to.equal(1)
            expect(issues[0].column).to.equal(3)
            expect(issues[0].message).to.contain("Unquoted key 'a'")
        })

        it("recovers from line and block comments, reporting them with position", () => {
            const { value, issues } = parseJson('// intro\n{\n  /* inline */ "a": 1\n}')
            expect(value).to.eql({ a: 1 })
            expect(issues.map(i => `${i.line}:${i.column}`)).to.eql(["1:1", "3:3"])
        })

        it("recovers from a missing closing brace at the end of the input", () => {
            const { value, issues } = parseJson('{"a": 1')
            expect(value).to.eql({ a: 1 })
            expect(issues).to.have.lengthOf(1)
            expect(issues[0].message).to.contain("missing '}'")
            expect(issues[0].line).to.equal(1)
            expect(issues[0].column).to.equal(8)
        })

        it("recovers from a missing closing bracket at the end of the input", () => {
            const { value, issues } = parseJson("[1, 2")
            expect(value).to.eql([1, 2])
            expect(issues).to.have.lengthOf(1)
            expect(issues[0].message).to.contain("missing ']'")
        })

        it("recovers from unknown literals with a best-effort value", () => {
            const { value, issues } = parseJson('{"a": tru, "b": nul}')
            expect(value).to.eql({ a: true, b: null })
            expect(issues.map(i => i.message)).to.eql(["Unknown literal 'tru'", "Unknown literal 'nul'"])
        })

        it("reports invalid numbers but recovers their value where possible", () => {
            const { value, issues } = parseJson('{"a": 01, "b": .5, "c": +2, "d": 1.}')
            expect(value).to.eql({ a: 1, b: 0.5, c: 2, d: 1 })
            expect(issues).to.have.lengthOf(4)
            expect(issues.map(i => i.line)).to.eql([1, 1, 1, 1])
            expect(issues.map(i => i.column)).to.eql([7, 16, 25, 34])
        })

        it("recovers from an unterminated string", () => {
            const { value, issues } = parseJson('{"a": "oops')
            expect(value).to.eql({ a: "oops" })
            expect(issues).to.have.lengthOf(2)
            expect(issues[0].message).to.contain("Unterminated string")
            expect(issues[0].line).to.equal(1)
            expect(issues[0].column).to.equal(7)
            expect(issues[1].message).to.contain("missing '}'")
            expect(issues[1].line).to.equal(1)
            expect(issues[1].column).to.equal(12)
        })

        it("reports an invalid escape sequence but keeps the escaped character", () => {
            const { value, issues } = parseJson('"a\\qb"')
            expect(value).to.equal("aqb")
            expect(issues).to.have.lengthOf(1)
            expect(issues[0].message).to.contain("Invalid escape sequence '\\q'")
            expect(issues[0].line).to.equal(1)
            expect(issues[0].column).to.equal(4)
        })

        it("reports an unexpected character and skips it", () => {
            const { value, issues } = parseJson("[1, @, 2]")
            expect(value).to.eql([1, 2])
            expect(issues).to.have.lengthOf(1)
            expect(issues[0].message).to.contain("Unexpected character '@'")
            expect(issues[0].line).to.equal(1)
            expect(issues[0].column).to.equal(5)
        })

        it("reports empty input", () => {
            const { value, issues } = parseJson("   ")
            expect(value).to.equal(null)
            expect(issues).to.have.lengthOf(1)
            expect(issues[0].message).to.contain("Empty input")
            expect(issues[0].line).to.equal(1)
            expect(issues[0].column).to.equal(4)
        })

        it("reports content after the top-level value", () => {
            const { value, issues } = parseJson('{"a": 1} {"b": 2}')
            expect(value).to.eql({ a: 1 })
            expect(issues).to.have.lengthOf(1)
            expect(issues[0].message).to.contain("after the top-level JSON value")
            expect(issues[0].line).to.equal(1)
            expect(issues[0].column).to.equal(10)
        })

        it("reports issues on the correct line and column in multi-line input", () => {
            const { issues } = parseJson('{\n    "a": 1,\n    "b": 2,\n}')
            expect(issues).to.have.lengthOf(1)
            expect(issues[0].line).to.equal(4)
            expect(issues[0].column).to.equal(1)
        })
    })
})
