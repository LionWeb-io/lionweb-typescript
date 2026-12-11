import { isReferenceToSet, isUnresolvedReference, referenceToSet, UnresolvedReference } from "@lionweb/core"

import { expect } from "chai"

describe("reference", () => {

    it("an unset reference is recognized", () => {
        expect(isReferenceToSet(referenceToSet)).to.be.true
        expect(referenceToSet).to.deep.equal(referenceToSet)
    })

    it("an unresolved reference is recognized", () => {
        expect(isUnresolvedReference(new UnresolvedReference("foo", "bar"))).to.be.true
    })

    it("can’t create an unresolved reference without data", () => {
        expect(() => {
                new UnresolvedReference(undefined, undefined)
            }).to.throw(`either targetId or resolveInfo have to be given for an unresolved reference`)
    })

})

