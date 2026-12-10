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

import { IdMapping } from "@lionweb/class-core"
import { isReferenceToSet, isUnresolvedReference } from "@lionweb/core"

import { DataTypeTestConcept, LinkTestConcept } from "@lionweb/class-core-test-language"

import { expect } from "chai"


describe("ID mapping", () => {

    it("fromRefId", () => {
        const idMapping = new IdMapping({})
        expect(isReferenceToSet(idMapping.fromRefId(null))).to.be.true

        const node = LinkTestConcept.create("node")
        idMapping.updateWith(node)
        expect(idMapping.fromRefId("node")).to.equal(node)
        expect(isUnresolvedReference(idMapping.fromRefId("foo"))).to.be.true
        expect(isReferenceToSet(idMapping.fromRefId(null))).to.be.true
    })

    it("fromId", () => {
        const idMapping = new IdMapping({})
        const node = LinkTestConcept.create("node")
        idMapping.updateWith(node)

        expect(idMapping.fromId("node")).to.equal(node)
        expect(() => {
                idMapping.fromId("bar")
            }).to.throw(`node with id=bar not in ID mapping`)
    })

    it("tryFromId", () => {
        const idMapping = new IdMapping({})
        const node = LinkTestConcept.create("node")
        idMapping.updateWith(node)

        expect(idMapping.tryFromId("node")).to.equal(node)
        expect(idMapping.tryFromId("foo")).to.equal(undefined)
    })

    it("updating ID mapping registers children as well", () => {
        const idMapping = new IdMapping({})
        const child = LinkTestConcept.create("child")
        const parent = LinkTestConcept.create("parent")
        parent.containment_1 = child
        idMapping.updateWith(parent)
        expect(idMapping.fromId("child")).to.equal(child)
        expect(idMapping.fromId("parent")).to.equal(parent)
    })

    it("updating ID mapping with duplicate ID throws", () => {
        const idMapping = new IdMapping({})
        const node1 = LinkTestConcept.create("aNode")
        idMapping.updateWith(node1)
        const node2 = DataTypeTestConcept.create("aNode")
        expect(() => {
                idMapping.updateWith(node2)
            }).to.throw(`trying to register a node with the same ID="aNode" as an already-registered, different node`)
    })

})

