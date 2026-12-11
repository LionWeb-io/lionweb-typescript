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

import { invertedMoveAndReplaceWithOffset, moveAndReplaceWithOffset, moveWithOffset } from "@lionweb/ts-utils"
import { invertedMoveWithOffset } from "@lionweb/ts-utils/dist/move-utils.js"

import { expect } from "chai"


// eslint-disable-next-line @typescript-eslint/no-explicit-any
const runNegativeCheckIndicesUnitTests = (action: (ts: string[], oldIndex: number, indexOffset: number) => any) =>
    it("throws on invalid input", () => {
        expect(() => {
                action([], 1.3, 2.1)
            }).to.throw(/oldIndex is not an integer: \d+\.\d+/)
        expect(() => {
                action([], 3, 2.1)
            }).to.throw(/indexOffset is not an integer: \d+\.\d+/)
        expect(() => {
                action([], 1, 0)
            }).to.throw(/oldIndex is outside of array bounds: 1 > n - 1, with n = 0 = length of array/)
        expect(() => {
                action([], -1, 0)
            }).to.throw(/oldIndex is outside of array bounds: -1 < 0/)
        expect(() => {
                action(["a"], 0, 0)
            }).to.throw(/indexOffset can’t be 0 \(would make the operation idempotent\)/)
        expect(() => {
                action(["a", "b"], 0, 2)
            }).to.throw(/can’t move outside of array bounds: oldIndex \+ indexOffset = 2 > n - 1, with n = 2 = length of array/)
        expect(() => {
                action(["a", "b"], 1, -2)
            }).to.throw(/can’t move outside of array bounds: oldIndex \+ indexOffset = -1 < 0/)
    })
    // Note: the actual “semantical” tests also function as positive tests for checkIndices.


describe("moving an item (without replacing), with offset", () => {

    it("throws on invalid input", () => {
        runNegativeCheckIndicesUnitTests(moveWithOffset)
    })

    it("example 1 in doc: indexOffset > 0", () => {
        const list = ["A", "B", "C", "X", "D", "E", "F", "G"]
        expect(moveWithOffset(list, 3, 2)).to.deep.equal([5, "X"])
        expect(list).to.deep.equal(["A", "B", "C", "D", "E", "X", "F", "G"])
    })

    it("example 2 in doc: indexOffset < 0", () => {
        const list = ["A", "B", "C", "D", "X", "E", "F", "G"]
        expect(moveWithOffset(list, 4, -3)).to.deep.equal([1, "X"])
        expect(list).to.deep.equal(["A", "X", "B", "C", "D", "E", "F", "G"])
    })

    it("swap cases + at outsides of list", () => {
        const list = ["a", "b"]
        expect(moveWithOffset(list, 1, -1)).to.deep.equal([0, "b"])
        expect(list).to.deep.equal(["b", "a"])

        expect(moveWithOffset(list, 0, 1)).to.deep.equal([1, "b"])
        expect(list).to.deep.equal(["a", "b"])
    })

})

describe("inverting a move with offset", () => {

    it("example 1 in doc: indexOffset > 0", () => {
        const originalList = ["A", "B", "C", "X", "D", "E", "F", "G"]
        const list = originalList.slice()
        const oldIndex = 3
        const indexOffset = 2
        const [newIndex, movedItem] = moveWithOffset(list, oldIndex, indexOffset)
        expect(newIndex).to.equal(5)
        expect(movedItem).to.equal("X")
        expect(list[newIndex]).to.equal(movedItem)
        expect(list).to.deep.equal(["A", "B", "C", "D", "E", "X", "F", "G"])
        const [invertedOldIndex, invertedIndexOffset] = invertedMoveWithOffset(oldIndex, indexOffset)
        expect(invertedOldIndex).to.equal(5)
        expect(invertedIndexOffset).to.equal(-2)
        expect(moveWithOffset(list, invertedOldIndex, invertedIndexOffset)).to.deep.equal([3, "X"])
        expect(list).to.deep.equal(originalList)
    })

    it("example 2 in doc: indexOffset > 0", () => {
        const originalList = ["A", "B", "C", "D", "X", "E", "F", "G"]
        const list = originalList.slice()
        const oldIndex = 4
        const indexOffset = -3
        const [newIndex, movedItem] = moveWithOffset(list, oldIndex, indexOffset)
        expect(newIndex).to.equal(1)
        expect(movedItem).to.equal("X")
        expect(list[newIndex]).to.equal(movedItem)
        expect(list).to.deep.equal(["A", "X", "B", "C", "D", "E", "F", "G"])
        const [invertedOldIndex, invertedIndexOffset] = invertedMoveWithOffset(oldIndex, indexOffset)
        expect(invertedOldIndex).to.equal(1)
        expect(invertedIndexOffset).to.equal(3)
        expect(moveWithOffset(list, invertedOldIndex, invertedIndexOffset)).to.deep.equal([4, "X"])
        expect(list).to.deep.equal(originalList)
    })

})


