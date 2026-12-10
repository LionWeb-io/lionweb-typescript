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
    PropertyDeletedDelta,
    serializeNodeBases
} from "@lionweb/class-core"
import { LionWebJsonMetaPointer } from "@lionweb/json"

import { attachedDataTypeTestConcept, DataTypeTestConcept, TestLanguageBase } from "@lionweb/class-core-test-language"
import { expect } from "chai"
import { deserializeNodesAssertingNoProblems } from "./tests-helpers.js"

const testLanguageBase = TestLanguageBase.INSTANCE


describe("[0..1] string property", () => {

    it("getting an unset [0..1] string property", () => {
        const [receiveDelta, deltas] = collectingDeltaReceiver()
        const node = attachedDataTypeTestConcept("node", receiveDelta)

        // pre-check:
        expect(deltas.length).to.equal(1)

        // action+check:
        expect(node.stringValue_0_1).to.equal(undefined)
        expect(deltas.length).to.equal(1)
    })

    const metaPointer: LionWebJsonMetaPointer = {
        language: "TestLanguage",
        version: "0",
        key: "DataTypeTestConcept-stringValue_0_1"
    }

    it("serializing and deserializing an unset [0..1] string property", () => {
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
        expect(deserializedNode.stringValue_0_1).to.equal(undefined)
        expect(deltas.length).to.equal(0)
    })

    it("setting a [0..1] string property", () => {
        const [receiveDelta, deltas] = collectingDeltaReceiver()
        const node = attachedDataTypeTestConcept("node", receiveDelta)

        // pre-check:
        expect(deltas.length).to.equal(1)

        // action+check:
        node.stringValue_0_1 = "foo"
        expect(node.stringValue_0_1).to.equal("foo")
        expect(deltas.length).to.equal(2)
        expect(deltas[1]).to.deep.equal(new PropertyAddedDelta(node, testLanguageBase.DataTypeTestConcept_stringValue_0_1, "foo"))
    })

    it("serializing and deserializing a set [0..1] string property", () => {
        const node = DataTypeTestConcept.create("node")
        node.stringValue_0_1 = "foo"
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
        expect(deserializedNode.stringValue_0_1).to.equal("foo")
        expect(deltas.length).to.equal(0)
    })

    it("unsetting a [0..1] string property", () => {
        const [receiveDelta, deltas] = collectingDeltaReceiver()
        const node = attachedDataTypeTestConcept("node", receiveDelta)

        // pre-check:
        node.stringValue_0_1 = "foo"
        expect(deltas.length).to.equal(2)

        // action+check:
        node.stringValue_0_1 = undefined
        expect(node.stringValue_0_1).to.equal(undefined)
        expect(deltas.length).to.equal(3)
        expect(deltas[2]).to.deep.equal(new PropertyDeletedDelta(node, testLanguageBase.DataTypeTestConcept_stringValue_0_1, "foo"))
    })

    it("changing a [0..1] string property", () => {
        const [receiveDelta, deltas] = collectingDeltaReceiver()
        const node = attachedDataTypeTestConcept("node", receiveDelta)

        // pre-check:
        node.stringValue_0_1 = "foo"
        expect(deltas.length).to.equal(2)

        // action+check:
        node.stringValue_0_1 = "bar"
        expect(node.stringValue_0_1).to.equal("bar")
        expect(deltas.length).to.equal(3)
        expect(deltas[2]).to.deep.equal(new PropertyChangedDelta(node, testLanguageBase.DataTypeTestConcept_stringValue_0_1, "foo", "bar"))
    })

})

