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
    collectingDeltaReceiver,
    CompositeDelta,
    NodeBase,
    nodeBaseDetailedDeserializerWith,
    ReferenceAddedDelta,
    ReferenceChangedDelta,
    ReferenceDeletedDelta,
    RequiredMultiReferenceValueManager,
    serializeNodeBases
} from "@lionweb/class-core"

import {
    attachedLinkTestConcept,
    integerRange,
    LinkTestConcept,
    TestLanguageBase
} from "@lionweb/class-core-test-language"
import { AccumulatingProblemReporter, metaPointerForFeature, UnresolvedReference } from "@lionweb/core"
import { LionWebJsonReference } from "@lionweb/json"
import { expect } from "chai"

const testLanguageBase = TestLanguageBase.INSTANCE


describe("[1..n] reference", () => {

    it("getting an unset [1..n] reference", () => {
        const [receiveDelta, deltas] = collectingDeltaReceiver()
        const node = LinkTestConcept.create("node", receiveDelta)

        // pre-check:
        expect(deltas.length).to.equal(0)

        // action+check:
        expect(() => {
            expect(node.reference_1_n).to.deep.equal([])
        }).to.throw(`can't read required reference "reference_1_n" that's unset on instance of TestLanguage.LinkTestConcept with id=node`)
        expect(deltas.length).to.equal(0)
    })

    it("adding to a [1..n] reference", () => {
        const [receiveDelta, deltas] = collectingDeltaReceiver()
        const dst1 = LinkTestConcept.create("dst1", receiveDelta)
        const src = attachedLinkTestConcept("src", receiveDelta)

        // pre-check:
        expect(deltas.length).to.equal(1)

        // action+check:
        src.addReference_1_n(dst1)
        expect(src.reference_1_n).to.deep.equal([dst1])
        expect(dst1.parent).to.be.undefined
        expect(deltas.length).to.equal(2)
        expect(deltas[1]).to.deep.equal(new ReferenceAddedDelta(src, testLanguageBase.LinkTestConcept_reference_1_n, 0, dst1, null))

        // action+check:
        const dst2 = LinkTestConcept.create("dst2", receiveDelta)
        src.addReference_1_n(dst2)
        expect(src.reference_1_n).to.deep.equal([dst1, dst2])
        expect(dst2.parent).to.be.undefined
        expect(deltas.length).to.equal(3)
        expect(deltas[2]).to.deep.equal(new ReferenceAddedDelta(src, testLanguageBase.LinkTestConcept_reference_1_n, 1, dst2, null))
    })

    it("unsetting a [1..n] reference", () => {
        const [receiveDelta, deltas] = collectingDeltaReceiver()
        const dst = LinkTestConcept.create("dst", receiveDelta)
        const src = attachedLinkTestConcept("src", receiveDelta)

        // pre-check:
        src.addReference_1_n(dst)
        expect(dst.parent).to.be.undefined
        expect(deltas.length).to.equal(2)

        // action+check:
        expect(() => {
                src.removeReference_1_n(dst)
            }).to.throw(`can't unset required reference "reference_1_n" on instance of TestLanguage.LinkTestConcept with id=src`)
        expect(deltas.length).to.equal(2)
    })

    it("remove a target", () => {
        const [receiveDelta, deltas] = collectingDeltaReceiver()
        const dst1 = LinkTestConcept.create("dst1", receiveDelta)
        const dst2 = LinkTestConcept.create("dst2", receiveDelta)
        const dst3 = LinkTestConcept.create("dst3", receiveDelta)
        const src = attachedLinkTestConcept("src", receiveDelta)

        // pre-check:
        src.addReference_1_n(dst1)
        expect(dst1.parent).to.be.undefined
        src.addReference_1_n(dst2, "dst2-resolveInfo")
        expect(dst2.parent).to.be.undefined
        src.addReference_1_n(dst3)
        expect(dst3.parent).to.be.undefined
        expect(deltas.length).to.equal(4)

        // action+check:
        src.removeReference_1_n(dst2)
        expect(src.reference_1_n).to.deep.equal([dst1, dst3])
        expect(deltas.length).to.equal(5)
        expect(deltas[4]).to.deep.equal(new ReferenceDeletedDelta(src, testLanguageBase.LinkTestConcept_reference_1_n, 1, dst2, "dst2-resolveInfo"))
    })

    it("removing the first target of a [1..n] reference leaves the remaining targets in place", () => {
        const [receiveDelta, deltas] = collectingDeltaReceiver()
        const dst1 = LinkTestConcept.create("dst1", receiveDelta)
        const dst2 = LinkTestConcept.create("dst2", receiveDelta)
        const src = attachedLinkTestConcept("src", receiveDelta)

        // pre-check:
        src.addReference_1_n(dst1)
        src.addReference_1_n(dst2)
        expect(deltas.length).to.equal(3)

        // action+check:
        src.removeReference_1_n(dst1)
        expect(src.reference_1_n).to.deep.equal([dst2])
        expect(deltas.length).to.equal(4)
    })

    it("removing the last target of a [1..n] reference leaves the remaining targets in place", () => {
        const [receiveDelta, deltas] = collectingDeltaReceiver()
        const dst1 = LinkTestConcept.create("dst1", receiveDelta)
        const dst2 = LinkTestConcept.create("dst2", receiveDelta)
        const src = attachedLinkTestConcept("src", receiveDelta)

        // pre-check:
        src.addReference_1_n(dst1)
        src.addReference_1_n(dst2)
        expect(deltas.length).to.equal(3)

        // action+check:
        src.removeReference_1_n(dst2)
        expect(src.reference_1_n).to.deep.equal([dst1])
        expect(deltas.length).to.equal(4)
    })

    it("removing the only target of a [1..n] reference throws", () => {
        const [receiveDelta, deltas] = collectingDeltaReceiver()
        const dst = LinkTestConcept.create("dst", receiveDelta)
        const src = attachedLinkTestConcept("src", receiveDelta)

        // pre-check:
        src.addReference_1_n(dst)
        expect(deltas.length).to.equal(2)

        // action+check:
        expect(() => {
            src.removeReference_1_n(dst)
        }).to.throw(`can't unset required reference "reference_1_n" on instance of TestLanguage.LinkTestConcept with id=src`)
        expect(src.reference_1_n).to.deep.equal([dst])
        expect(deltas.length).to.equal(2)
    })

    it("trying to remove a target that wasn't in there", () => {
        const [receiveDelta, deltas] = collectingDeltaReceiver()
        const dst1 = LinkTestConcept.create("dst1", receiveDelta)
        const src = attachedLinkTestConcept("src", receiveDelta)

        // pre-check:
        src.addReference_1_n(dst1)
        expect(dst1.parent).to.be.undefined
        expect(deltas.length).to.equal(2)

        const dst2 = LinkTestConcept.create("dst2", receiveDelta)

        // action+check:
        src.removeReference_1_n(dst2)
        expect(deltas.length).to.equal(2)
        expect(src.reference_1_n).to.deep.equal([dst1])
    })

    it("moving a reference around", () => {
        const [receiveDelta, deltas] = collectingDeltaReceiver()
        const parent = attachedLinkTestConcept("parent", receiveDelta)
        const nChildren = 5
        const children = integerRange(nChildren).map((i) => LinkTestConcept.create(`child${i}`, receiveDelta))
        const child = (i: number) => children[i]
        children.forEach((child) => {
            parent.addReference_1_n(child)
        })

        // pre-check:
        expect(deltas.length).to.equal(1 + nChildren)

        // action1+check:
        parent.moveReference_1_n(1, 3)
        expect(parent.reference_1_n).to.deep.equal([0, 2, 3, 1, 4].map(child))
        expect(deltas.length).to.equal(nChildren + 2)
        expect(deltas[nChildren + 1]).to.deep.equal(new CompositeDelta([
                new ReferenceDeletedDelta(parent, testLanguageBase.LinkTestConcept_reference_1_n, 1, child(1), null),
                new ReferenceAddedDelta(parent, testLanguageBase.LinkTestConcept_reference_1_n, 2, child(1), null)
            ]))

        // action2+check:
        parent.moveReference_1_n(3, 1)
        expect(parent.reference_1_n).to.deep.equal([0, 1, 2, 3, 4].map(child))
        expect(deltas.length).to.equal(nChildren + 3)
        expect(deltas[nChildren + 2]).to.deep.equal(new CompositeDelta([
                new ReferenceDeletedDelta(parent, testLanguageBase.LinkTestConcept_reference_1_n, 3, child(1), null),
                new ReferenceAddedDelta(parent, testLanguageBase.LinkTestConcept_reference_1_n, 1, child(1), null)
            ]))

        // action3+check:
        parent.moveReference_1_n(2, 2)
        expect(parent.reference_1_n).to.deep.equal([0, 1, 2, 3, 4].map(child))
        expect(deltas.length).to.equal(nChildren + 3)
    })

    it("replaceAtIndexDirectly replaces the target and resolveInfo at the given index, without emitting a delta", () => {
        const node1 = LinkTestConcept.create("node1")
        const node2 = LinkTestConcept.create("node2")
        const node3 = LinkTestConcept.create("node3")
        const node4 = LinkTestConcept.create("node4")
        expect(node1.getReferenceValueManager(testLanguageBase.LinkTestConcept_reference_1_n)).to.be.instanceof(RequiredMultiReferenceValueManager)
        const valueManager = node1.getReferenceValueManager(testLanguageBase.LinkTestConcept_reference_1_n) as RequiredMultiReferenceValueManager<LinkTestConcept>
        valueManager.addDirectly(node2, "ri2")  // index = 0
        valueManager.addDirectly(node3, null)             // index = 1
        expect(valueManager.getResolveInfosDirectly()).to.deep.equal(["ri2", null])

        // action:
        valueManager.setAtIndexDirectly(node4, 1, "ri4")
        expect(valueManager.getDirectly()[0]).to.equal(node2)
        expect(valueManager.getDirectly()[1]).to.equal(node4)
        expect(valueManager.getResolveInfosDirectly()).to.deep.equal(["ri2", "ri4"])

        expect(() => valueManager.setAtIndexDirectly(node4, 5, null)).to.throw(`the largest valid index for an array with 2 elements is 1, but got: 5`)
    })

})


