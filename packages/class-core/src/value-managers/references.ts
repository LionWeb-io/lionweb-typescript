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

import { isUnresolvedReference, MultiRef, Node, Reference, ResolveInfo, SingleRef } from "@lionweb/core"
import { action, observable } from "mobx"

import { INodeBase } from "../base-types.js"
import { CompositeDelta, ReferenceAddedDelta, ReferenceChangedDelta, ReferenceDeletedDelta } from "../deltas/index.js"
import { checkIndex, FeatureValueManager } from "./base.js"


/**
 * *Internal* representation of a reference.
 */
type ReferenceData<RT extends Node> = {
    target: SingleRef<RT>
    /**
     * The `resolveInfo` value in case `ref` is either a proper reference or a {@link referenceToSet}.
     */
    resolveInfo: ResolveInfo
}

const resolveInfoFrom = <RT extends Node>(referenceData: ReferenceData<RT>): ResolveInfo =>
    isUnresolvedReference(referenceData.target)
        ? referenceData.target.resolveInfo
        : referenceData.resolveInfo


/**
 * An instance manages the value of a particular reference feature on a particular instance of a classifier.
 */
export abstract class ReferenceValueManager<RT extends Node> extends FeatureValueManager<Reference> {

    protected get reference(): Reference {
        return this.feature
    }

    abstract getDirectly(): (SingleRef<RT> | undefined) | (MultiRef<RT> | undefined)

    /**
     * Adds the given target to the reference, optionally setting the associated `resolveInfo` value.
     * For a single-valued reference, this replaces an already-present target.
     * **Note**: this method predominantly exists for the benefit of the deserializer and duplicator!
     */
    abstract addDirectly(newTarget: SingleRef<RT> | undefined, resolveInfo?: ResolveInfo): void

}


export abstract class SingleReferenceValueManager<RT extends Node> extends ReferenceValueManager<RT> {

    protected constructor(reference: Reference, container: INodeBase) {
        super(reference, container)
        this.checkMultiple(false)
    }

    protected readonly referenceData = observable.box<ReferenceData<RT>>(undefined, { deep: false })

    getDirectly(): SingleRef<RT> | undefined {
        return this.referenceData.get()?.target
    }

    getResolveInfo(): ResolveInfo | undefined {
        const maybeReferenceData = this.referenceData.get()
        return maybeReferenceData === undefined ? undefined : resolveInfoFrom(maybeReferenceData)
    }

    isSet(): boolean {
        return this.referenceData.get() !== undefined
    }

    @action setDirectly(newTarget: undefined | SingleRef<RT>, newResolveInfo: ResolveInfo = null) {
        if (newTarget === undefined) {
            this.referenceData.set(undefined)
        } else {
            this.referenceData.set({ target: newTarget, resolveInfo: newResolveInfo })
        }
    }

    @action addDirectly(newTarget: SingleRef<RT>, resolveInfo: ResolveInfo = null) {
        this.setDirectly(newTarget, resolveInfo)
    }

}


export class OptionalSingleReferenceValueManager<RT extends Node> extends SingleReferenceValueManager<RT> {

    constructor(reference: Reference, container: INodeBase) {
        super(reference, container)
        this.checkRequired(false)
    }

    get(): SingleRef<RT> | undefined {
        return this.getDirectly()
    }

    @action set(newTarget: SingleRef<RT> | undefined, newResolveInfo: ResolveInfo = null) {
        const oldReferenceData = this.referenceData.get()
        const oldTarget = oldReferenceData?.target
        if (oldTarget === newTarget) {
            // do nothing as nothing changes
            return
        }
        if (newTarget === undefined) {
            this.setDirectly(undefined, newResolveInfo)
            if (oldReferenceData === undefined) {
                // (nothing)
            } else {
                this.emitDelta(() => new ReferenceDeletedDelta(this.container, this.reference, 0, oldReferenceData.target, resolveInfoFrom(oldReferenceData)))
            }
        } else {
            this.setDirectly(newTarget, newResolveInfo)
            if (oldReferenceData === undefined) {
                this.emitDelta(() => new ReferenceAddedDelta(this.container, this.reference, 0, newTarget, newResolveInfo))
            } else {
                this.emitDelta(() => new ReferenceChangedDelta(this.container, this.reference, 0, newTarget, newResolveInfo, oldReferenceData.target, resolveInfoFrom(oldReferenceData)))
            }
        }
    }

}


