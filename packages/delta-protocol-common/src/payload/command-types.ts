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

import { ResolveInfo } from "@lionweb/core"
import { LionWebId, LionWebJsonDeltaChunk, LionWebJsonMetaPointer } from "@lionweb/json"
import { ContinuedChunkMessage, CustomMessageKind, DeltaAdditionalInfo, SplittableMessage } from "./common.js"

export interface Command extends DeltaAdditionalInfo {
    commandId: LionWebId
}


/**
 * “Abstract” interface for custom commands.
 *
 * § 5.3.2
 */
export interface CustomCommand extends Command {
    messageKind: CustomMessageKind
}


// in order of the specification (§ 5.7):

/** § 5.7.1 */
export interface ContinuedCommand extends Command, ContinuedChunkMessage {
    messageKind: "ContinuedCommand"
}

/** § 5.7.2.1 */
export interface AddPartitionCommand extends Command, SplittableMessage {
    messageKind: "AddPartition"
    newPartition: /* single */ LionWebJsonDeltaChunk
}

/** § 5.7.2.2 */
export interface DeletePartitionCommand extends Command {
    messageKind: "DeletePartition"
    deletedPartition: LionWebId
}

/** § 5.7.3.1 */
export interface ChangeClassifierCommand extends Command {
    messageKind: "ChangeClassifier"
    node: LionWebId
    newClassifier: LionWebJsonMetaPointer
}

/** § 5.7.4.1 */
export interface AddPropertyCommand extends Command {
    messageKind: "AddProperty"
    node: LionWebId
    property: LionWebJsonMetaPointer
    newValue: string
}

/** § 5.7.4.2 */
export interface DeletePropertyCommand extends Command {
    messageKind: "DeleteProperty"
    node: LionWebId
    property: LionWebJsonMetaPointer
}

/** § 5.7.4.3 */
export interface ChangePropertyCommand extends Command {
    messageKind: "ChangeProperty"
    node: LionWebId
    property: LionWebJsonMetaPointer
    newValue: string
}

/** § 5.7.5.1 */
export interface AddChildCommand extends Command, SplittableMessage {
    messageKind: "AddChild"
    parent: LionWebId
    newChild: /* single */ LionWebJsonDeltaChunk
    containment: LionWebJsonMetaPointer
    index: number
}

/** § 5.7.5.2 */
export interface DeleteChildCommand extends Command {
    messageKind: "DeleteChild"
    parent: LionWebId
    containment: LionWebJsonMetaPointer
    index: number
    deletedChild: LionWebId
}

/** § 5.7.5.3 */
export interface ReplaceChildCommand extends Command, SplittableMessage {
    messageKind: "ReplaceChild"
    newChild: /* single */ LionWebJsonDeltaChunk
    parent: LionWebId
    containment: LionWebJsonMetaPointer
    index: number
    replacedChild: LionWebId
}

/** § 5.7.5.4 */
export interface MoveChildFromOtherContainmentCommand extends Command {
    messageKind: "MoveChildFromContainmentInOtherParent"
    newParent: LionWebId
    newContainment: LionWebJsonMetaPointer
    newIndex: number
    oldParent: LionWebId
    oldContainment: LionWebJsonMetaPointer
    oldIndex: number
    movedChild: LionWebId
}

/** § 5.7.5.5 */
export interface MoveChildFromOtherContainmentInSameParentCommand extends Command {
    messageKind: "MoveChildFromOtherContainmentInSameParent"
    parent: LionWebId
    newContainment: LionWebJsonMetaPointer
    newIndex: number
    oldContainment: LionWebJsonMetaPointer
    oldIndex: number
    movedChild: LionWebId
}

/** § 5.7.5.6 */
export interface MoveChildInSameContainmentCommand extends Command {
    messageKind: "MoveChildInSameContainmentInSameParent"
    parent: LionWebId
    containment: LionWebJsonMetaPointer
    oldIndex: number
    indexOffset: number
    movedChild: LionWebId
}

/** § 5.7.5.7 */
export interface MoveAndReplaceChildFromOtherContainmentCommand extends Command {
    messageKind: "MoveAndReplaceChildFromContainmentInOtherParent"
    newParent: LionWebId
    newContainment: LionWebJsonMetaPointer
    newIndex: number
    oldParent: LionWebId
    oldContainment: LionWebJsonMetaPointer
    oldIndex: number
    replacedChild: LionWebId
    movedChild: LionWebId
}

