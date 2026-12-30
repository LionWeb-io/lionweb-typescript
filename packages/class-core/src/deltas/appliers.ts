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
    AnnotationAddedDelta,
    AnnotationDeletedDelta,
    AnnotationMovedAndReplacedFromOtherParentDelta,
    AnnotationMovedAndReplacedInSameParentDelta,
    AnnotationMovedFromOtherParentDelta,
    AnnotationMovedInSameParentDelta,
    AnnotationReplacedDelta,
    ChildAddedDelta,
    ChildDeletedDelta,
    ChildMovedAndReplacedFromContainmentInOtherParentDelta,
    ChildMovedAndReplacedFromOtherContainmentInSameParentDelta,
    ChildMovedAndReplacedInSameContainmentInSameParentDelta,
    ChildMovedFromContainmentInOtherParentDelta,
    ChildMovedFromOtherContainmentInSameParentDelta,
    ChildMovedInSameContainmentInSameParentDelta,
    ChildReplacedDelta,
    CompositeDelta,
    NoOpDelta,
    PartitionAddedDelta,
    PartitionDeletedDelta,
    PropertyAddedDelta,
    PropertyChangedDelta,
    PropertyDeletedDelta,
    ReferenceAddedDelta,
    ReferenceChangedDelta,
    ReferenceDeletedDelta
} from "./types.g.js"
import {
    MultiContainmentValueManager,
    MultiReferenceValueManager,
    SingleContainmentValueManager,
    SingleReferenceValueManager
} from "../value-managers/index.js"
import { INodeBase } from "../base-types.js"
import { IdMapping } from "../id-mapping.js"
import { isReferenceToSet, isUnresolvedReference, Node, referenceToSet, SingleRef } from "@lionweb/core"
import { IDelta } from "./base.js"


/**
 * @return a function that applies a given {@link Delta}, given an optional {@link IdMapping ID mapping}.
 * If an {@link IdMapping} is provided, the {@link INodeBase nodes} relevant for the delta are looked up from that;
 * otherwise, the delta is applied directly to (object-)referenced nodes.
 *
 * This is an internal function, solely meant to DRY the delta application
 * with and without lookup in an {@link IdMapping ID mapping object}.
 */
