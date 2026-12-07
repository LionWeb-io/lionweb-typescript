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
    ReferenceAddedDelta,
    ReferenceChangedDelta,
    RequiredSingleReferenceValueManager,
    serializeNodeBases
} from "@lionweb/class-core"
import { LionWebJsonMetaPointer, LionWebJsonReference, LionWebJsonReferenceTarget } from "@lionweb/json"

import { attachedLinkTestConcept, LinkTestConcept, TestLanguageBase } from "@lionweb/class-core-test-language"
import { deepEqual, equal, isTrue, isUndefined, throws } from "../assertions.js"
import { deserializeNodesAssertingNoProblems } from "./tests-helpers.js"
import { AccumulatingProblemReporter, metaPointerForFeature, referenceToSet, UnresolvedReference } from "@lionweb/core"
import { expect } from "chai"

const testLanguageBase = TestLanguageBase.INSTANCE


describe("[1] reference", () => {

    it("getting an unset [1] reference", () => {
        const [receiveDelta, deltas] = collectingDeltaReceiver()
        const node = LinkTestConcept.create("node", receiveDelta)

        // pre-check:
        equal(deltas.length, 0)

        // action+check:
        throws(
            () => {
                equal(node.reference_1, undefined)
            },
            `can't read required reference "reference_1" that's unset on instance of TestLanguage.LinkTestConcept with id=node`
        )
    })

    it("setting a [1] reference", () => {
        const [receiveDelta, deltas] = collectingDeltaReceiver()
        const dst = LinkTestConcept.create("dst", receiveDelta)
        const src = attachedLinkTestConcept("src", receiveDelta)

        // pre-check:
        equal(deltas.length, 1)

        // action+check:
        src.reference_1 = dst
        equal(src.reference_1, dst)
        equal(dst.parent, undefined)
        equal(deltas.length, 2)
        deepEqual(
            deltas[1],
            new ReferenceAddedDelta(src, testLanguageBase.LinkTestConcept_reference_1, 0, dst)
        )

        // action+check:
        src.reference_1 = dst
        equal(src.reference_1, dst)
        equal(dst.parent, undefined)
        equal(deltas.length, 2)    // (no new delta)
    })

    it("unsetting a [1] reference", () => {
        const [receiveDelta, deltas] = collectingDeltaReceiver()
        const dst = LinkTestConcept.create("dst", receiveDelta)
        const src = attachedLinkTestConcept("src", receiveDelta)

        // pre-check:
        src.reference_1 = dst
        equal(dst.parent, undefined)
        equal(deltas.length, 2)

        // action+check:
        throws(
            () => {
                // @ts-expect-error Doesn't compile, but we want to test the behavior anyway.
                src.reference_1 = undefined
            },
            `can't unset required reference "reference_1" on instance of TestLanguage.LinkTestConcept with id=src`
        )
        equal(deltas.length, 2)
    })

    it("setting a [1] reference, replacing an already set target", () => {
        const [receiveDelta, deltas] = collectingDeltaReceiver()
        const dst1 = LinkTestConcept.create("dst1", receiveDelta)
        const dst2 = LinkTestConcept.create("dst2", receiveDelta)
        const src = attachedLinkTestConcept("src", receiveDelta)

        // pre-check:
        src.reference_1 = dst1
        equal(dst1.parent, undefined)
        equal(deltas.length, 2)

        // action+check:
        src.reference_1 = dst2
        equal(src.reference_1, dst2)
        equal(dst2.parent, undefined)
        equal(deltas.length, 3)
        deepEqual(
            deltas[2],
            new ReferenceChangedDelta(src, testLanguageBase.LinkTestConcept_reference_1, 0, dst2, dst1)
        )
    })

})


