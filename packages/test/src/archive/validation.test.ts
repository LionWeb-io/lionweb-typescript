import { validateChunk } from "@lionweb/archive"

import { bobsLibrary } from "./helpers.js"
import { expect } from "chai"


/** @return a copy of the Bob's library chunk, to be changed freely. */
const bobsLibraryCopy = () => structuredClone(bobsLibrary)

describe("validation of chunks", () => {
    it("accepts a valid 2023.1 chunk", () => {
        expect(() => validateChunk(bobsLibrary)).to.not.throw()
    })

    it("accepts a valid 2024.1 chunk", () => {
        expect(() => validateChunk({ ...bobsLibrary, serializationFormatVersion: "2024.1" })).to.not.throw()
    })

    it("accepts a valid 2026.1 chunk", () => {
        expect(() => validateChunk({ ...bobsLibrary, serializationFormatVersion: "2026.1" })).to.not.throw()
    })

    it("rejects values that are not chunks", () => {
        expect(() => validateChunk(null)).to.throw("Expected a LionWeb chunk")
        expect(() => validateChunk("chunk")).to.throw("Expected a LionWeb chunk")
        expect(() => validateChunk({ serializationFormatVersion: "2023.1" })).to.throw("missing nodes/languages")
    })

    it("rejects an unsupported serialization format version", () => {
        expect(() => validateChunk({ ...bobsLibrary, serializationFormatVersion: "2022.1" })).to.throw("Unsupported LionWeb serialization format version: 2022.1")
    })

    it("rejects duplicate node IDs", () => {
        const chunk = bobsLibraryCopy()
        chunk.nodes.push(chunk.nodes[0])
        expect(() => validateChunk(chunk)).to.throw("Duplicate node ID in chunk: bl")
    })

    it("rejects malformed nodes and features", () => {
        const withoutId = bobsLibraryCopy()
        Reflect.deleteProperty(withoutId.nodes[0], "id")
        expect(() => validateChunk(withoutId)).to.throw("Invalid LionWeb node")

        const badProperty = bobsLibraryCopy()
        Object.assign(badProperty.nodes[0].properties[0], { value: 42 })
        expect(() => validateChunk(badProperty)).to.throw("Invalid property on bl")

        const badChildren = bobsLibraryCopy()
        Object.assign(badChildren.nodes[0].containments[0], { children: [1] })
        expect(() => validateChunk(badChildren)).to.throw("Invalid containment on bl")
    })
})
