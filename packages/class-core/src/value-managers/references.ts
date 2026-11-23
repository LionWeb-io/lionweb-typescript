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

import { isUnresolvedReference, MultiRef, Node, Reference, SingleRef } from "@lionweb/core"
import { action, observable } from "mobx"

import { INodeBase } from "../base-types.js"
import { CompositeDelta, ReferenceAddedDelta, ReferenceChangedDelta, ReferenceDeletedDelta } from "../deltas/index.js"
import { checkIndex, FeatureValueManager } from "./base.js"


/**
 * *Internal* representation of a reference.
 */
type WrappedReference<RT extends Node> = {
    target: SingleRef<RT>
    /**
     * The `resolveInfo` value in case `ref` is either a proper reference or a {@link referenceToSet}.
     */
    resolveInfo?: string
}

const resolveInfoFrom = <RT extends Node>(wrappedRef?: WrappedReference<RT>): string | undefined =>
    wrappedRef === undefined
        ? undefined
        : (
            isUnresolvedReference(wrappedRef.target)
                ? wrappedRef.target.resolveInfo
                : wrappedRef.resolveInfo
        )


/**
 * An instance manages the value of a particular reference feature on a particular instance of a classifier.
 */
export abstract class ReferenceValueManager<RT extends Node> extends FeatureValueManager<Reference> {

    get reference(): Reference {
        return this.feature
    }

    abstract getDirectly(): (SingleRef<RT> | undefined) | (MultiRef<RT> | undefined)

    /**
     * Adds the given target to the reference, optionally setting the associated `resolveInfo` value.
     * For a single-valued reference, this replaces an already-present target.
     * **Note**: this method predominantly exists for the benefit of the deserializer and duplicator!
     */
    abstract addDirectly(newTarget: SingleRef<RT> | undefined, resolveInfo?: string): void

}


export abstract class SingleReferenceValueManager<RT extends Node> extends ReferenceValueManager<RT> {

    protected constructor(reference: Reference, container: INodeBase) {
        super(reference, container)
        this.checkMultiple(false)
    }

    private readonly wrappedReference = observable.box<WrappedReference<RT>>(undefined, {deep: false})

    getDirectly(): SingleRef<RT> | undefined {
        return this.wrappedReference.get()?.target
    }

    getResolveInfo(): string | undefined {
        return resolveInfoFrom(this.wrappedReference.get())
    }

    isSet(): boolean {
        return this.wrappedReference.get() !== undefined
    }

    @action setDirectly(newTarget: undefined | SingleRef<RT>, resolveInfo?: string) {
        this.wrappedReference.set(newTarget === undefined ? undefined : { target: newTarget, resolveInfo })
    }

