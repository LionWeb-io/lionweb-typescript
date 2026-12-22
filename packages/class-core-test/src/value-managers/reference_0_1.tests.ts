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
    NodeBase,
    nodeBaseDetailedDeserializerWith,
    OptionalSingleReferenceValueManager,
    ReferenceAddedDelta,
    ReferenceChangedDelta,
    ReferenceDeletedDelta,
    serializeNodeBases
} from "@lionweb/class-core"
import { LionWebJsonMetaPointer, LionWebJsonReference, LionWebJsonReferenceTarget } from "@lionweb/json"

import { attachedLinkTestConcept, LinkTestConcept, TestLanguageBase } from "@lionweb/class-core-test-language"
import {
    AccumulatingProblemReporter,
    metaPointerForFeature,
    referenceToSet,
    ResolveInfo,
    UnresolvedReference
} from "@lionweb/core"
import { expect } from "chai"
import { deserializeNodesAssertingNoProblems } from "./tests-helpers.js"

const testLanguageBase = TestLanguageBase.INSTANCE


describe("[0..1] reference", () => {

    it("getting an unset [0..1] reference", () => {
        const [receiveDelta, deltas] = collectingDeltaReceiver()
        const node = LinkTestConcept.create("node", receiveDelta)

        // pre-check:
        expect(deltas.length).to.equal(0)

        // action+check:
        expect(node.reference_0_1).to.be.undefined
    })

    it("setting a [0..1] reference", () => {
        const [receiveDelta, deltas] = collectingDeltaReceiver()
        const dst = LinkTestConcept.create("dst", receiveDelta)
        const src = attachedLinkTestConcept("src", receiveDelta)

        // pre-check:
        expect(deltas.length).to.equal(1)

        // action+check:
        src.reference_0_1 = dst
        expect(src.reference_0_1).to.equal(dst)
        expect(dst.parent).to.be.undefined
        expect(deltas.length).to.equal(2)
        expect(deltas[1]).to.deep.equal(new ReferenceAddedDelta(src, testLanguageBase.LinkTestConcept_reference_0_1, 0, dst, null))

        // action+check:
        src.reference_0_1 = dst
        expect(src.reference_0_1).to.equal(dst)
        expect(dst.parent).to.be.undefined
        expect(deltas.length).to.equal(2)    // (no new delta)
    })

    it("unsetting a [0..1] reference", () => {
        const [receiveDelta, deltas] = collectingDeltaReceiver()
        const dst = LinkTestConcept.create("dst", receiveDelta)
        const src = attachedLinkTestConcept("src", receiveDelta)

        // pre-check:
        src.reference_0_1 = dst
        expect(dst.parent).to.be.undefined
        expect(deltas.length).to.equal(2)

        // action+check:
        src.reference_0_1 = undefined
        expect(deltas.length).to.equal(3)
        expect(deltas[2]).to.deep.equal(new ReferenceDeletedDelta(src, testLanguageBase.LinkTestConcept_reference_0_1, 0, dst, null))
    })

    it("setting a [0..1] reference, replacing an already set target", () => {
        const [receiveDelta, deltas] = collectingDeltaReceiver()
        const dst1 = LinkTestConcept.create("dst1", receiveDelta)
        const dst2 = LinkTestConcept.create("dst2", receiveDelta)
        const src = attachedLinkTestConcept("src", receiveDelta)

        // pre-check:
        src.reference_0_1 = dst1
        expect(dst1.parent).to.be.undefined
        expect(deltas.length).to.equal(2)

        // action+check:
        src.reference_0_1 = dst2
        expect(src.reference_0_1).to.equal(dst2)
        expect(dst2.parent).to.be.undefined
        expect(deltas.length).to.equal(3)
        expect(deltas[2]).to.deep.equal(new ReferenceChangedDelta(src, testLanguageBase.LinkTestConcept_reference_0_1, 0, dst2, null, dst1, null))
    })

})


