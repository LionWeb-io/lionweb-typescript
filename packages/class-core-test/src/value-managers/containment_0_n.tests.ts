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
    ChildMovedAndReplacedFromOtherContainmentInSameParentDelta,
    ChildMovedAndReplacedInSameContainmentInSameParentDelta,
    ChildMovedFromContainmentInOtherParentDelta,
    ChildMovedFromOtherContainmentInSameParentDelta,
    ChildMovedInSameContainmentInSameParentDelta,
    ChildReplacedDelta,
    collectingDeltaReceiver
} from "@lionweb/class-core"

import { attachedLinkTestConcept, LinkTestConcept, TestLanguageBase } from "@lionweb/class-core-test-language"
import { expect } from "chai"
import { emittedDeltaAsserter } from "./tests-helpers.js"

const testLanguageBase = TestLanguageBase.INSTANCE


describe("[0..n] containment", () => {

    it("getting an unset [0..n] containment", () => {
        const [receiveDelta, deltas] = collectingDeltaReceiver()
        const ltc = LinkTestConcept.create("ltc", receiveDelta)

        // pre-check:
        expect(deltas.length).to.equal(0)

        // action+check:
        expect(ltc.containment_0_n).to.deep.equal([])
    })

    it("adding to a [0..n] containment", () => {
        const [receiveDelta, deltas] = collectingDeltaReceiver()
        const child1 = LinkTestConcept.create("child1", receiveDelta)
        const parent = attachedLinkTestConcept("parent", receiveDelta)
        const expectDeltaToBeEmitted = emittedDeltaAsserter(deltas)

        // action+check:
        parent.addContainment_0_n(child1)
        expect(parent.containment_0_n).to.deep.equal([child1])
        expect(child1.parent).to.equal(parent)
        expect(child1.containment).to.equal(testLanguageBase.LinkTestConcept_containment_0_n)
        expectDeltaToBeEmitted(new ChildAddedDelta(parent, testLanguageBase.LinkTestConcept_containment_0_n, 0, child1))

        // action+check:
        const child2 = LinkTestConcept.create("child2", receiveDelta)
        parent.addContainment_0_n(child2)
        expect(parent.containment_0_n).to.deep.equal([child1, child2])
        expect(child2.parent).to.equal(parent)
        expect(child2.containment).to.equal(testLanguageBase.LinkTestConcept_containment_0_n)
        expectDeltaToBeEmitted(new ChildAddedDelta(parent, testLanguageBase.LinkTestConcept_containment_0_n, 1, child2))
    })

    it("unsetting a [0..n] containment", () => {
        const [receiveDelta, deltas] = collectingDeltaReceiver()
        const parent = attachedLinkTestConcept("parent", receiveDelta)
        const child = LinkTestConcept.create("child", receiveDelta)
        const expectDeltaToBeEmitted = emittedDeltaAsserter(deltas)

        // pre-check:
        parent.addContainment_0_n(child)
        expect(child.parent).to.equal(parent)
        expect(child.containment).to.equal(testLanguageBase.LinkTestConcept_containment_0_n)
        expectDeltaToBeEmitted(new ChildAddedDelta(parent, testLanguageBase.LinkTestConcept_containment_0_n, 0, child))

        // action+check:
        parent.removeContainment_0_n(child)
        expect(child.parent).to.be.undefined
        expectDeltaToBeEmitted(new ChildDeletedDelta(parent, testLanguageBase.LinkTestConcept_containment_0_n, 0, child))
    })

    it("remove a target", () => {
        const [receiveDelta, deltas] = collectingDeltaReceiver()
        const child1 = LinkTestConcept.create("child1", receiveDelta)
        const child2 = LinkTestConcept.create("child2", receiveDelta)
        const child3 = LinkTestConcept.create("child3", receiveDelta)
        const parent = attachedLinkTestConcept("parent", receiveDelta)
        const expectDeltaToBeEmitted = emittedDeltaAsserter(deltas)

        // pre-check:
        parent.addContainment_0_n(child1)
        expect(child1.parent).to.equal(parent)
        expect(child1.containment).to.equal(testLanguageBase.LinkTestConcept_containment_0_n)
        expectDeltaToBeEmitted(new ChildAddedDelta(parent, testLanguageBase.LinkTestConcept_containment_0_n, 0, child1))
        parent.addContainment_0_n(child2)
        expect(child2.parent).to.equal(parent)
        expect(child2.containment).to.equal(testLanguageBase.LinkTestConcept_containment_0_n)
        expectDeltaToBeEmitted(new ChildAddedDelta(parent, testLanguageBase.LinkTestConcept_containment_0_n, 1, child2))
        parent.addContainment_0_n(child3)
        expect(child3.parent).to.equal(parent)
        expect(child3.containment).to.equal(testLanguageBase.LinkTestConcept_containment_0_n)
        expectDeltaToBeEmitted(new ChildAddedDelta(parent, testLanguageBase.LinkTestConcept_containment_0_n, 2, child3))

        // action+check:
        parent.removeContainment_0_n(child2)
        expect(child2.parent).to.be.undefined
        expect(parent.containment_0_n).to.deep.equal([child1, child3])
        expectDeltaToBeEmitted(new ChildDeletedDelta(parent, testLanguageBase.LinkTestConcept_containment_0_n, 1, child2))
    })


    it("trying to remove a target that wasn't in there", () => {
        const [receiveDelta, deltas] = collectingDeltaReceiver()
        const parent = attachedLinkTestConcept("parent", receiveDelta)
        const child1 = LinkTestConcept.create("child1", receiveDelta)

        // pre-check:
        parent.addContainment_0_n(child1)
        expect(child1.parent).to.equal(parent)
        expect(child1.containment).to.equal(testLanguageBase.LinkTestConcept_containment_0_n)
        expect(deltas.length).to.equal(2)

        const child2 = LinkTestConcept.create("child2", receiveDelta)

        // action+check:
        parent.removeContainment_0_n(child2)
        expect(child2.parent).to.be.undefined
        expect(deltas.length).to.equal(2)
        expect(parent.containment_0_n).to.deep.equal([child1])
    })

    it("moving a child between parents ([0..1] -> [0..n])", () => {
        const [receiveDelta, deltas] = collectingDeltaReceiver()
        const child = LinkTestConcept.create("child", receiveDelta)
        const srcParent = attachedLinkTestConcept("srcParent", receiveDelta)
        const dstParent = attachedLinkTestConcept("dstParent", receiveDelta)
        const expectDeltaToBeEmitted = emittedDeltaAsserter(deltas)

        // setup+pre-check:
        srcParent.containment_0_1 = child
        expect(srcParent.containment_0_1).to.equal(child)
        expect(child.parent).to.equal(srcParent)
        expect(child.containment).to.equal(testLanguageBase.LinkTestConcept_containment_0_1)
        expect(dstParent.containment_0_n).to.deep.equal([])
        expectDeltaToBeEmitted(new ChildAddedDelta(srcParent, testLanguageBase.LinkTestConcept_containment_0_1, 0, child))

        // action+check:
        dstParent.addContainment_0_n(child)
        expect(child.parent).to.equal(dstParent)
        expect(child.containment).to.equal(testLanguageBase.LinkTestConcept_containment_0_n)
        expect(srcParent.containment_0_1).to.be.undefined
        expectDeltaToBeEmitted(new ChildMovedFromContainmentInOtherParentDelta(srcParent, testLanguageBase.LinkTestConcept_containment_0_1, 0, dstParent, testLanguageBase.LinkTestConcept_containment_0_n, 0, child))
    })

    it("moving a child between parents ([0..n] -> [0..n])", () => {
        const [receiveDelta, deltas] = collectingDeltaReceiver()
        const child = LinkTestConcept.create("child", receiveDelta)
        const srcParent = attachedLinkTestConcept("srcParent", receiveDelta)
        const dstParent = attachedLinkTestConcept("dstParent", receiveDelta)
        const expectDeltaToBeEmitted = emittedDeltaAsserter(deltas)

        // setup+pre-check:
        srcParent.addContainment_0_n(child)
        expect(srcParent.containment_0_n).to.deep.equal([child])
        expect(child.parent).to.equal(srcParent)
        expect(child.containment).to.equal(testLanguageBase.LinkTestConcept_containment_0_n)
        expect(dstParent.containment_0_n).to.deep.equal([])
        expectDeltaToBeEmitted(new ChildAddedDelta(srcParent, testLanguageBase.LinkTestConcept_containment_0_n, 0, child))

        // action+check:
        dstParent.addContainment_0_n(child)
        expect(child.parent).to.equal(dstParent)
        expect(child.containment).to.equal(testLanguageBase.LinkTestConcept_containment_0_n)
        expect(srcParent.containment_0_n).to.deep.equal([])
        expectDeltaToBeEmitted(new ChildMovedFromContainmentInOtherParentDelta(srcParent, testLanguageBase.LinkTestConcept_containment_0_n, 0, dstParent, testLanguageBase.LinkTestConcept_containment_0_n, 0, child))
    })

    it("addAtIndex", () => {
        const [receiveDelta, deltas] = collectingDeltaReceiver()
        const parent1 = attachedLinkTestConcept("parent1", receiveDelta)
        const parent2 = attachedLinkTestConcept("parent2", receiveDelta)
        const child1 = LinkTestConcept.create("child1", receiveDelta)
        const child2 = LinkTestConcept.create("child2", receiveDelta)

        // pre-check:
        const expectDeltaToBeEmitted = emittedDeltaAsserter(deltas)
        expect(child1.parent).to.be.undefined
        expect(child2.parent).to.be.undefined

        expect(() => {
                parent1.addContainment_0_nAtIndex(child1, Math.PI)
            }).to.throw(`an array index must be an integer, but got: 3.141592653589793`)
        expect(() => {
                parent1.addContainment_0_nAtIndex(child1, -1)
            }).to.throw(`an array index must be a non-negative integer, but got: -1`)
        expect(() => {
                parent1.addContainment_0_nAtIndex(child1, 1)
            }).to.throw(`the largest valid insert index for an array with 0 elements is 0, but got: 1`)

        // action+check:
        parent1.addContainment_0_n(child1)
        expect(parent1.containment_0_n).to.deep.equal([child1])   // child1 added at parent1.containment_0_n[0]
        expect(child1.parent).to.equal(parent1)
        expect(child1.containment).to.equal(testLanguageBase.LinkTestConcept_containment_0_n)
        expectDeltaToBeEmitted(new ChildAddedDelta(parent1, testLanguageBase.LinkTestConcept_containment_0_n, 0, child1))

        // action+check:
        expect(() => {
                parent1.addContainment_0_nAtIndex(child2, 2)
            }).to.throw(`the largest valid insert index for an array with 1 element is 1, but got: 2`)
        parent1.addContainment_0_nAtIndex(child2, 0)   // child2 added at parent1.containment_0_n[0]
        expect(parent1.containment_0_n).to.deep.equal([child2, child1])
        expect(child2.parent).to.equal(parent1)
        expect(child2.containment).to.equal(testLanguageBase.LinkTestConcept_containment_0_n)
        expectDeltaToBeEmitted(new ChildAddedDelta(parent1, testLanguageBase.LinkTestConcept_containment_0_n, 0, child2))

        // action+check:
        parent1.addContainment_0_nAtIndex(child1, 0)   // child1 moved from parent1.containment_0_n[1] to parent1.containment_0_n[0]
        expect(parent1.containment_0_n).to.deep.equal([child1, child2])
        expect(child1.parent).to.equal(parent1)
        expect(child1.containment).to.equal(testLanguageBase.LinkTestConcept_containment_0_n)
        expect(child2.parent).to.equal(parent1)
        expect(child2.containment).to.equal(testLanguageBase.LinkTestConcept_containment_0_n)
        expectDeltaToBeEmitted(new ChildMovedInSameContainmentInSameParentDelta(parent1, testLanguageBase.LinkTestConcept_containment_0_n, 1, -1, child1))

        // action+check:
        parent1.addContainment_1_nAtIndex(child2, 0)   // child2 moved from parent1.containment_0_n[1] to parent1.containment_1_n[0]
        expect(parent1.containment_0_n).to.deep.equal([child1])
        expect(parent1.containment_1_n).to.deep.equal([child2])
        expect(child1.parent).to.equal(parent1)
        expect(child1.containment).to.equal(testLanguageBase.LinkTestConcept_containment_0_n)
        expect(child2.parent).to.equal(parent1)
        expect(child2.containment).to.equal(testLanguageBase.LinkTestConcept_containment_1_n)
        expectDeltaToBeEmitted(new ChildMovedFromOtherContainmentInSameParentDelta(parent1, testLanguageBase.LinkTestConcept_containment_0_n, 1, child2, testLanguageBase.LinkTestConcept_containment_1_n, 0))

        // action+check:
        parent2.addContainment_1_nAtIndex(child1, 0)   // child1 moved from parent1.containment_0_n[0] to parent2.containment_1_n[0]
        expect(parent1.containment_0_n).to.deep.equal([])
        expect(parent2.containment_1_n).to.deep.equal([child1])
        expect(child1.parent).to.equal(parent2)
        expect(child1.containment).to.equal(testLanguageBase.LinkTestConcept_containment_1_n)
        expectDeltaToBeEmitted(new ChildMovedFromContainmentInOtherParentDelta(parent1, testLanguageBase.LinkTestConcept_containment_0_n, 0, parent2, testLanguageBase.LinkTestConcept_containment_1_n, 0, child1))
    })

    it("replaces a contained child with a fresh node", () => {
        const [receiveDelta, deltas] = collectingDeltaReceiver()
        const parent = attachedLinkTestConcept("parent", receiveDelta)
        const oldChild = LinkTestConcept.create("old", receiveDelta)
        const newChild = LinkTestConcept.create("new", receiveDelta)
        parent.addContainment_0_n(oldChild)
        deltas.length = 0   // cheap way to clear the deltas array

        parent.replaceContainment_0_nAtIndex(newChild, 0)

        expect(parent.containment_0_n).to.deep.equal([newChild])
        expect(newChild.parent).to.equal(parent)
        expect(oldChild.parent).to.be.undefined
        expect(deltas.length).to.equal(1)
        expect(deltas[0]).to.be.instanceof(ChildReplacedDelta)
        const delta = deltas[0] as ChildReplacedDelta
        expect(delta.replacedChild).to.equal(oldChild)
        expect(delta.newChild).to.equal(newChild)
    })

    it("replaceAtIndex - no-op when replacing a child with itself", () => {
        const [receiveDelta, deltas] = collectingDeltaReceiver()
        const parent = attachedLinkTestConcept("parent", receiveDelta)
        const child = LinkTestConcept.create("child", receiveDelta)
        parent.addContainment_0_n(child)
        deltas.length = 0

        parent.replaceContainment_0_nAtIndex(child, 0)

        expect(parent.containment_0_n.length).to.equal(1)
        expect(parent.containment_0_n[0]).to.equal(child)
        expect(child.parent).to.equal(parent)
        expect(deltas.length).to.equal(0)
    })

    it("replaceAtIndex - same parent, same containment", () => {
        const [receiveDelta, deltas] = collectingDeltaReceiver()
        const parent = attachedLinkTestConcept("parent", receiveDelta)
        const child1 = LinkTestConcept.create("child1", receiveDelta)
        const child2 = LinkTestConcept.create("child2", receiveDelta)
        const child3 = LinkTestConcept.create("child3", receiveDelta)
        parent.addContainment_0_n(child1)
        parent.addContainment_0_n(child2)
        parent.addContainment_0_n(child3)
        deltas.length = 0

        parent.replaceContainment_0_nAtIndex(child2, 0)

        expect(parent.containment_0_n.length).to.equal(2)
        expect(parent.containment_0_n[0].id).to.equal(child2.id)
        expect(parent.containment_0_n[1].id).to.equal(child3.id)
        expect(child1.parent).to.be.undefined
        expect(child2.parent).to.equal(parent)
        expect(child3.parent).to.equal(parent)
        expect(deltas.length).to.equal(1)
        expect(deltas[0]).to.be.instanceof(ChildMovedAndReplacedInSameContainmentInSameParentDelta)
        const delta = deltas[0] as ChildMovedAndReplacedInSameContainmentInSameParentDelta
        expect(delta.movedChild.id).to.equal(child2.id)
        expect(delta.replacedChild.id).to.equal(child1.id)
    })

    it("replaceAtIndex - same parent, different containment", () => {
        const [receiveDelta, deltas] = collectingDeltaReceiver()
        const parent = attachedLinkTestConcept("parent", receiveDelta)
        const child1 = LinkTestConcept.create("child1", receiveDelta)
        const child2 = LinkTestConcept.create("child2", receiveDelta)
        parent.addContainment_0_n(child1)
        parent.addContainment_1_n(child2)
        deltas.length = 0

        parent.replaceContainment_0_nAtIndex(child2, 0)

        expect(parent.containment_0_n.length).to.equal(1)
        expect(parent.containment_0_n[0].id).to.equal(child2.id)
        expect(() => parent.containment_1_n.length).to.throw(`can't read required containment "containment_1_n" that's unset on instance of TestLanguage.LinkTestConcept with id=parent`)
        expect(child2.parent).to.equal(parent)
        expect(child2.containment).to.equal(testLanguageBase.LinkTestConcept_containment_0_n)
        expect(child1.parent).to.be.undefined
        expect(deltas.length).to.equal(1)
        expect(deltas[0]).to.be.instanceof(ChildMovedAndReplacedFromOtherContainmentInSameParentDelta)
        const delta = deltas[0] as ChildMovedAndReplacedFromOtherContainmentInSameParentDelta
        expect(delta.movedChild.id).to.equal(child2.id)
        expect(delta.replacedChild.id).to.equal(child1.id)
    })

    it("replaceAtIndex - different parent", () => {
        const [receiveDelta, deltas] = collectingDeltaReceiver()
        const parent1 = attachedLinkTestConcept("parent1", receiveDelta)
        const parent2 = attachedLinkTestConcept("parent2", receiveDelta)
        const child1 = LinkTestConcept.create("child1", receiveDelta)
        const child2 = LinkTestConcept.create("child2", receiveDelta)
        parent1.addContainment_0_n(child1)
        parent2.addContainment_0_n(child2)
        deltas.length = 0

        parent1.replaceContainment_0_nAtIndex(child2, 0)

        expect(parent1.containment_0_n.length).to.equal(1)
        expect(parent1.containment_0_n[0].id).to.equal(child2.id)
        expect(parent2.containment_0_n.length).to.equal(0)
        expect(child2.parent).to.equal(parent1)
        expect(child1.parent).to.be.undefined
        expect(deltas.length).to.equal(1)
        expect(deltas[0]).to.be.instanceof(ChildMovedAndReplacedFromContainmentInOtherParentDelta)
        const delta = deltas[0] as ChildMovedAndReplacedFromContainmentInOtherParentDelta
        expect(delta.movedChild.id).to.equal(child2.id)
        expect(delta.replacedChild.id).to.equal(child1.id)
    })

})

