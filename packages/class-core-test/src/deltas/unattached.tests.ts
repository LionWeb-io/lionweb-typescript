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

import { ChildAddedDelta, collectingDeltaReceiver } from "@lionweb/class-core"

import { LinkTestConcept, TestLanguageBase, TestPartition } from "@lionweb/class-core-test-language"
import { expect } from "chai"

const testLanguageBase = TestLanguageBase.INSTANCE


describe(`unattached nodes`, () => {

    it(`only 1 "child added" event should be sent`, () => {
        expect(testLanguageBase.TestPartition.partition).to.be.true
        expect(testLanguageBase.DataTypeTestConcept.partition).to.be.false

        const [receiveDelta, deltas] = collectingDeltaReceiver()
        const parent = TestPartition.create("parent", receiveDelta)
        expect(deltas.length).to.equal(0)
        // Note: no delta sent, because only an explicit client call will generate a PartitionAdded event.

        const child1 = LinkTestConcept.create("child_1", receiveDelta)
        child1.name = "child 1"
        const child2 = LinkTestConcept.create("child_2", receiveDelta)
        child2.name = "child 2"
        child1.containment_0_1 = child2
        expect(deltas.map((delta) => delta.constructor.name)).to.deep.equal([])

        parent.addLinks(child1)
        expect(deltas.length).to.equal(1)
        expect(deltas[0]).to.deep.equal(new ChildAddedDelta(parent, testLanguageBase.TestPartition_links, 0, child1))
    })

})

