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
    deltaSerializer,
    nodeBaseReader,
    PropertyAddedDelta,
    PropertyAddedSerializedDelta
} from "@lionweb/class-core"
import { propertyValueSerializerWith } from "@lionweb/core"

import { attachedDataTypeTestConcept, TestEnumeration, TestLanguageBase } from "@lionweb/class-core-test-language"
import { expect } from "chai"

const testLanguageBase = TestLanguageBase.INSTANCE


describe("serializing a delta", () => {

    it("works for changing an enumeration-typed property", () => {
        const [receiveDelta, deltas] = collectingDeltaReceiver()
        const dttc = attachedDataTypeTestConcept("dttc", receiveDelta)

        // pre-check:
        expect(dttc.enumValue_0_1).to.equal(undefined)
        expect(deltas.length).to.equal(1)

        const serializeDelta = deltaSerializer(propertyValueSerializerWith({
            enumerationLiteralFrom: nodeBaseReader.enumerationLiteralFrom
        }))

        // action+check:
        dttc.enumValue_0_1 = TestEnumeration.literal1
        expect(deltas.length).to.equal(2)
        expect(deltas[1]).to.deep.equal(new PropertyAddedDelta(dttc, testLanguageBase.DataTypeTestConcept_enumValue_0_1, TestEnumeration.literal1))
        const serializedDelta = serializeDelta(deltas[1])
        expect(serializedDelta).to.deep.equal({
            kind: "PropertyAdded",
            node: "dttc",
            property: { language: testLanguageBase.language.key, version: testLanguageBase.language.version, key: testLanguageBase.DataTypeTestConcept_enumValue_0_1.key },
            value: "TestEnumeration-literal1"
        } as PropertyAddedSerializedDelta)
    })

})