const deltaApplier = (idMapping?: IdMapping, updatablePartitions?: () => INodeBase[]) =>
    (delta: IDelta): void => {

        const lookupNodeFrom = (node: INodeBase) => {
            if (idMapping === undefined) {
                return node
            }
            const lookup = idMapping.nodeBaseFromId(node.id)
            if (node.classifier !== lookup.classifier) {
                throw new Error(`look up of node with id=${node.id} failed: looked-up node has a different classifier than the original one`)
            }
            return lookup
        }

        const lookupNodeRefFrom = <RT extends Node>(nodeRef: SingleRef<RT>): SingleRef<RT> => {
            if (idMapping === undefined || isReferenceToSet(nodeRef)) {
                return nodeRef
            }
            if (isUnresolvedReference(nodeRef)) {
                return nodeRef.targetId === undefined
                    ? referenceToSet
                    : idMapping.fromRefId(nodeRef.targetId) as SingleRef<RT>
            }
            return idMapping.fromRefId(nodeRef.id) as SingleRef<RT>
        }

        const applyDelta = (delta: IDelta): void => {
            if (delta instanceof PartitionAddedDelta) {
                if (updatablePartitions !== undefined) {
                    const partitions = updatablePartitions()
                    const { newPartition } = delta
                    if (partitions.indexOf(newPartition) === -1) {
                        partitions.push(newPartition)
                    }
                    idMapping?.updateWith(newPartition)
                }
                return
            }
            if (delta instanceof PartitionDeletedDelta) {
                if (updatablePartitions !== undefined) {
                    const partitions = updatablePartitions()
                    const index = partitions.indexOf(delta.deletedPartition)
                    if (index > -1) {
                        partitions.splice(index, 1)
                    }
                }
                return
            }
            if (delta instanceof PropertyAddedDelta) {
                lookupNodeFrom(delta.node).getPropertyValueManager(delta.property).setRaw(delta.value)
                return
            }
            if (delta instanceof PropertyDeletedDelta) {
                lookupNodeFrom(delta.node).getPropertyValueManager(delta.property).setRaw(undefined)
                return
            }
            if (delta instanceof PropertyChangedDelta) {
                lookupNodeFrom(delta.node).getPropertyValueManager(delta.property).setRaw(delta.newValue)
                return
            }
            if (delta instanceof ChildAddedDelta) {
                const parent = lookupNodeFrom(delta.parent)
                const valueManager = parent.getContainmentValueManager(delta.containment)
                const newChild = lookupNodeFrom(delta.newChild)
                if (delta.containment.multiple) {
                    (valueManager as MultiContainmentValueManager<INodeBase>).insertAtIndexRaw(newChild, delta.index)
                } else {
                    (valueManager as SingleContainmentValueManager<INodeBase>).setRaw(newChild)
                }
                newChild.attachTo(parent, delta.containment)
                return
            }
            if (delta instanceof ChildDeletedDelta) {
                const valueManager = lookupNodeFrom(delta.parent).getContainmentValueManager(delta.containment)
                if (delta.containment.multiple) {
                    (valueManager as MultiContainmentValueManager<INodeBase>).removeRaw(lookupNodeFrom(delta.deletedChild))
                } else {
                    (valueManager as SingleContainmentValueManager<INodeBase>).setRaw(undefined)
                }
                delta.deletedChild.detach()
                return
            }
            if (delta instanceof ChildReplacedDelta) {
                const parent = lookupNodeFrom(delta.parent)
                const valueManager = parent.getContainmentValueManager(delta.containment)
                const replacedChild = lookupNodeFrom(delta.replacedChild)
                const newChild = lookupNodeFrom(delta.newChild)
                if (delta.containment.multiple) {
                    const multiValueManager = valueManager as MultiContainmentValueManager<INodeBase>
                    multiValueManager.removeRaw(replacedChild) // should be at index delta.index
                    multiValueManager.insertAtIndexRaw(newChild, delta.index)
                } else {
                    (valueManager as SingleContainmentValueManager<INodeBase>).setRaw(newChild)
                }
                replacedChild.detach()
                newChild.attachTo(parent, delta.containment)
                return
            }
            if (delta instanceof ChildMovedFromContainmentInOtherParentDelta) {
                const oldValueManager = lookupNodeFrom(delta.oldParent).getContainmentValueManager(delta.oldContainment)
                const movedChild = lookupNodeFrom(delta.movedChild)
                if (delta.oldContainment.multiple) {
                    (oldValueManager as MultiContainmentValueManager<INodeBase>).removeRaw(movedChild) // should be at index delta.oldIndex
                } else {
                    (oldValueManager as SingleContainmentValueManager<INodeBase>).setRaw(undefined)
                }
                const newParent = lookupNodeFrom(delta.newParent)
                const newValueManager = newParent.getContainmentValueManager(delta.newContainment)
                if (delta.newContainment.multiple) {
                    (newValueManager as MultiContainmentValueManager<INodeBase>).insertAtIndexRaw(movedChild, delta.newIndex)
                } else {
                    (newValueManager as SingleContainmentValueManager<INodeBase>).setRaw(movedChild)
                }
                movedChild.detach()
                movedChild.attachTo(newParent, delta.newContainment)
                return
            }
            if (delta instanceof ChildMovedFromOtherContainmentInSameParentDelta) {
                const parent = lookupNodeFrom(delta.parent)
                const oldValueManager = parent.getContainmentValueManager(delta.oldContainment)
                const movedChild = lookupNodeFrom(delta.movedChild)
                if (delta.oldContainment.multiple) {
                    (oldValueManager as MultiContainmentValueManager<INodeBase>).removeRaw(movedChild) // should be at index delta.oldIndex
                } else {
                    (oldValueManager as SingleContainmentValueManager<INodeBase>).setRaw(undefined)
                }
                const newValueManager = parent.getContainmentValueManager(delta.newContainment)
                if (delta.newContainment.multiple) {
                    (newValueManager as MultiContainmentValueManager<INodeBase>).insertAtIndexRaw(movedChild, delta.newIndex)
                } else {
                    (newValueManager as SingleContainmentValueManager<INodeBase>).setRaw(movedChild)
                }
                return
            }
            if (delta instanceof ChildMovedInSameContainmentInSameParentDelta) {
                const valueManager = lookupNodeFrom(delta.parent).getContainmentValueManager(delta.containment) as MultiContainmentValueManager<INodeBase>
                valueManager.moveRaw(delta.oldIndex, delta.indexOffset)
                return
            }
            if (delta instanceof ChildMovedAndReplacedFromContainmentInOtherParentDelta) {
                const oldValueManager = delta.oldParent.getContainmentValueManager(delta.oldContainment)
                const movedChild = lookupNodeFrom(delta.movedChild)
                if (delta.oldContainment.multiple) {
                    (oldValueManager as MultiContainmentValueManager<INodeBase>).removeRaw(movedChild) // should be at index delta.oldIndex
                } else {
                    (oldValueManager as SingleContainmentValueManager<INodeBase>).setRaw(undefined)
                }
                const newParent = lookupNodeFrom(delta.newParent)
                const newValueManager = newParent.getContainmentValueManager(delta.newContainment)
                if (delta.newContainment.multiple) {
                    const valueManager = newValueManager as MultiContainmentValueManager<INodeBase>
                    valueManager.removeAtIndexRaw(delta.newIndex)
                    valueManager.insertAtIndexRaw(movedChild, delta.newIndex)
                    // TODO  make separate API for this?
                } else {
                    (newValueManager as SingleContainmentValueManager<INodeBase>).setRaw(movedChild)
                }
                movedChild.detach()
                movedChild.attachTo(newParent, delta.newContainment)
                return
            }
            if (delta instanceof ChildMovedAndReplacedFromOtherContainmentInSameParentDelta) {
                const oldValueManager = delta.parent.getContainmentValueManager(delta.oldContainment)
                const movedChild = lookupNodeFrom(delta.movedChild)
                if (delta.oldContainment.multiple) {
                    (oldValueManager as MultiContainmentValueManager<INodeBase>).removeRaw(movedChild) // should be at index delta.oldIndex
                } else {
                    (oldValueManager as SingleContainmentValueManager<INodeBase>).setRaw(undefined)
                }
                const newValueManager = delta.parent.getContainmentValueManager(delta.newContainment)
                if (delta.newContainment.multiple) {
                    const valueManager = newValueManager as MultiContainmentValueManager<INodeBase>
                    valueManager.removeAtIndexRaw(delta.newIndex) // should be delta.replacedChild
                    valueManager.insertAtIndexRaw(movedChild, delta.newIndex)
                    // TODO  make separate API for this?
                } else {
                    (newValueManager as SingleContainmentValueManager<INodeBase>).setRaw(movedChild)
                }
                return
            }
            if (delta instanceof ChildMovedAndReplacedInSameContainmentInSameParentDelta) {
                const valueManager = delta.parent.getContainmentValueManager(delta.containment)
                if (delta.containment.multiple) {
                    (valueManager as MultiContainmentValueManager<INodeBase>).moveAndReplaceRaw(delta.oldIndex, delta.indexOffset)
                } else {
                    // shouldn’t happen: can’t move+replace with <= 1 children
                }
                return
            }
            if (delta instanceof AnnotationAddedDelta) {
                const parent = lookupNodeFrom(delta.parent)
                parent.annotationsValueManager.insertAtIndexRaw(delta.newAnnotation, delta.index)
                delta.newAnnotation.attachTo(parent, null)
                return
            }
            if (delta instanceof AnnotationDeletedDelta) {
                lookupNodeFrom(delta.parent).annotationsValueManager.removeRaw(delta.deletedAnnotation)    // should be at index delta.index
                delta.deletedAnnotation.detach()
                return
            }
            if (delta instanceof AnnotationReplacedDelta) {
                const parent = lookupNodeFrom(delta.parent)
                const valueManager = parent.annotationsValueManager
                valueManager.removeRaw(delta.replacedAnnotation)  // should be at index delta.index
                delta.replacedAnnotation.detach()
                valueManager.insertAtIndexRaw(delta.newAnnotation, delta.index)
                delta.newAnnotation.attachTo(parent, null)
                return
            }
            if (delta instanceof AnnotationMovedFromOtherParentDelta) {
                const movedAnnotation = lookupNodeFrom(delta.movedAnnotation)
                lookupNodeFrom(delta.oldParent).annotationsValueManager.removeRaw(movedAnnotation)  // should be at index delta.index
                movedAnnotation.detach()
                const newParent = lookupNodeFrom(delta.newParent)
                newParent.annotationsValueManager.insertAtIndexRaw(delta.movedAnnotation, delta.newIndex)
                movedAnnotation.attachTo(newParent, null)
                return
            }
            if (delta instanceof AnnotationMovedInSameParentDelta) {
                const valueManager = lookupNodeFrom(delta.parent).annotationsValueManager
                valueManager.moveRaw(delta.oldIndex, delta.indexOffset)
                return
            }
            if (delta instanceof AnnotationMovedAndReplacedFromOtherParentDelta) {
                const movedAnnotation = lookupNodeFrom(delta.movedAnnotation)
                lookupNodeFrom(delta.oldParent).annotationsValueManager.removeRaw(delta.movedAnnotation)  // should be at index delta.index
                delta.movedAnnotation.detach()
                const newParent = lookupNodeFrom(delta.newParent)
                const newValueManager = newParent.annotationsValueManager
                newValueManager.removeRaw(delta.replacedAnnotation)
                delta.replacedAnnotation.detach()
                newValueManager.insertAtIndexRaw(movedAnnotation, delta.newIndex)
                movedAnnotation.attachTo(newParent, null)
                return
            }
            if (delta instanceof AnnotationMovedAndReplacedInSameParentDelta) {
                const valueManager = lookupNodeFrom(delta.parent).annotationsValueManager
                valueManager.moveAndReplaceRaw(delta.oldIndex, delta.indexOffset)
                return
            }
            if (delta instanceof ReferenceAddedDelta) {
                const valueManager = lookupNodeFrom(delta.parent).getReferenceValueManager(delta.reference)
                const newTarget = lookupNodeRefFrom(delta.newReference)
                if (delta.reference.multiple) {
                    (valueManager as MultiReferenceValueManager<Node>).insertAtIndexRaw(newTarget, delta.index, delta.newResolveInfo)
                } else {
                    (valueManager as SingleReferenceValueManager<Node>).setRaw(newTarget, delta.newResolveInfo)
                }
                return
            }
            if (delta instanceof ReferenceDeletedDelta) {
                const valueManager = lookupNodeFrom(delta.parent).getReferenceValueManager(delta.reference)
                if (delta.reference.multiple) {
                    const multiValueManager = valueManager as MultiReferenceValueManager<Node>
                    if (multiValueManager.getRaw()[delta.index] !== delta.deletedReference) {
                        throw new Error(`index ${delta.index} doesn’t match deleted reference`)
                    }
                    multiValueManager.removeAtIndexRaw(delta.index)
                } else {
                    (valueManager as SingleReferenceValueManager<Node>).unsetRaw()
                }
                return
            }
            if (delta instanceof ReferenceChangedDelta) {
                const valueManager = lookupNodeFrom(delta.parent).getReferenceValueManager(delta.reference)
                const newTarget = lookupNodeRefFrom(delta.newReference)
                if (delta.reference.multiple) {
                    const multiValueManager = valueManager as MultiReferenceValueManager<Node>
                    multiValueManager.removeAtIndexRaw(delta.index) // should be delta.oldTarget
                    multiValueManager.insertAtIndexRaw(newTarget, delta.index, delta.newResolveInfo)
                } else {
                    (valueManager as SingleReferenceValueManager<Node>).setRaw(newTarget, delta.newResolveInfo)
                }
                return
            }
            if (delta instanceof CompositeDelta) {
                delta.parts.forEach(applyDelta)
                return
            }
            if (delta instanceof NoOpDelta) {
                return
            }

            throw new Error(`application of delta of class ${delta.constructor.name} not implemented`)
        }

        return applyDelta(delta)
    }