describe("move and moveDirectly on a [1..n] reference", () => {

    const setup = (nTargets = 4) => {
        const [receiveDelta, deltas] = collectingDeltaReceiver()
        const parent = attachedLinkTestConcept("parent", receiveDelta)
        const targets = integerRange(nTargets).map((i) => LinkTestConcept.create(`target${i}`, receiveDelta))
        const referenceValueManager = parent.getReferenceValueManager(testLanguageBase.LinkTestConcept_reference_1_n)
        expect(referenceValueManager).to.be.instanceof(RequiredMultiReferenceValueManager)
        const valueManager = referenceValueManager as RequiredMultiReferenceValueManager<LinkTestConcept>
        targets.forEach((target, i) => valueManager.addDirectly(target, `ri${i}`))
        return { receiveDelta, deltas, parent, targets, valueManager }
    }

    describe("moveDirectly", () => {

        it("moves a target forward, returns it, preserves its resolveInfo, and emits no delta", () => {
            const { deltas, targets, valueManager } = setup()
            const preDeltaCount = deltas.length

            const moved = valueManager.moveDirectly(1, 3)

            expect(moved).to.equal(targets[1])
            expect(valueManager.getDirectly()).to.deep.equal([targets[0], targets[2], targets[3], targets[1]])
            expect(valueManager.getResolveInfosDirectly()).to.deep.equal(["ri0", "ri2", "ri3", "ri1"])
            expect(deltas.length).to.equal(preDeltaCount)
        })

        it("moves a target backward, returns it, and emits no delta", () => {
            const { deltas, targets, valueManager } = setup()
            const preDeltaCount = deltas.length

            const moved = valueManager.moveDirectly(3, 0)

            expect(moved).to.equal(targets[3])
            expect(valueManager.getDirectly()).to.deep.equal([targets[3], targets[0], targets[1], targets[2]])
            expect(deltas.length).to.equal(preDeltaCount)
        })

        it("moving with oldIndex === newIndex returns undefined and changes nothing", () => {
            const { deltas, targets, valueManager } = setup()
            const preDeltaCount = deltas.length

            const moved = valueManager.moveDirectly(2, 2)

            expect(moved).to.be.undefined
            expect(valueManager.getDirectly()).to.deep.equal(targets)
            expect(deltas.length).to.equal(preDeltaCount)
        })

        it("throws on invalid indices", () => {
            const { valueManager } = setup()
            expect(() => valueManager.moveDirectly(4, 0)).to.throw(`the largest valid index for an array with 4 elements is 3, but got: 4`)
            expect(() => valueManager.moveDirectly(0, 4)).to.throw(`the largest valid index for an array with 4 elements is 3, but got: 4`)
            expect(() => valueManager.moveDirectly(-1, 0)).to.throw(`an array index must be a non-negative integer, but got: -1`)
            expect(() => valueManager.moveDirectly(0, 1.5)).to.throw(`an array index must be an integer, but got: 1.5`)
        })

        it("throws on an empty reference", () => {
            const [receiveDelta] = collectingDeltaReceiver()
            const parent = attachedLinkTestConcept("parent", receiveDelta)
            const valueManager = parent.getReferenceValueManager(testLanguageBase.LinkTestConcept_reference_1_n) as RequiredMultiReferenceValueManager<LinkTestConcept>
            expect(() => valueManager.moveDirectly(0, 0)).to.throw(`an empty array has no valid indices (got: 0)`)
        })

    })

    describe("move", () => {

        it("emits a CompositeDelta with deleted-then-added when moving forward", () => {
            const { deltas, parent, targets, valueManager } = setup()
            const preDeltaCount = deltas.length

            valueManager.move(1, 3)

            expect(valueManager.getDirectly()).to.deep.equal([targets[0], targets[2], targets[3], targets[1]])
            expect(deltas.length).to.equal(preDeltaCount + 1)
            expect(deltas[preDeltaCount]).to.deep.equal(new CompositeDelta([
                new ReferenceDeletedDelta(parent, testLanguageBase.LinkTestConcept_reference_1_n, 1, targets[1], "ri1"),
                new ReferenceAddedDelta(parent, testLanguageBase.LinkTestConcept_reference_1_n, 2, targets[1], "ri1")
            ]))
        })

        it("emits a CompositeDelta with deleted-then-added at the new index when moving backward", () => {
            const { deltas, parent, targets, valueManager } = setup()
            const preDeltaCount = deltas.length

            valueManager.move(3, 0)

            expect(valueManager.getDirectly()).to.deep.equal([targets[3], targets[0], targets[1], targets[2]])
            expect(deltas.length).to.equal(preDeltaCount + 1)
            expect(deltas[preDeltaCount]).to.deep.equal(new CompositeDelta([
                new ReferenceDeletedDelta(parent, testLanguageBase.LinkTestConcept_reference_1_n, 3, targets[3], "ri3"),
                new ReferenceAddedDelta(parent, testLanguageBase.LinkTestConcept_reference_1_n, 0, targets[3], "ri3")
            ]))
        })

        it("moving with oldIndex === newIndex emits no delta and changes nothing", () => {
            const { deltas, targets, valueManager } = setup()
            const preDeltaCount = deltas.length

            valueManager.move(2, 2)

            expect(valueManager.getDirectly()).to.deep.equal(targets)
            expect(deltas.length).to.equal(preDeltaCount)
        })

        it("throws on invalid indices and emits no delta", () => {
            const { deltas, valueManager } = setup()
            const preDeltaCount = deltas.length

            expect(() => valueManager.move(0, 4)).to.throw(`the largest valid index for an array with 4 elements is 3, but got: 4`)
            expect(deltas.length).to.equal(preDeltaCount)
        })

    })

})


