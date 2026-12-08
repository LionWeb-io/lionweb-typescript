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
import { AccumulatingProblemReporter, idOf, isUnresolvedReference, ProblemReporter, UnresolvedReference } from "@lionweb/core"
import { when } from "mobx"
import { deepEqual, equal, isFalse, isTrue, throws } from "./assertions.js"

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

        deepEqual(forest.partitions, [])
        equal(forest.idMapping.tryFromId("ltc"), unattachedNode)
        deepEqual(deltas, [])
    })

    it("adding a partition", () => {
        const [forest, deltas] = fixture()
        const partition = forest.createNode(testLanguageBase.TestPartition, "partition")
        deepEqual(forest.partitions, [])

        forest.addPartition(partition)

        deepEqual(forest.partitions, [partition])
        equal(forest.idMapping.fromId("partition"), partition)
        deepEqual(deltas, [new PartitionAddedDelta(partition)])
    })

    it("adding a non-partition as a partition throws", () => {
        const [forest, deltas] = fixture()
        const nonPartition = forest.createNode(testLanguageBase.LinkTestConcept, "ltc")

        throws(
            () => {
                forest.addPartition(nonPartition)
            },
            "node with ID ltc is a LinkTestConcept which is not a <<partition>> concept"
        )
        equal(forest.idMapping.tryFromId("ltc"), nonPartition)
        deepEqual(deltas, [])
    })

    it("adding a partition again is idempotent", () => {
        const [forest, deltas] = fixture()
        const partition = forest.createNode(testLanguageBase.TestPartition, "partition")
        forest.addPartition(partition)
        deepEqual(forest.partitions, [partition])
        deepEqual(deltas, [new PartitionAddedDelta(partition)])

        forest.addPartition(partition)

        deepEqual(forest.partitions, [partition])
        equal(forest.idMapping.fromId("partition"), partition)
        deepEqual(deltas, [new PartitionAddedDelta(partition)])
    })

    it("deleting a partition", () => {
        const [forest, deltas] = fixture()
        const partition = forest.createNode(testLanguageBase.TestPartition, "partition")
        forest.addPartition(partition)
        deepEqual(deltas, [new PartitionAddedDelta(partition)])

        forest.deletePartition(partition)

        deepEqual(forest.partitions, [])
        equal(forest.idMapping.fromId("partition"), partition)    // partition is still in the ID mapping!
        deepEqual(deltas, [new PartitionAddedDelta(partition), new PartitionDeletedDelta(partition)])
    })

    it("deleting a partition that wasn’t added throws", () => {
        const [forest, deltas] = fixture()
        const partition = forest.createNode(testLanguageBase.TestPartition, "partition")

        throws(
            () => {
                forest.deletePartition(partition)
            },
            `node with id "partition" is not an added partition`
        )

        deepEqual(forest.partitions, [])
        equal(forest.idMapping.tryFromId("partition"), partition)
        deepEqual(deltas, [])
    })

    it("deserializing into forest", () => {
        const [forest, deltas] = fixture()
        const partition = forest.createNode(testLanguageBase.TestPartition, "partition")
        const nonPartition = forest.createNode(testLanguageBase.LinkTestConcept, "ltc")
        const serializationChunk = serializeNodeBases([partition, nonPartition])

        forest.deserializeInto(serializationChunk)
        deepEqual(forest.partitions.map(idOf), [partition.id])
        equal(forest.idMapping.tryFromId("partition")?.id, partition.id)
        deepEqual(forest.idMapping.tryFromId("ltc")?.id, nonPartition.id) // nonPartition is in the ID mapping!
        deepEqual(deltas, [])
    })

    it("using deserializeWithIdMapping doesn’t add partitions, and doesn’t emit deltas, but registers nodes in the ID mapping", () => {
        const [forest, deltas] = fixture()
        const partition = forest.createNode(testLanguageBase.TestPartition, "partition")
        const nonPartition = forest.createNode(testLanguageBase.LinkTestConcept, "ltc")
        const serializationChunk = serializeNodeBases([partition, nonPartition])

        const { roots } = forest.deserialize(serializationChunk)
        equal(roots.length, 2)
        deepEqual(forest.partitions, [])
        isTrue(forest.idMapping.tryFromId("partition") !== undefined)
        isTrue(forest.idMapping.tryFromId("ltc") !== undefined)
        deepEqual(deltas, [])
    })

    it("applying a partition added delta", () => {
        const [forest, deltas] = fixture()
        deepEqual(forest.partitions, [])
        const partition = forest.createNode(testLanguageBase.TestPartition, "partition")

        forest.applyDelta(new PartitionAddedDelta(partition))

        deepEqual(forest.partitions, [partition])
        equal(forest.idMapping.tryFromId("partition"), partition)
        deepEqual(deltas, [])
    })

    it("applying a partition deleted delta", () => {
        const [forest, deltas] = fixture()
        const partition = forest.createNode(testLanguageBase.TestPartition, "partition")
        forest.addPartition(partition)
        deepEqual(forest.partitions, [partition])
        deepEqual(deltas, [new PartitionAddedDelta(partition)])

        forest.applyDelta(new PartitionDeletedDelta(partition))

        deepEqual(forest.partitions, [])
        equal(forest.idMapping.tryFromId("partition"), partition) // partition is still in ID mapping
        deepEqual(deltas, [new PartitionAddedDelta(partition)]) // no partition deleted delta re-emitted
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
        deepEqual(deltas, [])

        // action:
        forest.addPartition(partition)

        // assert:
        deepEqual(forest.partitions, [partition])
        deepEqual(deltas, [new PartitionAddedDelta(partition)])

        // more action:
        const dttc = forest.createNode(testLanguageBase.DataTypeTestConcept, "dttc") as DataTypeTestConcept
        partition.data = dttc

        // more assert:
        deepEqual(deltas, [new PartitionAddedDelta(partition), new ChildAddedDelta(partition, testLanguageBase.TestPartition_data, 0, dttc)])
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

        deepEqual(forest.partitions, [partition])
        deepEqual(partition.links.map(idOf), ["child"])
        deepEqual(deltas, [])  // (applying deltas doesn't re-emit them)
    })

    it("only emits deltas for changes involving registered partitions", () => {
        const [forest, deltas] = fixture()
        const partition = forest.createNode(testLanguageBase.TestPartition, "partition") as TestPartition
        forest.addPartition(partition)
        deepEqual(deltas, [new PartitionAddedDelta(partition)])

        // changing an unattached node doesn't emit a delta:
        const unattached = forest.createNode(testLanguageBase.LinkTestConcept, "unattached") as LinkTestConcept
        unattached.name = "new name"
        deepEqual(deltas, [new PartitionAddedDelta(partition)])

        // changing a contained node does:
        const child = forest.createNode(testLanguageBase.LinkTestConcept, "child") as LinkTestConcept
        partition.addLinks(child)
        child.name = "child name"
        equal(deltas.length, 3)
        deepEqual(deltas[1], new ChildAddedDelta(partition, testLanguageBase.TestPartition_links, 0, child))
        deepEqual(deltas[2], new PropertyAddedDelta(child, LionCore_builtinsBase.INSTANCE.INamed_name, "child name"))
    })

    describe("resolving unresolved references", () => {

        /**
         * @return a {@link LionWebJsonChunk chunk} in which node "link1" has:
         *  - a [0..1] reference (resolveInfo "customRI"), and
         *  - a [0..n] reference (at index 1) to the missing node with ID `missingId`
         */
        const chunkWithReferencesToMissing = (missingId: string) => {
            const link1 = LinkTestConcept.create("link1")
            link1.name = "first"
            const link2 = LinkTestConcept.create("link2")
            link2.name = "second"
            const link3 = LinkTestConcept.create(missingId)
            link3.name = "third"
            ;(link1.getReferenceValueManager(testLanguageBase.LinkTestConcept_reference_0_1) as SingleReferenceValueManager<LinkTestConcept>).setDirectly(link3, "customRI")
            const reference_0_n = link1.getReferenceValueManager(testLanguageBase.LinkTestConcept_reference_0_n) as MultiReferenceValueManager<LinkTestConcept>
            reference_0_n.addDirectly(link2)
            reference_0_n.addDirectly(link3)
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
            ref_0_1Entry.targets.push({ reference: missingId, resolveInfo: "customRI" })
            return chunk
        }

        const singleRefOf = (forest: Forest, id: string) =>
            (forest.idMapping.fromId(id) as LinkTestConcept).getReferenceValueManager(testLanguageBase.LinkTestConcept_reference_0_1) as SingleReferenceValueManager<LinkTestConcept>
        const multiRefOf = (forest: Forest, id: string) =>
            (forest.idMapping.fromId(id) as LinkTestConcept).getReferenceValueManager(testLanguageBase.LinkTestConcept_reference_0_n) as MultiReferenceValueManager<LinkTestConcept>

        it("createNode resolves pending unresolved references targeting the new node's ID", () => {
            const [forest] = fixture()
            forest.deserializeInto(chunkWithReferencesToMissing("link3"))
            const ref_0_1 = singleRefOf(forest, "link1")
            const ref_0_n = multiRefOf(forest, "link1")
            // pre-check: both references to "link3" are unresolved:
            isTrue(isUnresolvedReference(ref_0_1.getDirectly()))
            isTrue(isUnresolvedReference(ref_0_n.getDirectly()[1]))

            const link3 = forest.createNode(testLanguageBase.LinkTestConcept, "link3")

            equal(ref_0_1.getDirectly(), link3)
            equal(ref_0_1.getResolveInfo(), "customRI")
            equal(ref_0_n.getDirectly()[1], link3)
            equal(ref_0_n.getResolveInfos()[1], "third")
            equal(ref_0_n.getDirectly()[0], forest.idMapping.fromId("link2"))  // (the resolvable entry is untouched)
        })

        it("addPartition resolves pending unresolved references against all nodes in the added partition's tree", () => {
            const [forest] = fixture()
            forest.deserializeInto(chunkWithReferencesToMissing("link3"))
            const ref_0_1 = singleRefOf(forest, "link1")
            isTrue(isUnresolvedReference(ref_0_1.getDirectly()))

            // build a partition – not through forest.createNode, so nothing resolves yet – with the missing node nested inside:
            const partition = TestPartition.create("partition")
            const outer = LinkTestConcept.create("outer")
            const link3 = LinkTestConcept.create("link3")
            outer.addContainment_0_n(link3)
            partition.addLinks(outer)

            forest.addPartition(partition)

            equal(ref_0_1.getDirectly(), link3)
            equal(ref_0_1.getResolveInfo(), "customRI")
        })

        it("deserializeInto resolves pending unresolved references against newly deserialized nodes", () => {
            const [forest] = fixture()
            forest.deserializeInto(chunkWithReferencesToMissing("link3"))
            const ref_0_1 = singleRefOf(forest, "link1")
            isTrue(isUnresolvedReference(ref_0_1.getDirectly()))

            // a later chunk provides the missing target:
            const link3 = LinkTestConcept.create("link3")
            link3.name = "third"
            forest.deserializeInto(serializeNodeBases([link3]))

            equal(ref_0_1.getDirectly(), forest.idMapping.fromId("link3"))
            equal(ref_0_1.getResolveInfo(), "customRI")
        })

        it("applyDelta resolves pending unresolved references when the delta adds the target node", () => {
            const [forest] = fixture()
            forest.deserializeInto(chunkWithReferencesToMissing("link3"))
            const ref_0_1 = singleRefOf(forest, "link1")
            const ref_0_n = multiRefOf(forest, "link1")
            // pre-check: both references to "link3" are unresolved:
            isTrue(isUnresolvedReference(ref_0_1.getDirectly()))
            isTrue(isUnresolvedReference(ref_0_n.getDirectly()[1]))

            // apply a delta that adds a node with the missing ID to a partition:
            const partition = forest.createNode(testLanguageBase.TestPartition, "partition") as TestPartition
            forest.addPartition(partition)
            const link3 = LinkTestConcept.create("link3")
            forest.idMapping.updateWith(link3)  // (register without resolving — as happens when the delta is received before resolution)
            isTrue(isUnresolvedReference(ref_0_1.getDirectly()))  // (pre-check: still unresolved)
            forest.applyDelta(new ChildAddedDelta(partition, testLanguageBase.TestPartition_links, 0, link3))

            deepEqual(partition.links.map(idOf), ["link3"])  // (the delta was applied)
            equal(ref_0_1.getDirectly(), link3)
            equal(ref_0_1.getResolveInfo(), "customRI")
            equal(ref_0_n.getDirectly()[1], link3)
            equal(ref_0_n.getResolveInfos()[1], "third")
        })

        it("applyDelta resolves pending unresolved references against the whole subtree of the added node", () => {
            const [forest] = fixture()
            forest.deserializeInto(chunkWithReferencesToMissing("link3"))
            const ref_0_1 = singleRefOf(forest, "link1")
            isTrue(isUnresolvedReference(ref_0_1.getDirectly()))

            // apply a delta that adds a subtree whose *descendant* has the missing ID:
            const partition = forest.createNode(testLanguageBase.TestPartition, "partition") as TestPartition
            forest.addPartition(partition)
            const outer = LinkTestConcept.create("outer")
            const link3 = LinkTestConcept.create("link3")
            outer.addContainment_0_n(link3)
            forest.idMapping.updateWith(outer)  // (registers outer and link3, without resolving)
            isTrue(isUnresolvedReference(ref_0_1.getDirectly()))  // (pre-check: still unresolved)
            forest.applyDelta(new ChildAddedDelta(partition, testLanguageBase.TestPartition_links, 0, outer))

            deepEqual(partition.links.map(idOf), ["outer"])  // (the delta was applied)
            equal(ref_0_1.getDirectly(), link3)  // (resolved against the descendant)
            equal(ref_0_1.getResolveInfo(), "customRI")
        })

        it("doesn’t resolve a pending unresolved reference when the installed unresolved reference doesn’t match it", () => {
            const [forest] = fixture()
            forest.deserializeInto(chunkWithReferencesToMissing("link3"))
            const ref_0_1 = singleRefOf(forest, "link1")

            // overwrite the installed unresolved reference with one whose resolveInfo differs from the pending entry's ("customRI"):
            ref_0_1.setDirectly(new UnresolvedReference("link3", "differentRI"))

            forest.createNode(testLanguageBase.LinkTestConcept, "link3")

            // => the pending entry didn't match, so the reference is left as-is:
            isTrue(isUnresolvedReference(ref_0_1.getDirectly()))
            equal((ref_0_1.getDirectly() as UnresolvedReference).resolveInfo, "differentRI")
        })

        it("reports a problem when a pending [0..1] unresolved reference doesn’t match the installed one", () => {
            const problemReporter = new AccumulatingProblemReporter()
            const [forest] = fixture(problemReporter)
            forest.deserializeInto(chunkWithReferencesToMissing("link3"))
            const numberOfProblemsAfterDeserialization = problemReporter.allProblems.length  // (the deserializer reports each unresolvable target itself)
            const ref_0_1 = singleRefOf(forest, "link1")

            // overwrite the installed unresolved reference with one whose resolveInfo differs from the pending entry's ("customRI"):
            ref_0_1.setDirectly(new UnresolvedReference("link3", "differentRI"))

            forest.createNode(testLanguageBase.LinkTestConcept, "link3")

            // => the reference is left as-is, and exactly one problem got reported:
            isTrue(isUnresolvedReference(ref_0_1.getDirectly()))
            equal((ref_0_1.getDirectly() as UnresolvedReference).resolveInfo, "differentRI")
            equal(problemReporter.allProblems.length, numberOfProblemsAfterDeserialization + 1)
            // (the reported problem has exactly this text:)
            equal(
                problemReporter.allProblems[numberOfProblemsAfterDeserialization],
                `couldn't resolve the pending "reference_0_1" reference on the node with ID="link1": the node with ID="link3" was added, but the installed unresolved reference (targetId="link3", resolveInfo="differentRI") doesn't match the pending resolveInfo="customRI" - leaving the reference unresolved`
            )
        })

        it("reports a problem when a pending [0..n] unresolved reference doesn’t match the installed one, but resolves matching entries without a problem", () => {
            const problemReporter = new AccumulatingProblemReporter()
            const [forest] = fixture(problemReporter)
            forest.deserializeInto(chunkWithReferencesToMissing("link3"))
            const numberOfProblemsAfterDeserialization = problemReporter.allProblems.length
            const ref_0_1 = singleRefOf(forest, "link1")
            const ref_0_n = multiRefOf(forest, "link1")

            // overwrite only the installed [0..n] entry at index 1 with a mismatching resolveInfo ("third" is pending):
            ref_0_n.replaceAtIndexDirectly(new UnresolvedReference("link3", "differentRI"), 1)

            const link3 = forest.createNode(testLanguageBase.LinkTestConcept, "link3")

            // => the matching [0..1] entry got resolved, without reporting a problem:
            equal(ref_0_1.getDirectly(), link3)
            equal(ref_0_1.getResolveInfo(), "customRI")
            // => the mismatching [0..n] entry is left as-is, and reported exactly once:
            isTrue(isUnresolvedReference(ref_0_n.getDirectly()[1]))
            equal((ref_0_n.getDirectly()[1] as UnresolvedReference).resolveInfo, "differentRI")
            equal(problemReporter.allProblems.length, numberOfProblemsAfterDeserialization + 1)
            // (the reported problem has exactly this text:)
            equal(
                problemReporter.allProblems[numberOfProblemsAfterDeserialization],
                `couldn't resolve the pending "reference_0_n" reference at index 1 on the node with ID="link1": the node with ID="link3" was added, but the installed unresolved reference (targetId="link3", resolveInfo="differentRI") doesn't match the pending resolveInfo="third" - leaving the reference unresolved`
            )
        })

        it("reports a problem when the installed unresolved reference targets another ID", () => {
            const problemReporter = new AccumulatingProblemReporter()
            const [forest] = fixture(problemReporter)
            forest.deserializeInto(chunkWithReferencesToMissing("link3"))
            const numberOfProblemsAfterDeserialization = problemReporter.allProblems.length
            const ref_0_1 = singleRefOf(forest, "link1")
            const ref_0_n = multiRefOf(forest, "link1")

            ref_0_1.setDirectly(new UnresolvedReference("another-id", "customRI"))

            forest.createNode(testLanguageBase.LinkTestConcept, "link3")

            // => the [0..1] entry mismatched on target ID: left as-is and reported; the [0..n] entry matched and got resolved:
            isTrue(isUnresolvedReference(ref_0_1.getDirectly()))
            equal((ref_0_1.getDirectly() as UnresolvedReference).targetId, "another-id")
            isFalse(isUnresolvedReference(ref_0_n.getDirectly()[1]))
            equal(problemReporter.allProblems.length, numberOfProblemsAfterDeserialization + 1)
            // (the reported problem has exactly this text:)
            equal(
                problemReporter.allProblems[numberOfProblemsAfterDeserialization],
                `couldn't resolve the pending "reference_0_1" reference on the node with ID="link1": the node with ID="link3" was added, but the installed unresolved reference (targetId="another-id", resolveInfo="customRI") doesn't match the pending resolveInfo="customRI" - leaving the reference unresolved`
            )
        })

        it("doesn’t report a problem when pending unresolved references match and get resolved", () => {
            const problemReporter = new AccumulatingProblemReporter()
            const [forest] = fixture(problemReporter)
            forest.deserializeInto(chunkWithReferencesToMissing("link3"))
            const numberOfProblemsAfterDeserialization = problemReporter.allProblems.length

            const link3 = forest.createNode(testLanguageBase.LinkTestConcept, "link3")

            equal(singleRefOf(forest, "link1").getDirectly(), link3)
            equal(multiRefOf(forest, "link1").getDirectly()[1], link3)
            equal(problemReporter.allProblems.length, numberOfProblemsAfterDeserialization)  // (no new problems reported)
            deepEqual(problemReporter.allProblems.slice(numberOfProblemsAfterDeserialization), [])
        })

        it("doesn’t report a problem when the installed reference value is no longer unresolved", () => {
            const problemReporter = new AccumulatingProblemReporter()
            const [forest] = fixture(problemReporter)
            forest.deserializeInto(chunkWithReferencesToMissing("link3"))
            const numberOfProblemsAfterDeserialization = problemReporter.allProblems.length
            const ref_0_1 = singleRefOf(forest, "link1")

            // replace the installed unresolved reference by an actual node:
            const link2 = forest.idMapping.fromId("link2")
            ref_0_1.setDirectly(link2)

            forest.createNode(testLanguageBase.LinkTestConcept, "link3")

            equal(ref_0_1.getDirectly(), link2)  // (untouched)
            equal(problemReporter.allProblems.length, numberOfProblemsAfterDeserialization)  // (no new problems reported)
            deepEqual(problemReporter.allProblems.slice(numberOfProblemsAfterDeserialization), [])
        })

        it("applyDelta reports a problem when a pending unresolved reference doesn’t match the installed one", () => {
            const problemReporter = new AccumulatingProblemReporter()
            const [forest] = fixture(problemReporter)
            forest.deserializeInto(chunkWithReferencesToMissing("link3"))
            const numberOfProblemsAfterDeserialization = problemReporter.allProblems.length
            const ref_0_1 = singleRefOf(forest, "link1")
            ref_0_1.setDirectly(new UnresolvedReference("link3", "differentRI"))

            const partition = forest.createNode(testLanguageBase.TestPartition, "partition") as TestPartition
            forest.addPartition(partition)
            const link3 = LinkTestConcept.create("link3")
            forest.idMapping.updateWith(link3)  // (register without resolving — as happens when the delta is received before resolution)
            forest.applyDelta(new ChildAddedDelta(partition, testLanguageBase.TestPartition_links, 0, link3))

            isTrue(isUnresolvedReference(ref_0_1.getDirectly()))
            equal((ref_0_1.getDirectly() as UnresolvedReference).resolveInfo, "differentRI")
            equal(problemReporter.allProblems.length, numberOfProblemsAfterDeserialization + 1)
            // (the reported problem has exactly this text:)
            equal(
                problemReporter.allProblems[numberOfProblemsAfterDeserialization],
                `couldn't resolve the pending "reference_0_1" reference on the node with ID="link1": the node with ID="link3" was added, but the installed unresolved reference (targetId="link3", resolveInfo="differentRI") doesn't match the pending resolveInfo="customRI" - leaving the reference unresolved`
            )
        })

        it("reports a problem when a pending entry for a single-valued reference has an index > 0, but still resolves it", () => {
            const problemReporter = new AccumulatingProblemReporter()
            const [forest] = fixture(problemReporter)
            forest.deserializeInto(chunkWithTwoTargetsOnSingleRef("link3"))
            const numberOfProblemsAfterDeserialization = problemReporter.allProblems.length
            const ref_0_1 = singleRefOf(forest, "link1")
            isTrue(isUnresolvedReference(ref_0_1.getDirectly()))

            const link3 = forest.createNode(testLanguageBase.LinkTestConcept, "link3")

            // => the reference got resolved (the index is ignored for a single-valued reference), but a problem was reported about the index:
            equal(ref_0_1.getDirectly(), link3)
            equal(ref_0_1.getResolveInfo(), "customRI")
            equal(problemReporter.allProblems.length, numberOfProblemsAfterDeserialization + 1)
            // (the reported problem has exactly this text:)
            equal(
                problemReporter.allProblems[numberOfProblemsAfterDeserialization],
                `unexpected index 1 for a pending "reference_0_1" reference on the node with ID="link1": the reference is single-valued, so only index 0 is possible - ignoring the index`
            )
        })

        it("reports a problem for an index > 0 as well as for a mismatch on a single-valued reference", () => {
            const problemReporter = new AccumulatingProblemReporter()
            const [forest] = fixture(problemReporter)
            forest.deserializeInto(chunkWithTwoTargetsOnSingleRef("link3"))
            const numberOfnumberOfProblemsAfterDeserialization = problemReporter.allProblems.length
            const ref_0_1 = singleRefOf(forest, "link1")
            ref_0_1.setDirectly(new UnresolvedReference("link3", "differentRI"))

            forest.createNode(testLanguageBase.LinkTestConcept, "link3")

            // => the reference is left as-is, and 3 problems got reported: a mismatch for the entry at index 0, and an index>0 + mismatch for the entry at index 1:
            isTrue(isUnresolvedReference(ref_0_1.getDirectly()))
            equal((ref_0_1.getDirectly() as UnresolvedReference).resolveInfo, "differentRI")
            equal(problemReporter.allProblems.length, numberOfnumberOfProblemsAfterDeserialization + 3)
            // (the 3 added problems have exactly these texts: a mismatch report for the entry at index 0, an unexpected-index report, and a mismatch report for the entry at index 1:)
            deepEqual(problemReporter.allProblems.slice(numberOfnumberOfProblemsAfterDeserialization), [
                `couldn't resolve the pending "reference_0_1" reference on the node with ID="link1": the node with ID="link3" was added, but the installed unresolved reference (targetId="link3", resolveInfo="differentRI") doesn't match the pending resolveInfo="customRI" - leaving the reference unresolved`,
                `unexpected index 1 for a pending "reference_0_1" reference on the node with ID="link1": the reference is single-valued, so only index 0 is possible - ignoring the index`,
                `couldn't resolve the pending "reference_0_1" reference on the node with ID="link1": the node with ID="link3" was added, but the installed unresolved reference (targetId="link3", resolveInfo="differentRI") doesn't match the pending resolveInfo="customRI" - leaving the reference unresolved`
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
        equal(forest.partitions[0], partition)
        isTrue(sawChange)
        done()
    })

})

