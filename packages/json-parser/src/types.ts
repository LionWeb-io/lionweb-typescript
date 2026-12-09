/**
 * Type def. for a problem encountered while parsing JSON text.
 * The parser recovers from the problem and continues parsing,
 * so a parse result can contain multiple issues.
 */
export type JsonParseIssue = {
    /**
     * Human-readable description of the problem.
     */
    message: string
    /**
     * 1-based line number at which the problem was detected.
     */
    line: number
    /**
     * 1-based column number at which the problem was detected.
     */
    column: number
}

/**
 * Type def. for the result of parsing JSON text with {@link parseJsonWithErrorRecoveryAndReporting}.
 */
export type JsonParseResult = {
    /**
     * The parsed value.
     * When issues were reported, this is a best-effort value recovered from the erroneous input
     * (`null` if no value could be recovered at all).
     */
    value: unknown
    /**
     * All problems encountered while parsing, in the order in which they occurred.
     * Empty when the input is valid JSON.
     */
    issues: JsonParseIssue[]
}

