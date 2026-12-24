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

import { Classifier, isPartition, isUnresolvedReference, ProblemReporter } from "@lionweb/core"
import { LionWebId, OnlyNodesOfLionWebJsonChunk } from "@lionweb/json"
import { action, makeObservable, observable } from "mobx"

import { ILanguageBase, INodeBase, NodeBaseFactory } from "./base-types.js"
import {
    applyDeltaWithLookup,
    DeltaReceiver,
    IDelta,
    maybeAddedNodeOf,
    PartitionAddedDelta,
    PartitionDeletedDelta,
    updateIdMappingWithDelta
} from "./deltas/index.js"
import {
    Deserializer,
    DetailedDeserialization,
    nodeBaseDetailedDeserializerWith,
    UnresolvedReferencesByRefId
} from "./deserializer.js"
import { combinedFactoryFor } from "./factory.js"
import { IdMapping } from "./id-mapping.js"
import { NodeBaseSerializationConfiguration } from "./configuration.js"
import { MultiReferenceValueManager, SingleReferenceValueManager } from "./value-managers/index.js"


const containingRoot = (node: INodeBase): INodeBase => {
    let current = node
    while (current.parent !== undefined) {
        current = current.parent
    }
    return current
}

const participatingParents = (delta: IDelta): INodeBase[] =>
    ["node", "parent", "oldParent", "newParent"]
        .flatMap((key) =>
            // eslint-disable-next-line @typescript-eslint/no-explicit-any
            key in delta ? [(delta as any)[key]] : []
        )

const participatingRoots = (delta: IDelta): INodeBase[] =>
    participatingParents(delta).map(containingRoot)


/**
 * An instance of this class encompasses a complete model (=“forest”), to conveniently encapsulate that.
 * (Essentially, it’s a sort of in-memory repository.)
 */
export class Forest {

    private readonly languageBases: ILanguageBase[]

    private readonly receiveDelta?: DeltaReceiver

    /**
     * The partitions contained in `this` forest.
     */
    readonly partitions: INodeBase[]

    /**
     * The {@link IdMapping ID mapping} mapping to all nodes in any of the partitions in `this` forest from the IDs of those nodes **plus** *unattached* nodes.
     * A node is attached if it’s a partition – i.e., its classifier is marked as a partition –, or if it’s – directly, or indirectly – contained by a partition.
     * This may happen as a result of deleting nodes, or of unattached nodes being deserialized into `this` forest through the `deserializeInto` or `applyDelta[s]` methods.
     */
    readonly idMapping: IdMapping   // We need to expose this to be able to instantiate an EventToDeltaTranslator!

    private unresolvedReferencesById: UnresolvedReferencesByRefId = {}

    /**
     * A {@link NodeBaseFactory factory} for nodes with classifiers from the {@link ILanguageBase language bases} passed during instantiation of `this` forest.
     * This factory method installs the {@link DeltaReceiver} that may be passed during instantiation of `this` forest.
     */
    readonly createNode: NodeBaseFactory

    /**
     * A {@link Deserializer deserializer} that returns roots/partitions together with an ID mapping for all nodes in those.
     * *Note*: this is primarily for internal use — specifically: to create an event-to-delta translator with.
     * (That translator uses type from `delta-protocol-common` so we don’t want to have it here.)
     * Using this method does *not* change `this` forest’s state.
     */
    readonly deserialize: Deserializer<DetailedDeserialization>

    private readonly problemReporter?: ProblemReporter

