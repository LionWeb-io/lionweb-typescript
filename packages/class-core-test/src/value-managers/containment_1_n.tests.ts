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
    ChildReplacedDelta,
    collectingDeltaReceiver
} from "@lionweb/class-core"

import { attachedLinkTestConcept, LinkTestConcept, TestLanguageBase } from "@lionweb/class-core-test-language"
import { expect } from "chai"

const testLanguageBase = TestLanguageBase.INSTANCE


describe("[1..n] containment", () => {

    it("getting an unset [1..n] containment", () => {
        const [receiveDelta, deltas] = collectingDeltaReceiver()
        const node = LinkTestConcept.create("node", receiveDelta)

        // pre-check:
        expect(deltas.length).to.equal(0)

        // action+check:
        expect(() => {
                expect(node.containment_1_n).to.deep.equal([])
            }).to.throw(`can't read required containment "containment_1_n" that's unset on instance of TestLanguage.LinkTestConcept with id=node`)
    })

    it("adding to a [1..n] containment", () => {
        const [receiveDelta, deltas] = collectingDeltaReceiver()
        const child1 = LinkTestConcept.create("child1", receiveDelta)
        const parent = attachedLinkTestConcept("parent", receiveDelta)

        // pre-check:
        expect(deltas.length).to.equal(1)

        // action+check:
        parent.addContainment_1_n(child1)
        expect(parent.containment_1_n).to.deep.equal([child1])
        expect(child1.parent).to.equal(parent)
        expect(child1.containment).to.equal(testLanguageBase.LinkTestConcept_containment_1_n)
        expect(deltas.length).to.equal(2)
        expect(deltas[1]).to.deep.equal(new ChildAddedDelta(parent, testLanguageBase.LinkTestConcept_containment_1_n, 0, child1))

        // action+check:
        const child2 = LinkTestConcept.create("child2", receiveDelta)
        parent.addContainment_1_n(child2)
        expect(parent.containment_1_n).to.deep.equal([child1, child2])
        expect(child2.parent).to.equal(parent)
        expect(child2.containment).to.equal(testLanguageBase.LinkTestConcept_containment_1_n)
        expect(deltas.length).to.equal(3)
        expect(deltas[2]).to.deep.equal(new ChildAddedDelta(parent, testLanguageBase.LinkTestConcept_containment_1_n, 1, child2))
    })

    it("unsetting a [1..n] containment", () => {
        const [receiveDelta, deltas] = collectingDeltaReceiver()
        const child = LinkTestConcept.create("child", receiveDelta)
        const parent = attachedLinkTestConcept("parent", receiveDelta)

        // pre-check:
        parent.addContainment_1_n(child)
        expect(child.parent).to.equal(parent)
        expect(child.containment).to.equal(testLanguageBase.LinkTestConcept_containment_1_n)
        expect(deltas.length).to.equal(2)

        // action+check:
        expect(() => {
                parent.removeContainment_1_n(child)
            }).to.throw(`can't unset required containment "containment_1_n" on instance of TestLanguage.LinkTestConcept with id=parent`)
        expect(deltas.length).to.equal(2)
    })

    it("remove a target", () => {
        const [receiveDelta, deltas] = collectingDeltaReceiver()
        const child1 = LinkTestConcept.create("child1", receiveDelta)
        const child2 = LinkTestConcept.create("child2", receiveDelta)
        const child3 = LinkTestConcept.create("child3", receiveDelta)
        const parent = attachedLinkTestConcept("parent", receiveDelta)

        // pre-check:
        parent.addContainment_1_n(child1)
        expect(child1.parent).to.equal(parent)
        expect(child1.containment).to.equal(testLanguageBase.LinkTestConcept_containment_1_n)
        parent.addContainment_1_n(child2)
        expect(child2.parent).to.equal(parent)
        expect(child2.containment).to.equal(testLanguageBase.LinkTestConcept_containment_1_n)
        parent.addContainment_1_n(child3)
        expect(child3.parent).to.equal(parent)
        expect(child3.containment).to.equal(testLanguageBase.LinkTestConcept_containment_1_n)
        expect(deltas.length).to.equal(4)
        expect(deltas.slice(1)).to.deep.equal([
                new ChildAddedDelta(parent, testLanguageBase.LinkTestConcept_containment_1_n, 0, child1),
                new ChildAddedDelta(parent, testLanguageBase.LinkTestConcept_containment_1_n, 1, child2),
                new ChildAddedDelta(parent, testLanguageBase.LinkTestConcept_containment_1_n, 2, child3)
            ])

        // action+check:
        parent.removeContainment_1_n(child2)
        expect(parent.containment_1_n).to.deep.equal([child1, child3])
        expect(child2.parent).to.equal(undefined)
        expect(deltas.length).to.equal(5)
        expect(deltas[4]).to.deep.equal(new ChildDeletedDelta(parent, testLanguageBase.LinkTestConcept_containment_1_n, 1, child2))
    })


    it("trying to remove a target that wasn't in there", () => {
        const [receiveDelta, deltas] = collectingDeltaReceiver()
        const child1 = LinkTestConcept.create("child1", receiveDelta)
        const parent = attachedLinkTestConcept("parent", receiveDelta)

        // pre-check:
        parent.addContainment_1_n(child1)
        expect(child1.parent).to.equal(parent)
        expect(child1.containment).to.equal(testLanguageBase.LinkTestConcept_containment_1_n)
        expect(deltas.length).to.equal(2)

        const child2 = LinkTestConcept.create("child2", receiveDelta)

        // action+check:
        parent.removeContainment_1_n(child2)
        expect(child2.parent).to.equal(undefined)
        expect(deltas.length).to.equal(2)
        expect(parent.containment_1_n).to.deep.equal([child1])
    })

    it("moving a child between parents ([0..1] -> [1..n])", () => {
        const [receiveDelta, deltas] = collectingDeltaReceiver()
        const child = LinkTestConcept.create("child", receiveDelta)
        const srcParent = attachedLinkTestConcept("srcParent", receiveDelta)
        const dstParent = attachedLinkTestConcept("dstParent", receiveDelta)

        srcParent.containment_0_1 = child

        // pre-check:
        expect(srcParent.containment_0_1).to.equal(child)
        expect(child.parent).to.equal(srcParent)
        expect(child.containment).to.equal(testLanguageBase.LinkTestConcept_containment_0_1)
        expect(() => {
                expect(dstParent.containment_1_n).to.deep.equal([])
            }).to.throw(`can't read required containment "containment_1_n" that's unset on instance of TestLanguage.LinkTestConcept with id=dstParent`)
        expect(deltas.length).to.equal(3)
        expect(deltas[2]).to.deep.equal(new ChildAddedDelta(srcParent, testLanguageBase.LinkTestConcept_containment_0_1, 0, child))

        // action+check:
        dstParent.addContainment_1_n(child)
        expect(child.parent).to.equal(dstParent)
        expect(child.containment).to.equal(testLanguageBase.LinkTestConcept_containment_1_n)
        expect(srcParent.containment_0_1).to.equal(undefined)
        expect(deltas.length).to.equal(4)
        expect(deltas[3]).to.deep.equal(new ChildMovedFromContainmentInOtherParentDelta(srcParent, testLanguageBase.LinkTestConcept_containment_0_1, 0, dstParent, testLanguageBase.LinkTestConcept_containment_1_n, 0, child))
    })

    it("moving a child between parents ([0..n] -> [1..n])", () => {
        const [receiveDelta, deltas] = collectingDeltaReceiver()
        const child = LinkTestConcept.create("child", receiveDelta)
        const srcParent = attachedLinkTestConcept("srcParent", receiveDelta)
        const dstParent = attachedLinkTestConcept("dstParent", receiveDelta)

        srcParent.addContainment_0_n(child)

        // pre-check:
        expect(srcParent.containment_0_n).to.deep.equal([child])
        expect(child.parent).to.equal(srcParent)
        expect(child.containment).to.equal(testLanguageBase.LinkTestConcept_containment_0_n)
        expect(() => {
                expect(dstParent.containment_1_n).to.deep.equal([])
            }).to.throw(`can't read required containment "containment_1_n" that's unset on instance of TestLanguage.LinkTestConcept with id=dstParent`)
        expect(deltas.length).to.equal(3)
        expect(deltas[2]).to.deep.equal(new ChildAddedDelta(srcParent, testLanguageBase.LinkTestConcept_containment_0_n, 0, child))

        // action+check:
        dstParent.addContainment_1_n(child)
        expect(child.parent).to.equal(dstParent)
        expect(child.containment).to.equal(testLanguageBase.LinkTestConcept_containment_1_n)
        expect(srcParent.containment_0_n).to.deep.equal([])
        expect(dstParent.containment_1_n).to.deep.equal([child])
        expect(deltas.length).to.equal(4)
        expect(deltas[3]).to.deep.equal(new ChildMovedFromContainmentInOtherParentDelta(srcParent, testLanguageBase.LinkTestConcept_containment_0_n, 0, dstParent, testLanguageBase.LinkTestConcept_containment_1_n, 0, child))
    })

    it("moving a child between parents ([1..n] -> [1..n])", () => {
        const [receiveDelta, deltas] = collectingDeltaReceiver()
        const child = LinkTestConcept.create("child", receiveDelta)
        const srcParent = attachedLinkTestConcept("srcParent", receiveDelta)
        const dstParent = attachedLinkTestConcept("dstParent", receiveDelta)

        srcParent.addContainment_1_n(child)

        // pre-check:
        expect(srcParent.containment_1_n).to.deep.equal([child])
        expect(child.parent).to.equal(srcParent)
        expect(child.containment).to.equal(testLanguageBase.LinkTestConcept_containment_1_n)
        expect(() => {
                expect(dstParent.containment_1_n).to.deep.equal([])
            }).to.throw(`can't read required containment "containment_1_n" that's unset on instance of TestLanguage.LinkTestConcept with id=dstParent`)
        expect(deltas.length).to.equal(3)
        expect(deltas[2]).to.deep.equal(new ChildAddedDelta(srcParent, testLanguageBase.LinkTestConcept_containment_1_n, 0, child))

        // action+check:
        dstParent.addContainment_1_n(child)
        expect(child.parent).to.equal(dstParent)
        expect(child.containment).to.equal(testLanguageBase.LinkTestConcept_containment_1_n)
        expect(() => {
                expect(srcParent.containment_1_n).to.deep.equal([])
            }).to.throw(`can't read required containment "containment_1_n" that's unset on instance of TestLanguage.LinkTestConcept with id=srcParent`)
        expect(deltas.length).to.equal(4)
        expect(deltas[3]).to.deep.equal(new ChildMovedFromContainmentInOtherParentDelta(srcParent, testLanguageBase.LinkTestConcept_containment_1_n, 0, dstParent, testLanguageBase.LinkTestConcept_containment_1_n, 0, child))
    })

    it("replaces a contained child with a fresh node", () => {
        const [receiveDelta, deltas] = collectingDeltaReceiver()
        const parent = attachedLinkTestConcept("parent", receiveDelta)
        const oldChild = LinkTestConcept.create("old", receiveDelta)
        const newChild = LinkTestConcept.create("new", receiveDelta)
        parent.addContainment_1_n(oldChild)
        deltas.length = 0   // cheap way to clear the deltas array

        parent.replaceContainment_1_nAtIndex(newChild, 0)

        expect(parent.containment_1_n).to.deep.equal([newChild])
        expect(newChild.parent).to.equal(parent)
        expect(oldChild.parent).to.equal(undefined)
        expect(deltas.length).to.equal(1)
        expect(deltas[0] instanceof ChildReplacedDelta).to.be.true
        const delta = deltas[0] as ChildReplacedDelta
        expect(delta.replacedChild).to.equal(oldChild)
        expect(delta.newChild).to.equal(newChild)
    })

    it("replaceAtIndex - no-op when replacing a child with itself", () => {
        const [receiveDelta, deltas] = collectingDeltaReceiver()
        const parent = attachedLinkTestConcept("parent", receiveDelta)
        const child = LinkTestConcept.create("child", receiveDelta)
        parent.addContainment_1_n(child)
        deltas.length = 0

        parent.replaceContainment_1_nAtIndex(child, 0)

        expect(parent.containment_1_n.length).to.equal(1)
        expect(parent.containment_1_n[0]).to.equal(child)
        expect(child.parent).to.equal(parent)
        expect(deltas.length).to.equal(0)
    })

    it("replaceAtIndex - same parent, same containment", () => {
        const [receiveDelta, deltas] = collectingDeltaReceiver()
        const parent = attachedLinkTestConcept("parent", receiveDelta)
        const child1 = LinkTestConcept.create("child1", receiveDelta)
        const child2 = LinkTestConcept.create("child2", receiveDelta)
        const child3 = LinkTestConcept.create("child3", receiveDelta)
        parent.addContainment_1_n(child1)
        parent.addContainment_1_n(child2)
        parent.addContainment_1_n(child3)
        deltas.length = 0

        parent.replaceContainment_1_nAtIndex(child2, 0)

        expect(parent.containment_1_n.length).to.equal(2)
        expect(parent.containment_1_n[0].id).to.equal(child2.id)
        expect(parent.containment_1_n[1].id).to.equal(child3.id)
        expect(child1.parent).to.equal(undefined)
        expect(child2.parent).to.equal(parent)
        expect(child3.parent).to.equal(parent)
        expect(deltas.length).to.equal(1)
        expect(deltas[0] instanceof ChildMovedAndReplacedInSameContainmentInSameParentDelta).to.be.true
        const delta = deltas[0] as ChildMovedAndReplacedInSameContainmentInSameParentDelta
        expect(delta.movedChild.id).to.equal(child2.id)
        expect(delta.replacedChild.id).to.equal(child1.id)
    })

    it("replaceAtIndex - same parent, different containment", () => {
        const [receiveDelta, deltas] = collectingDeltaReceiver()
        const parent = attachedLinkTestConcept("parent", receiveDelta)
        const child1 = LinkTestConcept.create("child1", receiveDelta)
        const child2 = LinkTestConcept.create("child2", receiveDelta)
        parent.addContainment_1_n(child1)
        parent.addContainment_0_n(child2)
        deltas.length = 0

        parent.replaceContainment_1_nAtIndex(child2, 0)

        expect(parent.containment_1_n.length).to.equal(1)
        expect(parent.containment_1_n[0].id).to.equal(child2.id)
        expect(parent.containment_0_n.length).to.equal(0)
        expect(child2.parent).to.equal(parent)
        expect(child2.containment).to.equal(testLanguageBase.LinkTestConcept_containment_1_n)
        expect(child1.parent).to.equal(undefined)
        expect(deltas.length).to.equal(1)
        expect(deltas[0] instanceof ChildMovedAndReplacedFromOtherContainmentInSameParentDelta).to.be.true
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
        parent1.addContainment_1_n(child1)
        parent2.addContainment_1_n(child2)
        deltas.length = 0

        parent1.replaceContainment_1_nAtIndex(child2, 0)

        expect(parent1.containment_1_n.length).to.equal(1)
        expect(parent1.containment_1_n[0].id).to.equal(child2.id)
        expect(() => parent2.containment_1_n.length).to.throw(`can't read required containment "containment_1_n" that's unset on instance of TestLanguage.LinkTestConcept with id=parent2`)
        expect(child2.parent).to.equal(parent1)
        expect(child1.parent).to.equal(undefined)
        expect(deltas.length).to.equal(1)
        expect(deltas[0] instanceof ChildMovedAndReplacedFromContainmentInOtherParentDelta).to.be.true
        const delta = deltas[0] as ChildMovedAndReplacedFromContainmentInOtherParentDelta
        expect(delta.movedChild.id).to.equal(child2.id)
        expect(delta.replacedChild.id).to.equal(child1.id)
    })

})