/**
 * Applies the given {@link Delta deltas} to the {@link INodeBase nodes} (object-)referenced in the deltas.
 */
export const applyDeltas = (deltas: IDelta[]): void => {
    deltas.forEach(applyDelta)
}


/**
 * Applies the given {@link Delta delta} to the {@link INodeBase nodes} (object-)referenced in the delta.
 */
export const applyDelta = deltaApplier()


/**
 * Applies the given {@link Delta deltas} to {@link INodeBase nodes} given as the values of a {@link IdMapping ID mapping id &rarr; node}.
 * Note that the deltas are *not* applied to the original nodes (object-)referenced by the deltas, but to the nodes present in the ID mapping.
 * These can be distinct from the original nodes, e.g. after a roundtrip to an external model processor.
 *
 * @usage should look as follows.
 *
 * ```typescript
 * const {roots, idMapping} = deserializeAsLDMModelWithMapping(serializationChunk, receiveDelta)
 * applyDeltasWithLookup(idMapping, deltas)
 * ```
 */
export const applyDeltasWithLookup = (idMapping: IdMapping, deltas: IDelta[], updatablePartitions?: () => INodeBase[]): void => {
    for (const delta of deltas) {
        applyDeltaWithLookup(idMapping, delta, updatablePartitions)
    }
}


