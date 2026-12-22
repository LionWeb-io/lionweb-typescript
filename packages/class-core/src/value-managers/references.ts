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
     * The `resolveInfo` value.
     * Invariant: if `ref` is an unresolved reference,
     * the `resolveInfo` of that and this value should be the same!
     */
    resolveInfo: ResolveInfo
}


/**
 * An instance manages the value of a particular reference feature on a particular instance of a classifier.
 *
 * @typeParam RT = **r**eference(d) **t**ype
 */
export abstract class ReferenceValueManager<RT extends Node> extends FeatureValueManager<Reference> {

    /**
     * The managed reference feature.
     */
    protected get reference(): Reference {
        return this.feature
    }

    /**
     * Returns the current target(s) of the reference.
     */
    abstract getDirectly(): (SingleRef<RT> | undefined) | MultiRef<RT>

    /**
     * Adds the given target to the reference, optionally setting the associated `resolveInfo` value.
     * For a single-valued reference, this replaces an already-present target.
     * **Note**: this method predominantly exists for the benefit of the deserializer and duplicator!
     */
    abstract addDirectly(newTarget: SingleRef<RT>, resolveInfo: ResolveInfo): void

}


/**
 * Checks the invariant on a (target, `resolveInfo`) pair: for an unresolved target, both `resolveInfo`s must be equal.
 */
const checkReferenceDataInvariant = <RT extends Node>(referenceData: ReferenceData<RT>) => {
    if (isUnresolvedReference(referenceData.target)) {
        if (referenceData.target.resolveInfo !== referenceData.resolveInfo) {
            throw new Error(`expected resolveInfo="${referenceData.resolveInfo}" in ReferenceData to be equal to resolveInfo="${referenceData.target.resolveInfo}" of unresolved reference`)
        }
    }
    return referenceData
}


/**
 * An instance manages the value of a particular single-valued reference feature on a particular instance of a classifier.
 */
export abstract class SingleReferenceValueManager<RT extends Node> extends ReferenceValueManager<RT> {

    protected constructor(reference: Reference, container: INodeBase) {
        super(reference, container)
        this.checkMultiple(false)
    }

    protected readonly referenceData = observable.box<ReferenceData<RT>>(undefined, { deep: false })

    /**
     * Returns the current target, or `undefined` if unset.
     */
    getDirectly(): SingleRef<RT> | undefined {
        return this.referenceData.get()?.target
    }

    /**
     * Returns the stored `resolveInfo`, or `undefined` if unset.
     */
    getResolveInfoDirectly(): ResolveInfo | undefined {
        return this.referenceData.get()?.resolveInfo
    }

    /**
     * Returns whether a target is set.
     */
    isSet(): boolean {
        return this.referenceData.get() !== undefined
    }

    /**
     * Unsets the reference, without emitting a delta.
     */
    @action unsetDirectly() {
        this.referenceData.set(undefined)
    }

    /**
     * Unsets the reference (emitting a delta; see the concrete classes).
     */
    abstract unset(): void

    /**
     * Sets the target and `resolveInfo`, without emitting a delta.
     */
    @action setDirectly(newTarget: SingleRef<RT>, newResolveInfo: ResolveInfo) {
        this.referenceData.set(checkReferenceDataInvariant({ target: newTarget, resolveInfo: newResolveInfo }))
    }

    /**
     * Sets the target (replacing any present one) and `resolveInfo`, without emitting a delta.
     */
    @action addDirectly(newTarget: SingleRef<RT>, resolveInfo: ResolveInfo) {
        this.setDirectly(newTarget, resolveInfo)
    }

    /**
     * Sets the target and `resolveInfo`, emitting a delta if the target changed.
     */
    @action set(newTarget: SingleRef<RT>, newResolveInfo: ResolveInfo) {
        const oldReferenceData = this.referenceData.get()
        const oldTarget = oldReferenceData?.target
        if (oldTarget !== newTarget) {
            this.setDirectly(newTarget, newResolveInfo)
            if (oldReferenceData === undefined) {
                this.emitDelta(() => new ReferenceAddedDelta(this.container, this.reference, 0, newTarget, newResolveInfo))
            } else {
                this.emitDelta(() => new ReferenceChangedDelta(this.container, this.reference, 0, newTarget, newResolveInfo, oldReferenceData.target, oldReferenceData.resolveInfo))
            }
        }
    }