/** § 5.7.5.8 */
export interface MoveAndReplaceChildFromOtherContainmentInSameParentCommand extends Command {
    messageKind: "MoveAndReplaceChildFromOtherContainmentInSameParent"
    parent: LionWebId
    newContainment: LionWebJsonMetaPointer
    newIndex: number
    oldContainment: LionWebJsonMetaPointer
    oldIndex: number
    replacedChild: LionWebId
    movedChild: LionWebId
}

/** § 5.7.5.9 */
export interface MoveAndReplaceChildInSameContainmentCommand extends Command {
    messageKind: "MoveAndReplaceChildInSameContainmentInSameParent"
    parent: LionWebId
    containment: LionWebJsonMetaPointer
    oldIndex: number
    indexOffset: number
    movedChild: LionWebId
    replacedChild: LionWebId
}

/** § 5.7.6.1 */
export interface AddAnnotationCommand extends Command, SplittableMessage {
    messageKind: "AddAnnotation"
    parent: LionWebId
    newAnnotation: /* single */ LionWebJsonDeltaChunk
    index: number
}

/** § 5.7.6.2 */
export interface DeleteAnnotationCommand extends Command {
    messageKind: "DeleteAnnotation"
    parent: LionWebId
    index: number
    deletedAnnotation: LionWebId
}

/** § 5.7.6.3 */
export interface ReplaceAnnotationCommand extends Command, SplittableMessage {
    messageKind: "ReplaceAnnotation"
    newAnnotation: /* single */ LionWebJsonDeltaChunk
    parent: LionWebId
    index: number
    replacedAnnotation: LionWebId
}

/** § 5.7.6.4 */
export interface MoveAnnotationFromOtherParentCommand extends Command {
    messageKind: "MoveAnnotationFromOtherParent"
    newParent: LionWebId
    newIndex: number
    oldParent: LionWebId
    oldIndex: number
    movedAnnotation: LionWebId
}

/** § 5.7.6.5 */
export interface MoveAnnotationInSameParentCommand extends Command {
    messageKind: "MoveAnnotationInSameParent"
    parent: LionWebId
    oldIndex: number
    indexOffset: number
    movedAnnotation: LionWebId
}

/** § 5.7.6.6 */
export interface MoveAndReplaceAnnotationFromOtherParentCommand extends Command {
    messageKind: "MoveAndReplaceAnnotationFromOtherParent"
    newParent: LionWebId
    newIndex: number
    oldParent: LionWebId
    oldIndex: number
    replacedAnnotation: LionWebId
    movedAnnotation: LionWebId
}

/** § 5.7.6.7 */
export interface MoveAndReplaceAnnotationInSameParentCommand extends Command {
    messageKind: "MoveAndReplaceAnnotationInSameParent"
    parent: LionWebId
    oldIndex: number
    indexOffset: number
    movedAnnotation: LionWebId
    replacedAnnotation: LionWebId
}

/** § 5.7.7.1 */
export interface AddReferenceCommand extends Command {
    messageKind: "AddReference"
    parent: LionWebId
    reference: LionWebJsonMetaPointer
    index: number
    newReference: LionWebId | null
    newResolveInfo: ResolveInfo
}

/** § 5.7.7.2 */
export interface DeleteReferenceCommand extends Command {
    messageKind: "DeleteReference"
    parent: LionWebId
    reference: LionWebJsonMetaPointer
    index: number
    deletedReference: LionWebId | null
    deletedResolveInfo: ResolveInfo
}

/** § 5.7.7.3 */
export interface ChangeReferenceCommand extends Command {
    messageKind: "ChangeReference"
    parent: LionWebId
    reference: LionWebJsonMetaPointer
    index: number
    oldReference: LionWebId | null
    oldResolveInfo: ResolveInfo
    newReference: LionWebId | null
    newResolveInfo: ResolveInfo
}

/** § 5.7.8.1 */
export interface CompositeCommand extends Command {
    messageKind: "CompositeCommand"
    parts: Command[]
}

