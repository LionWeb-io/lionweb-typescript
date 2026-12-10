import { deserializeLanguagesFrom, Enumeration, serializeLanguagesFor } from "@lionweb/core"

import { languageWithEnum } from "../languages/with-enum.js"

import { expect } from "chai"

describe("Language-with-enum test model", () => {
    it("roundtrip persistence of M2", () => {
        const serializationChunk = serializeLanguagesFor({ languages: [languageWithEnum] })
        const deserialization = deserializeLanguagesFrom({ serializationChunk })
        expect(deserialization.length).to.deep.equal(1)
        expect(deserialization[0]).to.deep.equal(languageWithEnum)
        const language = deserialization[0]
        const enum_ = language.entities[0]
        expect(enum_ instanceof Enumeration).to.deep.equal(true)
        expect((enum_ as Enumeration).literals.length).to.deep.equal(2)
    })
})