describe("storing of resolveInfo on a [1..n] reference", () => {

    it("works, including serialization and subsequent deserialization", () => {
        const node1 = LinkTestConcept.create("node1")
        const node2 = LinkTestConcept.create("node2")
        node2.name = "foo"
        const valueManager1 = node1.getReferenceValueManager(testLanguageBase.LinkTestConcept_reference_1_n)
        expect(valueManager1).to.be.instanceof(RequiredMultiReferenceValueManager)
        const reference_1_nValueManager1 = valueManager1 as RequiredMultiReferenceValueManager<LinkTestConcept>
        expect(reference_1_nValueManager1.getDirectly()).to.deep.equal([])
        expect(reference_1_nValueManager1.getResolveInfosDirectly()).to.deep.equal([])

        reference_1_nValueManager1.addDirectly(node2, "bar") // resolveInfo !== "foo" === name of node2
        expect(reference_1_nValueManager1.getDirectly()).to.deep.equal([node2])
        expect(reference_1_nValueManager1.getResolveInfosDirectly()).to.deep.equal(["bar"])

        const chunk = serializeNodeBases([node1, node2])
        const serializedNode1 = chunk.nodes.find(({ id }) => id === "node1")
        expect(serializedNode1).to.not.be.undefined
        expect(serializedNode1?.references[0]).to.deep.equal({
            reference: metaPointerForFeature(testLanguageBase.LinkTestConcept_reference_1_n),
            targets: [
                { reference: "node2", resolveInfo: "bar" }
            ]
        } satisfies LionWebJsonReference)

        const problemReporter = new AccumulatingProblemReporter()
        const deserialization = nodeBaseDetailedDeserializerWith({ languageBases: [testLanguageBase], problemReporter })(chunk)
        expect(problemReporter.allProblems).to.deep.equal([])
        const deserializedNode1 = deserialization.idMapping.fromId("node1")
        expect(deserializedNode1).to.not.be.undefined
        expect(deserializedNode1).to.be.instanceof(NodeBase)
        const valueManager2 = (deserializedNode1 as NodeBase).getReferenceValueManager(testLanguageBase.LinkTestConcept_reference_1_n)
        expect(valueManager2).to.be.instanceof(RequiredMultiReferenceValueManager)
        const reference_1_nValueManager2 = valueManager2 as RequiredMultiReferenceValueManager<LinkTestConcept>
        expect(reference_1_nValueManager2.getDirectly()).to.deep.equal([deserialization.idMapping.fromId("node2")])
        expect(reference_1_nValueManager2.getResolveInfosDirectly()).to.deep.equal(["bar"])
    })

})


