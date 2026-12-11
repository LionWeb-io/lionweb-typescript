import {
    checkReferences,
    deserializeLanguagesFrom,
    issuesLanguage,
    LionWebVersions,
    serializeLanguagesFor
} from "@lionweb/core"
import { languageAsText } from "@lionweb/utilities"


import { logIssues, logUnresolvedReferences } from "../test-utils/test-helpers.js"
import { expect } from "chai"

const lioncore = LionWebVersions.v2023_1.lioncoreFacade.language

describe("meta-circularity (LionCore)", () => {
    it("check for unresolved references", () => {
        const unresolvedReferences = checkReferences(lioncore)
        logUnresolvedReferences(unresolvedReferences)
        expect(unresolvedReferences, "number of expected unresolved references -- see above for the locations").to.deep.equal([])
    })

    it("check constraints", () => {
        const issues = issuesLanguage(lioncore)
        // TODO  find out why computing issues is slow for a small language like LionCore
        logIssues(issues)
        expect(issues, "number of expected constraint violations -- see above for the issues").to.deep.equal([])
    })

    it("deserialize LionCore", async () => {
        const serializationChunk = serializeLanguagesFor({ languages: [lioncore] })
        const deserialization = deserializeLanguagesFrom({ serializationChunk })
        expect(deserialization.length).to.deep.equal(1)
        const language = deserialization[0]
        expect(languageAsText(language)).to.deep.equal(languageAsText(lioncore))
        // deepEqual on object-level is not good enough (- maybe because of class JIT'ing?):
        // expect(deserialization).to.deep.equal(lioncore)
        // TODO  implement proper equality/comparison
    })
})
