import { decodeChunk, encodeChunk, loadArchive, LoadProgress } from "@lionweb/archive"

import { bobsLibrary, libraryLanguage, readBytes, zipOf } from "./helpers.js"
import { expect } from "chai"


describe("loading of archives", () => {
    it("loads a LionWeb Archive written by LionWeb Java", async () => {
        const archive = await loadArchive(readBytes("src/archive/fixtures/jvm/bobslibrary.lwa"))
        expect(archive.layout).to.equal("lwa")
        expect(archive.lionWebVersion).to.equal("2023.1")
        expect(archive.languages.map(({ name, format }) => ({ name, format }))).to.deep.equal([{ name: "languages/library.binpb", format: "binpb" }])
        expect(archive.partitions.map(({ name, format }) => ({ name, format }))).to.deep.equal([{ name: "partitions/bl.binpb", format: "binpb" }])
        expect(archive.partitions[0].chunk).to.deep.equal(decodeChunk(readBytes("src/archive/fixtures/jvm/bobslibrary.binpb")))
        expect(archive.languages[0].chunk.nodes[0].id).to.equal(libraryLanguage.nodes[0].id)
        expect(archive.otherFiles).to.deep.equal([])
        expect(archive.diagnostics).to.deep.equal([])
    })

    it("loads an archive in the snapshot layout, with JSON and protobuf chunks and other files", async () => {
        const data = await zipOf({
            "library.json": JSON.stringify(bobsLibrary),
            "nested/language.binpb": encodeChunk(libraryLanguage),
            "README.md": "# An archive"
        })
        const archive = await loadArchive(data)
        expect(archive.layout).to.equal("snapshot")
        expect(archive.lionWebVersion).to.be.undefined
        expect(archive.languages).to.deep.equal([])
        expect(archive.partitions).to.deep.equal([
            { name: "library.json", format: "json", chunk: bobsLibrary },
            { name: "nested/language.binpb", format: "binpb", chunk: libraryLanguage }
        ])
        expect(archive.otherFiles).to.deep.equal(["README.md"])
        expect(archive.diagnostics).to.deep.equal([])
    })

    it("accepts an ArrayBuffer, a Uint8Array and a Blob", async () => {
        const data = await zipOf({ "library.json": JSON.stringify(bobsLibrary) })
        const arrayBuffer = data.buffer.slice(data.byteOffset, data.byteOffset + data.byteLength) as ArrayBuffer
        for (const input of [data, arrayBuffer, new Blob([arrayBuffer])]) {
            expect((await loadArchive(input)).partitions.length).to.equal(1)
        }
    })

    it("reports entries that cannot be read, and loads the others", async () => {
        const data = await zipOf({
            "broken.json": "{ not JSON",
            "broken.binpb": new Uint8Array([0xff, 0xff, 0xff]),
            "invalid.json": JSON.stringify({ ...bobsLibrary, serializationFormatVersion: "2022.1" }),
            "library.json": JSON.stringify(bobsLibrary)
        })
        const archive = await loadArchive(data)
        expect(archive.partitions.map(entry => entry.name)).to.deep.equal(["library.json"])
        expect(archive.diagnostics.map(({ severity, entry }) => ({ severity, entry }))).to.deep.equal([
                { severity: "error", entry: "broken.json" },
                { severity: "error", entry: "broken.binpb" },
                { severity: "error", entry: "invalid.json" }
            ])
        expect(archive.diagnostics[2].message).to.equal("Unsupported LionWeb serialization format version: 2022.1")
    })

    it("skips validation when asked", async () => {
        const data = await zipOf({ "invalid.json": JSON.stringify({ ...bobsLibrary, serializationFormatVersion: "2022.1" }) })
        const archive = await loadArchive(data, { validate: false })
        expect(archive.partitions.length).to.equal(1)
        expect(archive.diagnostics).to.deep.equal([])
    })

    it("reports progress", async () => {
        const data = await zipOf({ "a.json": JSON.stringify(bobsLibrary), "b.json": JSON.stringify(bobsLibrary), "c.txt": "" })
        const progress: LoadProgress[] = []
        await loadArchive(data, { onProgress: p => progress.push(p) })
        expect(progress).to.deep.equal([
            { processed: 0, total: 2 },
            { processed: 1, total: 2, currentEntry: "a.json" },
            { processed: 2, total: 2, currentEntry: "b.json" }
        ])
    })

    it("reads a LionWeb Archive according to its layout", async () => {
        const data = await zipOf({
            "METADATA/Metadata.properties": "#a comment\nLionWeb-Version=2023.1\n",
            "languages/library.binpb": encodeChunk(libraryLanguage),
            "partitions/bl.binpb": encodeChunk(bobsLibrary),
            "elsewhere.binpb": encodeChunk(bobsLibrary)
        })
        const archive = await loadArchive(data)
        expect(archive.layout).to.equal("lwa")
        expect(archive.lionWebVersion).to.equal("2023.1")
        expect(archive.languages.map(entry => entry.name)).to.deep.equal(["languages/library.binpb"])
        expect(archive.partitions.map(entry => entry.name)).to.deep.equal(["partitions/bl.binpb"])
        expect(archive.otherFiles).to.deep.equal(["elsewhere.binpb"])
        expect(archive.diagnostics).to.deep.equal([])
    })

    it("warns about a LionWeb Archive without version, or with chunks of another version", async () => {
        const withoutVersion = await loadArchive(
            await zipOf({ "metadata/metadata.properties": "", "partitions/bl.binpb": encodeChunk(bobsLibrary) })
        )
        expect(withoutVersion.lionWebVersion).to.be.undefined
        expect(withoutVersion.diagnostics).to.deep.equal([
            { severity: "warning", entry: "metadata/metadata.properties", message: "No LionWeb-Version property in the archive metadata" }
        ])

        const otherVersion = await loadArchive(
            await zipOf({ "metadata/metadata.properties": "LionWeb-Version=2024.1", "partitions/bl.binpb": encodeChunk(bobsLibrary) })
        )
        expect(otherVersion.partitions.length).to.equal(1)
        expect(otherVersion.diagnostics).to.deep.equal([
            {
                severity: "warning",
                entry: "partitions/bl.binpb",
                message: "Serialization format version 2023.1 differs from the archive's LionWeb-Version 2024.1"
            }
        ])
    })
})
