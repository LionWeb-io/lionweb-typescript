// Copyright 2026 TRUMPF Laser SE and other contributors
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
// SPDX-FileCopyrightText: 2026 TRUMPF Laser SE and other contributors
// SPDX-License-Identifier: Apache-2.0

import {
    applyDelta,
    ChildAddedDelta,
    ChildDeletedDelta,
    CompositeDelta,
    invertDelta,
    NoOpDelta
} from "@lionweb/class-core"

import { LinkTestConcept, TestLanguageBase } from "@lionweb/class-core-test-language"
import { expect } from "chai"

const testLanguageBase = TestLanguageBase.INSTANCE


describe("invertDelta for CompositeDelta", () => {

    it("inverts empty CompositeDelta", () => {
        const delta = new CompositeDelta([])
        const inverted = invertDelta(delta)

        expect(inverted instanceof CompositeDelta).to.equal(true)
        expect((inverted as CompositeDelta).parts).to.deep.equal([])
    })

    it("inverts CompositeDelta with single delta", () => {
        const parent = LinkTestConcept.create("parent")
        const child = LinkTestConcept.create("child")
        const containment = testLanguageBase.LinkTestConcept_containment_0_1

        const childAdded = new ChildAddedDelta(parent, containment, 0, child)
        const delta = new CompositeDelta([childAdded])
        const inverted = invertDelta(delta)

        expect(inverted instanceof CompositeDelta).to.equal(true)
        const parts = (inverted as CompositeDelta).parts
        expect(parts.length).to.equal(1)
        expect(parts[0] instanceof ChildDeletedDelta).to.equal(true)
        const childDeleted = parts[0] as ChildDeletedDelta
        expect(childDeleted.parent).to.equal(parent)
        expect(childDeleted.containment).to.equal(containment)
        expect(childDeleted.index).to.equal(0)
        expect(childDeleted.deletedChild).to.equal(child)

        // apply forward and inverted deltas to verify inversion:
        applyDelta(delta)
        expect(parent.containment_0_1).to.equal(child)
        applyDelta(inverted)
        expect(parent.containment_0_1).to.be.undefined
    })

    it("inverts CompositeDelta with multiple deltas and reverses order", () => {
        const parent = LinkTestConcept.create("parent")
        const child1 = LinkTestConcept.create("child1")
        const child2 = LinkTestConcept.create("child2")
        const containment = testLanguageBase.LinkTestConcept_containment_0_n

        const delta1 = new ChildAddedDelta(parent, containment, 0, child1)
        const delta2 = new ChildAddedDelta(parent, containment, 1, child2)
        const compositeDelta = new CompositeDelta([delta1, delta2])

        const inverted = invertDelta(compositeDelta)

        expect(inverted instanceof CompositeDelta).to.equal(true)
        const parts = (inverted as CompositeDelta).parts
        expect(parts.length).to.equal(2)

        // order should be reversed - delta2's inversion (delete child2) should come first:
        expect(parts[0] instanceof ChildDeletedDelta).to.equal(true)
        const childDeleted0 = parts[0] as ChildDeletedDelta
        expect(childDeleted0.index).to.equal(1)
        expect(childDeleted0.deletedChild.id).to.equal(child2.id)

        expect(parts[1] instanceof ChildDeletedDelta).to.equal(true)
        const childDeleted1 = parts[1] as ChildDeletedDelta
        expect(childDeleted1.index).to.equal(0)
        expect(childDeleted1.deletedChild.id).to.equal(child1.id)

        // apply forward and inverted deltas to verify inversion:
        applyDelta(compositeDelta)
        expect(parent.containment_0_n).to.deep.equal([child1, child2])

        applyDelta(inverted)
        expect(parent.containment_0_n).to.deep.equal([])
    })

    it("inverts nested CompositeDelta", () => {
        const parent = LinkTestConcept.create("parent")
        const child1 = LinkTestConcept.create("child1")
        const child2 = LinkTestConcept.create("child2")
        const containment = testLanguageBase.LinkTestConcept_containment_0_n

        const delta1 = new ChildAddedDelta(parent, containment, 0, child1)
        const delta2 = new ChildAddedDelta(parent, containment, 1, child2)

        const innerComposite = new CompositeDelta([delta1, delta2])
        const outerComposite = new CompositeDelta([innerComposite, new NoOpDelta()])

        const inverted = invertDelta(outerComposite)

        expect(inverted instanceof CompositeDelta).to.equal(true)
        const parts = (inverted as CompositeDelta).parts
        expect(parts.length).to.equal(2)

        // order should be reversed:
        expect(parts[0] instanceof NoOpDelta).to.equal(true)

        expect(parts[1] instanceof CompositeDelta).to.equal(true)
        const invertedInner = parts[1] as CompositeDelta
        expect(invertedInner.parts.length).to.equal(2)

        // inner composite should also be reversed and inverted:
        expect(invertedInner.parts[0] instanceof ChildDeletedDelta).to.equal(true)
        expect((invertedInner.parts[0] as ChildDeletedDelta).deletedChild.id).to.equal(child2.id)

        expect(invertedInner.parts[1] instanceof ChildDeletedDelta).to.equal(true)
        expect((invertedInner.parts[1] as ChildDeletedDelta).deletedChild.id).to.equal(child1.id)

        // apply forward and inverted deltas to verify inversion:
        applyDelta(outerComposite)
        expect(parent.containment_0_n).to.deep.equal([child1, child2])

        applyDelta(inverted)
        expect(parent.containment_0_n).to.deep.equal([])
    })

    it("inverts CompositeDelta with NoOpDelta", () => {
        const noOp = new NoOpDelta()
        const delta = new CompositeDelta([noOp])
        const inverted = invertDelta(delta)

        expect(inverted instanceof CompositeDelta).to.equal(true)
        const parts = (inverted as CompositeDelta).parts
        expect(parts.length).to.equal(1)
        expect(parts[0] instanceof NoOpDelta).to.equal(true)

        // apply forward and inverted deltas - NoOpDelta should not change state:
        const parent = LinkTestConcept.create("parent")
        applyDelta(delta)
        expect(parent.containment_0_n).to.deep.equal([])

        applyDelta(inverted)
        expect(parent.containment_0_n).to.deep.equal([])
    })

    it("inverts CompositeDelta with mixed delta types", () => {
        const parent = LinkTestConcept.create("parent")
        const child1 = LinkTestConcept.create("child1")
        const child2 = LinkTestConcept.create("child2")
        const containment1 = testLanguageBase.LinkTestConcept_containment_0_1
        const containment2 = testLanguageBase.LinkTestConcept_containment_0_n

        const childAdded1 = new ChildAddedDelta(parent, containment1, 0, child1)
        const childAdded2 = new ChildAddedDelta(parent, containment2, 0, child2)

        const compositeDelta = new CompositeDelta([childAdded1, childAdded2])
        const inverted = invertDelta(compositeDelta)

        expect(inverted instanceof CompositeDelta).to.equal(true)
        const parts = (inverted as CompositeDelta).parts
        expect(parts.length).to.equal(2)

        // order should be reversed:
        expect(parts[0] instanceof ChildDeletedDelta).to.equal(true)
        const childDeleted2 = parts[0] as ChildDeletedDelta
        expect(childDeleted2.deletedChild.id).to.equal(child2.id)
        expect(childDeleted2.parent.id).to.equal(parent.id)
        expect(childDeleted2.containment.key).to.equal(containment2.key)

        expect(parts[1] instanceof ChildDeletedDelta).to.equal(true)
        const childDeleted1 = parts[1] as ChildDeletedDelta
        expect(childDeleted1.deletedChild.id).to.equal(child1.id)
        expect(childDeleted1.parent.id).to.equal(parent.id)
        expect(childDeleted1.containment.key).to.equal(containment1.key)

        // apply forward and inverted deltas to verify inversion:
        applyDelta(compositeDelta)
        expect(parent.containment_0_1).to.equal(child1)
        expect(parent.containment_0_n).to.deep.equal([child2])

        applyDelta(inverted)
        expect(parent.containment_0_1).to.be.undefined
        expect(parent.containment_0_n).to.deep.equal([])
    })

    it("double inversion of CompositeDelta returns original structure", () => {
        const parent = LinkTestConcept.create("parent")
        const child1 = LinkTestConcept.create("child1")
        const child2 = LinkTestConcept.create("child2")
        const containment = testLanguageBase.LinkTestConcept_containment_0_n

        const delta1 = new ChildAddedDelta(parent, containment, 0, child1)
        const delta2 = new ChildAddedDelta(parent, containment, 1, child2)
        const originalComposite = new CompositeDelta([delta1, delta2])

        const invertedOnce = invertDelta(originalComposite)
        const invertedTwice = invertDelta(invertedOnce)

        // double inversion should give us back the original structure:
        expect(invertedTwice instanceof CompositeDelta).to.equal(true)
        const parts = (invertedTwice as CompositeDelta).parts
        expect(parts.length).to.equal(2)

        // the deltas should be the same type and have the same properties:
        expect(parts[0] instanceof ChildAddedDelta).to.equal(true)
        expect((parts[0] as ChildAddedDelta).newChild.id).to.equal(child1.id)
        expect((parts[0] as ChildAddedDelta).parent.id).to.equal(parent.id)
        expect((parts[0] as ChildAddedDelta).containment.key).to.equal(containment.key)
        expect((parts[0] as ChildAddedDelta).index).to.equal(0)

        expect(parts[1] instanceof ChildAddedDelta).to.equal(true)
        expect((parts[1] as ChildAddedDelta).newChild.id).to.equal(child2.id)
        expect((parts[1] as ChildAddedDelta).parent.id).to.equal(parent.id)
        expect((parts[1] as ChildAddedDelta).containment.key).to.equal(containment.key)
        expect((parts[1] as ChildAddedDelta).index).to.equal(1)

        // apply forward deltas, then double-inverted deltas should have same effect:
        const parent2 = LinkTestConcept.create("parent2")
        const child1_2 = LinkTestConcept.create("child1_2")
        const child2_2 = LinkTestConcept.create("child2_2")

        // create a new composite with the same structure for double inversion:
        const delta1_2 = new ChildAddedDelta(parent2, containment, 0, child1_2)
        const delta2_2 = new ChildAddedDelta(parent2, containment, 1, child2_2)
        const composite2 = new CompositeDelta([delta1_2, delta2_2])
        const doubleInverted = invertDelta(invertDelta(composite2))

        applyDelta(doubleInverted)
        expect(parent2.containment_0_n).to.deep.equal([child1_2, child2_2])
    })

})

