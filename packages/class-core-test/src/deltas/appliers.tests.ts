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
    AnnotationAddedDelta,
    AnnotationDeletedDelta,
    applyDelta,
    ChildAddedDelta,
    ChildDeletedDelta,
    ChildMovedFromContainmentInOtherParentDelta,
    ChildReplacedDelta,
    CompositeDelta,
    NoOpDelta,
    ReferenceDeletedDelta
} from "@lionweb/class-core"

import { LinkTestConcept, TestAnnotation, TestLanguageBase } from "@lionweb/class-core-test-language"
import { expect } from "chai"

const testLanguageBase = TestLanguageBase.INSTANCE


describe("delta application sets parentage correctly", () => {

    it("child added", () => {
        [
            testLanguageBase.LinkTestConcept_containment_0_1,
            testLanguageBase.LinkTestConcept_containment_1,
            testLanguageBase.LinkTestConcept_containment_0_n,
            testLanguageBase.LinkTestConcept_containment_1_n
        ].forEach((containment) => {
            const parent = LinkTestConcept.create("parent")
            const child = LinkTestConcept.create("child")
            const delta = new ChildAddedDelta(parent, containment, 0, child)

            applyDelta(delta)

            expect(child.parent).to.equal(parent)
        })
    })

    it("child moved", () => {
        const parent = LinkTestConcept.create("parent")
        const child = LinkTestConcept.create("child")
        parent.containment_0_1 = child
        const dstLtc = LinkTestConcept.create("dstLtc")
        const delta = new ChildMovedFromContainmentInOtherParentDelta(parent, testLanguageBase.LinkTestConcept_containment_0_1, 0, dstLtc, testLanguageBase.LinkTestConcept_containment_0_1, 0, child)

        applyDelta(delta)

        expect(child.parent).to.equal(dstLtc)
        expect(parent.containment_0_1).to.be.undefined
    })

    it("child replaced", () => {
        const srcParent = LinkTestConcept.create("srcParent")
        const child1 = LinkTestConcept.create("child1")
        srcParent.containment_0_1 = child1
        const dstParent = LinkTestConcept.create("dstParent")
        const child2 = LinkTestConcept.create("child2")
        dstParent.containment_0_1 = child2
        const delta = new ChildReplacedDelta(dstParent, testLanguageBase.LinkTestConcept_containment_0_1, 0, child2, child1)

        applyDelta(delta)

        expect(child1.parent).to.equal(dstParent)
        expect(child2.parent).to.be.undefined
    })

    it("child deleted", () => {
        const parent = LinkTestConcept.create("parent")
        const child = LinkTestConcept.create("child")
        parent.containment_0_1 = child
        const delta = new ChildDeletedDelta(parent, testLanguageBase.LinkTestConcept_containment_0_1, 0, child)

        applyDelta(delta)

        expect(child.parent).to.be.undefined
        expect(parent.containment_0_1).to.be.undefined
    })

    it("annotation added", () => {
        const node = LinkTestConcept.create("node")
        const annotation = TestAnnotation.create("anno")
        const delta = new AnnotationAddedDelta(node, 0, annotation)

        applyDelta(delta)

        expect(annotation.parent).to.equal(node)
        expect(node.annotations).to.deep.equal([annotation])
    })

    it("annotation deleted", () => {
        const node = LinkTestConcept.create("node")
        const annotation = TestAnnotation.create("anno")
        node.addAnnotation(annotation)
        const delta = new AnnotationDeletedDelta(node, 0, annotation)

        applyDelta(delta)

        expect(annotation.parent).to.be.undefined
        expect(node.annotations).to.deep.equal([])
    })

    it("reference deleted from wrong index throws", () => {
        const srcNode = LinkTestConcept.create("srcNode")
        const targetNode1 = LinkTestConcept.create("targetNode1")
        const targetNode2 = LinkTestConcept.create("targetNode2")
        srcNode.addReference_0_n(targetNode1, "resolveInfo-targetNode1")
        srcNode.addReference_0_n(targetNode1, "resolveInfo-targetNode2")
        srcNode.addReference_0_n(targetNode2, "resolveInfo-targetNode3")

        expect(() => {
            applyDelta(new ReferenceDeletedDelta(srcNode, testLanguageBase.LinkTestConcept_reference_0_n, 0, targetNode2, "resolveInfo-targetNode2"))
        }).to.throw("index 0 doesn’t match deleted reference")

        expect(() => {
            applyDelta(new ReferenceDeletedDelta(srcNode, testLanguageBase.LinkTestConcept_reference_0_n, 3, targetNode2, "resolveInfo-targetNode2"))
        }).to.throw("index 3 doesn’t match deleted reference")

        applyDelta(new ReferenceDeletedDelta(srcNode, testLanguageBase.LinkTestConcept_reference_0_n, 0, targetNode1, "resolveInfo-targetNode1"))
        expect(srcNode.reference_0_n).to.deep.equal([targetNode1, targetNode2])
    })

})


describe("application of composite deltas", () => {

    it("works (and doesn’t throw) in a trivial case", () => {
        const composite = new CompositeDelta([new NoOpDelta()])
        applyDelta(composite)  // shouldn’t throw (but also shouldn’t do anything else)
    })

})

