import {
    deserializeLanguagesFrom,
    deserializerWith,
    DynamicNode,
    dynamicWriter,
    nameBasedClassifierDeducerFor,
    serializeLanguagesFor,
    serializerWith
} from "@lionweb/core"

import { libraryModel, libraryReader, libraryWriter } from "../instances/library.js"
import { libraryLanguage } from "../languages/library.js"

import { expect } from "chai"


describe("Library test model", () => {
    it("[de-]serialize example library", () => {
        const serializationChunk = serializerWith({ reader: libraryReader })(libraryModel)
        // TODO  ensure that serialization does not produce key-value pairs with value === undefined
        const deserialization = deserializerWith({ writer: libraryWriter, languages: [libraryLanguage] })(serializationChunk)
        expect(deserialization).to.deep.equal(libraryModel)
    })

    it(`"dynamify" example library through serialization and deserialization using the DynamicNode facades`, () => {
        const serializationChunk = serializerWith({ reader: libraryReader })(libraryModel)
        const dynamification = deserializerWith({ writer: dynamicWriter, languages: [libraryLanguage] })(serializationChunk)
        expect(dynamification.length).to.deep.equal(2)
        const lookup = nameBasedClassifierDeducerFor(libraryLanguage)
        expect(dynamification[0].classifier).to.deep.equal(lookup("Library"))
        expect(dynamification[1].classifier).to.deep.equal(lookup("GuideBookWriter"))
        const [library, writer] = dynamification
        const books = library.settings["books"] as DynamicNode[]
        expect(books.length).to.deep.equal(1)
        const book = books[0]
        expect(book.classifier).to.deep.equal(lookup("Book"))
        expect(book.settings["author"]).to.deep.equal(writer)
    })
})

describe("Library test metamodel", () => {
    it("serialize it", () => {
        const serializationChunk = serializeLanguagesFor({ languages: [libraryLanguage] })
        const deserialization = deserializeLanguagesFrom({ serializationChunk })
        expect(deserialization.length).to.deep.equal(1)
        expect(deserialization[0]).to.deep.equal(libraryLanguage)
    })
})