describe("resolveInfo on a [1..n] reference via the delta-emitting API", () => {

    it("adding with a resolveInfo stores it and emits a ReferenceAddedDelta", () => {
        const [receiveDelta, deltas] = collectingDeltaReceiver()
        const dst1 = LinkTestConcept.create("dst1", receiveDelta)
        const dst2 = LinkTestConcept.create("dst2", receiveDelta)
        const src = attachedLinkTestConcept("src", receiveDelta)
        expect(src.getReferenceValueManager(testLanguageBase.LinkTestConcept_reference_1_n)).to.be.instanceof(RequiredMultiReferenceValueManager)
        const valueManager = src.getReferenceValueManager(testLanguageBase.LinkTestConcept_reference_1_n) as RequiredMultiReferenceValueManager<LinkTestConcept>

        // pre-check:
        expect(deltas.length).to.equal(1)
        expect(valueManager.getResolveInfosDirectly()).to.deep.equal([])

        // action+check:
        src.addReference_1_n(dst1, "ri-1")
        expect(src.reference_1_n).to.deep.equal([dst1])
        expect(valueManager.getResolveInfosDirectly()).to.deep.equal(["ri-1"])
        expect(deltas.length).to.equal(2)
        expect(deltas[1]).to.deep.equal(new ReferenceAddedDelta(src, testLanguageBase.LinkTestConcept_reference_1_n, 0, dst1, "ri-1"))

        // action+check:
        src.addReference_1_n(dst2)
        expect(src.reference_1_n).to.deep.equal([dst1, dst2])
        expect(valueManager.getResolveInfosDirectly()).to.deep.equal(["ri-1", null])
        expect(deltas.length).to.equal(3)
        expect(deltas[2]).to.deep.equal(new ReferenceAddedDelta(src, testLanguageBase.LinkTestConcept_reference_1_n, 1, dst2, null))
    })

    it("adding without a resolveInfo stores null for it", () => {
        const [receiveDelta] = collectingDeltaReceiver()
        const dst = LinkTestConcept.create("dst", receiveDelta)
        const src = attachedLinkTestConcept("src", receiveDelta)
        expect(src.getReferenceValueManager(testLanguageBase.LinkTestConcept_reference_1_n)).to.be.instanceof(RequiredMultiReferenceValueManager)
        const valueManager = src.getReferenceValueManager(testLanguageBase.LinkTestConcept_reference_1_n) as RequiredMultiReferenceValueManager<LinkTestConcept>

        src.addReference_1_n(dst)
        expect(valueManager.getResolveInfosDirectly()).to.deep.equal([null])
    })

    it("moving a target moves its resolveInfo along", () => {
        const [receiveDelta] = collectingDeltaReceiver()
        const dst1 = LinkTestConcept.create("dst1", receiveDelta)
        const dst2 = LinkTestConcept.create("dst2", receiveDelta)
        const dst3 = LinkTestConcept.create("dst3", receiveDelta)
        const src = attachedLinkTestConcept("src", receiveDelta)
        expect(src.getReferenceValueManager(testLanguageBase.LinkTestConcept_reference_1_n)).to.be.instanceof(RequiredMultiReferenceValueManager)
        const valueManager = src.getReferenceValueManager(testLanguageBase.LinkTestConcept_reference_1_n) as RequiredMultiReferenceValueManager<LinkTestConcept>

        // pre-check:
        src.addReference_1_n(dst1, "ri-1")
        src.addReference_1_n(dst2, "ri-2")
        src.addReference_1_n(dst3, "ri-3")
        expect(valueManager.getResolveInfosDirectly()).to.deep.equal(["ri-1", "ri-2", "ri-3"])

        // action+check:
        src.moveReference_1_n(0, 2)
        expect(src.reference_1_n).to.deep.equal([dst2, dst3, dst1])
        expect(valueManager.getResolveInfosDirectly()).to.deep.equal(["ri-2", "ri-3", "ri-1"])
    })

    it("serializes and deserializes multiple resolveInfos in order", () => {
        const node1 = LinkTestConcept.create("node1")
        const node2 = LinkTestConcept.create("node2")
        const node3 = LinkTestConcept.create("node3")
        expect(node1.getReferenceValueManager(testLanguageBase.LinkTestConcept_reference_1_n)).to.be.instanceof(RequiredMultiReferenceValueManager)
        const valueManager1 = node1.getReferenceValueManager(testLanguageBase.LinkTestConcept_reference_1_n) as RequiredMultiReferenceValueManager<LinkTestConcept>
        valueManager1.addDirectly(node2, "ri-2")
        valueManager1.addDirectly(node3, "ri-3")
        expect(valueManager1.getResolveInfosDirectly()).to.deep.equal(["ri-2", "ri-3"])

        const chunk = serializeNodeBases([node1, node2, node3])
        const serializedNode1 = chunk.nodes.find(({ id }) => id === "node1")
        expect(serializedNode1).to.not.be.undefined
        expect(serializedNode1?.references[0]).to.deep.equal({
            reference: metaPointerForFeature(testLanguageBase.LinkTestConcept_reference_1_n),
            targets: [
                { reference: "node2", resolveInfo: "ri-2" },
                { reference: "node3", resolveInfo: "ri-3" }
            ]
        } satisfies LionWebJsonReference)

        const problemReporter = new AccumulatingProblemReporter()
        const deserialization = nodeBaseDetailedDeserializerWith({ languageBases: [testLanguageBase], problemReporter })(chunk)
        expect(problemReporter.allProblems).to.deep.equal([])
        expect(deserialization.idMapping.fromId("node1")).to.be.instanceof(NodeBase)
        const deserializedNode1 = deserialization.idMapping.fromId("node1") as NodeBase
        expect(deserializedNode1.getReferenceValueManager(testLanguageBase.LinkTestConcept_reference_1_n)).to.be.instanceof(RequiredMultiReferenceValueManager)
        const valueManager2 = deserializedNode1.getReferenceValueManager(testLanguageBase.LinkTestConcept_reference_1_n) as RequiredMultiReferenceValueManager<LinkTestConcept>
        expect(valueManager2.getDirectly()).to.deep.equal(["node2", "node3"].map((id) => deserialization.idMapping.fromId(id)))
        expect(valueManager2.getResolveInfosDirectly()).to.deep.equal(["ri-2", "ri-3"])
    })

})


