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
    deepDuplicateWith,
    INodeBase,
    MultiReferenceValueManager,
    SingleReferenceValueManager
} from "@lionweb/class-core"
import {
    DataTypeTestConcept,
    LinkTestConcept,
    TestAnnotation,
    TestEnumeration,
    TestLanguageBase,
    TestPartition
} from "@lionweb/class-core-test-language"
import { idOf, isReferenceToSet, isUnresolvedReference, referenceToSet, UnresolvedReference } from "@lionweb/core"
import { expect } from "chai"


const testLanguageBase = TestLanguageBase.INSTANCE

/**
 * A {@link Duplicator} based on the TestLanguage's own factory:
 * every duplicate gets the same classifier as its original, and an ID of the form `copy-of-<original id>`.
 */
const duplicator = deepDuplicateWith((originalNode: INodeBase) => [
    testLanguageBase.factory()(originalNode.classifier, `copy-of-${originalNode.id}`),
    originalNode.setFeatures
])


/**
 * @return a TestLanguage-based model exhibiting the interesting cases for duplication:
 * a partition with data and links, a nested containment, an annotation,
 * and references that are in-forest (with and without explicit resolveInfo), `referenceToSet`,
 * unresolved, and external (i.e., outside the duplicated forest).
 */
const testModel = () => {
    const partition = TestPartition.create("partition")
    partition.name = "thePartition"

    const data = DataTypeTestConcept.create("data")
    data.stringValue_1 = "some string"
    data.integerValue_0_1 = 42
    data.booleanValue_1 = true
    data.enumValue_1 = TestEnumeration.literal2
    partition.data = data

    const link1 = LinkTestConcept.create("link1")
    link1.name = "first"
    const link2 = LinkTestConcept.create("link2")
    link2.name = "second"
    partition.addLinks(link1)
    partition.addLinks(link2)

    const child = LinkTestConcept.create("child")
    child.name = "childOfLink1"
    link1.addContainment_0_n(child)

    const outside = LinkTestConcept.create("outside")  // not contained in partition => external to the duplicated forest
    outside.name = "outsideName"

    // reference_0_1: in-forest target with an explicit resolveInfo that differs from the target's name ("second"):
    ;(link1.getReferenceValueManager(testLanguageBase.LinkTestConcept_reference_0_1) as SingleReferenceValueManager<LinkTestConcept>)
        .setDirectly(link2, "customResolveInfo")
    // reference_0_n: in-forest target without explicit resolveInfo, plus an unresolved reference:
    const reference_0_n = link1.getReferenceValueManager(testLanguageBase.LinkTestConcept_reference_0_n) as MultiReferenceValueManager<LinkTestConcept>
    reference_0_n.addDirectly(link2)  // resolveInfo will be deduced from link2.name
    reference_0_n.addDirectly(new UnresolvedReference("unresolved-target", "unresolved-resolveInfo"))
    // reference_1: referenceToSet:
    ;(link1.getReferenceValueManager(testLanguageBase.LinkTestConcept_reference_1) as SingleReferenceValueManager<LinkTestConcept>)
        .setDirectly(referenceToSet, "pendingResolveInfo")
    // reference_1_n: an unresolved reference with only a resolveInfo, plus an external target with explicit resolveInfo:
    const reference_1_n = link1.getReferenceValueManager(testLanguageBase.LinkTestConcept_reference_1_n) as MultiReferenceValueManager<LinkTestConcept>
    reference_1_n.addDirectly(new UnresolvedReference(undefined, "onlyResolveInfo"))
    reference_1_n.addDirectly(outside, "externalResolveInfo")

    const annotation = TestAnnotation.create("annotation")
    annotation.name = "theAnnotation"
    ;(annotation.getReferenceValueManager(testLanguageBase.TestAnnotation_ref) as SingleReferenceValueManager<LinkTestConcept>)
        .setDirectly(link2, "annotationResolveInfo")
    partition.addAnnotation(annotation)

    return { partition, data, link1, link2, child, outside, annotation }
}


