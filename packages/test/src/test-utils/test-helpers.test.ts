import { expect } from "chai"

describe("test helpers", () => {
    it("undefined values thwart deepEqual", () => {
        expect(() => {
            expect({ foo: undefined }).to.deep.equal({})
        }).to.throw(`expected { foo: undefined } to deeply equal {}`)
    })
})
