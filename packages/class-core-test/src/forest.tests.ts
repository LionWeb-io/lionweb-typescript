// Copyright 2025 TRUMPF Laser SE and other contributors
//
// Licensed under the Apache License, Version 2.0 (the "License")
// you may not use this file except in compliance with the License.
// You may obtain a copy of the License at
//
//     http://www.apache.org/licenses/LICENSE-2.0
//
// Unless required by applicable law or agreed to in writing, software
// distributed under the License is distributed on an "AS IS" BASIS,
// WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
// See the License for the specific language governing permissions and
// limitations under the License.
//
// SPDX-FileCopyrightText: 2025 TRUMPF Laser SE and other contributors
// SPDX-License-Identifier: Apache-2.0

import {
    ChildAddedDelta,
    collectingDeltaReceiver,
    Forest,
    IDelta,
    LionCore_builtinsBase,
    MultiReferenceValueManager,
    ObservableForest,
    PartitionAddedDelta,
    PartitionDeletedDelta,
    PropertyAddedDelta,
    serializeNodeBases,
    SingleReferenceValueManager
} from "@lionweb/class-core"

import {
    DataTypeTestConcept,
    LinkTestConcept,
    TestAnnotation,
    TestLanguageBase,
    TestPartition
} from "@lionweb/class-core-test-language"
import {
    AccumulatingProblemReporter,
    idOf,
    isUnresolvedReference,
    ProblemReporter,
    ResolveInfo,
    UnresolvedReference
} from "@lionweb/core"
import { when } from "mobx"
import { expect } from "chai"


const testLanguageBase = TestLanguageBase.INSTANCE


