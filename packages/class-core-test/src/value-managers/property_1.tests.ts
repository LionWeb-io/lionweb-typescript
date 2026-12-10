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
    PropertyAddedDelta,
    PropertyChangedDelta,
    serializeNodeBases
} from "@lionweb/class-core"
import { LionWebJsonMetaPointer } from "@lionweb/json"

import { attachedDataTypeTestConcept, DataTypeTestConcept, TestLanguageBase } from "@lionweb/class-core-test-language"
import { expect } from "chai"
import { deserializeNodesAssertingNoProblems } from "./tests-helpers.js"

const testLanguageBase = TestLanguageBase.INSTANCE


describe("[1] string property", () => {

    it("getting an unset [1] string property", () => {
        const [receiveDelta, deltas] = collectingDeltaReceiver()
        const node = DataTypeTestConcept.create("node", receiveDelta)

        // pre-check:
        expect(deltas.length).to.equal(0)

        // action+check:
        expect(() => {
                expect(node.stringValue_1).to.equal(undefined)
            }).to.throw(`can't read required property "stringValue_1" that's unset on instance of TestLanguage.DataTypeTestConcept with id=node`)
        expect(deltas.length).to.equal(0)
    })

    const metaPointer: LionWebJsonMetaPointer = {
        language: "TestLanguage",
        version: "0",
        key: "DataTypeTestConcept-stringValue_1"
    }

    it("serializing and deserializing an unset [1] string property", () => {
        const node = DataTypeTestConcept.create("node")
        const serializationChunk = serializeNodeBases([node])
        const {nodes} = serializationChunk
        expect(nodes.length).to.equal(1)
        expect(nodes[0].properties.length).to.equal(0)

        const [receiveDelta, deltas] = collectingDeltaReceiver()
        const deserializedNodes = deserializeNodesAssertingNoProblems(serializationChunk, receiveDelta)
        expect(deserializedNodes.length).to.equal(1)
        const root = deserializedNodes[0]
        expect(root instanceof DataTypeTestConcept).to.be.true
        const deserializedNode = root as DataTypeTestConcept
        expect(deserializedNode.id).to.equal("node")
        expect(deserializedNode.classifier).to.equal(testLanguageBase.DataTypeTestConcept)
        expect(deserializedNode.parent).to.equal(undefined)
        expect(() => {
                expect(node.stringValue_1).to.equal(undefined)
            }).to.throw(`can't read required property "stringValue_1" that's unset on instance of TestLanguage.DataTypeTestConcept with id=node`)
        expect(deltas.length).to.equal(0)
    })

    it("setting a [1] string property", () => {
        const [receiveDelta, deltas] = collectingDeltaReceiver()
        const node = attachedDataTypeTestConcept("node", receiveDelta)

        // pre-check:
        expect(deltas.length).to.equal(1)

        // action+check:
        node.stringValue_1 = "foo"
        expect(node.stringValue_1).to.equal("foo")
        expect(deltas.length).to.equal(2)
        expect(deltas[1]).to.deep.equal(new PropertyAddedDelta(node, testLanguageBase.DataTypeTestConcept_stringValue_1, "foo"))
    })

    it("serializing and deserializing a set [1] string property", () => {
        const node = DataTypeTestConcept.create("node")
        node.stringValue_1 = "foo"
        const serializationChunk = serializeNodeBases([node])
        const {nodes} = serializationChunk
        expect(nodes.length).to.equal(1)
        expect(nodes[0].properties.length).to.equal(1)
        expect(nodes[0].properties[0]).to.deep.equal({
                property: metaPointer,
                value: "foo"
            })

        const [receiveDelta, deltas] = collectingDeltaReceiver()
        const deserializedNodes = deserializeNodesAssertingNoProblems(serializationChunk, receiveDelta)
        expect(deserializedNodes.length).to.equal(1)
        const root = deserializedNodes[0]
        expect(root instanceof DataTypeTestConcept).to.be.true
        const deserializedNode = root as DataTypeTestConcept
        expect(deserializedNode.id).to.equal("node")
        expect(deserializedNode.classifier).to.equal(testLanguageBase.DataTypeTestConcept)
        expect(deserializedNode.parent).to.equal(undefined)
        expect(deserializedNode.stringValue_1).to.equal("foo")
        expect(deltas.length).to.equal(0)
    })

    it("unsetting a [1] string property", () => {
        const [receiveDelta, deltas] = collectingDeltaReceiver()
        const node = attachedDataTypeTestConcept("node", receiveDelta)

        // pre-check:
        node.stringValue_1 = "foo"
        expect(deltas.length).to.equal(2)

        // action+check:
        expect(() => {
                // @ts-expect-error Doesn't compile, but we want to test the behavior anyway.
                node.stringValue_1 = undefined
            }).to.throw(`can't unset required property "stringValue_1" on instance of TestLanguage.DataTypeTestConcept with id=node`)
        expect(deltas.length).to.equal(2)
    })

    it("changing a [1] string property", () => {
        const [receiveDelta, deltas] = collectingDeltaReceiver()
        const node = attachedDataTypeTestConcept("node", receiveDelta)

        // pre-check:
        node.stringValue_1 = "foo"
        expect(deltas.length).to.equal(2)

        // action+check:
        node.stringValue_1 = "bar"
        expect(node.stringValue_1).to.equal("bar")
        expect(deltas.length).to.equal(3)
        expect(deltas[2]).to.deep.equal(new PropertyChangedDelta(node, testLanguageBase.DataTypeTestConcept_stringValue_1, "foo", "bar"))
    })

})

