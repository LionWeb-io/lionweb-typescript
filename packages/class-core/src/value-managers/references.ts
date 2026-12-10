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

    @action set(newTarget: SingleRef<RT> | undefined, resolveInfo?: string) {
        const oldTarget = this.getDirectly()
        if (oldTarget === newTarget) {
            // do nothing as nothing changes
            return
        }
        if (newTarget === undefined) {
            this.throwOnUnset()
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


export abstract class MultiReferenceValueManager<RT extends Node> extends ReferenceValueManager<RT> {

    protected constructor(reference: Reference, container: INodeBase) {
        super(reference, container)
        this.checkMultiple(true)
    }

    protected readonly wrappedReferences = observable.array<WrappedReference<RT>>([], { deep: false })

    getDirectly(): MultiRef<RT> {
        return this.wrappedReferences
            .map((wrappedRef) => wrappedRef.target) as MultiRef<RT>
    }

    get(): MultiRef<RT> {
        return this.getDirectly().slice()  // make defensive copy
    }

    getResolveInfos(): (string | undefined)[] {
        return this.wrappedReferences
            .map((wrappedReference) => resolveInfoFrom(wrappedReference))
    }

    isSet(): boolean {
        return this.wrappedReferences.length > 0
    }

    @action addDirectly(newTarget: SingleRef<RT>, resolveInfo?: string) {
        this.wrappedReferences.push({ target: newTarget, resolveInfo })
    }

    @action add(newTarget: SingleRef<RT>, resolveInfo?: string) {
        this.insertAtIndex(newTarget, this.getDirectly().length, resolveInfo)
    }

    @action insertAtIndexDirectly(newTarget: SingleRef<RT>, index: number, resolveInfo?: string) {
        checkIndex(index, this.wrappedReferences.length, true)
        this.wrappedReferences.splice(index, 0, { target: newTarget, resolveInfo })
    }

    @action insertAtIndex(newTarget: SingleRef<RT>, index: number, resolveInfo?: string) {
        this.insertAtIndexDirectly(newTarget, index, resolveInfo)
        this.emitDelta(() => new ReferenceAddedDelta(this.container, this.reference, index, newTarget))
    }

    @action replaceAtIndexDirectly(newTarget: SingleRef<RT>, index: number, resolveInfo?: string) {
        checkIndex(index, this.wrappedReferences.length, false)
        this.wrappedReferences.splice(index, 1, { target: newTarget, resolveInfo })
    }

    @action removeDirectly(targetToRemove: SingleRef<RT>): number {
        const index = this.wrappedReferences.findIndex(({ target }) => target === targetToRemove)
        if (index > -1) {
            this.wrappedReferences.splice(index, 1)
        }
        return index
    }

    abstract remove(targetToRemove: SingleRef<RT>): void

    @action removeAtIndexDirectly(index: number): SingleRef<RT> {
        checkIndex(index, this.wrappedReferences.length, false)
        const [removed] = this.wrappedReferences.splice(index, 1)
        return removed.target
    }

    @action moveDirectly(oldIndex: number, newIndex: number): SingleRef<RT> | undefined {
        checkIndex(oldIndex, this.wrappedReferences.length, false)
        checkIndex(newIndex, this.wrappedReferences.length, false)
        if (oldIndex !== newIndex) {
            const [moved] = this.wrappedReferences.splice(oldIndex, 1)
            this.wrappedReferences.splice(newIndex, 0, moved)
            return moved.target
        }
        return undefined
    }

    @action move(oldIndex: number, newIndex: number) {
        const moved = this.moveDirectly(oldIndex, newIndex)
        if (moved !== undefined) {
            this.emitDelta(() => new CompositeDelta([
                new ReferenceDeletedDelta(this.container, this.reference, oldIndex, moved),
                new ReferenceAddedDelta(this.container, this.reference, newIndex < oldIndex ? newIndex : newIndex - 1, moved)
            ]))
        }
    }

    @action moveAndReplaceDirectly(oldIndex: number, newIndex: number) {
        checkIndex(oldIndex, this.wrappedReferences.length, false)
        checkIndex(newIndex, this.wrappedReferences.length, false)
        if (oldIndex !== newIndex) {
            this.wrappedReferences.splice(newIndex, 1, this.wrappedReferences[oldIndex])
            this.wrappedReferences.splice(oldIndex, 1)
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
        const index = this.wrappedReferences.findIndex(({ target }) => target === targetToRemove)
        if (index > -1) {
            if (this.wrappedReferences.length === 1) {
                this.throwOnUnset()
            }
            this.wrappedReferences.splice(index, 1)
            this.emitDelta(() => new ReferenceDeletedDelta(this.container, this.reference, index, targetToRemove))
        }
    }

}

