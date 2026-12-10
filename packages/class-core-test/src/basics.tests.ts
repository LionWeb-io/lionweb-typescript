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
    collectingDeltaReceiver,
    INodeBase,
    nodeBaseDeserializerWith,
    PropertyAddedDelta,
    PropertyChangedDelta,
    serializeNodeBases
} from "@lionweb/class-core"
import { LionWebJsonChunk } from "@lionweb/json"
import { readFileAsJsonSync, writeJsonAsFileSync } from "@lionweb/node-utils"
import { join } from "path"

import {
    attachedDataTypeTestConcept,
    DataTypeTestConcept,
    TestEnumeration,
    TestLanguageBase,
    TestPartition
} from "@lionweb/class-core-test-language"
import { expect } from "chai"


const testLanguageBase = TestLanguageBase.INSTANCE


describe("instantiation", () => {

    it("direct instantiation", () => {
        const instance = DataTypeTestConcept.create("foo")
        expect(instance.id).to.equal("foo")
        expect(instance.classifier).to.equal(testLanguageBase.DataTypeTestConcept)
        expect(instance.parent).to.equal(undefined)
        expect(instance.containment).to.equal(undefined)
    })

    it("instantiation via factory", () => {
        const instance = testLanguageBase.factory()(testLanguageBase.DataTypeTestConcept, "foo")
        expect(instance.id).to.equal("foo")
        expect(instance.classifier).to.equal(testLanguageBase.DataTypeTestConcept)
        expect(instance.parent).to.equal(undefined)
        expect(instance.containment).to.equal(undefined)
    })

})


describe("getting and setting", () => {

    it("getting and setting .stringValue_1", () => {
        const instance = DataTypeTestConcept.create("foo")
        expect(() => instance.stringValue_1).to.throw(`can't read required property "stringValue_1" that's unset on instance of TestLanguage.DataTypeTestConcept with id=foo`)
        instance.stringValue_1 = "bar"
        expect(instance.stringValue_1).to.equal("bar")
        instance.stringValue_1 = "fiddlesticks"
        expect(instance.stringValue_1).to.equal("fiddlesticks")
    })

    it("getting and setting .stringValue_1 via a value manager", () => {
        const instance = DataTypeTestConcept.create("foo")
        expect(instance.getPropertyValueManager(testLanguageBase.DataTypeTestConcept_stringValue_1).getDirectly()).to.equal(undefined)
        instance.stringValue_1 = "bar"
        expect(instance.getPropertyValueManager(testLanguageBase.DataTypeTestConcept_stringValue_1).getDirectly()).to.equal("bar")
    })

    it("getting and setting .enumValue_1", () => {
        const instance = DataTypeTestConcept.create("foo")
        expect(() => instance.enumValue_1).to.throw(`can't read required property "enumValue_1" that's unset on instance of TestLanguage.DataTypeTestConcept with id=foo`)
        instance.enumValue_1 = TestEnumeration.literal1
        expect(instance.enumValue_1).to.equal(TestEnumeration.literal1)
        instance.enumValue_1 = TestEnumeration.literal2
        expect(instance.enumValue_1).to.equal(TestEnumeration.literal2)
    })

    it("getting and setting .newValue via a value manager", () => {
        const instance = DataTypeTestConcept.create("foo")
        expect(instance.getPropertyValueManager(testLanguageBase.DataTypeTestConcept_enumValue_1).getDirectly()).to.equal(undefined)
        instance.enumValue_1 = TestEnumeration.literal3
        expect(instance.getPropertyValueManager(testLanguageBase.DataTypeTestConcept_enumValue_1).getDirectly()).to.equal(TestEnumeration.literal3)
    })

    it("receiving ∂s when changing .stringValue_1", done => {
        const [deltaReceiver, deltas] = collectingDeltaReceiver()
        const instance = attachedDataTypeTestConcept("foo", deltaReceiver)

        // pre-check:
        expect(deltas.length).to.equal(1)

        // action+check:
        instance.stringValue_1 = "bar"
        expect(deltas.length).to.equal(2)
        expect(deltas[1]).to.deep.equal(new PropertyAddedDelta(instance, testLanguageBase.DataTypeTestConcept_stringValue_1, "bar"))

        instance.stringValue_1 = "fiddlesticks"
        expect(deltas.length).to.equal(3)
        expect(deltas[2]).to.deep.equal(new PropertyChangedDelta(instance, testLanguageBase.DataTypeTestConcept_stringValue_1, "bar", "fiddlesticks"))

        instance.stringValue_1 = "fiddlesticks" // change to the same value
        expect(deltas.length).to.equal(3)

        done()
    })

})


describe(`(de-)serialization (also "vs." ∂s)`, () => {

    const artifactsPath = "artifacts"

    const persistSerialization = (nodes: INodeBase[], name: string) => {
        const actual = serializeNodeBases(nodes)
        writeJsonAsFileSync(join(artifactsPath, `${name}.actual.json`), actual)
        const expected = readFileAsJsonSync(join(artifactsPath, `${name}.expected.json`))
        expect(actual).to.deep.equal(expected)
    }

    it("can be serialized", () => {
        const instance = DataTypeTestConcept.create("foo")
        persistSerialization([instance], "DataTypeTestConcept-values=undefined")
        instance.stringValue_1 = "bar"
        instance.enumValue_1 = TestEnumeration.literal3
        persistSerialization([instance], "DataTypeTestConcept-value=bar-enumValue_1=literal3")
    })

    it("can be deserialized without sending deltas, but then changes do send deltas", done => {
        const serializationChunk = readFileAsJsonSync(
            join(artifactsPath, "DataTypeTestConcept-value=bar-enumValue_1=literal3.expected.json")
        ) as LionWebJsonChunk
        const [receiveDelta, deltas] = collectingDeltaReceiver()
        const deserialize = nodeBaseDeserializerWith({ languageBases: [testLanguageBase], receiveDelta })
        const nodes = deserialize(serializationChunk)
        expect(deltas.length).to.equal(0)
        expect(nodes.length).to.equal(1)
        const node1 = nodes[0]
        expect(node1.id).to.equal("foo")
        expect(node1.classifier).to.equal(testLanguageBase.DataTypeTestConcept)
        expect(node1.parent).to.equal(undefined)
        expect(node1.containment).to.equal(undefined)
        expect(node1 instanceof DataTypeTestConcept).to.be.true
        const instance = node1 as DataTypeTestConcept
        const partition = TestPartition.create("partition", receiveDelta)
        partition.data = instance
        expect(instance.stringValue_1).to.equal("bar")
        expect(instance.enumValue_1).to.equal(TestEnumeration.literal3)
        expect(deltas.length).to.equal(1)
        expect(deltas[0]).to.deep.equal(new ChildAddedDelta(partition, testLanguageBase.TestPartition_data, 0, instance))
        instance.stringValue_1 = "fiddlesticks"
        expect(deltas.length).to.equal(2)
        expect(deltas[1]).to.deep.equal(new PropertyChangedDelta(instance, testLanguageBase.DataTypeTestConcept_stringValue_1, "bar", "fiddlesticks"))
        instance.enumValue_1 = TestEnumeration.literal2
        expect(deltas.length).to.equal(3)
        expect(deltas[2]).to.deep.equal(new PropertyChangedDelta(instance, testLanguageBase.DataTypeTestConcept_enumValue_1, TestEnumeration.literal3, TestEnumeration.literal2))
        done()
    })

})