export class RequiredSingleReferenceValueManager<RT extends Node> extends SingleReferenceValueManager<RT> {

    constructor(reference: Reference, container: INodeBase) {
        super(reference, container)
        this.checkRequired(true)
    }

    get(): SingleRef<RT> {
        const target = this.getDirectly()
        if (target === undefined) {
            this.throwOnReadOfUnset()
        }
        return target
    }

    @action set(newTarget: SingleRef<RT> | undefined, newResolveInfo: ResolveInfo = null) {
        const oldReferenceData = this.referenceData.get()
        const oldTarget = oldReferenceData?.target
        if (oldTarget === newTarget) {
            // do nothing as nothing changes
            return
        }
        if (newTarget === undefined) {
            this.throwOnUnset()
        } else {
            this.setDirectly(newTarget, newResolveInfo)
            if (oldReferenceData === undefined) {
                this.emitDelta(() => new ReferenceAddedDelta(this.container, this.reference, 0, newTarget, newResolveInfo))
            } else {
                this.emitDelta(() => new ReferenceChangedDelta(this.container, this.reference, 0, newTarget, newResolveInfo, oldReferenceData.target, resolveInfoFrom(oldReferenceData)))
            }
        }
    }

}


export abstract class MultiReferenceValueManager<RT extends Node> extends ReferenceValueManager<RT> {

    protected constructor(reference: Reference, container: INodeBase) {
        super(reference, container)
        this.checkMultiple(true)
    }

    protected readonly referencesData = observable.array<ReferenceData<RT>>([], { deep: false })

    getDirectly(): MultiRef<RT> {
        return this.referencesData
            .map((wrappedRef) => wrappedRef.target) as MultiRef<RT>
    }

    get(): MultiRef<RT> {
        return this.getDirectly().slice()  // make defensive copy
    }

    getResolveInfos(): ResolveInfo[] {
        return this.referencesData
            .map((wrappedReference) => resolveInfoFrom(wrappedReference))
    }

    isSet(): boolean {
        return this.referencesData.length > 0
    }

    @action addDirectly(newTarget: SingleRef<RT>, newResolveInfo: ResolveInfo = null) {
        this.referencesData.push({ target: newTarget, resolveInfo: newResolveInfo })
    }

    @action add(newTarget: SingleRef<RT>, newResolveInfo: ResolveInfo = null) {
        this.insertAtIndex(newTarget, this.getDirectly().length, newResolveInfo)
    }

    @action setAtIndexDirectly(newTarget: SingleRef<RT>, index: number, newResolveInfo: ResolveInfo = null) {
        checkIndex(index, this.referencesData.length, false)
        this.referencesData.splice(index, 1, { target: newTarget, resolveInfo: newResolveInfo })
    }

    @action setAtIndex(newTarget: SingleRef<RT>, index: number, newResolveInfo: ResolveInfo = null) {
        const { target: oldTarget, resolveInfo: oldResolveInfo } = this.referencesData[index]
        if (newTarget === oldTarget) {
            if (newResolveInfo !== oldResolveInfo) {
                this.setAtIndexDirectly(newTarget, index, newResolveInfo)
                this.emitDelta(() => new ReferenceChangedDelta(this.container, this.reference, index, newTarget, newResolveInfo, oldTarget, oldResolveInfo))
            }
        } else {
            this.setAtIndexDirectly(newTarget, index, newResolveInfo)
            this.emitDelta(() => new CompositeDelta([
                new ReferenceDeletedDelta(this.container, this.reference, index, oldTarget, oldResolveInfo),
                new ReferenceAddedDelta(this.container, this.reference, index, newTarget, newResolveInfo)
            ]))
        }
    }

