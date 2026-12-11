import { cycleWith } from "@lionweb/ts-utils"
import { expect } from "chai"


describe("cycleWith", () => {
    type Obj = {
        id: number
        ref: Obj | null
    }
    const refsIn = ({ ref }: Obj): Obj[] => (ref === null ? [] : [ref])

    const objects: Obj[] = [1, 2, 3, 4].map(n => ({ id: n, ref: null }))
    objects[4 - 1].ref = objects[3 - 1]
    objects[3 - 1].ref = objects[2 - 1]
    objects[2 - 1].ref = objects[1 - 1]
    objects[1 - 1].ref = objects[3 - 1]

    const cycleWithObject = (obj: Obj) => cycleWith(obj, refsIn)

    it("should (only) detect attributes in cycles", () => {
        [1, 2, 3].forEach(n => expect(cycleWithObject(objects[n - 1]).length > 0, "in cycle").to.deep.equal(true))
        expect(cycleWithObject(objects[4 - 1]).length, "not in cycle").to.deep.equal(0)
    })

    it("should not detect no-cycles", () => {
        expect(cycleWith(0, x => (x < 4 ? [x + 1] : []))).to.deep.equal([])
    })

    it("should detect a trivial cycle", () => {
        expect(cycleWith(0, _ => [0])).to.deep.equal([0, 0])
    })

    it("should detect a simple cycle", () => {
        expect(cycleWith(0, x => [(x + 1) % 4])).to.deep.equal([0, 1, 2, 3, 0])
    })

    it("should detect a more complex cycle", () => {
        //          0      1         2      3      4      5
        const t = [[1], [2, 3], [4], [5], [0], []]
        expect(cycleWith(0, x => t[x])).to.deep.equal([0, 1, 2, 4, 0])
    })

    /*
     * The following functions and unit test exist purely to support the unit test after them.
     */

    const collatz = (n: number) => (n % 2 === 0 ? n / 2 : (3 * n + 1) / 2)
    const inverseCollatz = (m: number) => (m % 3 === 2 ? [2 * m, (2 * m - 1) / 3] : [2 * m])

    it("inverse Collatz function works", () => {
        for (let n = 1; n < 1000; n++) {
            const inv = inverseCollatz(n)
            expect(inv.length > 0).to.be.true
            inv.forEach(m => expect(n).to.deep.equal(collatz(m)))
        }
    })

    it("should detect a cycle in the Collatz graph", () => {
        const collatzAncestors = (n: number) => (n < 100 ? inverseCollatz(n) : [])
        expect(cycleWith(1, collatzAncestors)).to.deep.equal([1, 2, 1])
    })
})
