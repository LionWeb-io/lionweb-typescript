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
    Containment,
    Feature,
    idOf,
    isReferenceToSet,
    isUnresolvedReference,
    Link,
    MultiRef,
    Node,
    Property,
    Reference,
    referenceToSet,
    SingleRef,
    UnresolvedReference
} from "@lionweb/core"
import { LionWebId } from "@lionweb/json"
import { asArray } from "@lionweb/ts-utils"

import { allNodesFrom, INodeBase } from "./index.js"
import { getFeatureValue, nodeBaseResolveInfoDeducer, resolveInfoFrom } from "./serializer.js"


/**
 * Type definition for functions that duplicate a node.
 */
export type NodeDuplicator = (originalNode: INodeBase) => [duplicatedNode: INodeBase, featuresToDuplicate: Feature[]]

/**
 * Type definition for functions that duplicate the (variadically) given nodes.
 */
export type Duplicator = (...nodes: INodeBase[]) => INodeBase[]


// convenience types:

type ContainmentsToDuplicate = [ duplicatedNode: INodeBase, containment: Containment, nodesIds: LionWebId[] ]

type ReferencesToDuplicate = [ duplicatedNode: INodeBase, reference: Reference, originalNode: INodeBase, originalReferenceTargets: MultiRef<Node> ]

type AnnotationsToDuplicate = [ duplicatedNode: INodeBase, nodesIds: LionWebId[] ]


/**
 * @return a function that deep-duplicates a given forest of {@link INodeBase nodes}.
 * The result is an array of the deep-duplicated versions of the given nodes *in the same order*.
 *
 *  @param duplicateNode a function that returns a – possibly transformed – duplicate of the passed `originalNode`.
 * ***Note***: it's assumed that the classifiers of the original and duplicated nodes coincide exactly!
 */
export const deepDuplicateWith = (duplicateNode: NodeDuplicator): Duplicator =>
    (...nodes) => {

        const containmentsToDuplicate: ContainmentsToDuplicate[] = []
        const referencesToDuplicate: ReferencesToDuplicate[] = []
        const annotationsToDuplicate: AnnotationsToDuplicate[] = []

        const visit = (node: INodeBase): [id: LionWebId, duplicatedNode: INodeBase] => {
            const [duplicatedNode, featuresToDuplicate] = duplicateNode(node)
            const duplicateFeatureValue = (feature: Feature) => {
                const value = getFeatureValue(node, feature)
                if (feature instanceof Property) {
                    duplicatedNode.getPropertyValueManager(feature).setDirectly(value)
                } else if (feature instanceof Link) {
                    if (feature instanceof Containment) {
                        containmentsToDuplicate.push([
                            duplicatedNode,
                            feature,
                            (asArray(value) as INodeBase[]).map(idOf)
                        ])
                    } else if (feature instanceof Reference) {
                        const values = asArray(value as (MultiRef<Node> | SingleRef<Node>))
                        if (values.length > 0) {
                            referencesToDuplicate.push([
                                duplicatedNode,
                                feature,
                                node,
                                values
                            ])
                        }
                    }
                }
            }
            featuresToDuplicate.forEach(duplicateFeatureValue)
            if (node.annotations.length > 0) {
                annotationsToDuplicate.push([duplicatedNode, node.annotations.map(idOf)])
            }
            return [node.id, duplicatedNode]
        }

        const duplicatedNodesByOriginalId = Object.fromEntries(
            nodes.flatMap(allNodesFrom).map(visit)
        )

        for (const [duplicatedNode, containment, targetIds] of containmentsToDuplicate) {
            const valueManager = duplicatedNode.getContainmentValueManager(containment)
            for (const id of targetIds) {
                const nodeToInstall = duplicatedNodesByOriginalId[id]
                valueManager.addDirectly(nodeToInstall)
                nodeToInstall.attachTo(duplicatedNode, containment)
            }
        }

        // temporary kludge to replace null -> undefined:
        const withNullAsUndefined = <T>(t: T) =>
            t === null ? undefined : t

        for (const [duplicatedNode, reference, originalNode, originalReferenceTargets] of referencesToDuplicate) {
            const valueManager = duplicatedNode.getReferenceValueManager(reference)
            for (let index = 0; index < originalReferenceTargets.length; index++) {
                const originalReferenceTarget = originalReferenceTargets[index]
                if (isReferenceToSet(originalReferenceTarget)) {
                    valueManager.addDirectly(referenceToSet, withNullAsUndefined(resolveInfoFrom({ container: originalNode, link: reference, index })))
                } else if (isUnresolvedReference(originalReferenceTarget)) {
                    valueManager.addDirectly(new UnresolvedReference(originalReferenceTarget.targetId, originalReferenceTarget.resolveInfo))
                } else {
                    const targetToInstall = duplicatedNodesByOriginalId[originalReferenceTarget.id] ?? originalReferenceTarget
                    valueManager.addDirectly(targetToInstall, withNullAsUndefined(nodeBaseResolveInfoDeducer(targetToInstall, { container: originalNode, link: reference, index })))
                }
            }
        }

        for (const [duplicatedNode, targetIds] of annotationsToDuplicate) {
            const valueManager = duplicatedNode.annotationsValueManager
            for (const id of targetIds) {
                const nodeToInstall = duplicatedNodesByOriginalId[id]
                valueManager.addDirectly(nodeToInstall)
            }
        }

        return nodes.map(({ id }) => duplicatedNodesByOriginalId[id])
    }

