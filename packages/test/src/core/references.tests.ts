import {
    INamed,
    isReferenceToSet,
    isUnresolvedReference,
    Node,
    referenceToSet,
    tryToRenderAsText,
    UnresolvedReference
} from "@lionweb/core"

import { expect } from "chai"


describe("reference", () => {

    it("an unset reference is recognized", () => {
        expect(isReferenceToSet(referenceToSet)).to.be.true
        expect(referenceToSet).to.deep.equal(referenceToSet)
    })

    it("an unresolved reference is recognized", () => {
        expect(isUnresolvedReference(new UnresolvedReference("foo", "bar"))).to.be.true
    })

    it("an unresolved reference with an explicit null resolveInfo is recognized and keeps the null", () => {
        const ref = new UnresolvedReference("foo", null)
        expect(isUnresolvedReference(ref)).to.be.true
        expect(ref.targetId).to.equal("foo")
        expect(ref.resolveInfo).to.be.null
    })

    it("an unresolved reference with only a resolveInfo (no targetId) can be created", () => {
        const ref = new UnresolvedReference(undefined, "bar")
        expect(isUnresolvedReference(ref)).to.be.true
        expect(ref.targetId).to.be.undefined
        expect(ref.resolveInfo).to.equal("bar")
    })

    it("can’t create an unresolved reference without data", () => {
        expect(() => {
                new UnresolvedReference(undefined, undefined)
        }).to.throw(`either targetId or resolveInfo have to be given for an unresolved reference`)

        expect(() => {
            new UnresolvedReference(undefined, null)
        }).to.throw(`either targetId or resolveInfo have to be given for an unresolved reference`)
    })

})


describe("tryToRenderAsText", () => {

    it("returns undefined for an unset reference", () => {
        expect(tryToRenderAsText(undefined)).to.be.undefined
    })

    it("returns undefined for referenceToSet", () => {
        expect(tryToRenderAsText(referenceToSet)).to.be.undefined
    })

    it("returns the resolveInfo of an unresolved reference", () => {
        expect(tryToRenderAsText(new UnresolvedReference("foo", "bar"))).to.equal("bar")
    })

    it("returns the target ID for an unresolved reference with an explicit null resolveInfo", () => {
        expect(tryToRenderAsText(new UnresolvedReference("foo", null))).to.equal("foo")
    })

    it("returns the name of a resolved node", () => {
        const node = { id: "n1", name: "hello" } as unknown as Node & INamed
        expect(tryToRenderAsText(node)).to.equal("hello")
    })

})

