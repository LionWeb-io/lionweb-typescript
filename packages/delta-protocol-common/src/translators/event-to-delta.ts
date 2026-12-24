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
    IDelta,
    IdMapping,
    IdOrNull,
    nodeBaseDetailedDeserializerWith,
    nodeBasePropertyValueDeserializerWith,
    NodeBaseSerializationConfiguration,
    NoOpDelta,
    PartitionAddedDelta,
    PartitionDeletedDelta,
    PropertyAddedDelta,
    PropertyChangedDelta,
    PropertyDeletedDelta,
    ReferenceAddedDelta,
    ReferenceChangedDelta,
    ReferenceDeletedDelta
} from "@lionweb/class-core"
import { featureResolversFor, referenceToSet } from "@lionweb/core"
import { LionWebJsonDeltaChunk } from "@lionweb/json"
import {
    AnnotationAddedEvent,
    AnnotationDeletedEvent,
    AnnotationMovedAndReplacedFromOtherParentEvent,
    AnnotationMovedAndReplacedInSameParentEvent,
    AnnotationMovedFromOtherParentEvent,
    AnnotationMovedInSameParentEvent,
    AnnotationReplacedEvent,
    ChildAddedEvent,
    ChildDeletedEvent,
    ChildMovedAndReplacedFromOtherContainmentEvent,
    ChildMovedAndReplacedFromOtherContainmentInSameParentEvent,
    ChildMovedAndReplacedInSameContainmentEvent,
    ChildMovedFromOtherContainmentEvent,
    ChildMovedFromOtherContainmentInSameParentEvent,
    ChildMovedInSameContainmentEvent,
    ChildReplacedEvent,
    CompositeEvent,
    Event,
    PartitionAddedEvent,
    PartitionDeletedEvent,
    PropertyAddedEvent,
    PropertyChangedEvent,
    PropertyDeletedEvent,
    ReferenceAddedEvent,
    ReferenceChangedEvent,
    ReferenceDeletedEvent
} from "../payload/index.js"

/**
 * Type def. for a function that translates {@link Event events} to their corresponding {@link IDelta deltas},
 * or `undefined` in case no equivalent delta exists for a given event.
 */
export type EventToDeltaTranslator = (event: Event, idMapping: IdMapping) => IDelta | undefined

/**
 * @return a {@link EventToDeltaTranslator} for the languages given as {@link ILanguageBase language bases},
 * with the given {@link IdMapping `idMapping`} and {@link Deserializer `deserializer` deserializer function}.
 */
