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
    AnnotationMovedFromOtherParentDelta,
    AnnotationMovedInSameParentDelta,
    AnnotationReplacedDelta,
    collectingDeltaReceiver
} from "@lionweb/class-core"

import {
    attachedLinkTestConcept,
    LinkTestConcept,
    TestAnnotation,
    TestPartition
} from "@lionweb/class-core-test-language"
import { expect } from "chai"


describe("annotations", () => {

    it("getting annotations", () => {
        const [receiveDelta, deltas] = collectingDeltaReceiver()
        const ltc = LinkTestConcept.create("ltc", receiveDelta)
        TestAnnotation.create("anno", receiveDelta)
        expect(deltas.length).to.equal(0)
        expect(ltc.annotations).to.deep.equal([])
    })

    it("adding an annotation", () => {
        // arrange:
        const [receiveDelta, deltas] = collectingDeltaReceiver()
        const ltc = attachedLinkTestConcept("ltc", receiveDelta)
        const annotation = TestAnnotation.create("anno", receiveDelta)

        // pre-check:
        expect(deltas.length).to.equal(1)

        // action:
        ltc.addAnnotation(annotation)

        // assert:
        expect(ltc.annotations).to.deep.equal([annotation])
        expect(annotation.parent).to.equal(ltc)
        expect(annotation.containment).to.be.null
        expect(deltas.length).to.equal(2)
        expect(deltas[1]).to.deep.equal(new AnnotationAddedDelta(ltc, 0, annotation))
    })

    it("removing an annotation", () => {
        // arrange:
        const [receiveDelta, deltas] = collectingDeltaReceiver()
        const ltc = attachedLinkTestConcept("ltc", receiveDelta)
        const annotation = TestAnnotation.create("annotation", receiveDelta)
        ltc.addAnnotation(annotation)

        // pre-check:
        expect(ltc.annotations).to.deep.equal([annotation])
        expect(deltas.length).to.equal(2)

        // action:
        ltc.removeAnnotation(annotation)

        // assert:
        expect(ltc.annotations.length).to.equal(0)
        expect(annotation.parent).to.be.undefined
        expect(deltas.length).to.equal(3)
        expect(deltas[2]).to.deep.equal(new AnnotationDeletedDelta(ltc, 0, annotation))
    })

    it("deleting an annotation that’s not contained through the value manager does nothing", () => {
        const [receiveDelta, deltas] = collectingDeltaReceiver()
        const partition = TestPartition.create("partition", receiveDelta)
        const annotation = TestAnnotation.create("annotation", receiveDelta)

        // pre-check:
        expect(deltas).to.deep.equal([])

        // action:
        partition.removeAnnotation(annotation)

        // assert:
        expect(deltas).to.deep.equal([])
    })


    it("inserting an annotation at a specific index", () => {
        // arrange:
        const [receiveDelta, deltas] = collectingDeltaReceiver()
        const ltc = attachedLinkTestConcept("ltc", receiveDelta)
        const annotation0 = TestAnnotation.create("annotation0", receiveDelta)
        const annotation1 = TestAnnotation.create("annotation1", receiveDelta)
        ltc.addAnnotation(annotation0)
        ltc.addAnnotation(annotation1)

        // pre-check:
        expect(ltc.annotations).to.deep.equal([annotation0, annotation1])
        expect(deltas.length).to.equal(3)

        // action:
        const annotation2 = TestAnnotation.create("annotation2", receiveDelta)
        ltc.insertAnnotationAtIndex(annotation2, 1)

        // assert:
        expect(ltc.annotations).to.deep.equal([annotation0, annotation2, annotation1])
        expect(annotation2.parent).to.equal(ltc)
        expect(annotation2.containment).to.be.null
        expect(deltas.length).to.equal(4)
        expect(deltas[3]).to.deep.equal(new AnnotationAddedDelta(ltc, 1, annotation2))
    })

    it("inserting an annotation at a wrong index", () => {
        // arrange:
        const [receiveDelta, deltas] = collectingDeltaReceiver()
        const ltc = attachedLinkTestConcept("ltc", receiveDelta)
        const annotation = TestAnnotation.create("annotation", receiveDelta)

        // pre-check:
        expect(ltc.annotations).to.deep.equal([])
        expect(deltas.length).to.equal(1)

        // assert:
        expect(() => {
            // action:
            ltc.insertAnnotationAtIndex(annotation, 1)
        }).to.throw(`the largest valid insert index for an array with 0 elements is 0, but got: 1`)
        expect(() => {
            // action:
            ltc.insertAnnotationAtIndex(annotation, -1)
        }).to.throw(`an array index must be a non-negative integer, but got: -1`)
    })

    it("moving an annotation between parents", () => {
        // arrange:
        const [receiveDelta, deltas] = collectingDeltaReceiver()
        const srcLtc = attachedLinkTestConcept("srcLtc", receiveDelta)
        const annotation = TestAnnotation.create("annotation", receiveDelta)
        srcLtc.addAnnotation(annotation)
        const dstLtc = attachedLinkTestConcept("dstLtc", receiveDelta)

        // pre-check:
        expect(srcLtc.annotations).to.deep.equal([annotation])
        expect(annotation.parent).to.equal(srcLtc)
        expect(annotation.containment).to.be.null
        expect(dstLtc.annotations).to.deep.equal([])
        expect(deltas.length).to.equal(3)

        // action:
        dstLtc.addAnnotation(annotation)

        // assert:
        expect(srcLtc.annotations).to.deep.equal([])
        expect(dstLtc.annotations).to.deep.equal([annotation])
        expect(annotation.parent).to.equal(dstLtc)
        expect(annotation.containment).to.be.null
        expect(deltas.length).to.equal(4)
        expect(deltas[3]).to.deep.equal(new AnnotationMovedFromOtherParentDelta(srcLtc, 0, dstLtc, 0, annotation))
    })

    it("replacing an annotation", () => {
        // arrange:
        const [receiveDelta, deltas] = collectingDeltaReceiver()
        const ltc = attachedLinkTestConcept("ltc", receiveDelta)
        const annotation1 = TestAnnotation.create("annotation1", receiveDelta)
        ltc.addAnnotation(annotation1)
        const annotation2 = TestAnnotation.create("annotation2", receiveDelta)

        // pre-check:
        expect(deltas.length).to.equal(2)

        // action:
        ltc.replaceAnnotationAtIndex(annotation2, 0)

        // assert:
        expect(ltc.annotations).to.deep.equal([annotation2])
        expect(annotation1.parent).to.be.undefined
        expect(annotation1.containment).to.be.undefined
        expect(deltas.length).to.equal(3)
        expect(deltas[2]).to.deep.equal(new AnnotationReplacedDelta(ltc, 0, annotation1, annotation2))
    })

    it("moving an annotation", () => {
        // arrange:
        const [receiveDelta, deltas] = collectingDeltaReceiver()
        const ltc = attachedLinkTestConcept("ltc", receiveDelta)
        const nAnnotations = 7
        const annotations = [...new Array(nAnnotations).keys()].map(n => TestAnnotation.create(`annotation-${n}`, receiveDelta))
        annotations.forEach(annotation => {
            ltc.addAnnotation(annotation)
        })

        // pre-check:
        expect(deltas.length).to.equal(nAnnotations + 1)

        // action:
        ltc.moveAnnotation(3, 2)

        expect(ltc.annotations).to.deep.equal([
            annotations[0],
            annotations[1],
            annotations[2],
            annotations[4],
            annotations[5],
            annotations[3],
            annotations[6]
        ])
        expect(deltas.length).to.equal(nAnnotations + 2)
        expect(deltas[deltas.length - 1]).to.deep.equal(new AnnotationMovedInSameParentDelta(ltc, 3, 2, annotations[3]))
    })

})