    constructor(configuration: Omit<NodeBaseSerializationConfiguration, "primitiveValueSerializerRegistry">) {
        const { languageBases, receiveDelta } = configuration
        this.languageBases = languageBases
        this.receiveDelta = receiveDelta
        this.partitions = []
        this.idMapping = new IdMapping({})
        const factory = combinedFactoryFor(
            this.languageBases,
            receiveDelta === undefined
                ? undefined
                : (delta) => {
                    // prevent that changes not involving any actually-registered partition emit deltas:
                    if (participatingRoots(delta).some((root) => this.partitions.indexOf(root) > -1)) {
                        receiveDelta(delta)
                    }
                }
                /*
                 * We want to receive a delta iff the nodes involved are contained in a partition that’s registered as such
                 * _at/before_ the time the delta was emitted.
                 */
        )
        this.createNode = (classifier: Classifier, id: LionWebId) => {
            const node = factory(classifier, id)
            this.idMapping.updateWith(node)
            this.resolveUnresolvedReferencesWith(node)
            return node
        }
        this.deserialize = nodeBaseDetailedDeserializerWith(configuration)
        this.problemReporter = configuration.problemReporter
    }

    private resolveUnresolvedReferencesWith = (target: INodeBase) => {
        if (target.id in this.unresolvedReferencesById) {
            for (const installation of this.unresolvedReferencesById[target.id]) {
                const [resolveInfo, coordinates] = installation
                const { container, link, index } = coordinates
                const valueManager = container.getReferenceValueManager(link)
                if (valueManager instanceof SingleReferenceValueManager) {
                    if (index > 0 && this.problemReporter !== undefined) {
                        this.problemReporter.reportProblem(
                            `unexpected index ${index} for a pending "${link.name}" reference on the node with ID="${container.id}": the reference is single-valued, so only index 0 is possible - ignoring the index`
                        )
                    }
                    const currentValue = valueManager.getDirectly()
                    if (isUnresolvedReference(currentValue)) {
                        if (currentValue.targetId === target.id && currentValue.resolveInfo === resolveInfo) {
                            valueManager.setDirectly(target, resolveInfo)
                            continue
                        } else if (this.problemReporter !== undefined) {
                            this.problemReporter.reportProblem(
                                `couldn't resolve the pending "${link.name}" reference on the node with ID="${container.id}": the node with ID="${target.id}" was added, but the installed unresolved reference (targetId="${currentValue.targetId}", resolveInfo="${currentValue.resolveInfo}") doesn't match the pending resolveInfo="${resolveInfo}" - leaving the reference unresolved`
                            )
                        }
                    }
                } else if (valueManager instanceof MultiReferenceValueManager) {
                    const currentValue = valueManager.getDirectly()[index]
                    if (isUnresolvedReference(currentValue)) {
                        if (currentValue.targetId === target.id && currentValue.resolveInfo === resolveInfo) {
                            valueManager.setAtIndexDirectly(target, index, resolveInfo)
                            continue
                        } else if (this.problemReporter !== undefined) {
                            this.problemReporter.reportProblem(
                                `couldn't resolve the pending "${link.name}" reference at index ${index} on the node with ID="${container.id}": the node with ID="${target.id}" was added, but the installed unresolved reference (targetId="${currentValue.targetId}", resolveInfo="${currentValue.resolveInfo}") doesn't match the pending resolveInfo="${resolveInfo}" - leaving the reference unresolved`
                            )
                        }
                    }
                } else {
                    throw new Error(`couldn’t obtain reference value manager for reference "${link.name}" on node with ID="${container.id}" and classifier "${container.classifier.name}" of language "${container.classifier.language.name}"`)
                }
            }
            delete this.unresolvedReferencesById[target.id]
        }
    }

    private resolveUnresolvedReferencesWithAllNodesFrom = (target: INodeBase) => {
        this.resolveUnresolvedReferencesWith(target)
        for (const child of target.children) {
            this.resolveUnresolvedReferencesWithAllNodesFrom(child)
        }
    }

    private mergeUnresolveds = (newUnresolvedReferencesByRefId: UnresolvedReferencesByRefId) => {
        for (const [refId, installations] of Object.entries(newUnresolvedReferencesByRefId)) {
            if (!(refId in this.unresolvedReferencesById)) {
                this.unresolvedReferencesById[refId] = []
            }
            this.unresolvedReferencesById[refId].push(...installations)
        }
    }

