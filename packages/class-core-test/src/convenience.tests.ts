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

import { deepDuplicatorFor } from "@lionweb/class-core"

import { LinkTestConcept, TestLanguageBase } from "@lionweb/class-core-test-language"
import { expect } from "chai"


describe("deep-duplication", () => {
    it("works", () => {
        const parent = LinkTestConcept.create("parent")
        const child1 = LinkTestConcept.create("child1")
        const child2 = LinkTestConcept.create("child2")
        parent.reference_0_1 = child1
        parent.containment_0_1 = child2

        const parentDuplicate = deepDuplicatorFor([TestLanguageBase.INSTANCE], originalNode => originalNode.id + "-copied")(parent)[0]

        expect(parentDuplicate.id).to.equal("parent-copied")
        expect(parentDuplicate).to.not.equal(parent)
        expect(parentDuplicate instanceof LinkTestConcept).to.be.true
        // deep-duplicated reference to node not contained by the node that’s deep-duplicated, keeps pointing to the original node:
        expect((parentDuplicate as LinkTestConcept).reference_0_1).to.equal(child1)
        // child of deep-duplicated node is deep-duplicated as well:
        expect((parentDuplicate as LinkTestConcept).containment_0_1).to.not.equal(child2)
        expect((parentDuplicate as LinkTestConcept).containment_0_1?.id).to.equal("child2-copied")
    })
})

