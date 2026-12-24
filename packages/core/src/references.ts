import { LionWebId } from "@lionweb/json"
import { stringifyPropertiesOf } from "@lionweb/ts-utils"

import { Node } from "./types.js"
import { INamed } from "./m3/index.js"


/**
 * Representation of a resolveInfo value.
 * `null` means: purposely no resolveInfo given,
 * but in this case a target node – or ultimately: its ID – MUST be known.
 */
export type ResolveInfo = string | null


/**
 * Representation of an unresolved reference.
 * `targetId` can be `undefined` only if `resolveInfo` is not `null`,
 * and vice versa.
 *
 * *Note* that this instance will **not** exhibit object equality,
 * i.e.: the resolved target of an unresolved reference will be a different object!
 */
export class UnresolvedReference {
    constructor(public readonly targetId: LionWebId | undefined, public resolveInfo: ResolveInfo) {
        if (targetId === undefined && resolveInfo === null) {
            throw new Error(`either targetId or resolveInfo have to be given for an unresolved reference`)
        }
    }
    toString = () =>
        `unresolved reference to target: ` + stringifyPropertiesOf(this, "targetId", "resolveInfo")
}

/**
 * A singleton representing an unset reference that’s meant to be set,
 * distinguishing that from a reference that’s intentionally not set.
 * This is particularly useful to satisfy requiredness on the level of the TypeScript type system,
 * e.g. in the definition of the TS types for the LionCore M3.
 */
export const referenceToSet = Symbol("<unset reference>")

/**
 * A type definition for a reference value that can be unresolved.
 * Note: this type is primarily meant to be used to type nodes’ properties,
 * but should be avoided as a return type for “auxiliary” functions.
 */
export type SingleRef<RT extends Node> = RT | UnresolvedReference | typeof referenceToSet

/**
 * @return whether the given {@link UnresolvedReference} corresponds to an (explicitly-)unset (yet-to-set) reference.
 */
export const isReferenceToSet = <RT extends Node>(ref?: SingleRef<RT>): ref is typeof referenceToSet =>
    ref === referenceToSet

/**
 * Type function for the {@link UnresolvedReference} type.
 */
export const isUnresolvedReference = <RT extends Node>(ref?: SingleRef<RT>): ref is UnresolvedReference =>
    ref instanceof UnresolvedReference

/**
 * @return whether a given (at most) single-valued reference actually refers to something.
 */
export const isResolvedReference = <RT extends Node>(ref?: SingleRef<RT>): ref is RT =>
    ref !== undefined && !isReferenceToSet(ref) && !isUnresolvedReference(ref)

/**
 * @return a sensible rendering of the optionally-given {@link SingleRef} as text,
 * or `undefined` if no such text can be derived.
 */
export const tryToRenderAsText = <RT extends Node & INamed>(ref?: SingleRef<RT>): string | undefined => {
    if (ref === undefined || isReferenceToSet(ref)) {
        return undefined
    }
    if (isUnresolvedReference(ref)) {
        return ref.resolveInfo ?? ref.targetId  // prefer resolveInfo (that could be human-readable) of targetID, if it’s not null
    }
    return ref.name
}

/**
 * @return either the referenced node,
 * or throws an appropriate {@link Error} if `ref` is `undefined`, (still) to-be-set, or unresolved.
 * @throws an appropriate {@link Error} if `ref` is `undefined`, (still) to-be-set, or unresolved.
 */
export const resolvedOrThrows = <RT extends Node>(ref?: SingleRef<RT>): RT => {
    if (ref === undefined) {
        throw new Error(`reference is undefined`)
    }
    if (isReferenceToSet(ref)) {
        throw new Error(`reference is to-be-set`)
    }
    if (isUnresolvedReference(ref)) {
        throw new Error(ref.toString())
    }
    return ref
}


/**
 * @return the given `ref` if that’s a real reference (and not `undefined`, (still) to-be-set, or unresolved),
 * or the given `defaultValue` otherwise.
 * (The type of `ref` is a sum type, because `?`-arguments must appear last in the arguments’ list.)
 */
export const resolvedOrDefault = <DVT, RT extends Node>(ref: SingleRef<RT> | undefined, defaultValue: DVT) =>
    isResolvedReference(ref) ? ref : defaultValue

/**
 * @return either the referenced node,
 * or `undefined` if `ref` is `undefined`, (still) to-be-set, or unresolved.
 */
export const resolvedOrUndefined = <RT extends Node>(ref?: SingleRef<RT>): RT | undefined =>
    isResolvedReference(ref) ? ref : undefined

/**
 * @return either the referenced node,
 * or an empty list if `ref` is `undefined`, (still) to-be-set, or unresolved.
 * This is specifically useful for migrating to version 0.10.0 of this package
 * when “an Elvis chain” is continued with functions from {@link Array} such as `filter`, `map`, etc.
 */
export const resolvedOrEmptyList = <RT extends Node>(ref?: SingleRef<RT>): RT | [] =>
    isResolvedReference(ref) ? ref : []


/**
 * A type alias for a multi-valued reference, to make it look consistent with {@link SingleRef}.
 * Note: this type is primarily meant to be used to type nodes’ properties,
 * but should be avoided as a return type for “auxiliary” functions.
 */
export type MultiRef<RT extends Node> = SingleRef<RT>[]

