import { ConceptModifier, LanguageFactory } from "@lionweb/core"
import { concatenator, lastOf } from "@lionweb/ts-utils"


import { expect } from "chai"

describe("M3 types", () => {
    it("factory performs auto-containment, but also prevents duplication", () => {
        const factory = new LanguageFactory("TestLanguage", "0", concatenator("-"), lastOf)
        const { language } = factory

        const concept = factory.concept("Concept", ConceptModifier.concrete)
        expect(language.entities.length).to.equal(1)
        language.havingEntities(concept)
        expect(language.entities.length).to.equal(1)

        const containment = factory.containment(concept, "containment")
        expect(concept.features.length).to.equal(1)
        concept.havingFeatures(containment)
        expect(concept.features.length).to.equal(1)

        const enumeration = factory.enumeration("enumeration")
        const literal = factory.enumerationLiteral(enumeration, "literal")
        expect(enumeration.literals.length).to.equal(1)
        enumeration.havingLiterals(literal)
        expect(enumeration.literals.length).to.equal(1)

        const baseLanguage = new LanguageFactory("BaseLanguage", "0", concatenator("-"), lastOf).language
        expect(language.dependsOn).to.deep.equal([])
        language.dependingOn(baseLanguage)
        expect(language.dependsOn).to.deep.equal([baseLanguage])
        language.dependingOn(baseLanguage)
        expect(language.dependsOn).to.deep.equal([baseLanguage])
    })
})