    /**
     * Sets the `resolveInfo`, emitting a `ReferenceChangedDelta` if it changed; throws if the reference is unset.
     */
    @action setResolveInfo(newResolveInfo: ResolveInfo) {
        const oldReferenceData = this.referenceData.get()
        if (oldReferenceData === undefined) {
            throw new Error(`can’t set resolveInfo on an unset reference`)
        }
        if (oldReferenceData.resolveInfo !== newResolveInfo) {
            this.emitDelta(() => new ReferenceChangedDelta(this.container, this.reference, 0, oldReferenceData.target, newResolveInfo, oldReferenceData.target, oldReferenceData.resolveInfo))
        }
        oldReferenceData.resolveInfo = newResolveInfo
        if (isUnresolvedReference(oldReferenceData.target)) {
            oldReferenceData.target.resolveInfo = newResolveInfo
        }
    }

}


/**
 * An instance manages the value of a particular optional (`0..1`) single-valued reference feature on a particular instance of a classifier.
 */
export class OptionalSingleReferenceValueManager<RT extends Node> extends SingleReferenceValueManager<RT> {

    constructor(reference: Reference, container: INodeBase) {
        super(reference, container)
        this.checkRequired(false)
    }

    /**
     * Returns the target, or `undefined` if unset.
     */
    get(): SingleRef<RT> | undefined {
        return this.getDirectly()
    }

    /**
     * Unsets the reference, emitting a `ReferenceDeletedDelta` if it was set.
     */
    @action unset() {
        const referenceData = this.referenceData.get()
        if (referenceData !== undefined) {
            this.emitDelta(() => new ReferenceDeletedDelta(this.container, this.reference, 0, referenceData.target, referenceData.resolveInfo))
        }
        this.unsetDirectly()
    }

}


/**
 * An instance manages the value of a particular required (`1`) single-valued reference feature on a particular instance of a classifier.
 */
export class RequiredSingleReferenceValueManager<RT extends Node> extends SingleReferenceValueManager<RT> {

    constructor(reference: Reference, container: INodeBase) {
        super(reference, container)
        this.checkRequired(true)
    }

    /**
     * Returns the target; throws if unset.
     */
    get(): SingleRef<RT> {
        const target = this.getDirectly()
        if (target === undefined) {
            this.throwOnReadOfUnset()
        }
        return target
    }

    /**
     * Throws: a required reference can't be unset.
     */
    @action unset() {
        this.throwOnUnset()
    }

}


/**
 * An instance manages the value of a particular multi-valued reference feature on a particular instance of a classifier.
 */
export abstract class MultiReferenceValueManager<RT extends Node> extends ReferenceValueManager<RT> {

    protected constructor(reference: Reference, container: INodeBase) {
        super(reference, container)
        this.checkMultiple(true)
    }

    protected readonly referencesData = observable.array<ReferenceData<RT>>([], { deep: false })

    /**
     * Returns the current targets.
     */
    getDirectly(): MultiRef<RT> {
        return this.referencesData
            .map((wrappedRef) => wrappedRef.target) as MultiRef<RT>
    }

    /**
     * Returns a defensive copy of the current targets.
     */
    get(): MultiRef<RT> {
        return this.getDirectly().slice()  // make defensive copy
    }

    /**
     * Returns the stored `resolveInfo`s, in target order.
     */
    getResolveInfosDirectly(): ResolveInfo[] {
        return this.referencesData
            .map((wrappedReference) => wrappedReference.resolveInfo)
    }

    /**
     * Returns whether there's at least one target.
     */
    isSet(): boolean {
        return this.referencesData.length > 0
    }

    /**
     * Appends the target and `resolveInfo`, without emitting a delta.
     */
    @action addDirectly(newTarget: SingleRef<RT>, newResolveInfo: ResolveInfo) {
        this.referencesData.push(checkReferenceDataInvariant({ target: newTarget, resolveInfo: newResolveInfo }))
    }

    /**
     * Appends the target, emitting a `ReferenceAddedDelta`.
     */
    @action add(newTarget: SingleRef<RT>, newResolveInfo: ResolveInfo) {
        this.insertAtIndex(newTarget, this.getDirectly().length, newResolveInfo)
    }