describe("Forest", () => {

    type Fixture = [forest: Forest, deltas: IDelta[]]

    const fixture = (problemReporter?: ProblemReporter): Fixture => {
        const [receiveDelta, deltas] = collectingDeltaReceiver()
        const forest = new Forest({ languageBases: [testLanguageBase], receiveDelta, problemReporter })
        return [forest, deltas]
    }

    it("creating an unattached node doesn’t add a partition, and doesn’t emit deltas, but registers the node in the ID mapping", () => {
        const [forest, deltas] = fixture()

        const unattachedNode = forest.createNode(testLanguageBase.LinkTestConcept, "ltc")

        expect(forest.partitions).to.deep.equal([])
        expect(forest.idMapping.tryFromId("ltc")).to.equal(unattachedNode)
        expect(deltas).to.deep.equal([])
    })

    it("adding a partition", () => {
        const [forest, deltas] = fixture()
        const partition = forest.createNode(testLanguageBase.TestPartition, "partition")
        expect(forest.partitions).to.deep.equal([])

        forest.addPartition(partition)

        expect(forest.partitions).to.deep.equal([partition])
        expect(forest.idMapping.fromId("partition")).to.equal(partition)
        expect(deltas).to.deep.equal([new PartitionAddedDelta(partition)])
    })

    it("adding a non-partition as a partition throws", () => {
        const [forest, deltas] = fixture()
        const nonPartition = forest.createNode(testLanguageBase.LinkTestConcept, "ltc")

        expect(() => {
                forest.addPartition(nonPartition)
            }).to.throw("node with ID ltc is a LinkTestConcept which is not a <<partition>> concept")
        expect(forest.idMapping.tryFromId("ltc")).to.equal(nonPartition)
        expect(deltas).to.deep.equal([])
    })

    it("adding a partition again is idempotent", () => {
        const [forest, deltas] = fixture()
        const partition = forest.createNode(testLanguageBase.TestPartition, "partition")
        forest.addPartition(partition)
        expect(forest.partitions).to.deep.equal([partition])
        expect(deltas).to.deep.equal([new PartitionAddedDelta(partition)])

        forest.addPartition(partition)

        expect(forest.partitions).to.deep.equal([partition])
        expect(forest.idMapping.fromId("partition")).to.equal(partition)
        expect(deltas).to.deep.equal([new PartitionAddedDelta(partition)])
    })

    it("deleting a partition", () => {
        const [forest, deltas] = fixture()
        const partition = forest.createNode(testLanguageBase.TestPartition, "partition")
        forest.addPartition(partition)
        expect(deltas).to.deep.equal([new PartitionAddedDelta(partition)])

        forest.deletePartition(partition)

        expect(forest.partitions).to.deep.equal([])
        expect(forest.idMapping.fromId("partition")).to.equal(partition)    // partition is still in the ID mapping!
        expect(deltas).to.deep.equal([new PartitionAddedDelta(partition), new PartitionDeletedDelta(partition)])
    })

    it("deleting a partition that wasn’t added throws", () => {
        const [forest, deltas] = fixture()
        const partition = forest.createNode(testLanguageBase.TestPartition, "partition")

        expect(() => {
                forest.deletePartition(partition)
            }).to.throw(`node with id "partition" is not an added partition`)

        expect(forest.partitions).to.deep.equal([])
        expect(forest.idMapping.tryFromId("partition")).to.equal(partition)
        expect(deltas).to.deep.equal([])
    })

    it("deserializing into forest", () => {
        const [forest, deltas] = fixture()
        const partition = forest.createNode(testLanguageBase.TestPartition, "partition")
        const nonPartition = forest.createNode(testLanguageBase.LinkTestConcept, "ltc")
        const serializationChunk = serializeNodeBases([partition, nonPartition])

        forest.deserializeInto(serializationChunk)
        expect(forest.partitions.map(idOf)).to.deep.equal([partition.id])
        expect(forest.idMapping.tryFromId("partition")?.id).to.equal(partition.id)
        expect(forest.idMapping.tryFromId("ltc")?.id).to.deep.equal(nonPartition.id) // nonPartition is in the ID mapping!
        expect(deltas).to.deep.equal([])
    })

    it("using deserializeWithIdMapping doesn’t add partitions, and doesn’t emit deltas, but registers nodes in the ID mapping", () => {
        const [forest, deltas] = fixture()
        const partition = forest.createNode(testLanguageBase.TestPartition, "partition")
        const nonPartition = forest.createNode(testLanguageBase.LinkTestConcept, "ltc")
        const serializationChunk = serializeNodeBases([partition, nonPartition])

        const { roots } = forest.deserialize(serializationChunk)
        expect(roots.length).to.equal(2)
        expect(forest.partitions).to.deep.equal([])
        expect(forest.idMapping.tryFromId("partition") !== undefined).to.be.true
        expect(forest.idMapping.tryFromId("ltc") !== undefined).to.be.true
        expect(deltas).to.deep.equal([])
    })

    it("applying a partition added delta", () => {
        const [forest, deltas] = fixture()
        expect(forest.partitions).to.deep.equal([])
        const partition = forest.createNode(testLanguageBase.TestPartition, "partition")

        forest.applyDelta(new PartitionAddedDelta(partition))

        expect(forest.partitions).to.deep.equal([partition])
        expect(forest.idMapping.tryFromId("partition")).to.equal(partition)
        expect(deltas).to.deep.equal([])
    })

    it("applying a partition deleted delta", () => {
        const [forest, deltas] = fixture()
        const partition = forest.createNode(testLanguageBase.TestPartition, "partition")
        forest.addPartition(partition)
        expect(forest.partitions).to.deep.equal([partition])
        expect(deltas).to.deep.equal([new PartitionAddedDelta(partition)])

        forest.applyDelta(new PartitionDeletedDelta(partition))

        expect(forest.partitions).to.deep.equal([])
        expect(forest.idMapping.tryFromId("partition")).to.equal(partition) // partition is still in ID mapping
        expect(deltas).to.deep.equal([new PartitionAddedDelta(partition)]) // no partition deleted delta re-emitted
    })

    it("adding a populated partition forest only fires 1 delta", () => {
        const [forest, deltas] = fixture()

        const partition = forest.createNode(testLanguageBase.TestPartition, "partition") as TestPartition
        const ltc1 = forest.createNode(testLanguageBase.LinkTestConcept, "ltc1") as LinkTestConcept
        partition.addLinks(ltc1)
        const annotation = forest.createNode(testLanguageBase.TestAnnotation, "annotation") as TestAnnotation
        partition.addAnnotation(annotation)
        const ltc2 = forest.createNode(testLanguageBase.LinkTestConcept, "ltc2") as LinkTestConcept // add a deeper node
        ltc1.addContainment_1_n(ltc2)

        // pre-check:
        expect(deltas).to.deep.equal([])

        // action:
        forest.addPartition(partition)

        // assert:
        expect(forest.partitions).to.deep.equal([partition])
        expect(deltas).to.deep.equal([new PartitionAddedDelta(partition)])

        // more action:
        const dttc = forest.createNode(testLanguageBase.DataTypeTestConcept, "dttc") as DataTypeTestConcept
        partition.data = dttc

        // more assert:
        expect(deltas).to.deep.equal([new PartitionAddedDelta(partition), new ChildAddedDelta(partition, testLanguageBase.TestPartition_data, 0, dttc)])
    })

    it("applyDeltas applies all given deltas", () => {
        const [forest, deltas] = fixture()
        const partition = forest.createNode(testLanguageBase.TestPartition, "partition") as TestPartition
        const child = LinkTestConcept.create("child")
        forest.idMapping.updateWith(child)  // (the applier looks up the new child in the ID mapping)

        forest.applyDeltas([
            new PartitionAddedDelta(partition),
            new ChildAddedDelta(partition, testLanguageBase.TestPartition_links, 0, child)
        ])

        expect(forest.partitions).to.deep.equal([partition])
        expect(partition.links.map(idOf)).to.deep.equal(["child"])
        expect(deltas).to.deep.equal([])  // (applying deltas doesn't re-emit them)
    })

    it("only emits deltas for changes involving registered partitions", () => {
        const [forest, deltas] = fixture()
        const partition = forest.createNode(testLanguageBase.TestPartition, "partition") as TestPartition
        forest.addPartition(partition)
        expect(deltas).to.deep.equal([new PartitionAddedDelta(partition)])

        // changing an unattached node doesn't emit a delta:
        const unattached = forest.createNode(testLanguageBase.LinkTestConcept, "unattached") as LinkTestConcept
        unattached.name = "new name"
        expect(deltas).to.deep.equal([new PartitionAddedDelta(partition)])

        // changing a contained node does:
        const child = forest.createNode(testLanguageBase.LinkTestConcept, "child") as LinkTestConcept
        partition.addLinks(child)
        child.name = "child name"
        expect(deltas.length).to.equal(3)
        expect(deltas[1]).to.deep.equal(new ChildAddedDelta(partition, testLanguageBase.TestPartition_links, 0, child))
        expect(deltas[2]).to.deep.equal(new PropertyAddedDelta(child, LionCore_builtinsBase.INSTANCE.INamed_name, "child name"))
    })

    describe("resolving unresolved references", () => {

        /**
         * @return a {@link LionWebJsonChunk chunk} in which node "link1" has:
         *  - a [0..1] reference (resolveInfo "custom resolveInfo"), and
         *  - a [0..n] reference (at index 1) to the missing node with ID `missingId`
         */
        const chunkWithReferencesToMissing = (missingId: string) => {
            const link1 = LinkTestConcept.create("link1")
            link1.name = "first"
            const link2 = LinkTestConcept.create("link2")
            link2.name = "second"
            const link3 = LinkTestConcept.create(missingId)
            link3.name = "third"
            ;(link1.getReferenceValueManager(testLanguageBase.LinkTestConcept_reference_0_1) as SingleReferenceValueManager<LinkTestConcept>).setDirectly(link3, "custom resolveInfo")
            const reference_0_n = link1.getReferenceValueManager(testLanguageBase.LinkTestConcept_reference_0_n) as MultiReferenceValueManager<LinkTestConcept>
            reference_0_n.addDirectly(link2, null)
            reference_0_n.addDirectly(link3, "third")
            const chunk = serializeNodeBases([link1, link2, link3])
            chunk.nodes = chunk.nodes.filter(({ id }) => id !== missingId)  // => references to `missingId` become unresolvable
            return chunk
        }

        /**
         * @return a chunk like {@link chunkWithReferencesToMissing}, but in which the [0..1] reference of node "link1"
         * has *two* targets to the missing node, so that the pending unresolved-reference entries get indices 0 and 1.
         */
        const chunkWithTwoTargetsOnSingleRef = (missingId: string) => {
            const chunk = chunkWithReferencesToMissing(missingId)
            const serializedLink1 = chunk.nodes.find(({ id }) => id === "link1")!
            const ref_0_1Entry = serializedLink1.references.find(({ reference }) => reference.key === testLanguageBase.LinkTestConcept_reference_0_1.key)!
            ref_0_1Entry.targets.push({ reference: missingId, resolveInfo: "custom resolveInfo" })
            return chunk
        }

        const singleRefOf = (forest: Forest, id: string) =>
            (forest.idMapping.fromId(id) as LinkTestConcept).getReferenceValueManager(testLanguageBase.LinkTestConcept_reference_0_1) as SingleReferenceValueManager<LinkTestConcept>
        const multiRefOf = (forest: Forest, id: string) =>
            (forest.idMapping.fromId(id) as LinkTestConcept).getReferenceValueManager(testLanguageBase.LinkTestConcept_reference_0_n) as MultiReferenceValueManager<LinkTestConcept>

        /** @return a fixture in which the given chunk has been deserialized into the forest. */
        const fixtureWithChunk = (chunk: ReturnType<typeof chunkWithReferencesToMissing>): Fixture => {
            const fixtureResult = fixture()
            fixtureResult[0].deserializeInto(chunk)
            return fixtureResult
        }

        /**
         * @return a fixture with an {@link AccumulatingProblemReporter} in which the given chunk has been deserialized into the forest,
         * plus the number of problems reported during that deserialization (the deserializer reports each unresolvable target itself).
         */
        const fixtureWithChunkAndReporter = (chunk: ReturnType<typeof chunkWithReferencesToMissing>) => {
            const problemReporter = new AccumulatingProblemReporter()
            const [forest] = fixture(problemReporter)
            forest.deserializeInto(chunk)
            return { forest, problemReporter, problemsAfterDeserialization: problemReporter.allProblems.length }
        }

        /** @return the problems reported since the given baseline (as returned by {@link fixtureWithChunkAndReporter}). */
        const addedProblemsSince = (problemReporter: AccumulatingProblemReporter, problemsAfterDeserialization: number) =>
            problemReporter.allProblems.slice(problemsAfterDeserialization)

        /**
         * @return the exact text of the problem the forest reports when a pending unresolved-reference entry doesn't match
         * the installed unresolved reference.  (Literal copy of the message template in `forest.ts`.)
         */
        const mismatchProblem = (link: { name: string }, index: number | undefined, containerId: string, targetId: string, installed: UnresolvedReference, pendingResolveInfo: ResolveInfo) =>
            `couldn't resolve the pending "${link.name}" reference${index === undefined ? "" : ` at index ${index}`} on the node with ID="${containerId}": the node with ID="${targetId}" was added, but the installed unresolved reference (targetId="${installed.targetId}", resolveInfo="${installed.resolveInfo}") doesn't match the pending resolveInfo="${pendingResolveInfo}" - leaving the reference unresolved`

        /**
         * @return the exact text of the problem the forest reports when a pending unresolved-reference entry
         * for a single-valued reference has an index > 0.  (Literal copy of the message template in `forest.ts`.)
         */
        const unexpectedIndexProblem = (index: number, link: { name: string }, containerId: string) =>
            `unexpected index ${index} for a pending "${link.name}" reference on the node with ID="${containerId}": the reference is single-valued, so only index 0 is possible - ignoring the index`

        it("createNode resolves pending unresolved references targeting the new node's ID", () => {
            const [forest] = fixtureWithChunk(chunkWithReferencesToMissing("link3"))
            const ref_0_1 = singleRefOf(forest, "link1")
            const ref_0_n = multiRefOf(forest, "link1")
            // pre-check: both references to "link3" are unresolved:
            expect(isUnresolvedReference(ref_0_1.getDirectly())).to.be.true
            expect(isUnresolvedReference(ref_0_n.getDirectly()[1])).to.be.true

            const link3 = forest.createNode(testLanguageBase.LinkTestConcept, "link3")

            expect(ref_0_1.getDirectly()).to.equal(link3)
            expect(ref_0_1.getResolveInfoDirectly()).to.equal("custom resolveInfo")
            expect(ref_0_n.getDirectly()[1]).to.equal(link3)
            expect(ref_0_n.getResolveInfosDirectly()[1]).to.equal("third")
            expect(ref_0_n.getDirectly()[0]).to.equal(forest.idMapping.fromId("link2"))  // (the resolvable entry is untouched)
        })

        it("addPartition resolves pending unresolved references against all nodes in the added partition's tree", () => {
            const [forest] = fixtureWithChunk(chunkWithReferencesToMissing("link3"))
            const ref_0_1 = singleRefOf(forest, "link1")
            expect(isUnresolvedReference(ref_0_1.getDirectly())).to.be.true

            // build a partition – not through forest.createNode, so nothing resolves yet – with the missing node nested inside:
            const partition = TestPartition.create("partition")
            const outer = LinkTestConcept.create("outer")
            const link3 = LinkTestConcept.create("link3")
            outer.addContainment_0_n(link3)
            partition.addLinks(outer)

            forest.addPartition(partition)

            expect(ref_0_1.getDirectly()).to.equal(link3)
            expect(ref_0_1.getResolveInfoDirectly()).to.equal("custom resolveInfo")
        })

        it("deserializeInto resolves pending unresolved references against newly deserialized nodes", () => {
            const [forest] = fixtureWithChunk(chunkWithReferencesToMissing("link3"))
            const ref_0_1 = singleRefOf(forest, "link1")
            expect(isUnresolvedReference(ref_0_1.getDirectly())).to.be.true

            // a later chunk provides the missing target:
            const link3 = LinkTestConcept.create("link3")
            link3.name = "third"
            forest.deserializeInto(serializeNodeBases([link3]))

            expect(ref_0_1.getDirectly()).to.equal(forest.idMapping.fromId("link3"))
            expect(ref_0_1.getResolveInfoDirectly()).to.equal("custom resolveInfo")
        })

        it("applyDelta resolves pending unresolved references when the delta adds the target node", () => {
            const [forest] = fixtureWithChunk(chunkWithReferencesToMissing("link3"))
            const ref_0_1 = singleRefOf(forest, "link1")
            const ref_0_n = multiRefOf(forest, "link1")
            // pre-check: both references to "link3" are unresolved:
            expect(isUnresolvedReference(ref_0_1.getDirectly())).to.be.true
            expect(isUnresolvedReference(ref_0_n.getDirectly()[1])).to.be.true

            // apply a delta that adds a node with the missing ID to a partition:
            const partition = forest.createNode(testLanguageBase.TestPartition, "partition") as TestPartition
            forest.addPartition(partition)
            const link3 = LinkTestConcept.create("link3")
            forest.idMapping.updateWith(link3)  // (register without resolving — as happens when the delta is received before resolution)
            expect(isUnresolvedReference(ref_0_1.getDirectly())).to.be.true  // (pre-check: still unresolved)
            forest.applyDelta(new ChildAddedDelta(partition, testLanguageBase.TestPartition_links, 0, link3))

            expect(partition.links.map(idOf)).to.deep.equal(["link3"])  // (the delta was applied)
            expect(ref_0_1.getDirectly()).to.equal(link3)
            expect(ref_0_1.getResolveInfoDirectly()).to.equal("custom resolveInfo")
            expect(ref_0_n.getDirectly()[1]).to.equal(link3)
            expect(ref_0_n.getResolveInfosDirectly()[1]).to.equal("third")
        })

        it("applyDelta resolves pending unresolved references against the whole subtree of the added node", () => {
            const [forest] = fixtureWithChunk(chunkWithReferencesToMissing("link3"))
            const ref_0_1 = singleRefOf(forest, "link1")
            expect(isUnresolvedReference(ref_0_1.getDirectly())).to.be.true

            // apply a delta that adds a subtree whose *descendant* has the missing ID:
            const partition = forest.createNode(testLanguageBase.TestPartition, "partition") as TestPartition
            forest.addPartition(partition)
            const outer = LinkTestConcept.create("outer")
            const link3 = LinkTestConcept.create("link3")
            outer.addContainment_0_n(link3)
            forest.idMapping.updateWith(outer)  // (registers outer and link3, without resolving)
            expect(isUnresolvedReference(ref_0_1.getDirectly())).to.be.true  // (pre-check: still unresolved)
            forest.applyDelta(new ChildAddedDelta(partition, testLanguageBase.TestPartition_links, 0, outer))

            expect(partition.links.map(idOf)).to.deep.equal(["outer"])  // (the delta was applied)
            expect(ref_0_1.getDirectly()).to.equal(link3)  // (resolved against the descendant)
            expect(ref_0_1.getResolveInfoDirectly()).to.equal("custom resolveInfo")
        })

        it("doesn’t resolve a pending unresolved reference when the installed unresolved reference doesn’t match it", () => {
            const [forest] = fixtureWithChunk(chunkWithReferencesToMissing("link3"))
            const ref_0_1 = singleRefOf(forest, "link1")

            // overwrite the installed unresolved reference with one whose resolveInfo differs from the pending entry's ("custom resolveInfo"):
            ref_0_1.setDirectly(new UnresolvedReference("link3", "different resolveInfo"), "different resolveInfo")

            forest.createNode(testLanguageBase.LinkTestConcept, "link3")

            // => the pending entry didn't match, so the reference is left as-is:
            expect(isUnresolvedReference(ref_0_1.getDirectly())).to.be.true
            expect((ref_0_1.getDirectly() as UnresolvedReference).resolveInfo).to.equal("different resolveInfo")
        })

        it("reports a problem when a pending [0..1] unresolved reference doesn’t match the installed one", () => {
            const { forest, problemReporter, problemsAfterDeserialization } = fixtureWithChunkAndReporter(chunkWithReferencesToMissing("link3"))
            const ref_0_1 = singleRefOf(forest, "link1")

            // overwrite the installed unresolved reference with one whose resolveInfo differs from the pending entry's ("custom resolveInfo"):
            ref_0_1.setDirectly(new UnresolvedReference("link3", "different resolveInfo"), "different resolveInfo")

            forest.createNode(testLanguageBase.LinkTestConcept, "link3")

            // => the reference is left as-is, and exactly one problem got reported:
            expect(isUnresolvedReference(ref_0_1.getDirectly())).to.be.true
            expect((ref_0_1.getDirectly() as UnresolvedReference).resolveInfo).to.equal("different resolveInfo")
            expect(addedProblemsSince(problemReporter, problemsAfterDeserialization)).to.deep.equal([
                mismatchProblem(testLanguageBase.LinkTestConcept_reference_0_1, undefined, "link1", "link3", new UnresolvedReference("link3", "different resolveInfo"), "custom resolveInfo")
            ])
        })

        it("reports a problem when a pending [0..n] unresolved reference doesn’t match the installed one, but resolves matching entries without a problem", () => {
            const { forest, problemReporter, problemsAfterDeserialization } = fixtureWithChunkAndReporter(chunkWithReferencesToMissing("link3"))
            const ref_0_1 = singleRefOf(forest, "link1")
            const ref_0_n = multiRefOf(forest, "link1")

            // overwrite only the installed [0..n] entry at index 1 with a mismatching resolveInfo ("third" is pending):
            ref_0_n.setAtIndexDirectly(new UnresolvedReference("link3", "different resolveInfo"), 1, "different resolveInfo")

            const link3 = forest.createNode(testLanguageBase.LinkTestConcept, "link3")

            // => the matching [0..1] entry got resolved, without reporting a problem:
            expect(ref_0_1.getDirectly()).to.equal(link3)
            expect(ref_0_1.getResolveInfoDirectly()).to.equal("custom resolveInfo")
            // => the mismatching [0..n] entry is left as-is, and reported exactly once:
            expect(isUnresolvedReference(ref_0_n.getDirectly()[1])).to.be.true
            expect((ref_0_n.getDirectly()[1] as UnresolvedReference).resolveInfo).to.equal("different resolveInfo")
            expect(addedProblemsSince(problemReporter, problemsAfterDeserialization)).to.deep.equal([
                mismatchProblem(testLanguageBase.LinkTestConcept_reference_0_n, 1, "link1", "link3", new UnresolvedReference("link3", "different resolveInfo"), "third")
            ])
        })

        it("reports a problem when the installed unresolved reference targets another ID", () => {
            const { forest, problemReporter, problemsAfterDeserialization } = fixtureWithChunkAndReporter(chunkWithReferencesToMissing("link3"))
            const ref_0_1 = singleRefOf(forest, "link1")
            const ref_0_n = multiRefOf(forest, "link1")

            ref_0_1.setDirectly(new UnresolvedReference("another-id", "custom resolveInfo"), "custom resolveInfo")

            forest.createNode(testLanguageBase.LinkTestConcept, "link3")

            // => the [0..1] entry mismatched on target ID: left as-is and reported; the [0..n] entry matched and got resolved:
            expect(isUnresolvedReference(ref_0_1.getDirectly())).to.be.true
            expect((ref_0_1.getDirectly() as UnresolvedReference).targetId).to.equal("another-id")
            expect(isUnresolvedReference(ref_0_n.getDirectly()[1])).to.be.false
            expect(addedProblemsSince(problemReporter, problemsAfterDeserialization)).to.deep.equal([
                mismatchProblem(testLanguageBase.LinkTestConcept_reference_0_1, undefined, "link1", "link3", new UnresolvedReference("another-id", "custom resolveInfo"), "custom resolveInfo")
            ])
        })

        it("doesn’t report a problem when pending unresolved references match and get resolved", () => {
            const { forest, problemReporter, problemsAfterDeserialization } = fixtureWithChunkAndReporter(chunkWithReferencesToMissing("link3"))

            const link3 = forest.createNode(testLanguageBase.LinkTestConcept, "link3")

            expect(singleRefOf(forest, "link1").getDirectly()).to.equal(link3)
            expect(multiRefOf(forest, "link1").getDirectly()[1]).to.equal(link3)
            expect(addedProblemsSince(problemReporter, problemsAfterDeserialization)).to.deep.equal([])  // (no new problems reported)
        })

        it("doesn’t report a problem when the installed reference value is no longer unresolved", () => {
            const { forest, problemReporter, problemsAfterDeserialization } = fixtureWithChunkAndReporter(chunkWithReferencesToMissing("link3"))
            const ref_0_1 = singleRefOf(forest, "link1")

            // replace the installed unresolved reference by an actual node:
            const link2 = forest.idMapping.fromId("link2")
            expect(link2).to.be.instanceof(LinkTestConcept)
            ref_0_1.setDirectly(link2 as LinkTestConcept, null)

            forest.createNode(testLanguageBase.LinkTestConcept, "link3")

            expect(ref_0_1.getDirectly()).to.equal(link2)  // (untouched)
            expect(addedProblemsSince(problemReporter, problemsAfterDeserialization)).to.deep.equal([])  // (no new problems reported)
        })

        it("applyDelta reports a problem when a pending unresolved reference doesn’t match the installed one", () => {
            const { forest, problemReporter, problemsAfterDeserialization } = fixtureWithChunkAndReporter(chunkWithReferencesToMissing("link3"))
            const ref_0_1 = singleRefOf(forest, "link1")
            ref_0_1.setDirectly(new UnresolvedReference("link3", "different resolveInfo"), "different resolveInfo")

            const partition = forest.createNode(testLanguageBase.TestPartition, "partition") as TestPartition
            forest.addPartition(partition)
            const link3 = LinkTestConcept.create("link3")
            forest.idMapping.updateWith(link3)  // (register without resolving — as happens when the delta is received before resolution)
            forest.applyDelta(new ChildAddedDelta(partition, testLanguageBase.TestPartition_links, 0, link3))

            expect(isUnresolvedReference(ref_0_1.getDirectly())).to.be.true
            expect((ref_0_1.getDirectly() as UnresolvedReference).resolveInfo).to.equal("different resolveInfo")
            expect(addedProblemsSince(problemReporter, problemsAfterDeserialization)).to.deep.equal([
                mismatchProblem(testLanguageBase.LinkTestConcept_reference_0_1, undefined, "link1", "link3", new UnresolvedReference("link3", "different resolveInfo"), "custom resolveInfo")
            ])
        })

        it("reports a problem when a pending entry for a single-valued reference has an index > 0, but still resolves it", () => {
            const { forest, problemReporter, problemsAfterDeserialization } = fixtureWithChunkAndReporter(chunkWithTwoTargetsOnSingleRef("link3"))
            const ref_0_1 = singleRefOf(forest, "link1")
            expect(isUnresolvedReference(ref_0_1.getDirectly())).to.be.true

            const link3 = forest.createNode(testLanguageBase.LinkTestConcept, "link3")

            // => the reference got resolved (the index is ignored for a single-valued reference), but a problem was reported about the index:
            expect(ref_0_1.getDirectly()).to.equal(link3)
            expect(ref_0_1.getResolveInfoDirectly()).to.equal("custom resolveInfo")
            expect(addedProblemsSince(problemReporter, problemsAfterDeserialization)).to.deep.equal([
                unexpectedIndexProblem(1, testLanguageBase.LinkTestConcept_reference_0_1, "link1")
            ])
        })

        it("reports a problem for an index > 0 as well as for a mismatch on a single-valued reference", () => {
            const { forest, problemReporter, problemsAfterDeserialization } = fixtureWithChunkAndReporter(chunkWithTwoTargetsOnSingleRef("link3"))
            const ref_0_1 = singleRefOf(forest, "link1")
            ref_0_1.setDirectly(new UnresolvedReference("link3", "different resolveInfo"), "different resolveInfo")

            forest.createNode(testLanguageBase.LinkTestConcept, "link3")

            // => the reference is left as-is, and 3 problems got reported: a mismatch for the entry at index 0, and an index>0 + mismatch for the entry at index 1:
            expect(isUnresolvedReference(ref_0_1.getDirectly())).to.be.true
            expect((ref_0_1.getDirectly() as UnresolvedReference).resolveInfo).to.equal("different resolveInfo")
            expect(addedProblemsSince(problemReporter, problemsAfterDeserialization)).to.deep.equal([
                mismatchProblem(testLanguageBase.LinkTestConcept_reference_0_1, undefined, "link1", "link3", new UnresolvedReference("link3", "different resolveInfo"), "custom resolveInfo"),
                unexpectedIndexProblem(1, testLanguageBase.LinkTestConcept_reference_0_1, "link1"),
                mismatchProblem(testLanguageBase.LinkTestConcept_reference_0_1, undefined, "link1", "link3", new UnresolvedReference("link3", "different resolveInfo"), "custom resolveInfo")
            ])
        })

    })

})


describe("ObservableForest", () => {

    const testLanguageBase = TestLanguageBase.INSTANCE

    it("emits observable changes", (done) => {
        const forest = new ObservableForest({ languageBases: [testLanguageBase] })
        const partition = forest.createNode(testLanguageBase.TestPartition, "partition")
        let sawChange = false
        when(() => forest.partitions.length > 0, () => {
            sawChange = true
        })
        forest.addPartition(partition)
        expect(forest.partitions[0]).to.equal(partition)
        expect(sawChange).to.be.true
        done()
    })

})

