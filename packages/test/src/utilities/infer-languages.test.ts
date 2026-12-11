import { Language, serializeLanguagesFor, serializerWith } from "@lionweb/core"
import {
    deriveLikelyPropertyName,
    inferLanguagesFromSerializationChunk,
    sortedSerializationChunk
} from "@lionweb/utilities"

import { libraryModel, libraryReader } from "../instances/library.js"
import { multiModel, multiReader } from "../instances/multi.js"
import { minimalLibraryLanguage } from "../languages/minimal-library.js"
import { multiLanguage } from "../languages/multi.js"

import { expect } from "chai"


describe("inferLanguagesFromChunk", () => {
    const assertLanguagesAreEqual = (language1: Language, language2: Language) => {
        const asSortedJson = (language: Language) => sortedSerializationChunk(serializeLanguagesFor({ languages: [language] }), true)
        expect(asSortedJson(language1)).to.deep.equal(asSortedJson(language2))
    }
    it("should correctly infer the minimal library language from the instance", () => {
        const serializationChunk = serializerWith({ reader: libraryReader })(libraryModel)

        const languages = inferLanguagesFromSerializationChunk(serializationChunk)
        expect(languages.length).to.equal(1)
        const inferredLanguage = languages[0]

        assertLanguagesAreEqual(inferredLanguage, minimalLibraryLanguage)
    })

    it("should correctly infer the multi language from the instance", () => {
        const serializationChunk = serializerWith({ reader: multiReader })(multiModel)

        const languages = inferLanguagesFromSerializationChunk(serializationChunk)
        expect(languages.length).to.equal(2)
        const inferredMultiLanguage = languages[0]
        const inferredLibraryLanguage = languages[1]

        // we can't infer the language dependency, so we (have to) do it manually:
        inferredMultiLanguage.dependingOn(inferredLibraryLanguage)

        assertLanguagesAreEqual(inferredLibraryLanguage, minimalLibraryLanguage)
        assertLanguagesAreEqual(inferredMultiLanguage, multiLanguage)
    })
})

describe("deriveLikelyPropertyName", () => {
    describe("for supported formats", () => {
        ["-", "_"].forEach(separator => {
            const propertyKey = ["languageKey", "classifierKey", "propertyKey"].join(separator)
            it(`should derive the property name when using separator '${separator}'`, () => {
                expect(deriveLikelyPropertyName(propertyKey)).to.equal("propertyKey")
            })
        })
    })

    describe("for unsupported formats", () => {
        const propertyKey = "classifierKey$propertyKey"
        it("should return the entire key", () => {
            expect(deriveLikelyPropertyName(propertyKey)).to.equal(propertyKey)
        })
    })
})
