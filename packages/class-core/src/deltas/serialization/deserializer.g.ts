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

// Warning: this file is generated!
// Modifying it by hand is useless at best, and sabotage at worst.

import { featureResolversFor, ResolveInfo } from "@lionweb/core"
import { ILanguageBase } from "../../base-types.js"
import { IDelta } from "../base.js"
import { IdMapping } from "../../id-mapping.js"
import { SerializedDelta } from "./types.g.js"
import { DeltaDeserializer } from "./base.js"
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
    ,resolveInfoToSet
} from "../types.g.js"


export const deltaDeserializer = (languageBases: ILanguageBase[], idMapping: IdMapping): DeltaDeserializer => {
    const { resolvedPropertyFrom, resolvedContainmentFrom, resolvedReferenceFrom } = featureResolversFor(languageBases.map(({ language }) => language))
    const fixedResolveInfo = (resolveInfo: ResolveInfo | undefined): ResolveInfo | typeof resolveInfoToSet =>
        resolveInfo === undefined ? resolveInfoToSet : resolveInfo
    const deserializedDelta = (delta: SerializedDelta): IDelta => {
        switch (delta.kind) {
            case "PartitionAdded": {
                const newPartition = idMapping.nodeBaseFromId(delta.newPartition)
                return new PartitionAddedDelta(newPartition)
            }
            case "PartitionDeleted": {
                const deletedPartition = idMapping.nodeBaseFromId(delta.deletedPartition)
                return new PartitionDeletedDelta(deletedPartition)
            }
            case "PropertyAdded": {
                const node = idMapping.nodeBaseFromId(delta.node)
                const property = resolvedPropertyFrom(delta.property, node.classifier)
                const value = delta.value
                return new PropertyAddedDelta(node, property, value)
            }
            case "PropertyDeleted": {
                const node = idMapping.nodeBaseFromId(delta.node)
                const property = resolvedPropertyFrom(delta.property, node.classifier)
                const oldValue = delta.oldValue
                return new PropertyDeletedDelta(node, property, oldValue)
            }
            case "PropertyChanged": {
                const node = idMapping.nodeBaseFromId(delta.node)
                const property = resolvedPropertyFrom(delta.property, node.classifier)
                const oldValue = delta.oldValue
                const newValue = delta.newValue
                return new PropertyChangedDelta(node, property, oldValue, newValue)
            }
            case "ChildAdded": {
                const parent = idMapping.nodeBaseFromId(delta.parent)
                const containment = resolvedContainmentFrom(delta.containment, parent.classifier)
                const index = delta.index
                const newChild = idMapping.nodeBaseFromId(delta.newChild)
                return new ChildAddedDelta(parent, containment, index, newChild)
            }
            case "ChildDeleted": {
                const parent = idMapping.nodeBaseFromId(delta.parent)
                const containment = resolvedContainmentFrom(delta.containment, parent.classifier)
                const index = delta.index
                const deletedChild = idMapping.nodeBaseFromId(delta.deletedChild)
                return new ChildDeletedDelta(parent, containment, index, deletedChild)
            }
            case "ChildReplaced": {
                const parent = idMapping.nodeBaseFromId(delta.parent)
                const containment = resolvedContainmentFrom(delta.containment, parent.classifier)
                const index = delta.index
                const replacedChild = idMapping.nodeBaseFromId(delta.replacedChild)
                const newChild = idMapping.nodeBaseFromId(delta.newChild)
                return new ChildReplacedDelta(parent, containment, index, replacedChild, newChild)
            }
            case "ChildMovedFromContainmentInOtherParent": {
                const oldParent = idMapping.nodeBaseFromId(delta.oldParent)
                const oldContainment = resolvedContainmentFrom(delta.oldContainment, oldParent.classifier)
                const oldIndex = delta.oldIndex
                const newParent = idMapping.nodeBaseFromId(delta.newParent)
                const newContainment = resolvedContainmentFrom(delta.newContainment, newParent.classifier)
                const newIndex = delta.newIndex
                const movedChild = idMapping.nodeBaseFromId(delta.movedChild)
                return new ChildMovedFromContainmentInOtherParentDelta(oldParent, oldContainment, oldIndex, newParent, newContainment, newIndex, movedChild)
            }
            case "ChildMovedFromOtherContainmentInSameParent": {
                const parent = idMapping.nodeBaseFromId(delta.parent)
                const oldContainment = resolvedContainmentFrom(delta.oldContainment, parent.classifier)
                const oldIndex = delta.oldIndex
                const movedChild = idMapping.nodeBaseFromId(delta.movedChild)
                const newContainment = resolvedContainmentFrom(delta.newContainment, parent.classifier)
                const newIndex = delta.newIndex
                return new ChildMovedFromOtherContainmentInSameParentDelta(parent, oldContainment, oldIndex, movedChild, newContainment, newIndex)
            }
            case "ChildMovedInSameContainmentInSameParent": {
                const parent = idMapping.nodeBaseFromId(delta.parent)
                const containment = resolvedContainmentFrom(delta.containment, parent.classifier)
                const oldIndex = delta.oldIndex
                const indexOffset = delta.indexOffset
                const movedChild = idMapping.nodeBaseFromId(delta.movedChild)
                return new ChildMovedInSameContainmentInSameParentDelta(parent, containment, oldIndex, indexOffset, movedChild)
            }
            case "ChildMovedAndReplacedFromContainmentInOtherParent": {
                const newParent = idMapping.nodeBaseFromId(delta.newParent)
                const newContainment = resolvedContainmentFrom(delta.newContainment, newParent.classifier)
                const newIndex = delta.newIndex
                const movedChild = idMapping.nodeBaseFromId(delta.movedChild)
                const oldParent = idMapping.nodeBaseFromId(delta.oldParent)
                const oldContainment = resolvedContainmentFrom(delta.oldContainment, oldParent.classifier)
                const oldIndex = delta.oldIndex
                const replacedChild = idMapping.nodeBaseFromId(delta.replacedChild)
                return new ChildMovedAndReplacedFromContainmentInOtherParentDelta(newParent, newContainment, newIndex, movedChild, oldParent, oldContainment, oldIndex, replacedChild)
            }
            case "ChildMovedAndReplacedFromOtherContainmentInSameParent": {
                const parent = idMapping.nodeBaseFromId(delta.parent)
                const oldContainment = resolvedContainmentFrom(delta.oldContainment, parent.classifier)
                const oldIndex = delta.oldIndex
                const newContainment = resolvedContainmentFrom(delta.newContainment, parent.classifier)
                const newIndex = delta.newIndex
                const movedChild = idMapping.nodeBaseFromId(delta.movedChild)
                const replacedChild = idMapping.nodeBaseFromId(delta.replacedChild)
                return new ChildMovedAndReplacedFromOtherContainmentInSameParentDelta(parent, oldContainment, oldIndex, newContainment, newIndex, movedChild, replacedChild)
            }
            case "ChildMovedAndReplacedInSameContainmentInSameParent": {
                const parent = idMapping.nodeBaseFromId(delta.parent)
                const containment = resolvedContainmentFrom(delta.containment, parent.classifier)
                const oldIndex = delta.oldIndex
                const indexOffset = delta.indexOffset
                const movedChild = idMapping.nodeBaseFromId(delta.movedChild)
                const replacedChild = idMapping.nodeBaseFromId(delta.replacedChild)
                return new ChildMovedAndReplacedInSameContainmentInSameParentDelta(parent, containment, oldIndex, indexOffset, movedChild, replacedChild)
            }
            case "AnnotationAdded": {
                const parent = idMapping.nodeBaseFromId(delta.parent)
                const index = delta.index
                const newAnnotation = idMapping.nodeBaseFromId(delta.newAnnotation)
                return new AnnotationAddedDelta(parent, index, newAnnotation)
            }
            case "AnnotationDeleted": {
                const parent = idMapping.nodeBaseFromId(delta.parent)
                const index = delta.index
                const deletedAnnotation = idMapping.nodeBaseFromId(delta.deletedAnnotation)
                return new AnnotationDeletedDelta(parent, index, deletedAnnotation)
            }
            case "AnnotationReplaced": {
                const parent = idMapping.nodeBaseFromId(delta.parent)
                const index = delta.index
                const replacedAnnotation = idMapping.nodeBaseFromId(delta.replacedAnnotation)
                const newAnnotation = idMapping.nodeBaseFromId(delta.newAnnotation)
                return new AnnotationReplacedDelta(parent, index, replacedAnnotation, newAnnotation)
            }
            case "AnnotationMovedFromOtherParent": {
                const oldParent = idMapping.nodeBaseFromId(delta.oldParent)
                const oldIndex = delta.oldIndex
                const newParent = idMapping.nodeBaseFromId(delta.newParent)
                const newIndex = delta.newIndex
                const movedAnnotation = idMapping.nodeBaseFromId(delta.movedAnnotation)
                return new AnnotationMovedFromOtherParentDelta(oldParent, oldIndex, newParent, newIndex, movedAnnotation)
            }
            case "AnnotationMovedInSameParent": {
                const parent = idMapping.nodeBaseFromId(delta.parent)
                const oldIndex = delta.oldIndex
                const indexOffset = delta.indexOffset
                const movedAnnotation = idMapping.nodeBaseFromId(delta.movedAnnotation)
                return new AnnotationMovedInSameParentDelta(parent, oldIndex, indexOffset, movedAnnotation)
            }
            case "AnnotationMovedAndReplacedFromOtherParent": {
                const oldParent = idMapping.nodeBaseFromId(delta.oldParent)
                const oldIndex = delta.oldIndex
                const replacedAnnotation = idMapping.nodeBaseFromId(delta.replacedAnnotation)
                const newParent = idMapping.nodeBaseFromId(delta.newParent)
                const newIndex = delta.newIndex
                const movedAnnotation = idMapping.nodeBaseFromId(delta.movedAnnotation)
                return new AnnotationMovedAndReplacedFromOtherParentDelta(oldParent, oldIndex, replacedAnnotation, newParent, newIndex, movedAnnotation)
            }
            case "AnnotationMovedAndReplacedInSameParent": {
                const parent = idMapping.nodeBaseFromId(delta.parent)
                const oldIndex = delta.oldIndex
                const indexOffset = delta.indexOffset
                const replacedAnnotation = idMapping.nodeBaseFromId(delta.replacedAnnotation)
                const movedAnnotation = idMapping.nodeBaseFromId(delta.movedAnnotation)
                return new AnnotationMovedAndReplacedInSameParentDelta(parent, oldIndex, indexOffset, replacedAnnotation, movedAnnotation)
            }
            case "ReferenceAdded": {
                const parent = idMapping.nodeBaseFromId(delta.parent)
                const reference = resolvedReferenceFrom(delta.reference, parent.classifier)
                const index = delta.index
                const newReference = idMapping.fromRefId(delta.newReference)
                const newResolveInfo = fixedResolveInfo(delta.newResolveInfo)
                return new ReferenceAddedDelta(parent, reference, index, newReference, newResolveInfo)
            }
            case "ReferenceDeleted": {
                const parent = idMapping.nodeBaseFromId(delta.parent)
                const reference = resolvedReferenceFrom(delta.reference, parent.classifier)
                const index = delta.index
                const deletedReference = idMapping.fromRefId(delta.deletedReference)
                const deletedResolveInfo = fixedResolveInfo(delta.deletedResolveInfo)
                return new ReferenceDeletedDelta(parent, reference, index, deletedReference, deletedResolveInfo)
            }
            case "ReferenceChanged": {
                const parent = idMapping.nodeBaseFromId(delta.parent)
                const reference = resolvedReferenceFrom(delta.reference, parent.classifier)
                const index = delta.index
                const newReference = idMapping.fromRefId(delta.newReference)
                const newResolveInfo = fixedResolveInfo(delta.newResolveInfo)
                const oldReference = idMapping.fromRefId(delta.oldReference)
                const oldResolveInfo = fixedResolveInfo(delta.oldResolveInfo)
                return new ReferenceChangedDelta(parent, reference, index, newReference, newResolveInfo, oldReference, oldResolveInfo)
            }
            case "Composite": {
                const parts = delta.parts.map(deserializedDelta)
                return new CompositeDelta(parts)
            }
            case "NoOp": {
                return new NoOpDelta()
            }
        }
    }
    return deserializedDelta
}