describe("setAtIndex and setResolveInfoAtIndex on a [1..n] reference", () => {

    it("setAtIndex with a different target replaces target and resolveInfo, emitting a CompositeDelta of delete+add", () => {
        const [receiveDelta, deltas] = collectingDeltaReceiver()
        const dst1 = LinkTestConcept.create("dst1", receiveDelta)
        const dst2 = LinkTestConcept.create("dst2", receiveDelta)
        const dst3 = LinkTestConcept.create("dst3", receiveDelta)
        const src = attachedLinkTestConcept("src", receiveDelta)
        expect(src.getReferenceValueManager(testLanguageBase.LinkTestConcept_reference_1_n)).to.be.instanceof(RequiredMultiReferenceValueManager)
        const valueManager = src.getReferenceValueManager(testLanguageBase.LinkTestConcept_reference_1_n) as RequiredMultiReferenceValueManager<LinkTestConcept>

        // pre-check:
        src.addReference_1_n(dst1, "ri-1")
        src.addReference_1_n(dst2, "ri-2")
        expect(deltas.length).to.equal(3)

        // action+check:
        valueManager.setAtIndex(dst3, 0, "ri-3")
        expect(src.reference_1_n).to.deep.equal([dst3, dst2])
        expect(valueManager.getResolveInfosDirectly()).to.deep.equal(["ri-3", "ri-2"])
        expect(deltas.length).to.equal(4)
        expect(deltas[3]).to.deep.equal(new CompositeDelta([
                new ReferenceDeletedDelta(src, testLanguageBase.LinkTestConcept_reference_1_n, 0, dst1, "ri-1"),
                new ReferenceAddedDelta(src, testLanguageBase.LinkTestConcept_reference_1_n, 0, dst3, "ri-3")
            ]))
    })

    it("setAtIndex with the same target but a different resolveInfo emits a ReferenceChangedDelta", () => {
        const [receiveDelta, deltas] = collectingDeltaReceiver()
        const dst1 = LinkTestConcept.create("dst1", receiveDelta)
        const src = attachedLinkTestConcept("src", receiveDelta)
        expect(src.getReferenceValueManager(testLanguageBase.LinkTestConcept_reference_1_n)).to.be.instanceof(RequiredMultiReferenceValueManager)
        const valueManager = src.getReferenceValueManager(testLanguageBase.LinkTestConcept_reference_1_n) as RequiredMultiReferenceValueManager<LinkTestConcept>

        // pre-check:
        src.addReference_1_n(dst1, "ri-1")
        expect(deltas.length).to.equal(2)

        // action+check:
        valueManager.setAtIndex(dst1, 0, "ri-2")
        expect(src.reference_1_n).to.deep.equal([dst1])
        expect(valueManager.getResolveInfosDirectly()).to.deep.equal(["ri-2"])
        expect(deltas.length).to.equal(3)
        expect(deltas[2]).to.deep.equal(new ReferenceChangedDelta(src, testLanguageBase.LinkTestConcept_reference_1_n, 0, dst1, "ri-2", dst1, "ri-1"))
    })

    it("setAtIndex with the same target and the same resolveInfo emits no delta", () => {
        const [receiveDelta, deltas] = collectingDeltaReceiver()
        const dst1 = LinkTestConcept.create("dst1", receiveDelta)
        const src = attachedLinkTestConcept("src", receiveDelta)
        expect(src.getReferenceValueManager(testLanguageBase.LinkTestConcept_reference_1_n)).to.be.instanceof(RequiredMultiReferenceValueManager)
        const valueManager = src.getReferenceValueManager(testLanguageBase.LinkTestConcept_reference_1_n) as RequiredMultiReferenceValueManager<LinkTestConcept>

        // pre-check:
        src.addReference_1_n(dst1, "ri-1")
        expect(deltas.length).to.equal(2)

        // action+check:
        valueManager.setAtIndex(dst1, 0, "ri-1")
        expect(valueManager.getResolveInfosDirectly()).to.deep.equal(["ri-1"])
        expect(deltas.length).to.equal(2)    // (no new delta)
    })

    it("setAtIndex with the same target and no resolveInfo clears the stored resolveInfo, emitting a ReferenceChangedDelta", () => {
        const [receiveDelta, deltas] = collectingDeltaReceiver()
        const dst1 = LinkTestConcept.create("dst1", receiveDelta)
        const src = attachedLinkTestConcept("src", receiveDelta)
        expect(src.getReferenceValueManager(testLanguageBase.LinkTestConcept_reference_1_n)).to.be.instanceof(RequiredMultiReferenceValueManager)
        const valueManager = src.getReferenceValueManager(testLanguageBase.LinkTestConcept_reference_1_n) as RequiredMultiReferenceValueManager<LinkTestConcept>

        // pre-check:
        src.addReference_1_n(dst1, "ri-1")
        expect(deltas.length).to.equal(2)

        // action+check:
        valueManager.setAtIndex(dst1, 0, null)
        expect(src.reference_1_n).to.deep.equal([dst1])
        expect(valueManager.getResolveInfosDirectly()).to.deep.equal([null])
        expect(deltas.length).to.equal(3)
        expect(deltas[2]).to.deep.equal(new ReferenceChangedDelta(src, testLanguageBase.LinkTestConcept_reference_1_n, 0, dst1, null, dst1, "ri-1"))
    })

    it("setAtIndex with an out-of-bounds index throws", () => {
        const [receiveDelta] = collectingDeltaReceiver()
        const dst1 = LinkTestConcept.create("dst1", receiveDelta)
        const dst2 = LinkTestConcept.create("dst2", receiveDelta)
        const src = attachedLinkTestConcept("src", receiveDelta)
        expect(src.getReferenceValueManager(testLanguageBase.LinkTestConcept_reference_1_n)).to.be.instanceof(RequiredMultiReferenceValueManager)
        const valueManager = src.getReferenceValueManager(testLanguageBase.LinkTestConcept_reference_1_n) as RequiredMultiReferenceValueManager<LinkTestConcept>

        // pre-check:
        src.addReference_1_n(dst1)

        expect(() => valueManager.setAtIndex(dst2, 5, "ri-x")).to.throw()
        expect(src.reference_1_n).to.deep.equal([dst1])
    })

    it("setResolveInfoAtIndex updates the resolveInfo at the given index without changing the target, emitting a ReferenceChangedDelta", () => {
        const [receiveDelta, deltas] = collectingDeltaReceiver()
        const dst1 = LinkTestConcept.create("dst1", receiveDelta)
        const dst2 = LinkTestConcept.create("dst2", receiveDelta)
        const src = attachedLinkTestConcept("src", receiveDelta)
        expect(src.getReferenceValueManager(testLanguageBase.LinkTestConcept_reference_1_n)).to.be.instanceof(RequiredMultiReferenceValueManager)
        const valueManager = src.getReferenceValueManager(testLanguageBase.LinkTestConcept_reference_1_n) as RequiredMultiReferenceValueManager<LinkTestConcept>

        // pre-check:
        src.addReference_1_n(dst1, "ri-1")
        src.addReference_1_n(dst2, "ri-2")
        expect(deltas.length).to.equal(3)

        // action+check (via the generated API):
        src.setResolveInfoForReference_1_nAtIndex(0, "ri-1b")
        expect(src.reference_1_n).to.deep.equal([dst1, dst2])
        expect(valueManager.getResolveInfosDirectly()).to.deep.equal(["ri-1b", "ri-2"])
        expect(deltas.length).to.equal(4)
        expect(deltas[3]).to.deep.equal(new ReferenceChangedDelta(src, testLanguageBase.LinkTestConcept_reference_1_n, 0, dst1, "ri-1b", dst1, "ri-1"))
    })

    it("setResolveInfoAtIndex without a resolveInfo clears the stored resolveInfo at the given index, emitting a ReferenceChangedDelta", () => {
        const [receiveDelta, deltas] = collectingDeltaReceiver()
        const dst1 = LinkTestConcept.create("dst1", receiveDelta)
        const dst2 = LinkTestConcept.create("dst2", receiveDelta)
        const src = attachedLinkTestConcept("src", receiveDelta)
        expect(src.getReferenceValueManager(testLanguageBase.LinkTestConcept_reference_1_n)).to.be.instanceof(RequiredMultiReferenceValueManager)
        const valueManager = src.getReferenceValueManager(testLanguageBase.LinkTestConcept_reference_1_n) as RequiredMultiReferenceValueManager<LinkTestConcept>

        // pre-check:
        src.addReference_1_n(dst1, "ri-1")
        src.addReference_1_n(dst2, "ri-2")
        expect(deltas.length).to.equal(3)

        // action+check (via the generated API):
        src.setResolveInfoForReference_1_nAtIndex(0, null)
        expect(src.reference_1_n).to.deep.equal([dst1, dst2])
        expect(valueManager.getResolveInfosDirectly()).to.deep.equal([null, "ri-2"])
        expect(deltas.length).to.equal(4)
        expect(deltas[3]).to.deep.equal(new ReferenceChangedDelta(src, testLanguageBase.LinkTestConcept_reference_1_n, 0, dst1, null, dst1, "ri-1"))
    })

    it("setResolveInfoAtIndex with an out-of-bounds index throws", () => {
        const [receiveDelta] = collectingDeltaReceiver()
        const dst1 = LinkTestConcept.create("dst1", receiveDelta)
        const src = attachedLinkTestConcept("src", receiveDelta)
        expect(src.getReferenceValueManager(testLanguageBase.LinkTestConcept_reference_1_n)).to.be.instanceof(RequiredMultiReferenceValueManager)

        // pre-check:
        src.addReference_1_n(dst1)

        expect(() => {
            src.setResolveInfoForReference_1_nAtIndex(5, "ri")
        }).to.throw()
        expect(src.reference_1_n).to.deep.equal([dst1])
    })

})


