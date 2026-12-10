import { ArchiveEntry, encodeChunk, loadArchive, saveArchive } from "@lionweb/archive"

import {
    bobsLibrary,
    fileNamesIn,
    libraryLanguage,
    readBytes,
    textOfFileIn,
    withoutEmptyFeatures,
    zipOf
} from "./helpers.js"
import { expect } from "chai"


describe("saving of archives", () => {
    it("saves an archive in the snapshot layout that loads back the same", async () => {
        const original = await loadArchive(
            await zipOf({
                "library.json": JSON.stringify(bobsLibrary),
                "language.binpb": encodeChunk(libraryLanguage),
                "README.md": "# Hi"
            })
        )
        const saved = await saveArchive({
            partitions: original.partitions.map(partition => ({ copy: partition })),
            carryOtherFilesFrom: [original],
            type: "uint8array"
        })
        const reloaded = await loadArchive(saved)
        expect(reloaded.layout).to.equal("snapshot")
        expect(reloaded.partitions).to.deep.equal(original.partitions)
        expect(reloaded.otherFiles).to.deep.equal(["README.md"])
        expect(await textOfFileIn(saved, "README.md")).to.equal("# Hi")
    })

    it("copies the stored bytes of copied partitions, and encodes the others", async () => {
        const original = await loadArchive(await zipOf({ "a.binpb": encodeChunk(bobsLibrary), "b.json": JSON.stringify(bobsLibrary) }))
        // Changing a chunk after loading it breaks the contract of copying: it shows which partitions are copied.
        original.partitions.forEach(partition => (partition.chunk.nodes[0].id = "changed"))
        const [a, b] = original.partitions
        const reloaded = await loadArchive(await saveArchive({ partitions: [{ copy: a }, b], type: "uint8array" }), { validate: false })
        expect(reloaded.partitions[0].chunk.nodes[0].id).to.equal("bl")
        expect(reloaded.partitions[1].chunk.nodes[0].id).to.equal("changed")
    })

    it("encodes new partitions in their format, keeping empty features by default", async () => {
        const partitions: ArchiveEntry[] = [
            { name: "library.binpb", format: "binpb", chunk: bobsLibrary },
            { name: "language.json", format: "json", chunk: libraryLanguage }
        ]
        const reloaded = await loadArchive(await saveArchive({ partitions, type: "uint8array" }))
        expect(reloaded.partitions).to.deep.equal(partitions)
    })

    it("makes names unique, and renames copied partitions when asked", async () => {
        const [library] = (await loadArchive(await zipOf({ "library.json": JSON.stringify(bobsLibrary) }))).partitions
        const saved = await saveArchive({
            partitions: [
                { copy: library },
                { copy: library },
                { copy: library, name: "Library.json" },
                { copy: library, name: "renamed.json" }
            ],
            type: "uint8array"
        })
        expect(await fileNamesIn(saved)).to.deep.equal(["library.json", "library-2.json", "Library-3.json", "renamed.json"])
    })

    it("saves a LionWeb Archive equivalent to the one written by LionWeb Java", async () => {
        const saved = await saveArchive({
            layout: "lwa",
            languages: [{ name: "library-language.json", format: "json", chunk: libraryLanguage }],
            partitions: [{ name: "bobslibrary.json", format: "json", chunk: bobsLibrary }],
            type: "uint8array"
        })
        expect(await fileNamesIn(saved)).to.deep.equal(["metadata/metadata.properties", "languages/library.binpb", "partitions/bl.binpb"])
        expect(await textOfFileIn(saved, "metadata/metadata.properties")).to.equal("LionWeb-Version=2023.1\n")

        const reloaded = await loadArchive(saved)
        const byJava = await loadArchive(readBytes("src/archive/fixtures/jvm/bobslibrary.lwa"))
        expect(reloaded.layout).to.equal("lwa")
        expect(reloaded.lionWebVersion).to.equal("2023.1")
        expect(reloaded.partitions).to.deep.equal(byJava.partitions)
        expect(reloaded.partitions[0].chunk).to.deep.equal(withoutEmptyFeatures(bobsLibrary))
        expect(reloaded.languages).to.deep.equal(byJava.languages)
        expect(reloaded.diagnostics).to.deep.equal([])
    })

    it("stores the entries of a LionWeb Archive without compression by default, as LionWeb Java does", async () => {
        const saved = await saveArchive({
            layout: "lwa",
            partitions: [{ name: "x.json", format: "json", chunk: bobsLibrary }],
            type: "uint8array"
        })
        // Only an uncompressed entry holds the encoded chunk verbatim:
        const encoded = encodeChunk(bobsLibrary, { omitEmptyFeatures: true })
        expect(Buffer.from(saved).includes(Buffer.from(encoded))).to.be.true
    })

    it("converts a LionWeb Archive to the snapshot layout and back", async () => {
        const byJava = await loadArchive(readBytes("src/archive/fixtures/jvm/bobslibrary.lwa"))
        const asSnapshot = await loadArchive(
            await saveArchive({
                languages: byJava.languages.map(copy => ({ copy })),
                partitions: byJava.partitions.map(copy => ({ copy })),
                type: "uint8array"
            })
        )
        expect(asSnapshot.layout).to.equal("snapshot")
        expect(asSnapshot.partitions.map(partition => partition.name)).to.deep.equal(["languages/library.binpb", "partitions/bl.binpb"])
        const backAsLwa = await loadArchive(
            await saveArchive({
                layout: "lwa",
                languages: [{ copy: asSnapshot.partitions[0] }],
                partitions: [{ copy: asSnapshot.partitions[1] }],
                type: "uint8array"
            })
        )
        expect(backAsLwa.partitions).to.deep.equal(byJava.partitions)
        expect(backAsLwa.languages).to.deep.equal(byJava.languages)
    })

    it("refuses a LionWeb Archive whose version cannot be determined", async () => {
        const chunk2024 = { ...bobsLibrary, serializationFormatVersion: "2024.1" }
        let message: string | undefined
        try {
            await saveArchive({
                layout: "lwa",
                partitions: [
                    { name: "a.json", format: "json", chunk: bobsLibrary },
                    { name: "b.json", format: "json", chunk: chunk2024 }
                ],
                type: "uint8array"
            })
        } catch (error) {
            message = (error as Error).message
        }
        expect(message).to.equal("Cannot store chunks of different serialization format versions (2023.1, 2024.1) in one LionWeb Archive")

        const empty = await loadArchive(await saveArchive({ layout: "lwa", partitions: [], lionWebVersion: "2024.1", type: "uint8array" }))
        expect(empty.lionWebVersion).to.equal("2024.1")
    })

    it("returns a Blob when asked, and reports progress", async () => {
        const percents: number[] = []
        const blob = await saveArchive({
            partitions: [{ name: "library.json", format: "json", chunk: bobsLibrary }],
            type: "blob",
            onProgress: percent => percents.push(percent)
        })
        expect(blob instanceof Blob).to.be.true
        expect((await loadArchive(blob)).partitions.length).to.equal(1)
        expect(percents[percents.length - 1]).to.equal(100)
    })
})