describe("setDirectly and getResolveInfo on a [0..1] reference value manager", () => {

    const valueManagerOf = (node: LinkTestConcept) => {
        const valueManager = node.getReferenceValueManager(testLanguageBase.LinkTestConcept_reference_0_1)
        expect(valueManager).to.be.instanceof(OptionalSingleReferenceValueManager)
        return valueManager as OptionalSingleReferenceValueManager<LinkTestConcept>
    }

    it("unsetDirectly() on an unset reference keeps it unset", () => {
        const valueManager = valueManagerOf(LinkTestConcept.create("node"))

        valueManager.unsetDirectly()

        expect(valueManager.isSet()).to.be.false
        expect(valueManager.getDirectly()).to.be.undefined
        expect(valueManager.getResolveInfoDirectly()).to.be.undefined
    })

    it("setDirectly(target) without resolveInfo sets the target but no resolveInfo", () => {
        const dst = LinkTestConcept.create("dst")
        const valueManager = valueManagerOf(LinkTestConcept.create("node"))

        valueManager.setDirectly(dst, null)

        expect(valueManager.isSet()).to.be.true
        expect(valueManager.getDirectly()).to.equal(dst)
        expect(valueManager.getResolveInfoDirectly()).to.be.null
    })

    it("unsetDirectly() clears both the target and the resolveInfo", () => {
        const dst = LinkTestConcept.create("dst")
        const valueManager = valueManagerOf(LinkTestConcept.create("node"))
        valueManager.setDirectly(dst, "ri")
        expect(valueManager.getResolveInfoDirectly()).to.equal("ri")

        valueManager.unsetDirectly()

        expect(valueManager.isSet()).to.be.false
        expect(valueManager.getDirectly()).to.be.undefined
        expect(valueManager.getResolveInfoDirectly()).to.be.undefined
    })

    it("unsetDirectly() on a set reference clears it without emitting a delta", () => {
        const [receiveDelta, deltas] = collectingDeltaReceiver()
        const dst = LinkTestConcept.create("dst", receiveDelta)
        const src = attachedLinkTestConcept("src", receiveDelta)
        const valueManager = valueManagerOf(src)

        // pre-check:
        valueManager.setDirectly(dst, "ri")
        expect(valueManager.isSet()).to.be.true
        expect(deltas.length).to.equal(1)  // (attaching src; setDirectly emits no delta)

        // action+check:
        valueManager.unsetDirectly()

        expect(valueManager.isSet()).to.be.false
        expect(valueManager.getDirectly()).to.be.undefined
        expect(valueManager.getResolveInfoDirectly()).to.be.undefined
        expect(deltas.length).to.equal(1)  // (still no delta emitted)
    })

    it("unset() on an unset reference keeps it unset, without emitting a delta", () => {
        const [receiveDelta, deltas] = collectingDeltaReceiver()
        const src = attachedLinkTestConcept("src", receiveDelta)
        const valueManager = valueManagerOf(src)

        // pre-check:
        expect(valueManager.isSet()).to.be.false
        expect(deltas.length).to.equal(1)  // (attaching src)

        // action+check:
        valueManager.unset()

        expect(valueManager.isSet()).to.be.false
        expect(valueManager.getDirectly()).to.be.undefined
        expect(valueManager.getResolveInfoDirectly()).to.be.undefined
        expect(deltas.length).to.equal(1)  // (no delta emitted)
    })

    it("unset() on a set reference clears the target and resolveInfo, emitting a ReferenceDeletedDelta", () => {
        const [receiveDelta, deltas] = collectingDeltaReceiver()
        const dst = LinkTestConcept.create("dst", receiveDelta)
        const src = attachedLinkTestConcept("src", receiveDelta)
        const valueManager = valueManagerOf(src)

        // pre-check:
        valueManager.setDirectly(dst, "ri")
        expect(valueManager.isSet()).to.be.true
        expect(deltas.length).to.equal(1)  // (attaching src; setDirectly emits no delta)

        // action+check:
        valueManager.unset()

        expect(valueManager.isSet()).to.be.false
        expect(valueManager.getDirectly()).to.be.undefined
        expect(valueManager.getResolveInfoDirectly()).to.be.undefined
        expect(deltas.length).to.equal(2)
        expect(deltas[1]).to.deep.equal(new ReferenceDeletedDelta(src, testLanguageBase.LinkTestConcept_reference_0_1, 0, dst, "ri"))
    })

    it("addDirectly routes through setDirectly and keeps the resolveInfo", () => {
        const dst = LinkTestConcept.create("dst")
        const valueManager = valueManagerOf(LinkTestConcept.create("node"))

        valueManager.addDirectly(dst, "ri")

        expect(valueManager.isSet()).to.be.true
        expect(valueManager.getDirectly()).to.equal(dst)
        expect(valueManager.getResolveInfoDirectly()).to.equal("ri")
    })

})


