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
    ChildDeletedDelta,
    ChildMovedAndReplacedFromContainmentInOtherParentDelta,
    ChildMovedFromContainmentInOtherParentDelta,
    ChildMovedFromOtherContainmentInSameParentDelta,
    ChildReplacedDelta,
    collectingDeltaReceiver,
    serializeNodeBases
} from "@lionweb/class-core"
import { LionWebJsonMetaPointer } from "@lionweb/json"

import { attachedLinkTestConcept, LinkTestConcept, TestLanguageBase } from "@lionweb/class-core-test-language"
import { expect } from "chai"
import { deserializeNodesAssertingNoProblems } from "./tests-helpers.js"

const testLanguageBase = TestLanguageBase.INSTANCE


describe("write access to a [0..1] containment through .set", () => {

    it("adding an unattached child (ChildAddedDelta)", () => {
        const [receiveDelta, deltas] = collectingDeltaReceiver()
        const parent = attachedLinkTestConcept("parent", receiveDelta)
        const child = LinkTestConcept.create("child", receiveDelta)

        // pre-check:
        expect(parent.containment_0_1).to.equal(undefined)
        expect(deltas.length).to.equal(1)

        // action+check:
        parent.containment_0_1 = child
        expect(parent.containment_0_1).to.equal(child)
        expect(deltas.length).to.equal(2)
        expect(deltas[1]).to.deep.equal(new ChildAddedDelta(parent, testLanguageBase.LinkTestConcept_containment_0_1, 0, child))
    })

    it("deleting a child (ChildDeletedDelta)", () => {
        const [receiveDelta, deltas] = collectingDeltaReceiver()
        const parent = attachedLinkTestConcept("parent", receiveDelta)
        const child = LinkTestConcept.create("child", receiveDelta)
        parent.containment_0_1 = child

        // pre-check:
        expect(parent.containment_0_1).to.equal(child)
        expect(child.parent).to.equal(parent)
        expect(child.containment).to.equal(testLanguageBase.LinkTestConcept_containment_0_1)
        expect(deltas.length).to.equal(2)

        // action+check:
        parent.containment_0_1 = undefined
        expect(parent.containment_0_1).to.equal(undefined)
        expect(child.containment).to.equal(undefined)
        expect(deltas.length).to.equal(3)
        expect(deltas[2]).to.deep.equal(new ChildDeletedDelta(parent, testLanguageBase.LinkTestConcept_containment_0_1, 0, child))
    })

    it(`replacing a child with an unattached node (ChildReplacedDelta)`, () => {
        const [receiveDelta, deltas] = collectingDeltaReceiver()
        const parent = attachedLinkTestConcept("parent", receiveDelta)
        const childAlreadyAssigned = LinkTestConcept.create("childAlreadyAssigned", receiveDelta)
        parent.containment_0_1 = childAlreadyAssigned
        const childToAssign = LinkTestConcept.create("childToAssign", receiveDelta)

        // pre-check:
        expect(deltas.length).to.equal(2)
        expect(childToAssign.parent).to.equal(undefined)

        // action:
        parent.containment_0_1 = childToAssign

        // check:
        expect(parent.containment_0_1).to.equal(childToAssign)
        expect(childToAssign.parent).to.equal(parent)
        expect(childToAssign.containment).to.equal(testLanguageBase.LinkTestConcept_containment_0_1)
        expect(childAlreadyAssigned.parent).to.equal(undefined)
        expect(deltas.length).to.equal(3)
        expect(deltas[2]).to.deep.equal(new ChildReplacedDelta(parent, testLanguageBase.LinkTestConcept_containment_0_1, 0, childAlreadyAssigned, childToAssign))
    })

    it("moving a child between different parents (ChildMovedFromContainmentInOtherParentDelta)", () => {
        const [receiveDelta, deltas] = collectingDeltaReceiver()
        const child = LinkTestConcept.create("child", receiveDelta)
        const srcParent = attachedLinkTestConcept("srcParent", receiveDelta)
        const dstParent = attachedLinkTestConcept("dstParent", receiveDelta)

        // pre-check:
        expect(srcParent.containment_0_1).to.equal(undefined)
        expect(dstParent.containment_0_1).to.equal(undefined)
        expect(deltas.length).to.equal(2)

        // action+check:
        srcParent.containment_0_1 = child
        expect(child.parent).to.equal(srcParent)
        expect(child.containment).to.equal(testLanguageBase.LinkTestConcept_containment_0_1)
        expect(dstParent.containment_0_1).to.equal(undefined)
        expect(deltas.length).to.equal(3)
        expect(deltas[2]).to.deep.equal(new ChildAddedDelta(srcParent, testLanguageBase.LinkTestConcept_containment_0_1, 0, child))

        // action+check:
        dstParent.containment_0_1 = child
        expect(child.parent).to.equal(dstParent)
        expect(child.containment).to.equal(testLanguageBase.LinkTestConcept_containment_0_1)
        expect(srcParent.containment_0_1).to.equal(undefined)
        expect(deltas.length).to.equal(4)
        expect(deltas[3]).to.deep.equal(new ChildMovedFromContainmentInOtherParentDelta(srcParent, testLanguageBase.LinkTestConcept_containment_0_1, 0, dstParent, testLanguageBase.LinkTestConcept_containment_0_1, 0, child))
    })

    it("moving a child between different containments in same parent (ChildMovedFromOtherContainmentInSameParentDelta)", () => {
        const [receiveDelta, deltas] = collectingDeltaReceiver()
        const parent = attachedLinkTestConcept("parent", receiveDelta)
        const child = LinkTestConcept.create("child", receiveDelta)

        // setup+pre-check:
        parent.containment_1 = child
        expect(parent.containment_1).to.equal(child)
        expect(child.parent).to.equal(parent)
        expect(child.containment).to.equal(testLanguageBase.LinkTestConcept_containment_1)
        expect(parent.containment_0_1).to.equal(undefined)
        expect(deltas.length).to.equal(2)
        expect(deltas[1]).to.deep.equal(new ChildAddedDelta(parent, testLanguageBase.LinkTestConcept_containment_1, 0, child))

        // action+check:
        parent.containment_0_1 = child
        expect(child.parent).to.equal(parent)
        expect(child.containment).to.equal(testLanguageBase.LinkTestConcept_containment_0_1)
        expect(() => {
                expect(parent.containment_1).to.equal(undefined)
            }).to.throw(`can't read required containment "containment_1" that's unset on instance of TestLanguage.LinkTestConcept with id=parent`)
        expect(deltas.length).to.equal(3)
        expect(deltas[2]).to.deep.equal(new ChildMovedFromOtherContainmentInSameParentDelta(parent, testLanguageBase.LinkTestConcept_containment_1, 0, child, testLanguageBase.LinkTestConcept_containment_0_1, 0))
    })

    it("assigning a child idempotently", () => {
        const [receiveDelta, deltas] = collectingDeltaReceiver()
        const parent = attachedLinkTestConcept("parent", receiveDelta)
        const child = LinkTestConcept.create("child", receiveDelta)

        // setup+pre-check:
        parent.containment_0_1 = child
        expect(parent.containment_0_1).to.equal(child)
        expect(child.parent).to.equal(parent)
        expect(child.containment).to.equal(testLanguageBase.LinkTestConcept_containment_0_1)
        expect(deltas.length).to.equal(2)
        expect(deltas[1]).to.deep.equal(new ChildAddedDelta(parent, testLanguageBase.LinkTestConcept_containment_0_1, 0, child))

        // action+check:
        parent.containment_0_1 = child
        expect(child.parent).to.equal(parent)
        expect(child.containment).to.equal(testLanguageBase.LinkTestConcept_containment_0_1)
        expect(parent.containment_0_1).to.equal(child)
        expect(deltas.length).to.equal(2)
    })

    it("moving a child between different parents, replacing an already-present child (ChildMovedAndReplacedFromContainmentInOtherParentDelta)", () => {
        const [receiveDelta, deltas] = collectingDeltaReceiver()
        const childAlreadyAssigned = attachedLinkTestConcept("childAlreadyAssigned", receiveDelta)
        const dstParent = attachedLinkTestConcept("dstParent", receiveDelta)
        dstParent.containment_0_1 = childAlreadyAssigned
        const srcParent = attachedLinkTestConcept("srcParent", receiveDelta)
        const childToMove = LinkTestConcept.create("childToMove", receiveDelta)
        srcParent.containment_0_1 = childToMove

        // pre-check:
        expect(deltas.length).to.equal(5)

        // action+check:
        dstParent.containment_0_1 = childToMove
        expect(srcParent.containment_0_1).to.equal(undefined)
        expect(dstParent.containment_0_1).to.equal(childToMove)
        expect(childToMove.parent).to.equal(dstParent)
        expect(childAlreadyAssigned.parent).to.equal(undefined)
        expect(deltas.length).to.equal(6)
        expect(deltas[5]).to.deep.equal(new ChildMovedAndReplacedFromContainmentInOtherParentDelta(dstParent, testLanguageBase.LinkTestConcept_containment_0_1, 0, childToMove, srcParent, testLanguageBase.LinkTestConcept_containment_0_1, 0, childAlreadyAssigned))
    })

})