/**
 * Applies the given {@link Delta delta} to {@link nodes INodeBase} given as the values of a {@link IdMapping ID mapping id &rarr; node}.
 * Note that the delta is *not* applied to the original nodes (object-)referenced by the deltas, but to the nodes present in the ID mapping.
 * These can be distinct from the original nodes, e.g. after a roundtrip to an external model processor.
 * @usage should look as follows.
 *
 * ```typescript
 * const {roots, idMapping} = deserializeAsLDMModelWithMapping(serializationChunk, receiveDelta)
 * applyDeltaWithLookup(idMapping, delta)
 * ```
 */
export const applyDeltaWithLookup = (idMapping: IdMapping, delta: IDelta, updatablePartitions?: () => INodeBase[]): void =>
    deltaApplier(idMapping, updatablePartitions)(delta)


/**
 * @return the node that the given `delta` adds to the model, if any.
 */
export const maybeAddedNodeOf = (delta: IDelta): INodeBase | undefined => {
    if (delta instanceof ChildAddedDelta || delta instanceof ChildReplacedDelta) {
        return delta.newChild
    }
    if (delta instanceof AnnotationAddedDelta) {
        return delta.newAnnotation
    }
    if (delta instanceof PartitionAddedDelta) {
        return delta.newPartition
    }
    return undefined
}

/**
 * Updates the given {@link IdMapping ID mapping} with the given {@link IDelta delta}.
 * This is important if the delta adds a newly-created node to the model.
 * (This function is here to avoid that {@link IdMapping} needs to know about {@link IDelta delta types}.)
 */
export const updateIdMappingWithDelta = (idMapping: IdMapping, delta: IDelta) => {
    const maybeAddedNode = maybeAddedNodeOf(delta)
    if (maybeAddedNode !== undefined) {
        idMapping.updateWith(maybeAddedNode)
    }
}

