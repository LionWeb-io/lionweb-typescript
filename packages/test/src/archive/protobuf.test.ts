import { convertJsonChunkToPBChunk, decodeChunk, encodeChunk } from "@lionweb/archive"

import { LionWebJsonChunk } from "@lionweb/json"
import { bobsLibrary, libraryLanguage, readBytes, withoutEmptyFeatures } from "./helpers.js"
import { expect } from "chai"


/** A chunk exercising nulls, multiple languages, annotations and references without target or resolve info. */
const chunk2024: LionWebJsonChunk = {
    serializationFormatVersion: "2024.1",
    languages: [
        { key: "lang-a", version: "1" },
        { key: "lang-b", version: "2" }
    ],
    nodes: [
        {
            id: "root",
            classifier: { language: "lang-a", version: "1", key: "Root" },
            properties: [
                { property: { language: "lang-a", version: "1", key: "name" }, value: "the root" },
                { property: { language: "lang-a", version: "1", key: "description" }, value: null },
                { property: { language: "lang-a", version: "1", key: "empty" }, value: "" }
            ],
            containments: [
                { containment: { language: "lang-a", version: "1", key: "children" }, children: ["child-1", "child-2"] },
                { containment: { language: "lang-a", version: "1", key: "none" }, children: [] }
            ],
            references: [],
            annotations: ["note"],
            parent: null
        },
        {
            id: "child-1",
            classifier: { language: "lang-a", version: "1", key: "Child" },
            properties: [],
            containments: [],
            references: [
                {
                    reference: { language: "lang-a", version: "1", key: "target" },
                    targets: [
                        { reference: "child-2", resolveInfo: "second" },
                        { reference: "child-2", resolveInfo: null },
                        { reference: null, resolveInfo: "unresolved" }
                    ]
                }
            ],
            annotations: [],
            parent: "root"
        },
        {
            id: "child-2",
            classifier: { language: "lang-a", version: "1", key: "Child" },
            properties: [],
            containments: [],
            references: [],
            annotations: [],
            parent: "root"
        },
        {
            id: "note",
            classifier: { language: "lang-b", version: "2", key: "Note" },
            properties: [{ property: { language: "lang-b", version: "2", key: "text" }, value: "remember: ünïcödé ✓" }],
            containments: [],
            references: [],
            annotations: [],
            parent: "root"
        }
    ]
}

describe("protobuf encoding of chunks", () => {
    it("decodes a chunk encoded by LionWeb Java", () => {
        expect(decodeChunk(readBytes("src/archive/fixtures/jvm/bobslibrary.binpb"))).to.deep.equal(withoutEmptyFeatures(bobsLibrary))
    })

    it("round-trips an instance chunk", () => {
        expect(decodeChunk(encodeChunk(bobsLibrary))).to.deep.equal(bobsLibrary)
    })

    it("round-trips a language chunk", () => {
        expect(decodeChunk(encodeChunk(libraryLanguage))).to.deep.equal(libraryLanguage)
    })

    it("round-trips a 2024.1 chunk with nulls, annotations and unresolved references", () => {
        expect(decodeChunk(encodeChunk(chunk2024))).to.deep.equal(chunk2024)
    })

    it("round-trips an empty chunk", () => {
        const chunk: LionWebJsonChunk = { serializationFormatVersion: "2023.1", languages: [], nodes: [] }
        expect(decodeChunk(encodeChunk(chunk))).to.deep.equal(chunk)
    })

    it("omits empty features when asked, as LionWeb Java does", () => {
        const jvmDecoded = decodeChunk(readBytes("src/archive/fixtures/jvm/bobslibrary.binpb"))
        expect(decodeChunk(encodeChunk(bobsLibrary, { omitEmptyFeatures: true }))).to.deep.equal(jvmDecoded)
        expect(decodeChunk(encodeChunk(chunk2024, { omitEmptyFeatures: true }))).to.deep.equal(withoutEmptyFeatures(chunk2024))
    })

    it("keeps empty features by default", () => {
        const pbChunk = convertJsonChunkToPBChunk(chunk2024)
        expect(pbChunk.nodes[0].properties.length).to.equal(3)
        expect(pbChunk.nodes[0].containments.length).to.equal(2)
        const pbChunkWithoutEmptyFeatures = convertJsonChunkToPBChunk(chunk2024, { omitEmptyFeatures: true })
        expect(pbChunkWithoutEmptyFeatures.nodes[0].properties.length).to.equal(2)
        expect(pbChunkWithoutEmptyFeatures.nodes[0].containments.length).to.equal(1)
    })

    it("interns each string, language and meta-pointer once", () => {
        const pbChunk = convertJsonChunkToPBChunk(chunk2024)
        expect(new Set(pbChunk.internedStrings).size).to.equal(pbChunk.internedStrings.length)
        expect(pbChunk.internedLanguages.length).to.equal(2)
        // Root, name, description, empty, children, none, Child, target, Note, text
        expect(pbChunk.internedMetaPointers.length).to.equal(10)
    })
})