describe("serialization and deserialization w.r.t. a [1] reference", () => {

    const metaPointer: LionWebJsonMetaPointer = {
        language: "TestLanguage",
        version: "0",
        key: "LinkTestConcept-reference_1"
    }

    it("serializes and deserializes an unset reference correctly", () => {
        const node = LinkTestConcept.create("node")    // leave .reference_1 unset
        const serializationChunk = serializeNodeBases([node])
        const {nodes} = serializationChunk
        equal(nodes.length, 1)
        const serReference = nodes[0].references.find(({ reference }) => reference.key === metaPointer.key)
        isUndefined(serReference)

        const deserializedNodes = deserializeNodesAssertingNoProblems(serializationChunk)
        equal(deserializedNodes.length, 1)
        const root = deserializedNodes[0]
        isTrue(root instanceof LinkTestConcept)
        const deserializedNode = root as LinkTestConcept
        equal(deserializedNode.id, "node")
        equal(deserializedNode.classifier, testLanguageBase.LinkTestConcept)
        equal(deserializedNode.parent, undefined)
        throws(
            () => {
                equal(deserializedNode.reference_1, undefined)
            },
            `can't read required reference "reference_1" that's unset on instance of TestLanguage.LinkTestConcept with id=node`
        )
    })

    it("serializes a set [1] reference correctly", () => {
        const dst = LinkTestConcept.create("dst")
        const src = LinkTestConcept.create("src")
        src.reference_1 = dst
        const serializationChunk = serializeNodeBases([src, dst])
        const {nodes} = serializationChunk
        equal(nodes.length, 2)
        const serReference = nodes[0].references.find(({ reference }) => reference.key === metaPointer.key)
        deepEqual(serReference, {
            reference: metaPointer,
            targets: [{
                reference: "dst",
                resolveInfo: null
            }]
        })

        const deserializedNodes = deserializeNodesAssertingNoProblems(serializationChunk)
        equal(deserializedNodes.length, 2)
        const node1 = deserializedNodes[0]
        isTrue(node1 instanceof LinkTestConcept)
        const deserializedSrc = node1 as LinkTestConcept
        equal(deserializedSrc.id, "src")
        equal(deserializedSrc.classifier, testLanguageBase.LinkTestConcept)
        equal(deserializedSrc.parent, undefined)
        isTrue(deserializedSrc.reference_1 instanceof LinkTestConcept)
        const deserializedDst = deserializedSrc.reference_1 as LinkTestConcept
        equal(deserializedDst.id, "dst")
        equal(deserializedDst.classifier, testLanguageBase.LinkTestConcept)
        equal(deserializedDst.parent, undefined)
    })

})