export const eventToDeltaTranslator = (configuration: Omit<NodeBaseSerializationConfiguration, "primitiveValueSerializerRegistry">): EventToDeltaTranslator => {
    const { languageBases } = configuration
    const deserializer = nodeBaseDetailedDeserializerWith(configuration)
    const propertyValueDeserializer = nodeBasePropertyValueDeserializerWith(configuration)

    const eventAsDelta = (event: Event, idMapping: IdMapping): IDelta | undefined => {

        /**
         * @return the *anchor node* in the deserialization of the delta chunk that’s in the property of the `event` object with the passed `propertyName`.
         * The deserialized nodes are also registered with (/ merged into) `idMapping`.
         *
         * It’s checked that there’s only a single anchor node *candidate*.
         * If that’s the case, that candidate is returned as the anchor node, and otherwise an error is thrown.
         *
         * It’s *not* checked that:
         *  * The anchor node MUST be complete.
         *  * Any other node than the anchor node MUST be a descendant of that anchor node.
         *  * All nodes MUST either be new nodes (for all `Added` events), or new or reused nodes (for all `Replaced` events).
         */
        const deserializeAsSingleDeltaChunk = <ET extends Event>(propertyName: keyof ET) => {
            const chunk = (event as ET)[propertyName] as LionWebJsonDeltaChunk
            const { nodes, idMapping: newIdMapping } = deserializer(chunk, idMapping)
            // look up anchor node, and verify that the chunk is a single delta chunk:
            const unclaimedNodes = nodes.filter(({ parent }) => parent === undefined)
            if (unclaimedNodes.length !== 1) {
                throw new Error(`expected exactly 1 (candidate) anchor node in deserialization of ${propertyName.toString()} chunk in ${event.messageKind} event, but got ${unclaimedNodes.length}`)
            }
            idMapping.mergeIn(newIdMapping)
            return unclaimedNodes[0]
        }

        const { resolvedPropertyFrom, resolvedContainmentFrom, resolvedReferenceFrom } = featureResolversFor(languageBases.map(({ language }) => language))

        const resolvedRefTo = (ref: IdOrNull | undefined) =>
            (ref === undefined || ref === null) ? referenceToSet : idMapping.fromId(ref)

        switch (event.messageKind) {
            /*
             * Note: `messageKind` is a property of the `Message` type,
             * which is an interface and not a sum type,
             * so the switching on it is *not* type-safe,
             * and you don't get any assist (completion, exhaustive-check) on the message kind.
             */

            // in order of the specification (§ 5.8):

            case "PartitionAdded": { // § 5.8.2.1
                // TODO  support newPartition being a shallow delta chunk
                return new PartitionAddedDelta(deserializeAsSingleDeltaChunk<PartitionAddedEvent>("newPartition"))
                // Note: it’s not checked whether the anchor node in newPartition actually has `parent` equal to null.
            }
            case "PartitionDeleted": { // § 5.8.2.2
                const { deletedPartition } = event as PartitionDeletedEvent
                return new PartitionDeletedDelta(idMapping.nodeBaseFromId(deletedPartition))
            }
            case "ClassifierChanged": { // § 5.8.3.1
                return undefined
            }
            case "PropertyAdded": { // § 5.8.4.1
                const { node, property, newValue } = event as PropertyAddedEvent
                const resolvedNode = idMapping.nodeBaseFromId(node)
                const resolvedProperty = resolvedPropertyFrom(property, resolvedNode.classifier)
                return new PropertyAddedDelta(resolvedNode, resolvedProperty, propertyValueDeserializer(resolvedProperty, newValue))
            }
            case "PropertyDeleted": { // § 5.8.4.2
                const { node, property, oldValue } = event as PropertyDeletedEvent
                const resolvedNode = idMapping.nodeBaseFromId(node)
                const resolvedProperty = resolvedPropertyFrom(property, resolvedNode.classifier)
                return new PropertyDeletedDelta(resolvedNode, resolvedProperty, propertyValueDeserializer(resolvedProperty, oldValue))
            }
            case "PropertyChanged": { // § 5.8.4.3
                const { node, property, newValue, oldValue } = event as PropertyChangedEvent
                const resolvedNode = idMapping.nodeBaseFromId(node)
                const resolvedProperty = resolvedPropertyFrom(property, resolvedNode.classifier)
                return new PropertyChangedDelta(resolvedNode, resolvedProperty, propertyValueDeserializer(resolvedProperty, oldValue), propertyValueDeserializer(resolvedProperty, newValue))
            }
            case "ChildAdded": { // § 5.8.5.1
                const { parent, containment, index } = event as ChildAddedEvent
                const resolvedParent = idMapping.nodeBaseFromId(parent)
                const resolvedContainment = resolvedContainmentFrom(containment, resolvedParent.classifier)
                return new ChildAddedDelta(resolvedParent, resolvedContainment, index, deserializeAsSingleDeltaChunk<ChildAddedEvent>("newChild"))
            }
            case "ChildDeleted": { // § 5.8.5.2
                const { parent, deletedChild, containment, index } = event as ChildDeletedEvent
                const resolvedParent = idMapping.nodeBaseFromId(parent)
                const resolvedContainment = resolvedContainmentFrom(containment, resolvedParent.classifier)
                const resolvedDeletedChild = idMapping.nodeBaseFromId(deletedChild)
                return new ChildDeletedDelta(resolvedParent, resolvedContainment, index, resolvedDeletedChild)
            }
            case "ChildReplaced": { // § 5.8.5.3
                const { replacedChild, parent, containment, index } = event as ChildReplacedEvent
                const resolvedParent = idMapping.nodeBaseFromId(parent)
                const resolvedContainment = resolvedContainmentFrom(containment, resolvedParent.classifier)
                const resolvedReplacedChild = idMapping.nodeBaseFromId(replacedChild)
                return new ChildReplacedDelta(resolvedParent, resolvedContainment, index, resolvedReplacedChild, deserializeAsSingleDeltaChunk<ChildReplacedEvent>("newChild"))
            }
            case "ChildMovedFromContainmentInOtherParent": { // § 5.8.5.4
                const { newParent, newContainment, newIndex, movedChild, oldParent, oldContainment, oldIndex } = event as ChildMovedFromOtherContainmentEvent
                const resolvedOldParent = idMapping.nodeBaseFromId(oldParent)
                const resolvedOldContainment = resolvedContainmentFrom(oldContainment, resolvedOldParent.classifier)
                const resolvedNewParent = idMapping.nodeBaseFromId(newParent)
                const resolvedNewContainment = resolvedContainmentFrom(newContainment, resolvedOldParent.classifier)
                const resolvedMovedChild = idMapping.nodeBaseFromId(movedChild)
                return new ChildMovedFromContainmentInOtherParentDelta(resolvedOldParent, resolvedOldContainment, oldIndex, resolvedNewParent, resolvedNewContainment, newIndex, resolvedMovedChild)
            }
            case "ChildMovedFromOtherContainmentInSameParent": { // § 5.8.5.5
                const { parent, oldContainment, oldIndex, newContainment, newIndex, movedChild } = event as ChildMovedFromOtherContainmentInSameParentEvent
                const resolvedParent = idMapping.nodeBaseFromId(parent)
                const resolvedOldContainment = resolvedContainmentFrom(oldContainment, resolvedParent.classifier)
                const resolvedNewContainment = resolvedContainmentFrom(newContainment, resolvedParent.classifier)
                const resolvedMovedChild = idMapping.nodeBaseFromId(movedChild)
                return new ChildMovedFromOtherContainmentInSameParentDelta(resolvedParent, resolvedOldContainment, oldIndex, resolvedMovedChild, resolvedNewContainment, newIndex)
            }
            case "ChildMovedInSameContainmentInSameParent": { // § 5.8.5.6
                const { parent, containment, oldIndex, indexOffset, movedChild } = event as ChildMovedInSameContainmentEvent
                const resolvedParent = idMapping.nodeBaseFromId(parent)
                const resolvedContainment = resolvedContainmentFrom(containment, resolvedParent.classifier)
                const resolvedMovedChild = idMapping.nodeBaseFromId(movedChild)
                return new ChildMovedInSameContainmentInSameParentDelta(resolvedParent, resolvedContainment, oldIndex, indexOffset, resolvedMovedChild)
            }
            case "ChildMovedAndReplacedFromContainmentInOtherParent": { // § 5.8.5.7
                const { newParent, newContainment, newIndex, movedChild, oldParent, oldContainment, oldIndex, replacedChild } = event as ChildMovedAndReplacedFromOtherContainmentEvent
                const resolvedNewParent = idMapping.nodeBaseFromId(newParent)
                const resolvedNewContainment = resolvedContainmentFrom(newContainment, resolvedNewParent.classifier)
                const resolvedMovedChild = idMapping.nodeBaseFromId(movedChild)
                const resolvedOldParent = idMapping.nodeBaseFromId(oldParent)
                const resolvedOldContainment = resolvedContainmentFrom(oldContainment, resolvedOldParent.classifier)
                const resolvedReplacedChild = idMapping.nodeBaseFromId(replacedChild)
                return new ChildMovedAndReplacedFromContainmentInOtherParentDelta(resolvedNewParent, resolvedNewContainment, newIndex, resolvedMovedChild, resolvedOldParent, resolvedOldContainment, oldIndex, resolvedReplacedChild)
            }
            case "ChildMovedAndReplacedFromOtherContainmentInSameParent": { // § 5.8.5.8
                const { parent, oldContainment, oldIndex, newContainment, newIndex, movedChild, replacedChild } = event as ChildMovedAndReplacedFromOtherContainmentInSameParentEvent
                const resolvedParent = idMapping.nodeBaseFromId(parent)
                const resolvedOldContainment = resolvedContainmentFrom(oldContainment, resolvedParent.classifier)
                const resolvedNewContainment = resolvedContainmentFrom(newContainment, resolvedParent.classifier)
                const resolvedMovedChild = idMapping.nodeBaseFromId(movedChild)
                const resolvedReplacedChild = idMapping.nodeBaseFromId(replacedChild)
                return new ChildMovedAndReplacedFromOtherContainmentInSameParentDelta(resolvedParent, resolvedOldContainment, oldIndex, resolvedNewContainment, newIndex, resolvedMovedChild, resolvedReplacedChild)
            }
            case "ChildMovedAndReplacedInSameContainmentInSameParent": { // § 5.8.5.9
                const { parent, containment, oldIndex, indexOffset, movedChild, replacedChild } = event as ChildMovedAndReplacedInSameContainmentEvent
                const resolvedParent = idMapping.nodeBaseFromId(parent)
                const resolvedContainment = resolvedContainmentFrom(containment, resolvedParent.classifier)
                const resolvedMovedChild = idMapping.nodeBaseFromId(movedChild)
                const resolvedReplacedChild = idMapping.nodeBaseFromId(replacedChild)
                return new ChildMovedAndReplacedInSameContainmentInSameParentDelta(resolvedParent, resolvedContainment, oldIndex, indexOffset, resolvedMovedChild, resolvedReplacedChild)
            }
            case "AnnotationAdded": { // § 5.8.6.1
                const { parent, index } = event as AnnotationAddedEvent
                const resolvedParent = idMapping.nodeBaseFromId(parent)
                return new AnnotationAddedDelta(resolvedParent, index, deserializeAsSingleDeltaChunk<AnnotationAddedEvent>("newAnnotation"))
            }
            case "AnnotationDeleted": { // § 5.8.6.2
                const { parent, index, deletedAnnotation } = event as AnnotationDeletedEvent
                const resolvedParent = idMapping.nodeBaseFromId(parent)
                const resolvedDeletedAnnotation = idMapping.nodeBaseFromId(deletedAnnotation)
                return new AnnotationDeletedDelta(resolvedParent, index, resolvedDeletedAnnotation)
            }
            case "AnnotationReplaced": { // § 5.8.6.3
                const { replacedAnnotation, parent, index } = event as AnnotationReplacedEvent
                const resolvedParent = idMapping.nodeBaseFromId(parent)
                const resolvedReplacedAnnotation = idMapping.nodeBaseFromId(replacedAnnotation)
                return new AnnotationReplacedDelta(resolvedParent, index, resolvedReplacedAnnotation, deserializeAsSingleDeltaChunk<AnnotationReplacedEvent>("newAnnotation"))
            }
            case "AnnotationMovedFromOtherParent": { // § 5.8.6.4
                const { oldParent, oldIndex, newParent, newIndex, movedAnnotation } = event as AnnotationMovedFromOtherParentEvent
                const resolvedOldParent = idMapping.nodeBaseFromId(oldParent)
                const resolvedNewParent = idMapping.nodeBaseFromId(newParent)
                const resolvedMovedAnnotation = idMapping.nodeBaseFromId(movedAnnotation)
                return new AnnotationMovedFromOtherParentDelta(resolvedOldParent, oldIndex, resolvedNewParent, newIndex, resolvedMovedAnnotation)
            }
            case "AnnotationMovedInSameParent": { // § 5.8.6.5
                const { parent, oldIndex, indexOffset, movedAnnotation } = event as AnnotationMovedInSameParentEvent
                const resolvedParent = idMapping.nodeBaseFromId(parent)
                const resolvedMovedAnnotation = idMapping.nodeBaseFromId(movedAnnotation)
                return new AnnotationMovedInSameParentDelta(resolvedParent, oldIndex, indexOffset, resolvedMovedAnnotation)
            }
            case "AnnotationMovedAndReplacedFromOtherParent": { // § 5.8.6.6
                const { oldParent, oldIndex, replacedAnnotation, newParent, newIndex, movedAnnotation } = event as AnnotationMovedAndReplacedFromOtherParentEvent
                const resolvedOldParent = idMapping.nodeBaseFromId(oldParent)
                const resolvedReplacedAnnotation = idMapping.nodeBaseFromId(replacedAnnotation)
                const resolvedNewParent = idMapping.nodeBaseFromId(newParent)
                const resolvedMovedAnnotation = idMapping.nodeBaseFromId(movedAnnotation)
                return new AnnotationMovedAndReplacedFromOtherParentDelta(resolvedOldParent, oldIndex, resolvedReplacedAnnotation, resolvedNewParent, newIndex, resolvedMovedAnnotation)
            }
            case "AnnotationMovedAndReplacedInSameParent": { // § 5.8.6.7
                const { parent, oldIndex, indexOffset, replacedAnnotation, movedAnnotation } = event as AnnotationMovedAndReplacedInSameParentEvent
                const resolvedParent = idMapping.nodeBaseFromId(parent)
                const resolvedReplacedAnnotation = idMapping.nodeBaseFromId(replacedAnnotation)
                const resolvedMovedAnnotation = idMapping.nodeBaseFromId(movedAnnotation)
                return new AnnotationMovedAndReplacedInSameParentDelta(resolvedParent, oldIndex, indexOffset, resolvedReplacedAnnotation, resolvedMovedAnnotation)
            }
            case "ReferenceAdded": { // § 5.8.7.1
                const { parent, reference, index, newReference, newResolveInfo } = event as ReferenceAddedEvent
                const resolvedParent = idMapping.nodeBaseFromId(parent)
                const resolvedReference = resolvedReferenceFrom(reference, resolvedParent.classifier)
                const resolvedNewTarget = resolvedRefTo(newReference)
                return new ReferenceAddedDelta(resolvedParent, resolvedReference, index, resolvedNewTarget, newResolveInfo)
            }
            case "ReferenceDeleted": { // § 5.8.7.2
                const { parent, reference, index, deletedReference, deletedResolveInfo } = event as ReferenceDeletedEvent
                const resolvedParent = idMapping.nodeBaseFromId(parent)
                const resolvedReference = resolvedReferenceFrom(reference, resolvedParent.classifier)
                const resolvedDeletedTarget = resolvedRefTo(deletedReference)
                return new ReferenceDeletedDelta(resolvedParent, resolvedReference, index, resolvedDeletedTarget, deletedResolveInfo)
            }
            case "ReferenceChanged": { // § 5.8.7.3
                const { parent, reference, index, oldReference, oldResolveInfo, newReference, newResolveInfo } = event as ReferenceChangedEvent
                const resolvedParent = idMapping.nodeBaseFromId(parent)
                const resolvedReference = resolvedReferenceFrom(reference, resolvedParent.classifier)
                const resolvedOldTarget = resolvedRefTo(oldReference)
                const resolvedNewTarget = resolvedRefTo(newReference)
                return new ReferenceChangedDelta(resolvedParent, resolvedReference, index, resolvedNewTarget, newResolveInfo, resolvedOldTarget, oldResolveInfo)
            }
            case "CompositeEvent": { // § 5.8.8.1
                const { parts } = event as CompositeEvent
                return new CompositeDelta(
                    parts
                        .map((part) => eventAsDelta(part, idMapping))
                        .filter((deltaOrUndefined) => deltaOrUndefined !== undefined) as IDelta[]
                )
            }
            case "NoOpEvent": { // § 5.8.8.1
                return new NoOpDelta()
            }
            case "ErrorEvent": { // § 5.8.8.2
                return undefined
            }

            default:
                throw new Error(`can't handle event of kind ${event.messageKind}`)
        }
    }

    return eventAsDelta
}