    private emitDelta = (thunk: () => IDelta) => {
        if (this.receiveDelta) {
            this.receiveDelta(thunk())
        }
    }

    /**
     * Adds the given `partition` to the partitions of `this` forest – provided it’s not already part of it –,
     * and emits the corresponding {@link PartitionAddedDelta}.
     */
    addPartition = (partition: INodeBase) => {
        if (!isPartition(partition.classifier)) {
            throw new Error(`node with ID ${partition.id} is a ${partition.classifier.name} which is not a <<partition>> concept`)
        }
        if (this.partitions.indexOf(partition) === -1) {
            this.partitions.push(partition)
            this.idMapping.updateWith(partition)
            this.resolveUnresolvedReferencesWithAllNodesFrom(partition)
            this.emitDelta(() => new PartitionAddedDelta(partition))
        } // else: ignore; already done
    }

    /**
     * Deletes the indicated `partition` from the partitions of `this` forest – provided it’s part of it –,
     * and emits the corresponding {@link PartitionDeletedDelta}.
     */
    deletePartition = (partition: INodeBase) => {
        const index = this.partitions.indexOf(partition)
        if (index > -1) {
            this.partitions.splice(index, 1)
            this.emitDelta(() => new PartitionDeletedDelta(partition))
        } else {
            throw new Error(`node with id "${partition.id}" is not an added partition`)
        }
    }

    /**
     * Deserializes the given `serializationChunk` and adds any partitions in it to the partitions of `this` forest.
     * It also updates the ID mapping, including with mappings for deserialized unattached nodes.
     * The `serializationChunk` only needs to contain the `nodes` field, but not the `serializationFormationVersion` and `languages` fields.
     */
    deserializeInto = (serializationChunk: OnlyNodesOfLionWebJsonChunk): INodeBase[] => {
        const { roots: newRoots, idMapping: newIdMapping, unresolvedReferencesByRefId: newUnresolvedReferencesByRefId } = this.deserialize(serializationChunk, this.idMapping)
        this.partitions.push(...newRoots.filter((newRoot) => isPartition(newRoot.classifier)))
        for (const target of newIdMapping.nodes as INodeBase[]) {
            /*
             * This cast is safe, because the class-core deserializer can only instantiate new [I]NodeBase-s,
             * and only new instances end up in newIdMapping.
             */
            this.resolveUnresolvedReferencesWith(target)
        }
        this.idMapping.mergeIn(newIdMapping)    // also merge in new unattached, non-partition roots
        this.mergeUnresolveds(newUnresolvedReferencesByRefId)
        return newRoots
    }

    /**
     * Applies the given `delta`, taking care of updating the state of the internal ID mapping.
     */
    applyDelta = (delta: IDelta) => {
        applyDeltaWithLookup(this.idMapping, delta, () => this.partitions)
        updateIdMappingWithDelta(this.idMapping, delta)
        const addedNode = maybeAddedNodeOf(delta)
        if (addedNode !== undefined) {
            this.resolveUnresolvedReferencesWithAllNodesFrom(addedNode)
        }
    }

    /**
     * Applies the given `deltas`, taking care of updating the state of the internal ID mapping.
     */
    applyDeltas = (deltas: IDelta[]) => {
        for (const delta of deltas) {
            this.applyDelta(delta)
        }
    }

}


/**
 * “Mobx-ified” version of the {@link Forest} class.
 */
export class ObservableForest extends Forest {

    constructor(configuration: Omit<NodeBaseSerializationConfiguration, "primitiveValueSerializerRegistry">) {
        super(configuration)
        makeObservable(
            this,
            {
                partitions: observable,
                addPartition: action,
                deserializeInto: action,
                applyDelta: action,
                applyDeltas: action
            }
        )
    }

}
// (but also see: https://mobx.js.org/subclassing.html)

