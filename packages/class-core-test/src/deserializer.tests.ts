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
    INodeBase,
    MultiReferenceValueManager,
    nodeBaseDetailedDeserializerWith,
    serializeNodeBases,
    SingleReferenceValueManager
} from "@lionweb/class-core"
import { LinkTestConcept, TestLanguageBase, TestPartition } from "@lionweb/class-core-test-language"
import {
    AggregatingProblemReporter,
    idOf,
    isUnresolvedReference,
    Node,
    SingleRef,
    metaPointerForFeature,
    UnresolvedReference
} from "@lionweb/core"
import { expect } from "chai"


describe("deserializer", () => {

    it("doesn’t return orphaned nodes as roots", () => {
        const partitionToKeep = TestPartition.create("partitionToKeep")
        const linkTestConcept1 = LinkTestConcept.create("linkTestConcept1")
        partitionToKeep.addLinks(linkTestConcept1)
        const partitionToRemove = TestPartition.create("partitionToRemove")
        const linkTestConcept2 = LinkTestConcept.create("linkTestConcept2")
        partitionToRemove.addLinks(linkTestConcept2)

        const chunk = serializeNodeBases([partitionToKeep, partitionToRemove])
        chunk.nodes = chunk.nodes.filter(({ id }) => id !== "partitionToRemove")  // => linkTestConcept2 is now an orphan

        const aggregator = new AggregatingProblemReporter()
        const {roots, idMapping} = nodeBaseDetailedDeserializerWith({ languageBases: [TestLanguageBase.INSTANCE], problemReporter: aggregator })(chunk)
        expect(roots.map(idOf)).to.deep.equal(["partitionToKeep"])
        expect(aggregator.allProblems()).to.deep.equal({ "orphaned node encountered, with ID: linkTestConcept2": 1 })
        const deserializedLinkTestConcept2 = idMapping.tryFromId("linkTestConcept2")
        expect(deserializedLinkTestConcept2 !== undefined).to.be.true               // linkTestConcept2 is not returned as root, but it is known...
        expect(deserializedLinkTestConcept2!.parent).to.be.undefined  // ...although it doesn’t have a parent
    })

    const testLanguageBase = TestLanguageBase.INSTANCE

    it("collects unresolved references – with their coordinates – in the detailed deserialization result", () => {
        const link1 = LinkTestConcept.create("link1")
        link1.name = "first"
        const link2 = LinkTestConcept.create("link2")
        link2.name = "second"
        const link3 = LinkTestConcept.create("link3")
        link3.name = "third"
        const reference_0_1 = link1.getReferenceValueManager(testLanguageBase.LinkTestConcept_reference_0_1) as SingleReferenceValueManager<LinkTestConcept>
        reference_0_1.setDirectly(link2, "bar")  // resolveInfo !== "second" === name of link2
        const reference_0_n = link1.getReferenceValueManager(testLanguageBase.LinkTestConcept_reference_0_n) as MultiReferenceValueManager<LinkTestConcept>
        reference_0_n.addDirectly(link2)  // resolveInfo will be deduced as "second" === name of link2
        reference_0_n.addDirectly(link3)  // resolveInfo will be deduced as "third" === name of link3

        const chunk = serializeNodeBases([link1, link2, link3])
        chunk.nodes = chunk.nodes.filter(({ id }) => id !== "link3")  // => the reference target "link3" becomes unresolvable

        const problemReporter = new AggregatingProblemReporter()
        const { idMapping, unresolvedReferencesByRefId } = nodeBaseDetailedDeserializerWith({ languageBases: [testLanguageBase], problemReporter })(chunk)

        expect(unresolvedReferencesByRefId).to.deep.equal({
                "link3": [
                    [
                       "third",
                        { container: idMapping.fromId("link1") as INodeBase, link: testLanguageBase.LinkTestConcept_reference_0_n, index: 1 }
                    ]
                ]
            })
        const expectedProblem = `couldn't resolve the target with id="link3" (and resolveInfo="third") of a "reference_0_n" reference on the node with id=link1`
        expect(problemReporter.allProblems()).to.deep.equal({ [expectedProblem]: 1 })

        // the unresolved reference is still installed on the reference value manager, and the resolvable target got resolved:
        const deserializedLink1 = idMapping.fromId("link1") as LinkTestConcept
        const deserializedReference_0_n = deserializedLink1.getReferenceValueManager(testLanguageBase.LinkTestConcept_reference_0_n) as MultiReferenceValueManager<LinkTestConcept>
        const targets = deserializedReference_0_n.getDirectly()
        expect(targets[0]).to.equal(idMapping.fromId("link2"))
        expect(isUnresolvedReference(targets[1])).to.be.true
        expect((targets[1] as UnresolvedReference).targetId).to.equal("link3")
        expect((targets[1] as UnresolvedReference).resolveInfo).to.equal("third")
    })

    it("groups multiple unresolved references by their target’s refId", () => {
        const link1 = LinkTestConcept.create("link1")
        link1.name = "first"
        const link2 = LinkTestConcept.create("link2")
        link2.name = "second"
        const link3 = LinkTestConcept.create("link3")
        link3.name = "third"
        // two references to the same (missing) target link3: one multi-valued at index 1, one single-valued:
        const reference_0_n = link1.getReferenceValueManager(testLanguageBase.LinkTestConcept_reference_0_n) as MultiReferenceValueManager<LinkTestConcept>
        reference_0_n.addDirectly(link2)
        reference_0_n.addDirectly(link3)  // resolveInfo will be deduced as "third" === name of link3
        ;(link2.getReferenceValueManager(testLanguageBase.LinkTestConcept_reference_0_1) as SingleReferenceValueManager<LinkTestConcept>).setDirectly(link3, "fromLink2")

        const chunk = serializeNodeBases([link1, link2, link3])
        chunk.nodes = chunk.nodes.filter(({ id }) => id !== "link3")  // => both references to "link3" become unresolvable

        const problemReporter = new AggregatingProblemReporter()
        const { idMapping, unresolvedReferencesByRefId } = nodeBaseDetailedDeserializerWith({ languageBases: [testLanguageBase], problemReporter })(chunk)

        expect(unresolvedReferencesByRefId).to.deep.equal({
                "link3": [
                    [
                        "third",
                        { container: idMapping.fromId("link1") as INodeBase, link: testLanguageBase.LinkTestConcept_reference_0_n, index: 1 }
                    ],
                    [
                        "fromLink2",
                        { container: idMapping.fromId("link2") as INodeBase, link: testLanguageBase.LinkTestConcept_reference_0_1, index: 0 }
                    ]
                ]
            })
    })

    it("doesn’t collect resolvable references as unresolved", () => {
        const link1 = LinkTestConcept.create("link1")
        link1.name = "first"
        const link2 = LinkTestConcept.create("link2")
        link2.name = "second"
        ;(link1.getReferenceValueManager(testLanguageBase.LinkTestConcept_reference_0_1) as SingleReferenceValueManager<LinkTestConcept>).setDirectly(link2, "bar")

        const chunk = serializeNodeBases([link1, link2])

        const problemReporter = new AggregatingProblemReporter()
        const { idMapping, unresolvedReferencesByRefId } = nodeBaseDetailedDeserializerWith({ languageBases: [testLanguageBase], problemReporter })(chunk)

        expect(unresolvedReferencesByRefId).to.deep.equal({})
        expect(problemReporter.allProblems()).to.deep.equal({})
        expect((idMapping.fromId("link1") as LinkTestConcept).getReferenceValueManager(testLanguageBase.LinkTestConcept_reference_0_1).getDirectly()).to.equal(idMapping.fromId("link2"))
    })

    it("doesn’t collect reference targets without an ID (reference=null) as unresolved", () => {
        const link1 = LinkTestConcept.create("link1")
        link1.name = "first"
        const link2 = LinkTestConcept.create("link2")
        link2.name = "second"
        ;(link1.getReferenceValueManager(testLanguageBase.LinkTestConcept_reference_0_1) as SingleReferenceValueManager<LinkTestConcept>).setDirectly(link2, "bar")

        const chunk = serializeNodeBases([link1, link2])
        // replace the resolvable target by an ID-less one that doesn’t correspond to a builtin LionCore node:
        const serializedLink1 = chunk.nodes.find(({ id }) => id === "link1")!
        serializedLink1.references = [{
            reference: metaPointerForFeature(testLanguageBase.LinkTestConcept_reference_0_1),
            targets: [{ reference: null, resolveInfo: "no-such-builtin" }]
        }]

        const problemReporter = new AggregatingProblemReporter()
        const { idMapping, unresolvedReferencesByRefId } = nodeBaseDetailedDeserializerWith({ languageBases: [testLanguageBase], problemReporter })(chunk)

        expect(unresolvedReferencesByRefId).to.deep.equal({})  // (there’s no ID to link post-deserialization)
        expect(Object.keys(problemReporter.allProblems()).length).to.equal(1)  // (but a problem was reported)
        const target = (idMapping.fromId("link1") as LinkTestConcept).getReferenceValueManager(testLanguageBase.LinkTestConcept_reference_0_1).getDirectly()
        expect(isUnresolvedReference(target as SingleRef<Node> | undefined)).to.be.true
        expect((target as UnresolvedReference).targetId).to.be.undefined
        expect((target as UnresolvedReference).resolveInfo).to.equal("no-such-builtin")
    })

})

