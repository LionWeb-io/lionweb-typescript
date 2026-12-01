import { isReferenceToSet, isUnresolvedReference, referenceToSet, UnresolvedReference } from "@lionweb/core"
import { deepEqual, isTrue, throws } from "../test-utils/assertions.js"

describe("reference", () => {

    it("an unset reference is recognized", () => {
        isTrue(isReferenceToSet(referenceToSet))
        deepEqual(referenceToSet, referenceToSet)
    })

    it("an unresolved reference is recognized", () => {
        isTrue(isUnresolvedReference(new UnresolvedReference("foo", "bar")))
    })

    it("can’t create an unresolved reference without data", () => {
        throws(
            () => {
                new UnresolvedReference(undefined, undefined)
            },
            `either targetId or resolveInfo have to be given for an unresolved reference`
        )
    })

})