describe("serialization and deserialization w.r.t. a [0..1] reference", () => {

    const metaPointer: LionWebJsonMetaPointer = {
        language: "TestLanguage",
        version: "0",
        key: "LinkTestConcept-reference_0_1"
    }

    it("serializes and deserializes an unset reference correctly", () => {
        const node = LinkTestConcept.create("node")    // leave .reference_0_1 unset
        const serializationChunk = serializeNodeBases([node])
        const {nodes} = serializationChunk
        expect(nodes.length).to.equal(1)
        const serReference = nodes[0].references.find(({ reference }) => reference.key === metaPointer.key)
        expect(serReference).to.be.undefined

        const deserializedNodes = deserializeNodesAssertingNoProblems(serializationChunk)
        expect(deserializedNodes.length).to.equal(1)
        const root = deserializedNodes[0]
        expect(root).to.be.instanceof(LinkTestConcept)
        const deserializedNode = root as LinkTestConcept
        expect(deserializedNode.id).to.equal("node")
        expect(deserializedNode.classifier).to.equal(testLanguageBase.LinkTestConcept)
        expect(deserializedNode.parent).to.be.undefined
        expect(deserializedNode.reference_0_1).to.be.undefined
    })

    it("serializes a set reference correctly", () => {
        const dst = LinkTestConcept.create("dst")
        const src = LinkTestConcept.create("src")
        src.reference_0_1 = dst
        const serializationChunk = serializeNodeBases([src, dst])
        const {nodes} = serializationChunk
        expect(nodes.length).to.equal(2)
        const serReference = nodes[0].references.find(({ reference }) => reference.key === metaPointer.key)
        expect(serReference).to.deep.equal({
            reference: metaPointer,
            targets: [{
                reference: "dst",
                resolveInfo: null
            }]
        })

        const deserializedNodes = deserializeNodesAssertingNoProblems(serializationChunk)
        expect(deserializedNodes.length).to.equal(2)
        const node1 = deserializedNodes[0]
        expect(node1).to.be.instanceof(LinkTestConcept)
        const deserializedSrc = node1 as LinkTestConcept
        expect(deserializedSrc.id).to.equal("src")
        expect(deserializedSrc.classifier).to.equal(testLanguageBase.LinkTestConcept)
        expect(deserializedSrc.parent).to.be.undefined
        expect(deserializedSrc.reference_0_1).to.be.instanceof(LinkTestConcept)
        const deserializedDst = deserializedSrc.reference_0_1 as LinkTestConcept
        expect(deserializedDst.id).to.equal("dst")
        expect(deserializedDst.classifier).to.equal(testLanguageBase.LinkTestConcept)
        expect(deserializedDst.parent).to.be.undefined
    })

})


