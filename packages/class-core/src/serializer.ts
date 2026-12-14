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

import {
    allLionWebVersions,
    allSuperTypesOf,
    Containment,
    Feature,
    LinkSettingCoordinates,
    Node,
    Property,
    Reader,
    Reference,
    ResolveInfoDeducer,
    serializerWith
} from "@lionweb/core"

import {
    INodeBase,
    LionCore_builtinsBase,
    MultiReferenceValueManager,
    NodeBase,
    SingleReferenceValueManager
} from "./index.js"


/**
 * @return the value of the given {@link Feature feature} (2nd argument) on the given node (of type {@link INodeBase}; 1st argument).
 * **Note** that this function is for internal use only!
 */
export const getFeatureValue = (node: INodeBase, feature: Feature) => {
    if (feature instanceof Property) {
        return node.getPropertyValueManager(feature).getDirectly()
    }
    if (feature instanceof Containment) {
        return node.getContainmentValueManager(feature).getDirectly()
    }
    if (feature instanceof Reference) {
        return node.getReferenceValueManager(feature).getDirectly()
    }
    throw new Error(`unhandled Feature sub type ${feature.constructor.name}`)
}

/**
 * @return the `resolveInfo` for the reference with the given {@link LinkSettingCoordinates coordinates},
 * or `undefined` if there’s no `resolveInfo` found at those coordinates.
 */
export const resolveInfoFrom = ({ container, link, index }: LinkSettingCoordinates<Reference, INodeBase>) => {
    const valueManager = container.getReferenceValueManager(link)
    if (valueManager instanceof SingleReferenceValueManager) {
        const resolveInfo = valueManager.getResolveInfo()
        if (resolveInfo !== undefined) {
            return resolveInfo
        }
    } else if (valueManager instanceof MultiReferenceValueManager) {
        const retrievedResolveInfo = valueManager.getResolveInfos()[index]
        if (retrievedResolveInfo !== undefined) {
            return retrievedResolveInfo
        }
    }
    return undefined
}

/**
 * A {@link ResolveInfoDeducer} that works on {@link INodeBase}s.
 * *Note*: the {@link Reference} passed is not taken into account (yet).
 * This function is **export**ed for testing purposes *only*,
 * so don’t export from `index.ts`.
 */
export const nodeBaseResolveInfoDeducer: ResolveInfoDeducer<INodeBase, Node> = (target, coordinates) => {
    const maybeResolvedInfo = resolveInfoFrom(coordinates)
    if (maybeResolvedInfo !== undefined && maybeResolvedInfo !== null) {
        return maybeResolvedInfo
    }
    if ("name" in target) {
        // evaluating `target.name` might cause an error through FeatureValueManager.throwOnReadOfUnset:
        try {
            const name = target.name
            if (typeof name === "string") {
                return name
            }
            // (fall through to next if-statement)
        } catch (_) {
            // (fall through to next if-statement)
        }
    }
    if (target instanceof NodeBase) {
        const propertyValueAsStringOrNull = (property: Property): (string | null) =>
            (target.getPropertyValueManager(property).getDirectly() as (string | undefined)) ?? null
        const allSupertypes = allSuperTypesOf(target.classifier)
        if (allSupertypes.indexOf(LionCore_builtinsBase.INSTANCE.INamed) > -1) {
            return propertyValueAsStringOrNull(LionCore_builtinsBase.INSTANCE.INamed_name)
        }
        for (const lionWebVersion of allLionWebVersions) {
            if (allSupertypes.indexOf(lionWebVersion.builtinsFacade.classifiers.inamed) > -1) {
                const name = propertyValueAsStringOrNull(lionWebVersion.builtinsFacade.features.inamed_name)
                if (name !== undefined) {
                    return name
                }
            }
        }
    }
    return null
}

/**
 * A {@link Reader} that works on/for {@link INodeBase}s specifically.
 * **Note** that this function is for internal use only!
 */
export const nodeBaseReader: Reader<INodeBase, Node> = {
    classifierOf: (node) => node.classifier,
    getFeatureValue,
    enumerationLiteralFrom: (encoding, enumeration) => {
        return enumeration.literals.find((literal) => literal.key === encoding)!
    },
    resolveInfoFor: nodeBaseResolveInfoDeducer
}

/**
 * @return a serialization of the given nodes (of type {@link INodeBase}) as a {@link LionWebJsonChunk},
 * with empty features serialized (emptily).
 */
export const serializeNodeBases = serializerWith({ reader: nodeBaseReader, serializeEmptyFeatures: false })