describe("the (target, resolveInfo) invariant on a [1..n] reference value manager", () => {

    const valueManagerOf = (node: LinkTestConcept) =>
        node.getReferenceValueManager(testLanguageBase.LinkTestConcept_reference_1_n) as RequiredMultiReferenceValueManager<LinkTestConcept>

    it("addDirectly accepts an unresolved reference when the given resolveInfo equals its own resolveInfo", () => {
        const valueManager = valueManagerOf(LinkTestConcept.create("node"))
        const unresolved = new UnresolvedReference("target-id", "ri")

        valueManager.addDirectly(unresolved, "ri")

        expect(valueManager.getDirectly()).to.deep.equal([unresolved])
        expect(valueManager.getResolveInfosDirectly()).to.deep.equal(["ri"])
    })

    it("addDirectly throws on an unresolved reference with a differing resolveInfo, leaving the reference empty", () => {
        const valueManager = valueManagerOf(LinkTestConcept.create("node"))

        expect(() => valueManager.addDirectly(new UnresolvedReference("target-id", "ri"), null)).to.throw(
            `expected resolveInfo="null" in ReferenceData to be equal to resolveInfo="ri" of unresolved reference`
        )

        expect(valueManager.getDirectly()).to.deep.equal([])
        expect(valueManager.getResolveInfosDirectly()).to.deep.equal([])
    })

    it("add throws on an unresolved reference with a differing resolveInfo, without emitting a delta", () => {
        const [receiveDelta, deltas] = collectingDeltaReceiver()
        const src = attachedLinkTestConcept("src", receiveDelta)
        const valueManager = valueManagerOf(src)

        // pre-check:
        expect(deltas.length).to.equal(1)  // (attaching src)

        expect(() => valueManager.add(new UnresolvedReference("target-id", "ri"), "other")).to.throw(
            `expected resolveInfo="other" in ReferenceData to be equal to resolveInfo="ri" of unresolved reference`
        )

        expect(valueManager.getDirectly()).to.deep.equal([])
        expect(deltas.length).to.equal(1)  // (no delta emitted)
    })

    it("insertAtIndexDirectly throws on a mismatching unresolved reference, leaving the existing entries unchanged", () => {
        const dst = LinkTestConcept.create("dst")
        const valueManager = valueManagerOf(LinkTestConcept.create("node"))
        valueManager.addDirectly(dst, "ri-dst")

        expect(() => valueManager.insertAtIndexDirectly(new UnresolvedReference("target-id", "ri"), 0, "other")).to.throw(
            `expected resolveInfo="other" in ReferenceData to be equal to resolveInfo="ri" of unresolved reference`
        )

        expect(valueManager.getDirectly()).to.deep.equal([dst])
        expect(valueManager.getResolveInfosDirectly()).to.deep.equal(["ri-dst"])
    })

    it("setAtIndexDirectly throws on a mismatching unresolved reference, leaving the entry unchanged", () => {
        const dst = LinkTestConcept.create("dst")
        const valueManager = valueManagerOf(LinkTestConcept.create("node"))
        valueManager.addDirectly(dst, "ri-dst")

        expect(() => valueManager.setAtIndexDirectly(new UnresolvedReference("target-id", "ri"), 0, "other")).to.throw(
            `expected resolveInfo="other" in ReferenceData to be equal to resolveInfo="ri" of unresolved reference`
        )

        expect(valueManager.getDirectly()).to.deep.equal([dst])
        expect(valueManager.getResolveInfosDirectly()).to.deep.equal(["ri-dst"])
    })

    it("setAtIndex throws on a mismatching unresolved reference, without emitting a delta", () => {
        const [receiveDelta, deltas] = collectingDeltaReceiver()
        const src = attachedLinkTestConcept("src", receiveDelta)
        const valueManager = valueManagerOf(src)
        const dst = LinkTestConcept.create("dst", receiveDelta)
        valueManager.addDirectly(dst, null)
        expect(deltas.length).to.equal(1)  // (attaching src; addDirectly emits no delta)

        expect(() => valueManager.setAtIndex(new UnresolvedReference("target-id", "ri"), 0, "other")).to.throw(
            `expected resolveInfo="other" in ReferenceData to be equal to resolveInfo="ri" of unresolved reference`
        )

        expect(valueManager.getDirectly()).to.deep.equal([dst])
        expect(deltas.length).to.equal(1)  // (no delta emitted)
    })

    it("setResolveInfoAtIndex throws when changing the resolveInfo of an unresolved-reference entry to a differing value", () => {
        const valueManager = valueManagerOf(LinkTestConcept.create("node"))
        valueManager.addDirectly(new UnresolvedReference("target-id", "ri"), "ri")

        expect(() => valueManager.setResolveInfoAtIndex(0, "other")).to.throw(
            `expected resolveInfo="other" in ReferenceData to be equal to resolveInfo="ri" of unresolved reference`
        )

        expect(valueManager.getResolveInfosDirectly()).to.deep.equal(["ri"])
    })

    it("setResolveInfoAtIndex with the same resolveInfo as the unresolved reference's is accepted", () => {
        const valueManager = valueManagerOf(LinkTestConcept.create("node"))
        const unresolved = new UnresolvedReference("target-id", "ri")
        valueManager.addDirectly(unresolved, "ri")

        valueManager.setResolveInfoAtIndex(0, "ri")

        expect(valueManager.getDirectly()).to.deep.equal([unresolved])
        expect(valueManager.getResolveInfosDirectly()).to.deep.equal(["ri"])
    })

})

