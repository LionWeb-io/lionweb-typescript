import { deserializeLanguagesFrom, LionWebVersions, serializeLanguagesFor, StructuredDataType } from "@lionweb/core"

import { languageWithSDTs } from "../languages/with-SDTs.js"

import { expect } from "chai"

describe("Language-with-SDTs", () => {

    it("roundtrip persistence of M2", () => {
        const serialization = serializeLanguagesFor({ lionWebVersion: LionWebVersions.v2024_1, languages: [languageWithSDTs] })
        const deserialization = deserializeLanguagesFrom({ lionWebVersion: LionWebVersions.v2024_1, serializationChunk: serialization })
        expect(deserialization.length).to.deep.equal(1)
        expect(deserialization[0]).to.deep.equal(languageWithSDTs)
        const language = deserialization[0]
        const entity1 = language.entities[1]
        expect(entity1 instanceof StructuredDataType).to.be.true
        const sdt1 = entity1 as StructuredDataType
        expect(sdt1.name).to.deep.equal("Amount")
        expect(sdt1.fields.length).to.deep.equal(3)
        const field1 = sdt1.fields[0]
        expect(field1.name).to.deep.equal("value")
        expect(field1.type).to.deep.equal(LionWebVersions.v2024_1.builtinsFacade.primitiveTypes.integerDataType)
    })

})