describe("deepDuplicateWith", () => {

    it("deep-duplicates the containment tree, properties, and annotations, assigning new IDs", () => {
        const { partition, data, link1, child, annotation } = testModel()

        const [duplicatedPartition] = duplicator(partition)

        expect(duplicatedPartition).to.not.equal(partition)
        expect(duplicatedPartition.id).to.equal("copy-of-partition")
        expect(duplicatedPartition.classifier).to.equal(partition.classifier)
        expect((duplicatedPartition as TestPartition).name).to.equal("thePartition")

        const duplicatedData = (duplicatedPartition as TestPartition).data!
        expect(duplicatedData).to.not.equal(data)
        expect(duplicatedData.id).to.equal("copy-of-data")
        expect(duplicatedData.stringValue_1).to.equal("some string")
        expect(duplicatedData.integerValue_0_1).to.equal(42)
        expect(duplicatedData.booleanValue_1).to.equal(true)
        expect(duplicatedData.enumValue_1).to.equal(TestEnumeration.literal2)
        expect(duplicatedData.parent).to.equal(duplicatedPartition)  // containment is re-wired to the duplicate

        const duplicatedLinks = (duplicatedPartition as TestPartition).links
        expect(duplicatedLinks.map(idOf)).to.deep.equal(["copy-of-link1", "copy-of-link2"])
        duplicatedLinks.forEach((link) => expect(link.parent).to.equal(duplicatedPartition))
        const [duplicatedLink1, duplicatedLink2] = duplicatedLinks
        expect(duplicatedLink1.name).to.equal("first")
        expect(duplicatedLink2.name).to.equal("second")
        expect(duplicatedLink1.containment_0_n.map(idOf)).to.deep.equal(["copy-of-child"])
        expect(duplicatedLink1.containment_0_n[0]).to.not.equal(child)
        expect(duplicatedLink1.containment_0_n[0].parent).to.equal(duplicatedLink1)

        expect(duplicatedPartition.annotations.map(idOf)).to.deep.equal(["copy-of-annotation"])
        const duplicatedAnnotation = duplicatedPartition.annotations[0] as TestAnnotation
        expect(duplicatedAnnotation).to.not.equal(annotation)
        expect(duplicatedAnnotation.name).to.equal("theAnnotation")

        // the original tree is left untouched:
        expect(partition.links[0]).to.equal(link1)
        expect(link1.containment_0_n[0]).to.equal(child)
    })

    it("re-points references within the duplicated forest to the duplicates, preserving a resolveInfo that differs from the target's name", () => {
        const { partition } = testModel()

        const [duplicatedPartition] = duplicator(partition)
        const [duplicatedLink1, duplicatedLink2] = (duplicatedPartition as TestPartition).links

        // single reference with an explicit resolveInfo ("customResolveInfo") that differs from the target's name ("second"):
        const reference_0_1 = duplicatedLink1.getReferenceValueManager(testLanguageBase.LinkTestConcept_reference_0_1) as SingleReferenceValueManager<LinkTestConcept>
        expect(reference_0_1.getDirectly()).to.equal(duplicatedLink2)  // the duplicate, not the original link2
        expect(reference_0_1.getResolveInfo()).to.equal("customResolveInfo")
        expect(duplicatedLink2.name).to.equal("second")  // i.e., resolveInfo !== name

        // multi reference: first element had no explicit resolveInfo, so it's deduced from the (duplicate's) name:
        const reference_0_n = duplicatedLink1.getReferenceValueManager(testLanguageBase.LinkTestConcept_reference_0_n) as MultiReferenceValueManager<LinkTestConcept>
        expect(reference_0_n.getDirectly()[0]).to.equal(duplicatedLink2)
        expect(reference_0_n.getResolveInfos()[0]).to.equal("second")

        // the annotation's reference is re-pointed as well, with its explicit resolveInfo preserved:
        const duplicatedAnnotation = duplicatedPartition.annotations[0] as TestAnnotation
        const annotationRef = duplicatedAnnotation.getReferenceValueManager(testLanguageBase.TestAnnotation_ref) as SingleReferenceValueManager<LinkTestConcept>
        expect(annotationRef.getDirectly()).to.equal(duplicatedLink2)
        expect(annotationRef.getResolveInfo()).to.equal("annotationResolveInfo")
    })

    it("duplicates a referenceToSet as referenceToSet", () => {
        const { partition, link1 } = testModel()

        const [duplicatedPartition] = duplicator(partition)
        const duplicatedLink1 = (duplicatedPartition as TestPartition).links[0]

        const originalReference_1 = link1.getReferenceValueManager(testLanguageBase.LinkTestConcept_reference_1) as SingleReferenceValueManager<LinkTestConcept>
        expect(isReferenceToSet(originalReference_1.getDirectly())).to.be.true
        expect(originalReference_1.getResolveInfo()).to.equal("pendingResolveInfo")

        const duplicatedReference_1 = duplicatedLink1.getReferenceValueManager(testLanguageBase.LinkTestConcept_reference_1) as SingleReferenceValueManager<LinkTestConcept>
        expect(isReferenceToSet(duplicatedReference_1.getDirectly())).to.be.true
        expect(duplicatedReference_1.getResolveInfo()).to.equal("pendingResolveInfo")
    })

    it("duplicates unresolved references, preserving their targetId and resolveInfo", () => {
        const { partition, link1 } = testModel()

        const [duplicatedPartition] = duplicator(partition)
        const duplicatedLink1 = (duplicatedPartition as TestPartition).links[0]

        const originalReference_0_n = link1.getReferenceValueManager(testLanguageBase.LinkTestConcept_reference_0_n) as MultiReferenceValueManager<LinkTestConcept>
        const originalUnresolved = originalReference_0_n.getDirectly()[1]
        expect(isUnresolvedReference(originalUnresolved)).to.be.true

        const reference_0_n = duplicatedLink1.getReferenceValueManager(testLanguageBase.LinkTestConcept_reference_0_n) as MultiReferenceValueManager<LinkTestConcept>
        const duplicatedTargets = reference_0_n.getDirectly()
        const duplicatedUnresolved = duplicatedTargets[1]
        expect(isUnresolvedReference(duplicatedUnresolved)).to.be.true
        expect(duplicatedUnresolved).to.not.equal(originalUnresolved)  // a new UnresolvedReference instance...
        expect((duplicatedUnresolved as UnresolvedReference).targetId).to.equal("unresolved-target")  // ...with the same data
        expect((duplicatedUnresolved as UnresolvedReference).resolveInfo).to.equal("unresolved-resolveInfo")
        expect(reference_0_n.getResolveInfos()[1]).to.equal("unresolved-resolveInfo")

        // an unresolved reference with only a resolveInfo (no targetId):
        const reference_1_n = duplicatedLink1.getReferenceValueManager(testLanguageBase.LinkTestConcept_reference_1_n) as MultiReferenceValueManager<LinkTestConcept>
        const duplicatedOnlyResolveInfo = reference_1_n.getDirectly()[0]
        expect(isUnresolvedReference(duplicatedOnlyResolveInfo)).to.be.true
        expect((duplicatedOnlyResolveInfo as UnresolvedReference).targetId).to.be.undefined
        expect((duplicatedOnlyResolveInfo as UnresolvedReference).resolveInfo).to.equal("onlyResolveInfo")
    })

    it("keeps references to nodes outside the duplicated forest pointing at those original nodes, preserving their resolveInfo", () => {
        const { partition, outside } = testModel()

        const [duplicatedPartition] = duplicator(partition)
        const duplicatedLink1 = (duplicatedPartition as TestPartition).links[0]

        expect(outside.parent).to.be.undefined  // sanity: `outside` is not part of the duplicated forest

        const reference_1_n = duplicatedLink1.getReferenceValueManager(testLanguageBase.LinkTestConcept_reference_1_n) as MultiReferenceValueManager<LinkTestConcept>
        const duplicatedTargets = reference_1_n.getDirectly()
        expect(duplicatedTargets[1]).to.equal(outside)  // the original node, not a duplicate
        expect(reference_1_n.getResolveInfos()[1]).to.equal("externalResolveInfo")
        expect(outside.name).to.equal("outsideName")  // i.e., resolveInfo !== name
    })

    it("duplicates multiple given roots in the same order", () => {
        const partition1 = TestPartition.create("partition1")
        partition1.name = "one"
        const partition2 = TestPartition.create("partition2")
        partition2.name = "two"

        const duplicated = duplicator(partition1, partition2)

        expect(duplicated.map(idOf)).to.deep.equal(["copy-of-partition1", "copy-of-partition2"])
        expect((duplicated[0] as TestPartition).name).to.equal("one")
        expect((duplicated[1] as TestPartition).name).to.equal("two")
    })

})