    @action addDirectly(newTarget: SingleRef<RT>, resolveInfo?: string) {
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

    @action set(newTarget: SingleRef<RT> | undefined, resolveInfo?: string) {
        const oldTarget = this.getDirectly()
        if (oldTarget === newTarget) {
            // do nothing as nothing changes
            return
        }
        if (newTarget === undefined) {
            this.setDirectly(undefined, resolveInfo)
            if (oldTarget === undefined) {
                // (nothing)
            } else {
                this.emitDelta(() => new ReferenceDeletedDelta(this.container, this.reference, 0, oldTarget))
            }
        } else {
            this.setDirectly(newTarget, resolveInfo)
            if (oldTarget === undefined) {
                this.emitDelta(() => new ReferenceAddedDelta(this.container, this.reference, 0, newTarget))
            } else {
                this.emitDelta(() => new ReferenceChangedDelta(this.container, this.reference, 0, newTarget, oldTarget))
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

    @action set(newTarget: SingleRef<RT> | undefined) {
        const oldTarget = this.getDirectly()
        if (oldTarget === newTarget) {
            // do nothing as nothing changes
            return
        }
        if (newTarget === undefined) {
            this.throwOnUnset()
        } else {
            this.setDirectly(newTarget)
            if (oldTarget === undefined) {
                this.emitDelta(() => new ReferenceAddedDelta(this.container, this.reference, 0, newTarget))
            } else {
                this.emitDelta(() => new ReferenceChangedDelta(this.container, this.reference, 0, newTarget, oldTarget))
            }
        }
    }

}


export abstract class MultiReferenceValueManager<RT extends Node> extends ReferenceValueManager<RT> {

    protected constructor(reference: Reference, container: INodeBase) {
        super(reference, container)
        this.checkMultiple(true)
    }

    private readonly targets = observable.array<SingleRef<RT>>([], {deep: false})

    getDirectly(): MultiRef<RT> {
        return this.targets
    }

    get(): MultiRef<RT> {
        return this.getDirectly().slice()  // make defensive copy
    }

    isSet(): boolean {
        return this.targets.length > 0
    }

    @action addDirectly(newTarget: SingleRef<RT>) {
        this.targets.push(newTarget)
    }

    @action add(newTarget: SingleRef<RT>) {
        this.insertAtIndex(newTarget, this.getDirectly().length)
    }

    @action insertAtIndexDirectly(newTarget: SingleRef<RT>, index: number) {
        checkIndex(index, this.targets.length, true)
        this.targets.splice(index, 0, newTarget)
    }

    @action insertAtIndex(newTarget: SingleRef<RT>, index: number) {
        this.insertAtIndexDirectly(newTarget, index)
        this.emitDelta(() => new ReferenceAddedDelta(this.container, this.reference, index, newTarget))
    }

    @action removeDirectly(targetToRemove: SingleRef<RT>): number {
        const targets = this.getDirectly()
        const index = targets.findIndex((target) => target === targetToRemove)
        if (index > -1) {
            targets.splice(index, 1)
        }
        return index
    }

    abstract remove(targetToRemove: SingleRef<RT>): void

    @action removeAtIndexDirectly(index: number): SingleRef<RT> {
        checkIndex(index, this.targets.length, false)
        return this.targets.splice(index, 1)[0]
    }

    @action moveDirectly(oldIndex: number, newIndex: number): SingleRef<RT> | undefined {
        checkIndex(oldIndex, this.targets.length, false)
        checkIndex(newIndex, this.targets.length, false)
        if (oldIndex !== newIndex) {
            const [target] = this.targets.splice(oldIndex, 1)
            this.targets.splice(newIndex, 0, target)
            return target
        }
        return undefined
    }

    @action move(oldIndex: number, newIndex: number) {
        const target = this.moveDirectly(oldIndex, newIndex)
        if (target !== undefined) {
            this.emitDelta(() => new CompositeDelta([
                new ReferenceDeletedDelta(this.container, this.reference, oldIndex, target),
                new ReferenceAddedDelta(this.container, this.reference, newIndex < oldIndex ? newIndex : newIndex - 1, target)
            ]))
        }
    }

    @action moveAndReplaceDirectly(oldIndex: number, newIndex: number) {
        checkIndex(oldIndex, this.targets.length, false)
        checkIndex(newIndex, this.targets.length, false)
        if (oldIndex !== newIndex) {
            this.targets.splice(newIndex, 1, this.targets[oldIndex])
            this.targets.splice(oldIndex, 1)
        }
    }

}


export class OptionalMultiReferenceValueManager<RT extends Node> extends MultiReferenceValueManager<RT> {

    constructor(reference: Reference, container: INodeBase) {
        super(reference, container)
        this.checkRequired(false)
    }

    @action remove(targetToRemove: SingleRef<RT>) {
        const index = this.removeDirectly(targetToRemove)
        if (index > -1) {
            this.emitDelta(() => new ReferenceDeletedDelta(this.container, this.reference, index, targetToRemove))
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
        const targets = this.getDirectly()
        const index = targets.findIndex((target) => target === targetToRemove)
        if (index > -1) {
            if (targets.length === 1) {
                this.throwOnUnset()
            }
            targets.splice(index, 1)
            this.emitDelta(() => new ReferenceDeletedDelta(this.container, this.reference, index, targetToRemove))
        }
    }

}