describe("storing of resolveInfo on a [1] reference works, including serialization and subsequent deserialization", () => {

    it("with an actual node", () => {
        const node1 = LinkTestConcept.create("node1")
        const node2 = LinkTestConcept.create("node2")
        node2.name = "foo"
        const valueManager1 = node1.getReferenceValueManager(testLanguageBase.LinkTestConcept_reference_1)
        expect(valueManager1).to.be.instanceof(RequiredSingleReferenceValueManager)
        const reference_1ValueManager1 = valueManager1 as RequiredSingleReferenceValueManager<LinkTestConcept>
        expect(reference_1ValueManager1.getDirectly()).to.be.undefined
        expect(reference_1ValueManager1.getResolveInfo()).to.be.undefined

        reference_1ValueManager1.addDirectly(node2, "bar") // resolveInfo !== "foo" === name of node2
        expect(reference_1ValueManager1.getDirectly()).to.equal(node2)
        expect(reference_1ValueManager1.getResolveInfo()).to.equal("bar")

        const chunk = serializeNodeBases([node1, node2])
        const serializedNode1 = chunk.nodes.find(({ id }) => id === "node1")
        expect(serializedNode1).to.not.be.undefined
        expect(serializedNode1?.references[0]).to.deep.equal({
            reference: metaPointerForFeature(testLanguageBase.LinkTestConcept_reference_1),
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
        const valueManager2 = (deserializedNode1 as NodeBase).getReferenceValueManager(testLanguageBase.LinkTestConcept_reference_1)
        expect(valueManager2).to.be.instanceof(RequiredSingleReferenceValueManager)
        const reference_1ValueManager2 = valueManager2 as RequiredSingleReferenceValueManager<LinkTestConcept>
        expect(reference_1ValueManager2.getDirectly()).to.equal(deserialization.idMapping.fromId("node2"))
        expect(reference_1ValueManager2.getResolveInfo()).to.equal("bar")
    })

    it("with an actual node, set via the set method with a resolveInfo", () => {
        const node1 = LinkTestConcept.create("node1")
        const node2 = LinkTestConcept.create("node2")
        node2.name = "foo"
        const valueManager1 = node1.getReferenceValueManager(testLanguageBase.LinkTestConcept_reference_1)
        expect(valueManager1).to.be.instanceof(RequiredSingleReferenceValueManager)
        const reference_1ValueManager1 = valueManager1 as RequiredSingleReferenceValueManager<LinkTestConcept>

        reference_1ValueManager1.set(node2, "bar") // resolveInfo !== "foo" === name of node2
        expect(reference_1ValueManager1.getDirectly()).to.equal(node2)
        expect(reference_1ValueManager1.getResolveInfo()).to.equal("bar")

        // serialization carries the resolveInfo, and deserialization restores it:
        const chunk = serializeNodeBases([node1, node2])
        const serializedNode1 = chunk.nodes.find(({ id }) => id === "node1")
        expect(serializedNode1).to.not.be.undefined
        expect(serializedNode1?.references[0]).to.deep.equal({
            reference: metaPointerForFeature(testLanguageBase.LinkTestConcept_reference_1),
            targets: [
                { reference: "node2", resolveInfo: "bar" }
            ]
        } satisfies LionWebJsonReference)

        const problemReporter = new AccumulatingProblemReporter()
        const deserialization = nodeBaseDetailedDeserializerWith({ languageBases: [testLanguageBase], problemReporter })(chunk)
        expect(problemReporter.allProblems).to.deep.equal([])
        const reference_1ValueManager2 = (deserialization.idMapping.fromId("node1") as NodeBase).getReferenceValueManager(testLanguageBase.LinkTestConcept_reference_1) as RequiredSingleReferenceValueManager<LinkTestConcept>
        expect(reference_1ValueManager2.getDirectly()).to.equal(deserialization.idMapping.fromId("node2"))
        expect(reference_1ValueManager2.getResolveInfo()).to.equal("bar")
    })

    const checkWithUnresolvedReference = (targetId?: string, resolveInfo?: string) => {
        const node1 = LinkTestConcept.create("node1")
        const valueManager1 = node1.getReferenceValueManager(testLanguageBase.LinkTestConcept_reference_1)
        expect(valueManager1).to.be.instanceof(RequiredSingleReferenceValueManager)
        const reference_1ValueManager1 = valueManager1 as RequiredSingleReferenceValueManager<LinkTestConcept>
        expect(reference_1ValueManager1.getDirectly()).to.be.undefined
        expect(reference_1ValueManager1.getResolveInfo()).to.be.undefined

        const unresolvedReference1 = new UnresolvedReference(targetId, resolveInfo)
        reference_1ValueManager1.addDirectly(unresolvedReference1)
        expect(reference_1ValueManager1.getDirectly()).to.equal(unresolvedReference1)
        expect(reference_1ValueManager1.getResolveInfo()).to.equal(resolveInfo)

        const chunk = serializeNodeBases([node1])
        const serializedNode1 = chunk.nodes.find(({ id }) => id === "node1")
        expect(serializedNode1).to.not.be.undefined
        expect(serializedNode1?.references[0]).to.deep.equal({
            reference: metaPointerForFeature(testLanguageBase.LinkTestConcept_reference_1),
            targets: [
                { reference: targetId ?? null, resolveInfo: resolveInfo ?? null } as LionWebJsonReferenceTarget // (coerce)
            ]
        } satisfies LionWebJsonReference)

        const problemReporter = new AccumulatingProblemReporter()
        const deserialization = nodeBaseDetailedDeserializerWith({ languageBases: [testLanguageBase], problemReporter })(chunk)
        expect(problemReporter.allProblems).to.deep.equal([
            `couldn't resolve the target with id="${targetId ?? null}" (and resolveInfo="${resolveInfo ?? null}") of a "reference_1" reference on the node with id=node1`
        ])
        const deserializedNode1 = deserialization.idMapping.fromId("node1")
        expect(deserializedNode1).to.not.be.undefined
        expect(deserializedNode1).to.be.instanceof(NodeBase)
        const valueManager2 = (deserializedNode1 as NodeBase).getReferenceValueManager(testLanguageBase.LinkTestConcept_reference_1)
        expect(valueManager2).to.be.instanceof(RequiredSingleReferenceValueManager)
        const reference_1ValueManager2 = valueManager2 as RequiredSingleReferenceValueManager<LinkTestConcept>
        expect(reference_1ValueManager2.getDirectly()).to.be.instanceof(UnresolvedReference)
        const unresolvedReference2 = reference_1ValueManager1.getDirectly()
        expect(unresolvedReference2).to.deep.equal(unresolvedReference1)
        expect(reference_1ValueManager2.getResolveInfo()).to.equal(resolveInfo)

    }

    it("with an unresolved reference (with targetId and resolveInfo both set)", () => {
        checkWithUnresolvedReference("node2", "bar")
    })

    it("with an unresolved reference (with only resolveInfo set)", () => {
        checkWithUnresolvedReference(undefined, "bar")
    })

    it("with an unresolved reference (with only resolveInfo set)", () => {
        checkWithUnresolvedReference("node2", undefined)
    })

    // (UnresolvedReference needs at least one of targetId and resolveInfo ==> no 4th case)

    it("with a reference to set — but serializes emptily", () => {
        const node1 = LinkTestConcept.create("node1")
        const valueManager1 = node1.getReferenceValueManager(testLanguageBase.LinkTestConcept_reference_1)
        expect(valueManager1).to.be.instanceof(RequiredSingleReferenceValueManager)
        const reference_1ValueManager1 = valueManager1 as RequiredSingleReferenceValueManager<LinkTestConcept>
        expect(reference_1ValueManager1.getDirectly()).to.be.undefined
        expect(reference_1ValueManager1.getResolveInfo()).to.be.undefined

        reference_1ValueManager1.addDirectly(referenceToSet, "foo")
        expect(reference_1ValueManager1.getDirectly()).to.equal(referenceToSet)
        expect(reference_1ValueManager1.getResolveInfo()).to.equal("foo")

        const chunk = serializeNodeBases([node1])
        const serializedNode1 = chunk.nodes.find(({ id }) => id === "node1")
        expect(serializedNode1).to.not.be.undefined
        expect(serializedNode1?.references).to.deep.equal([])
    })

})