    /**
     * Replaces the entry at `index`, without emitting a delta.
     */
    @action setAtIndexDirectly(newTarget: SingleRef<RT>, index: number, newResolveInfo: ResolveInfo) {
        checkIndex(index, this.referencesData.length, false)
        this.referencesData.splice(index, 1, checkReferenceDataInvariant({ target: newTarget, resolveInfo: newResolveInfo }))
    }

    /**
     * Replaces the entry at `index`, emitting delta(s).
     */
    @action setAtIndex(newTarget: SingleRef<RT>, index: number, newResolveInfo: ResolveInfo) {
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

    /**
     * Sets the `resolveInfo` at `index`, emitting a `ReferenceChangedDelta` if it changed.
     */
    @action setResolveInfoAtIndex(index: number, newResolveInfo: ResolveInfo) {
        this.setAtIndex(this.getDirectly()[index], index, newResolveInfo)
    }

    /**
     * Inserts the entry at `index`, without emitting a delta.
     */
    @action insertAtIndexDirectly(newTarget: SingleRef<RT>, index: number, newResolveInfo: ResolveInfo) {
        checkIndex(index, this.referencesData.length, true)
        this.referencesData.splice(index, 0, checkReferenceDataInvariant({ target: newTarget, resolveInfo: newResolveInfo }))
    }

    /**
     * Inserts the entry at `index`, emitting a `ReferenceAddedDelta`.
     */
    @action insertAtIndex(newTarget: SingleRef<RT>, index: number, resolveInfo: ResolveInfo) {
        this.insertAtIndexDirectly(newTarget, index, resolveInfo)
        this.emitDelta(() => new ReferenceAddedDelta(this.container, this.reference, index, newTarget, resolveInfo))
    }

    /**
     * Removes the given target, emitting a delta (see the concrete classes).
     */
    abstract remove(targetToRemove: SingleRef<RT>): void

    /**
     * Removes and returns the target at `index`, without emitting a delta.
     */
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
            const movedResolveInfo = this.referencesData[newIndex].resolveInfo
            this.emitDelta(() => new CompositeDelta([
                new ReferenceDeletedDelta(this.container, this.reference, oldIndex, movedReferenceTarget, movedResolveInfo),
                new ReferenceAddedDelta(this.container, this.reference, newIndex < oldIndex ? newIndex : newIndex - 1, movedReferenceTarget, movedResolveInfo)
            ]))
        }
    }

}


/**
 * An instance manages the value of a particular optional (`0..*`) multi-valued reference feature on a particular instance of a classifier.
 */
export class OptionalMultiReferenceValueManager<RT extends Node> extends MultiReferenceValueManager<RT> {

    constructor(reference: Reference, container: INodeBase) {
        super(reference, container)
        this.checkRequired(false)
    }

    /**
     * Removes the given target if present, emitting a `ReferenceDeletedDelta`.
     */
    @action remove(targetToRemove: SingleRef<RT>) {
        const index = this.referencesData.findIndex(({ target }) => target === targetToRemove)
        if (index > -1) {
            const [deletedReferenceData] = this.referencesData.splice(index, 1)
            this.emitDelta(() => new ReferenceDeletedDelta(this.container, this.reference, index, targetToRemove, deletedReferenceData.resolveInfo))
        }
    }

}


/**
 * An instance manages the value of a particular required (`1..*`) multi-valued reference feature on a particular instance of a classifier.
 */
export class RequiredMultiReferenceValueManager<RT extends Node> extends MultiReferenceValueManager<RT> {

    constructor(reference: Reference, container: INodeBase) {
        super(reference, container)
        this.checkRequired(true)
    }

    /**
     * Returns the targets; throws if empty.
     */
    get(): MultiRef<RT> {
        const targets = this.getDirectly()
        if (targets.length === 0) {
            this.throwOnReadOfUnset()
        }
        return targets
    }

    /**
     * Removes the given target, emitting a delta; throws when removing the last target.
     */
    @action remove(targetToRemove: SingleRef<RT>) {
        const index = this.referencesData.findIndex(({ target }) => target === targetToRemove)
        if (index > -1) {
            if (this.referencesData.length === 1) {
                this.throwOnUnset()
            }
            const [deletedReferenceData] = this.referencesData.splice(index, 1)
            this.emitDelta(() => new ReferenceDeletedDelta(this.container, this.reference, index, targetToRemove, deletedReferenceData.resolveInfo))
        }
    }

}