    @action setResolveInfoAtIndex(index: number, newResolveInfo: ResolveInfo = null) {
        this.setAtIndex(this.getDirectly()[index], index, newResolveInfo)
    }

    @action insertAtIndexDirectly(newTarget: SingleRef<RT>, index: number, newResolveInfo: ResolveInfo = null) {
        checkIndex(index, this.referencesData.length, true)
        this.referencesData.splice(index, 0, { target: newTarget, resolveInfo: newResolveInfo })
    }

    @action insertAtIndex(newTarget: SingleRef<RT>, index: number, resolveInfo: ResolveInfo = null) {
        this.insertAtIndexDirectly(newTarget, index, resolveInfo)
        this.emitDelta(() => new ReferenceAddedDelta(this.container, this.reference, index, newTarget, resolveInfo))
    }

    abstract remove(targetToRemove: SingleRef<RT>): void

    @action removeAtIndexDirectly(index: number): SingleRef<RT> {
        checkIndex(index, this.referencesData.length, false)
        const [removed] = this.referencesData.splice(index, 1)
        return removed.target
    }

    /**
     * Moves the reference target at index `oldIndex` to index `newIndex`,
     * without emitting {@link IDelta deltas}.
     * @return the *moved* reference target.
     */
    @action moveDirectly(oldIndex: number, newIndex: number): SingleRef<RT> | undefined {
        checkIndex(oldIndex, this.referencesData.length, false)
        checkIndex(newIndex, this.referencesData.length, false)
        if (oldIndex !== newIndex) {
            const [moved] = this.referencesData.splice(oldIndex, 1)
            this.referencesData.splice(newIndex, 0, moved)
            return moved.target
        }
        return undefined
    }

    /**
     * Moves the reference target at index `oldIndex` to index `newIndex`,
     * emitting {@link IDelta deltas}.
     * *Note* that this move is **not** offset-based,
     * like the `move` method for multi-valued containments.
     */
    @action move(oldIndex: number, newIndex: number) {
        const movedReferenceTarget = this.moveDirectly(oldIndex, newIndex)
        if (movedReferenceTarget !== undefined) {
            const movedResolveInfo = resolveInfoFrom(this.referencesData[newIndex])
            this.emitDelta(() => new CompositeDelta([
                new ReferenceDeletedDelta(this.container, this.reference, oldIndex, movedReferenceTarget, movedResolveInfo),
                new ReferenceAddedDelta(this.container, this.reference, newIndex < oldIndex ? newIndex : newIndex - 1, movedReferenceTarget, movedResolveInfo)
            ]))
        }
    }

}


export class OptionalMultiReferenceValueManager<RT extends Node> extends MultiReferenceValueManager<RT> {

    constructor(reference: Reference, container: INodeBase) {
        super(reference, container)
        this.checkRequired(false)
    }

    @action remove(targetToRemove: SingleRef<RT>) {
        const index = this.referencesData.findIndex(({ target }) => target === targetToRemove)
        if (index > -1) {
            const [deletedReferenceData] = this.referencesData.splice(index, 1)
            this.emitDelta(() => new ReferenceDeletedDelta(this.container, this.reference, index, targetToRemove, resolveInfoFrom(deletedReferenceData)))
        }
    }

}


export class RequiredMultiReferenceValueManager<RT extends Node> extends MultiReferenceValueManager<RT> {

    constructor(reference: Reference, container: INodeBase) {
        super(reference, container)
        this.checkRequired(true)
    }

    get(): MultiRef<RT> {
        const targets = this.getDirectly()
        if (targets.length === 0) {
            this.throwOnReadOfUnset()
        }
        return targets
    }

    @action remove(targetToRemove: SingleRef<RT>) {
        const index = this.referencesData.findIndex(({ target }) => target === targetToRemove)
        if (index > -1) {
            if (this.referencesData.length === 1) {
                this.throwOnUnset()
            }
            const [deletedReferenceData] = this.referencesData.splice(index, 1)
            this.emitDelta(() => new ReferenceDeletedDelta(this.container, this.reference, index, targetToRemove, resolveInfoFrom(deletedReferenceData)))
        }
    }

}

