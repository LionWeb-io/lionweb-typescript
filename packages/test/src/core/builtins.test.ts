import { allLionWebVersions, checkReferences, issuesLanguage } from "@lionweb/core"

import { logIssues, logUnresolvedReferences } from "../test-utils/test-helpers.js"
import { expect } from "chai"


for (const lionWebVersion of allLionWebVersions) {
   const lioncoreBuiltins = lionWebVersion.builtinsFacade.language

    describe(`check the LionCore built-in language in version ${lionWebVersion.serializationFormatVersion}`, () => {

        it("check for unresolved references", () => {
            const unresolvedReferences = checkReferences(lioncoreBuiltins)
            logUnresolvedReferences(unresolvedReferences)
            expect(unresolvedReferences, "number of expected unresolved references — see above for the locations").to.deep.equal([])
        })

        it("check constraints", () => {
            const issues = issuesLanguage(lioncoreBuiltins)
            logIssues(issues)
            expect(issues, "number of expected constraint violations — see above for the issues").to.deep.equal([])
        })

    })

}

