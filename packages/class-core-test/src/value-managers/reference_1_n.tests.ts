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
import { AccumulatingProblemReporter, metaPointerForFeature } from "@lionweb/core"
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
        expect(dst1.parent).to.equal(undefined)
        expect(deltas.length).to.equal(2)
        expect(deltas[1]).to.deep.equal(new ReferenceAddedDelta(src, testLanguageBase.LinkTestConcept_reference_1_n, 0, dst1))

        // action+check:
        const dst2 = LinkTestConcept.create("dst2", receiveDelta)
        src.addReference_1_n(dst2)
        expect(src.reference_1_n).to.deep.equal([dst1, dst2])
        expect(dst2.parent).to.equal(undefined)
        expect(deltas.length).to.equal(3)
        expect(deltas[2]).to.deep.equal(new ReferenceAddedDelta(src, testLanguageBase.LinkTestConcept_reference_1_n, 1, dst2))
    })

    it("unsetting a [1..n] reference", () => {
        const [receiveDelta, deltas] = collectingDeltaReceiver()
        const dst = LinkTestConcept.create("dst", receiveDelta)
        const src = attachedLinkTestConcept("src", receiveDelta)

        // pre-check:
        src.addReference_1_n(dst)
        expect(dst.parent).to.equal(undefined)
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
        expect(dst1.parent).to.equal(undefined)
        src.addReference_1_n(dst2)
        expect(dst2.parent).to.equal(undefined)
        src.addReference_1_n(dst3)
        expect(dst3.parent).to.equal(undefined)
        expect(deltas.length).to.equal(4)

        // action+check:
        src.removeReference_1_n(dst2)
        expect(src.reference_1_n).to.deep.equal([dst1, dst3])
        expect(deltas.length).to.equal(5)
        expect(deltas[4]).to.deep.equal(new ReferenceDeletedDelta(src, testLanguageBase.LinkTestConcept_reference_1_n, 1, dst2))
    })

    it("trying to remove a target that wasn't in there", () => {
        const [receiveDelta, deltas] = collectingDeltaReceiver()
        const dst1 = LinkTestConcept.create("dst1", receiveDelta)
        const src = attachedLinkTestConcept("src", receiveDelta)

        // pre-check:
        src.addReference_1_n(dst1)
        expect(dst1.parent).to.equal(undefined)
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
                new ReferenceDeletedDelta(parent, testLanguageBase.LinkTestConcept_reference_1_n, 1, child(1)),
                new ReferenceAddedDelta(parent, testLanguageBase.LinkTestConcept_reference_1_n, 2, child(1))
            ]))

        // action2+check:
        parent.moveReference_1_n(3, 1)
        expect(parent.reference_1_n).to.deep.equal([0, 1, 2, 3, 4].map(child))
        expect(deltas.length).to.equal(nChildren + 3)
        expect(deltas[nChildren + 2]).to.deep.equal(new CompositeDelta([
                new ReferenceDeletedDelta(parent, testLanguageBase.LinkTestConcept_reference_1_n, 3, child(1)),
                new ReferenceAddedDelta(parent, testLanguageBase.LinkTestConcept_reference_1_n, 1, child(1))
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
        valueManager.addDirectly(node3)                    // index = 1
        expect(valueManager.getResolveInfos()).to.deep.equal(["ri2", undefined])

        // action:
        valueManager.replaceAtIndexDirectly(node4, 1, "ri4")
        expect(valueManager.getDirectly()[0]).to.equal(node2)
        expect(valueManager.getDirectly()[1]).to.equal(node4)
        expect(valueManager.getResolveInfos()).to.deep.equal(["ri2", "ri4"])

        expect(() => valueManager.replaceAtIndexDirectly(node4, 5)).to.throw(`the largest valid index for an array with 2 elements is 1, but got: 5`)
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
        expect(reference_1_nValueManager1.getResolveInfos()).to.deep.equal([])

        reference_1_nValueManager1.addDirectly(node2, "bar") // resolveInfo !== "foo" === name of node2
        expect(reference_1_nValueManager1.getDirectly()).to.deep.equal([node2])
        expect(reference_1_nValueManager1.getResolveInfos()).to.deep.equal(["bar"])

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
        expect(reference_1_nValueManager2.getResolveInfos()).to.deep.equal(["bar"])
    })

})

