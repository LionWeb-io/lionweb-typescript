import {
    flatMapValues,
    grouper,
    mapValuesMapper,
    nested2Grouper,
    nested2Mapper,
    nested3Grouper,
    nested3Mapper,
    nestedFlatMap2,
    nestedFlatMap3,
    sumOfNumbers
} from "@lionweb/ts-utils"

import { expect } from "chai"

describe("nested map utils work", () => {
    it("mapValuesMapper", () => {
        expect(mapValuesMapper((num: number) => num + 1)({ x: 0, y: 1 })).to.deep.equal({
            x: 1,
            y: 2
        })
    })

    it("2-nested mapper", () => {
        expect(nested2Mapper((num: number) => num + 1)({ x: { a: 0, b: 1 }, y: { c: 2 } })).to.deep.equal({
            x: { a: 1, b: 2 },
            y: { c: 3 }
        })
    })

    it("3-nested mapper", () => {
        expect(nested3Mapper((num: number) => num + 1)({
                x: {
                    a: { i: 0 },
                    b: { j: 1 }
                },
                y: {
                    c: { k: 2 }
                }
            })).to.deep.equal({
                x: {
                    a: { i: 1 },
                    b: { j: 2 }
                },
                y: {
                    c: { k: 3 }
                }
            })
    })

    const fragmentAt = (index: number) => (str: string) => str.split(":")[index]

    it("grouping mapper", () => {
        const g = grouper((str: string) => str)
        expect(g([])).to.deep.equal({})
        expect(g(["x", "y", "x"])).to.deep.equal({ x: ["x", "x"], y: ["y"] })
    })

    it("2-nested grouper", () => {
        const n2g = nested2Grouper(fragmentAt(0), fragmentAt(1))
        expect(n2g([])).to.deep.equal({})
        expect(n2g(["x:x", "y:x", "x:x", "x:y"])).to.deep.equal({ x: { x: ["x:x", "x:x"], y: ["x:y"] }, y: { x: ["y:x"] } })
    })

    it("3-nested grouper", () => {
        const n3g = nested3Grouper(fragmentAt(0), fragmentAt(1), fragmentAt(2))
        expect(n3g([])).to.deep.equal({})
        expect(n3g(["x:x:x", "y:x:x", "x:x:x", "x:y:x", "y:x:y", "x:x:y"])).to.deep.equal({
            x: {
                x: { x: ["x:x:x", "x:x:x"], y: ["x:x:y"] },
                y: { x: ["x:y:x"] }
            },
            y: {
                x: { x: ["y:x:x"], y: ["y:x:y"] }
            }
        })
    })

    it("flatMapValues", () => {
        expect(flatMapValues({ x: [0, 1], y: [2, 3] }, (nums, key1) => `${key1}:${sumOfNumbers(nums)}`)).to.deep.equal(["x:1", "y:5"])
    })

    it("nestedFlatMap2", () => {
        expect(nestedFlatMap2({ x: { y: [0, 1], z: [2] }, a: { b: [3, 4] } }, (nums, key1, key2) => `${key1}:${key2}:${sumOfNumbers(nums)}`)).to.deep.equal(["x:y:1", "x:z:2", "a:b:7"])
    })

    it("nestedFlatMap3", () => {
        expect(nestedFlatMap3({ x: { y: { z: [1] } } }, (nums, key1, key2, key3) => `${key1}:${key2}:${key3}:${sumOfNumbers(nums)}`)).to.deep.equal(["x:y:z:1"])
    })
})
