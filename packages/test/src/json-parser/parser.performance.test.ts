import { type JsonParseResult, parseJsonWithErrorRecoveryAndReporting } from "@lionweb/json-parser"
import { expect } from "chai"
import { performance } from "node:perf_hooks"

/**
 * Performance (“smoke”) tests for {@link parseJsonWithErrorRecoveryAndReporting}, compared against native `JSON.parse`.
 *
 * Next to correctness, each test computes the *factor* between the average duration of `parseJson`
 * and of native `JSON.parse` on the same (or equivalently-sized) input, and asserts it stays below
 * {@link maxFactor}.  A factor (rather than an absolute time budget) is machine-independent;
 * the threshold is generous enough to avoid flakiness, but catches algorithmic regressions
 * (e.g. accidental quadratic behavior, which would push the factor into the thousands).
 * The measured durations and the factor are logged, so they're visible in the test output.
 */

const numberOfEntries = 100_000

/** The maximum allowed factor between `parseJson` and native `JSON.parse` (observed: ~7x). */
const maxFactor = 50

/** @return `numberOfEntries` deterministically generated entries. */
const generateEntries = () => {
    const entries: { id: string, name: string, value: number, flag: boolean }[] = []
    for (let i = 0; i < numberOfEntries; i++) {
        entries.push({ id: `node-${i}`, name: `Node ${i}`, value: i * 1.5, flag: i % 2 === 0 })
    }
    return entries
}

/** @return the average duration in milliseconds per call of `fn`, measured over enough calls to take at least ~`minDurationMs` in total (to reduce timing noise). */
const averageDurationMs = (fn: () => unknown, minDurationMs = 50): number => {
    const start = performance.now()
    let calls = 0
    let durationMs = 0
    do {
        fn()
        calls++
        durationMs = performance.now() - start
    } while (durationMs < minDurationMs)
    return durationMs / calls
}

/**
 * @return the last result of `parseJson(text)`, the average durations (in ms) of `parseJson(text)` and of
 * native `JSON.parse(nativeText)`, and the factor between those durations.
 */
const compareWithNative = (text: string, nativeText: string = text) => {
    let result!: JsonParseResult
    const parseJsonMs = averageDurationMs(() => {
        result = parseJsonWithErrorRecoveryAndReporting(text)
    })
    const nativeMs = averageDurationMs(() => JSON.parse(nativeText))
    return { result, parseJsonMs, nativeMs, factor: parseJsonMs / nativeMs }
}

const logComparison = (label: string, { parseJsonMs, nativeMs, factor }: { parseJsonMs: number, nativeMs: number, factor: number }) =>
    console.log(`    ${label}: parseJson ${parseJsonMs.toFixed(2)}ms vs JSON.parse ${nativeMs.toFixed(2)}ms => factor ${factor.toFixed(2)}x`)


describe("parseJson performance (vs native JSON.parse)", () => {

    it("parses a large valid document (100k objects, ~7MB) with a factor below maxFactor, without issues", () => {
        const text = JSON.stringify(generateEntries())
        const comparison = compareWithNative(text)
        logComparison(`parseJson(100k objects, ${(text.length / 1e6).toFixed(1)}MB)`, comparison)

        expect(comparison.result.issues).to.deep.equal([])
        expect(comparison.result.value as unknown[]).to.have.lengthOf(numberOfEntries)
        expect(comparison.factor).to.be.below(maxFactor)
    })

    it("parses a deeply nested document (depth 2000) with a factor below maxFactor, without issues", () => {
        const depth = 2_000
        const text = "[".repeat(depth) + "]".repeat(depth)
        const comparison = compareWithNative(text)
        logComparison(`parseJson(depth ${depth})`, comparison)

        expect(comparison.result.issues).to.deep.equal([])
        let actualDepth = 0
        for (let value: unknown = comparison.result.value; Array.isArray(value); value = value[0]) {
            actualDepth++
        }
        expect(actualDepth).to.equal(depth)
        expect(comparison.factor).to.be.below(maxFactor)
    })

    it("parses a large document with a recoverable error per element (~100k issues) with a factor below maxFactor", () => {
        const entries = generateEntries()
        const validText = JSON.stringify(entries)
        // a double comma between every element: one reported issue per element, and all elements still recovered:
        const invalidText = "[" + entries.map((entry) => JSON.stringify(entry)).join(",,") + "]"
        // (native JSON.parse can't parse the invalid text, so compare against the valid equivalent of the same size:)
        const comparison = compareWithNative(invalidText, validText)
        logComparison("parseJson(100k objects, ~100k issues)", comparison)

        expect(comparison.result.issues).to.have.lengthOf(numberOfEntries - 1)
        expect(comparison.result.value as unknown[]).to.have.lengthOf(numberOfEntries)
        expect(comparison.factor).to.be.below(maxFactor)
    })

})