describe("serialization and deserialization w.r.t. a [0..1] containment", () => {

    const metaPointer: LionWebJsonMetaPointer = {
        language: "TestLanguage",
        version: "0",
        key: "LinkTestConcept-containment_0_1"
    }

    it("serializes and deserializes an unset containment correctly", () => {
        const ltc = attachedLinkTestConcept("ltc")    // leave .containment_0_1 unset
        const serializationChunk = serializeNodeBases([ltc])
        const {nodes} = serializationChunk
        expect(nodes.length).to.equal(1)
        const serContainment = nodes[0].containments.find(({ containment }) => containment.key === metaPointer.key)
        expect(serContainment).to.be.undefined

        const deserializedNodes = deserializeNodesAssertingNoProblems(serializationChunk)
        expect(deserializedNodes.length).to.equal(1)
        const root = deserializedNodes[0]
        expect(root instanceof LinkTestConcept).to.be.true
        const deserializedLtc = root as LinkTestConcept
        expect(deserializedLtc.id).to.equal("ltc")
        expect(deserializedLtc.classifier).to.equal(testLanguageBase.LinkTestConcept)
        expect(deserializedLtc.parent).to.equal(undefined)
        expect(deserializedLtc.containment_0_1).to.equal(undefined)
    })

    it("serializes a set containment correctly", () => {
        const child = LinkTestConcept.create("child")
        const parent = attachedLinkTestConcept("parent")
        parent.containment_0_1 = child
        const serializationChunk = serializeNodeBases([parent])
        const {nodes} = serializationChunk
        expect(nodes.length).to.equal(2)
        const serContainment = nodes[0].containments.find(({ containment }) => containment.key === metaPointer.key)
        expect(serContainment).to.deep.equal({
            containment: metaPointer,
            children: ["child"]
        })

        const deserializedNodes = deserializeNodesAssertingNoProblems(serializationChunk)
        expect(deserializedNodes.length).to.equal(1) // (because there's only one “root”)
        const root = deserializedNodes[0]
        expect(root instanceof LinkTestConcept).to.be.true
        const deserializedParent = root as LinkTestConcept
        expect(deserializedParent.id).to.equal("parent")
        expect(deserializedParent.classifier).to.equal(testLanguageBase.LinkTestConcept)
        expect(deserializedParent.parent).to.equal(undefined)
        expect(deserializedParent.containment_0_1 instanceof LinkTestConcept).to.be.true
        const deserializedChild = deserializedParent.containment_0_1 as LinkTestConcept
        expect(deserializedChild.id).to.equal("child")
        expect(deserializedChild.classifier).to.equal(testLanguageBase.LinkTestConcept)
        expect(deserializedChild.parent).to.equal(deserializedParent)
    })

})