describe("moving an item and replacing another, with offset", () => {

    it("throws on invalid input", () => {
        runNegativeCheckIndicesUnitTests(moveAndReplaceWithOffset)
    })

    it("example 1 in doc: indexOffset > 0", () => {
        const list = ["A", "B", "C", "X", "D", "E", "F", "G"]
        expect(moveAndReplaceWithOffset(list, 3, 3)).to.deep.equal([5, "X", "F"])
        expect(list).to.deep.equal(["A", "B", "C", "D", "E", "X", "G"])
    })

    it("example 2 in doc: indexOffset < 0", () => {
        const list = ["A", "B", "C", "D", "X", "E", "F"]
        expect(moveAndReplaceWithOffset(list, 4, -3)).to.deep.equal([1, "X", "B"])
        expect(list).to.deep.equal(["A", "X", "C", "D", "E", "F"])
    })

    it("replace previous sibling + at outsides of list", () => {
        const list = ["a", "b"]
        expect(moveAndReplaceWithOffset(list, 1, -1)).to.deep.equal([0, "b", "a"])
        expect(list).to.deep.equal(["b"])
    })

    it("replace next sibling + at outsides of list", () => {
        const list = ["a", "b"]
        expect(moveAndReplaceWithOffset(list, 0, 1)).to.deep.equal([0, "a", "b"])
        expect(list).to.deep.equal(["a"])
    })

})

describe("inverting a move+replace with offset", () => {

    it("example 1 in doc: indexOffset > 0", () => {
        const originalList = ["A", "B", "C", "X", "D", "E", "F", "G"]
        const list = originalList.slice()
        const oldIndex = 3
        const indexOffset = 3
        expect(moveAndReplaceWithOffset(list, oldIndex, indexOffset)).to.deep.equal([5, "X", "F"])
        expect(list).to.deep.equal(["A", "B", "C", "D", "E", "X", "G"])
        const [insertionIndex, invertedOldIndex, invertedIndexOffset] = invertedMoveAndReplaceWithOffset(oldIndex, indexOffset)
        expect(insertionIndex).to.equal(6)
        expect(invertedOldIndex).to.equal(5)
        expect(invertedIndexOffset).to.equal(-2)
        list.splice(insertionIndex, 0, "F")
        expect(list).to.deep.equal(["A", "B", "C", "D", "E", "X", "F", "G"])
        expect(moveWithOffset(list, invertedOldIndex, invertedIndexOffset)).to.deep.equal([3, "X"])
        expect(list).to.deep.equal(originalList)
    })

    it("example 2 in doc: indexOffset < 0", () => {
        const originalList = ["A", "B", "C", "D", "X", "E", "F"]
        const list = originalList.slice()
        const oldIndex = 4
        const indexOffset = -3
        expect(moveAndReplaceWithOffset(list, oldIndex, indexOffset)).to.deep.equal([1, "X", "B"])
        expect(list).to.deep.equal(["A", "X", "C", "D", "E", "F"])
        const [insertionIndex, invertedOldIndex, invertedIndexOffset] = invertedMoveAndReplaceWithOffset(oldIndex, indexOffset)
        expect(insertionIndex).to.equal(1)
        expect(invertedOldIndex).to.equal(2)
        expect(invertedIndexOffset).to.equal(2)
        list.splice(insertionIndex, 0, "B")
        expect(list).to.deep.equal(["A", "B", "X", "C", "D", "E", "F"])
        expect(moveWithOffset(list, invertedOldIndex, invertedIndexOffset)).to.deep.equal([4, "X"])
        expect(list).to.deep.equal(originalList)
    })

    it("replace previous sibling + at outsides of list", () => {
        const originalList = ["a", "b"]
        const list = originalList.slice()
        const oldIndex = 1
        const indexOffset = -1
        expect(moveAndReplaceWithOffset(list, oldIndex, indexOffset)).to.deep.equal([0, "b", "a"])
        expect(list).to.deep.equal(["b"])
        const [insertionIndex, invertedOldIndex, invertedIndexOffset] = invertedMoveAndReplaceWithOffset(oldIndex, indexOffset)
        expect(insertionIndex).to.equal(0)
        expect(invertedOldIndex).to.equal(1)
        expect(invertedIndexOffset).to.equal(0)
        list.splice(insertionIndex, 0, "a")
        expect(list).to.deep.equal(["a", "b"])
    })

    it("replace next sibling + at outsides of list", () => {
        const originalList = ["a", "b"]
        const list = originalList.slice()
        const oldIndex = 0
        const indexOffset = 1
        expect(moveAndReplaceWithOffset(list, oldIndex, indexOffset)).to.deep.equal([0, "a", "b"])
        expect(list).to.deep.equal(["a"])
        const [insertionIndex, invertedOldIndex, invertedIndexOffset] = invertedMoveAndReplaceWithOffset(oldIndex, indexOffset)
        expect(insertionIndex).to.equal(1)
        expect(invertedOldIndex).to.equal(0)
        expect(invertedIndexOffset).to.equal(0)
        list.splice(insertionIndex, 0, "b")
        expect(list).to.deep.equal(["a", "b"])
    })

})

