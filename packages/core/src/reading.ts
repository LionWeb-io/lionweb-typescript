import {
    Classifier,
    Enumeration,
    EnumerationLiteral,
    Feature,
    Link,
// eslint-disable-next-line @typescript-eslint/no-unused-vars
    Reference
} from "./m3/index.js"
import { Node } from "./types.js"


/**
 * Type def. for functions that deduce the {@link Classifier classifier} of a given {@link Node node}.
 */
export type ClassifierDeducer<NT extends Node> = (node: NT) => Classifier

/**
 * Type def. for objects that serve as “coordinates” for setting a link on a node, at a given index.
 */
export type LinkSettingCoordinates<NT extends Node> = {
    container: NT
    link: Link
    index: number
}

/**
 * Type def. for functions that deduce the string value of the `resolveInfo` field of a
 * {@link LionWebJsonReferenceTarget serialized reference target},
 * or `undefined` to indicate that no `resolveInfo` could be derived.
 * The function’s arguments are the target {@link Node} and its containing {@link Reference}.
 */
export type ResolveInfoDeducer<NT extends Node, RT extends Node = NT> = (target: RT, coordinates: LinkSettingCoordinates<NT>) => string | undefined

/**
 * Type def. for functions that, given a runtime encoding of a {@link EnumerationLiteral} of the given {@link Enumeration},
 * return that {@link EnumerationLiteral literal}, or `null` if no correspondence could be found.
 */
export type EnumerationLiteralDecoder = (encoding: unknown, enumeration: Enumeration) => EnumerationLiteral | undefined

/**
 * An interface that's used to parametrize generic serialization of
 * (in-memory) nodes of the given type (parameter) `NT`.
 * Implementations of these interfaces {w|c}ould be:
 *  - specific to LionCore (so to match m3/types.ts)
 *  - generic to serialize {@link DynamicNode dynamic nodes}
 * The `RT` type (parameter) is the type of any *referenced* node,
 * which could e.g. be wider – most likely – or narrower than `NT`.
 */
export interface Reader<NT extends Node, RT extends Node = NT> {

    /**
     * @return The {@link Concept concept} of the given node
     */
    classifierOf: ClassifierDeducer<NT>

    /**
     * @return The value of the given {@link Feature feature} on the given node.
     */
    getFeatureValue: (node: NT, feature: Feature) => unknown
// TODO  split to getPropertyValue, &c.?

    /**
     * @return The {@link EnumerationLiteral} corresponding to
     * the given {@link Enumeration} and the runtime encoding of a literal of it,
     * or `null` if no correspondence could be found.
     */
    enumerationLiteralFrom: EnumerationLiteralDecoder

    /**
     * @return The string value of the `resolveInfo` field of a {@link LionWebJsonReferenceTarget serialized reference target},
     * or `undefined` to indicate that no `resolveInfo` could be derived.
     * Default: return the value of a string-typed `name` property of the target node.
     */
    resolveInfoFor?: ResolveInfoDeducer<NT, RT>

}

