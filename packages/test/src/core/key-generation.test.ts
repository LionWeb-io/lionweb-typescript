import { ConceptModifier, LanguageFactory, LionWebVersions } from "@lionweb/core"
import { concatenator } from "@lionweb/ts-utils"


import { expect } from "chai"


describe("key generation", () => {
    it("based on qualified name", () => {
        const factory = new LanguageFactory("FormLanguage", "1", concatenator("-"), concatenator("-"))

        const form = factory.concept("Form", ConceptModifier.concrete)

        expect(form.key).to.equal("FormLanguage-Form")

        const size = factory.property(form, "size").ofType(LionWebVersions.v2023_1.builtinsFacade.primitiveTypes.integerDataType)

        expect(size.key).to.equal("FormLanguage-Form-size")
    })
})