describe("storing of resolveInfo on a [0..1] reference works, including serialization and subsequent deserialization", () => {

    it("with an actual node", () => {
        const node1 = LinkTestConcept.create("node1")
        const node2 = LinkTestConcept.create("node2")
        node2.name = "foo"
        const valueManager1 = node1.getReferenceValueManager(testLanguageBase.LinkTestConcept_reference_0_1)
        expect(valueManager1).to.be.instanceof(OptionalSingleReferenceValueManager)
        const reference_0_1ValueManager1 = valueManager1 as OptionalSingleReferenceValueManager<LinkTestConcept>
        expect(reference_0_1ValueManager1.getDirectly()).to.be.undefined
        expect(reference_0_1ValueManager1.getResolveInfoDirectly()).to.be.undefined

        reference_0_1ValueManager1.addDirectly(node2, "bar") // resolveInfo !== "foo" === name of node2
        expect(reference_0_1ValueManager1.getDirectly()).to.equal(node2)
        expect(reference_0_1ValueManager1.getResolveInfoDirectly()).to.equal("bar")

        const chunk = serializeNodeBases([node1, node2])
        const serializedNode1 = chunk.nodes.find(({ id }) => id === "node1")
        expect(serializedNode1).to.not.be.undefined
        expect(serializedNode1?.references[0]).to.deep.equal({
            reference: metaPointerForFeature(testLanguageBase.LinkTestConcept_reference_0_1),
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
        const valueManager2 = (deserializedNode1 as NodeBase).getReferenceValueManager(testLanguageBase.LinkTestConcept_reference_0_1)
        expect(valueManager2).to.be.instanceof(OptionalSingleReferenceValueManager)
        const reference_0_1ValueManager2 = valueManager2 as OptionalSingleReferenceValueManager<LinkTestConcept>
        expect(reference_0_1ValueManager2.getDirectly()).to.equal(deserialization.idMapping.fromId("node2"))
        expect(reference_0_1ValueManager2.getResolveInfoDirectly()).to.equal("bar")
    })

    it("with an actual node, set via the set method with a resolveInfo", () => {
        const node1 = LinkTestConcept.create("node1")
        const node2 = LinkTestConcept.create("node2")
        node2.name = "foo"
        const valueManager1 = node1.getReferenceValueManager(testLanguageBase.LinkTestConcept_reference_0_1)
        expect(valueManager1).to.be.instanceof(OptionalSingleReferenceValueManager)
        const reference_0_1ValueManager1 = valueManager1 as OptionalSingleReferenceValueManager<LinkTestConcept>

        reference_0_1ValueManager1.set(node2, "bar") // resolveInfo !== "foo" === name of node2
        expect(reference_0_1ValueManager1.getDirectly()).to.equal(node2)
        expect(reference_0_1ValueManager1.getResolveInfoDirectly()).to.equal("bar")

        // serialization carries the resolveInfo, and deserialization restores it:
        const chunk = serializeNodeBases([node1, node2])
        const serializedNode1 = chunk.nodes.find(({ id }) => id === "node1")
        expect(serializedNode1).to.not.be.undefined
        expect(serializedNode1?.references[0]).to.deep.equal({
            reference: metaPointerForFeature(testLanguageBase.LinkTestConcept_reference_0_1),
            targets: [
                { reference: "node2", resolveInfo: "bar" }
            ]
        } satisfies LionWebJsonReference)

        const problemReporter = new AccumulatingProblemReporter()
        const deserialization = nodeBaseDetailedDeserializerWith({ languageBases: [testLanguageBase], problemReporter })(chunk)
        expect(problemReporter.allProblems).to.deep.equal([])
        const deserializedNode1 = deserialization.idMapping.fromId("node1")
        expect(deserializedNode1).to.be.instanceof(NodeBase)
        const valueManager2 = (deserializedNode1 as NodeBase).getReferenceValueManager(testLanguageBase.LinkTestConcept_reference_0_1)
        expect(valueManager2).to.be.instanceof(OptionalSingleReferenceValueManager)
        const reference_0_1ValueManager2 = valueManager2 as OptionalSingleReferenceValueManager<LinkTestConcept>
        expect(reference_0_1ValueManager2.getDirectly()).to.equal(deserialization.idMapping.fromId("node2"))
        expect(reference_0_1ValueManager2.getResolveInfoDirectly()).to.equal("bar")
    })

    const checkWithUnresolvedReference = (targetId: string | undefined, resolveInfo: ResolveInfo) => {
        const node1 = LinkTestConcept.create("node1")
        const valueManager1 = node1.getReferenceValueManager(testLanguageBase.LinkTestConcept_reference_0_1)
        expect(valueManager1).to.be.instanceof(OptionalSingleReferenceValueManager)
        const reference_0_1ValueManager1 = valueManager1 as OptionalSingleReferenceValueManager<LinkTestConcept>
        expect(reference_0_1ValueManager1.getDirectly()).to.be.undefined
        expect(reference_0_1ValueManager1.getResolveInfoDirectly()).to.be.undefined

        const unresolvedReference1 = new UnresolvedReference(targetId, resolveInfo)
        reference_0_1ValueManager1.addDirectly(unresolvedReference1, resolveInfo)
        expect(reference_0_1ValueManager1.getDirectly()).to.equal(unresolvedReference1)
        expect(reference_0_1ValueManager1.getResolveInfoDirectly()).to.equal(resolveInfo)

        const chunk = serializeNodeBases([node1])
        const serializedNode1 = chunk.nodes.find(({ id }) => id === "node1")
        expect(serializedNode1).to.not.be.undefined
        expect(serializedNode1?.references[0]).to.deep.equal({
            reference: metaPointerForFeature(testLanguageBase.LinkTestConcept_reference_0_1),
            targets: [
                { reference: targetId ?? null, resolveInfo: resolveInfo } as LionWebJsonReferenceTarget // (coerce)
            ]
        } satisfies LionWebJsonReference)

        const problemReporter = new AccumulatingProblemReporter()
        const deserialization = nodeBaseDetailedDeserializerWith({ languageBases: [testLanguageBase], problemReporter })(chunk)
        expect(problemReporter.allProblems).to.deep.equal([
            `couldn't resolve the target with id="${targetId ?? null}" (and resolveInfo="${resolveInfo}") of a "reference_0_1" reference on the node with id=node1`
        ])
        const deserializedNode1 = deserialization.idMapping.fromId("node1")
        expect(deserializedNode1).to.not.be.undefined
        expect(deserializedNode1).to.be.instanceof(NodeBase)
        const valueManager2 = (deserializedNode1 as NodeBase).getReferenceValueManager(testLanguageBase.LinkTestConcept_reference_0_1)
        expect(valueManager2).to.be.instanceof(OptionalSingleReferenceValueManager)
        const reference_0_1ValueManager2 = valueManager2 as OptionalSingleReferenceValueManager<LinkTestConcept>
        expect(reference_0_1ValueManager2.getDirectly()).to.be.instanceof(UnresolvedReference)
        const unresolvedReference2 = reference_0_1ValueManager1.getDirectly()
        expect(unresolvedReference2).to.deep.equal(unresolvedReference1)
        expect(reference_0_1ValueManager2.getResolveInfoDirectly()).to.equal(resolveInfo)

    }

    it("with an unresolved reference (with targetId and resolveInfo both set)", () => {
        checkWithUnresolvedReference("node2", "bar")
    })

    it("with an unresolved reference (with only resolveInfo set)", () => {
        checkWithUnresolvedReference(undefined, "bar")
    })

    it("with an unresolved reference (with only resolveInfo set)", () => {
        checkWithUnresolvedReference("node2", null)
    })

    // (UnresolvedReference needs at least one of targetId and resolveInfo ==> no 4th case)

    it("with a reference to set — but serializes emptily", () => {
        const node1 = LinkTestConcept.create("node1")
        const valueManager1 = node1.getReferenceValueManager(testLanguageBase.LinkTestConcept_reference_0_1)
        expect(valueManager1).to.be.instanceof(OptionalSingleReferenceValueManager)
        const reference_0_1ValueManager1 = valueManager1 as OptionalSingleReferenceValueManager<LinkTestConcept>
        expect(reference_0_1ValueManager1.getDirectly()).to.be.undefined
        expect(reference_0_1ValueManager1.getResolveInfoDirectly()).to.be.undefined

        reference_0_1ValueManager1.addDirectly(referenceToSet, "foo")
        expect(reference_0_1ValueManager1.getDirectly()).to.equal(referenceToSet)
        expect(reference_0_1ValueManager1.getResolveInfoDirectly()).to.equal("foo")

        const chunk = serializeNodeBases([node1])
        const serializedNode1 = chunk.nodes.find(({ id }) => id === "node1")
        expect(serializedNode1).to.not.be.undefined
        expect(serializedNode1?.references).to.deep.equal([])
    })

})


describe("the (target, resolveInfo) invariant on a [0..1] reference value manager", () => {

    const valueManagerOf = (node: LinkTestConcept) => {
        const valueManager = node.getReferenceValueManager(testLanguageBase.LinkTestConcept_reference_0_1)
        expect(valueManager).to.be.instanceof(OptionalSingleReferenceValueManager)
        return valueManager as OptionalSingleReferenceValueManager<LinkTestConcept>
    }

    it("setDirectly accepts an unresolved reference when the given resolveInfo equals its own resolveInfo", () => {
        const valueManager = valueManagerOf(LinkTestConcept.create("node"))
        const unresolved = new UnresolvedReference("target-id", "ri")

        valueManager.setDirectly(unresolved, "ri")

        expect(valueManager.getDirectly()).to.equal(unresolved)
        expect(valueManager.getResolveInfoDirectly()).to.equal("ri")
    })

    it("setDirectly throws on an unresolved reference with a differing resolveInfo, leaving the reference unset", () => {
        const valueManager = valueManagerOf(LinkTestConcept.create("node"))

        expect(() => valueManager.setDirectly(new UnresolvedReference("target-id", "ri"), "other")).to.throw(
            `expected resolveInfo="other" in ReferenceData to be equal to resolveInfo="ri" of unresolved reference`
        )

        expect(valueManager.isSet()).to.be.false
        expect(valueManager.getDirectly()).to.be.undefined
        expect(valueManager.getResolveInfoDirectly()).to.be.undefined
    })

    it("addDirectly throws on an unresolved reference with a differing resolveInfo", () => {
        const valueManager = valueManagerOf(LinkTestConcept.create("node"))

        expect(() => valueManager.addDirectly(new UnresolvedReference("target-id", "ri"), null)).to.throw(
            `expected resolveInfo="null" in ReferenceData to be equal to resolveInfo="ri" of unresolved reference`
        )

        expect(valueManager.isSet()).to.be.false
    })

    it("set throws on an unresolved reference with a differing resolveInfo, without emitting a delta", () => {
        const [receiveDelta, deltas] = collectingDeltaReceiver()
        const src = attachedLinkTestConcept("src", receiveDelta)
        const valueManager = valueManagerOf(src)

        // pre-check:
        expect(deltas.length).to.equal(1)  // (attaching src)

        expect(() => valueManager.set(new UnresolvedReference("target-id", "ri"), "other")).to.throw(
            `expected resolveInfo="other" in ReferenceData to be equal to resolveInfo="ri" of unresolved reference`
        )

        expect(valueManager.isSet()).to.be.false
        expect(deltas.length).to.equal(1)  // (no delta emitted)
    })

    it("set accepts an unresolved reference with a matching resolveInfo, emitting a ReferenceAddedDelta", () => {
        const [receiveDelta, deltas] = collectingDeltaReceiver()
        const src = attachedLinkTestConcept("src", receiveDelta)
        const valueManager = valueManagerOf(src)
        const unresolved = new UnresolvedReference("target-id", "ri")

        // action+check:
        valueManager.set(unresolved, "ri")

        expect(valueManager.getDirectly()).to.equal(unresolved)
        expect(valueManager.getResolveInfoDirectly()).to.equal("ri")
        expect(deltas.length).to.equal(2)
        expect(deltas[1]).to.deep.equal(new ReferenceAddedDelta(src, testLanguageBase.LinkTestConcept_reference_0_1, 0, unresolved, "ri"))
    })

})

