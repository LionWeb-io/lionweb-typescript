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

import { nodeBaseResolveInfoDeducer, resolveInfoFrom } from "@lionweb/class-core/dist/serializer.js"

import {
    LionCore_builtinsBase,
    MultiReferenceValueManager,
    NodeBase,
    PropertyValueManager,
    RequiredPropertyValueManager,
    SingleReferenceValueManager
} from "@lionweb/class-core"
import { LinkTestConcept, TestLanguageBase } from "@lionweb/class-core-test-language"
import { Property } from "@lionweb/core"
import { expect } from "chai"


const testLanguageBase = TestLanguageBase.INSTANCE

describe("resolveInfoFrom", () => {

    it("returns the stored resolveInfo of a 0..1 reference", () => {
        const node1 = LinkTestConcept.create("node1")
        const node2 = LinkTestConcept.create("node2")
        const valueManager = node1.getReferenceValueManager(testLanguageBase.LinkTestConcept_reference_0_1)
        expect(valueManager).to.be.instanceof(SingleReferenceValueManager)
        ;(valueManager as SingleReferenceValueManager<LinkTestConcept>).setDirectly(node2, "bar")
        expect(resolveInfoFrom({ container: node1, link: testLanguageBase.LinkTestConcept_reference_0_1, index: 0 })).to.equal("bar")
    })

    it("returns the stored resolveInfo of a 1 reference", () => {
        const node1 = LinkTestConcept.create("node1")
        const node2 = LinkTestConcept.create("node2")
        const valueManager = node1.getReferenceValueManager(testLanguageBase.LinkTestConcept_reference_1)
        expect(valueManager).to.be.instanceof(SingleReferenceValueManager)
        ;(valueManager as SingleReferenceValueManager<LinkTestConcept>).setDirectly(node2, "bar")
        expect(resolveInfoFrom({ container: node1, link: testLanguageBase.LinkTestConcept_reference_1, index: 0 })).to.equal("bar")
    })

    it("returns the stored resolveInfo at the given index of a 0..n reference", () => {
        const node1 = LinkTestConcept.create("node1")
        const node2 = LinkTestConcept.create("node2")
        const node3 = LinkTestConcept.create("node3")
        const valueManager = node1.getReferenceValueManager(testLanguageBase.LinkTestConcept_reference_0_n)
        expect(valueManager).to.be.instanceof(MultiReferenceValueManager)
        const multiValueManager = valueManager as MultiReferenceValueManager<LinkTestConcept>
        multiValueManager.addDirectly(node2, "bar")
        multiValueManager.addDirectly(node3)  // no resolveInfo stored => null
        expect(resolveInfoFrom({ container: node1, link: testLanguageBase.LinkTestConcept_reference_0_n, index: 0 })).to.equal("bar")
        expect(resolveInfoFrom({ container: node1, link: testLanguageBase.LinkTestConcept_reference_0_n, index: 1 })).to.be.null
    })

    it("returns the stored resolveInfo at the given index of a 1..n reference", () => {
        const node1 = LinkTestConcept.create("node1")
        const node2 = LinkTestConcept.create("node2")
        const valueManager = node1.getReferenceValueManager(testLanguageBase.LinkTestConcept_reference_1_n)
        expect(valueManager).to.be.instanceof(MultiReferenceValueManager)
        ;(valueManager as MultiReferenceValueManager<LinkTestConcept>).addDirectly(node2, "bar")
        expect(resolveInfoFrom({ container: node1, link: testLanguageBase.LinkTestConcept_reference_1_n, index: 0 })).to.equal("bar")
    })

    it("returns undefined when the reference is unset", () => {
        const node1 = LinkTestConcept.create("node1")
        expect(resolveInfoFrom({ container: node1, link: testLanguageBase.LinkTestConcept_reference_0_1, index: 0 })).to.be.undefined
        expect(resolveInfoFrom({ container: node1, link: testLanguageBase.LinkTestConcept_reference_0_n, index: 0 })).to.be.undefined
    })

})

describe("nodeBaseResolveInfoDeducer", () => {

    it("returns a stored resolveInfo in preference to the target's name", () => {
        const node1 = LinkTestConcept.create("node1")
        const node2 = LinkTestConcept.create("node2")
        node2.name = "foo"
        const valueManager = node1.getReferenceValueManager(testLanguageBase.LinkTestConcept_reference_0_1)
        expect(valueManager).to.be.instanceof(SingleReferenceValueManager)
        ;(valueManager as SingleReferenceValueManager<LinkTestConcept>).setDirectly(node2, "bar")  // resolveInfo !== "foo" === name of node2
        expect(nodeBaseResolveInfoDeducer(node2, { container: node1, link: testLanguageBase.LinkTestConcept_reference_0_1, index: 0 })).to.equal("bar")
    })

    // (fakeCoordinates' reference is unset, so resolveInfoFrom(fakeCoordinates) === undefined and the deducer falls through to the target's name)
    const fakeCoordinates = { container: LinkTestConcept.create("fakeContainer"), link: testLanguageBase.LinkTestConcept_reference_0_1, index: 0 }
    it("works for a target with a string name", () => {
        const node = {
            id: "node",
            annotations: [],
            name: "foo"
        }
        expect(nodeBaseResolveInfoDeducer(node, fakeCoordinates)).to.equal("foo")
    })

    it("falls through for a target with a non-string name", () => {
        const node = {
            id: "node",
            annotations: [],
            name: 42
        }
        expect(nodeBaseResolveInfoDeducer(node, fakeCoordinates)).to.be.undefined
    })

    it("falls through for a target with a throwing name getter", () => {
        const node = {
            id: "node",
            annotations: [],
            get name() {
                throw new Error(`nameless`)
            }
        }
        expect(nodeBaseResolveInfoDeducer(node, fakeCoordinates)).to.be.undefined
    })

    it(`works for a "synthetic" – i.e., only accessible through reflection – name property`, () => {
        class NamePropertyManager extends RequiredPropertyValueManager<string> {}
        class SyntheticNamedNode extends NodeBase {
            private readonly nameManager: NamePropertyManager
            constructor() {
                super(TestLanguageBase.INSTANCE.LinkTestConcept, "synthetic-node")  // LinkTestConcept implements INamed
                this.nameManager = new NamePropertyManager(LionCore_builtinsBase.INSTANCE.INamed_name, this)
            }
            override getPropertyValueManager(property: Property): PropertyValueManager<unknown> {
                if (property.key === LionCore_builtinsBase.INSTANCE.INamed_name.key) {
                    return this.nameManager
                }
                return super.getPropertyValueManager(property)
            }
        }
        const target = new SyntheticNamedNode()
        expect("name" in target).to.be.false  // (so the `"name" in target` branch can't apply, and the last if-statement must)
        target.getPropertyValueManager(LionCore_builtinsBase.INSTANCE.INamed_name).setDirectly("synthetic-name")
        expect(nodeBaseResolveInfoDeducer(target, fakeCoordinates)).to.equal("synthetic-name")
    })

    it(`returns undefined for a NodeBase whose classifier does not implement INamed`, () => {
        class PlainNode extends NodeBase {
            constructor() {
                super(TestLanguageBase.INSTANCE.DataTypeTestConcept, "plain-node")  // DataTypeTestConcept does not implement INamed
            }
        }
        expect(nodeBaseResolveInfoDeducer(new PlainNode(), fakeCoordinates)).to.be.undefined
    })

})

