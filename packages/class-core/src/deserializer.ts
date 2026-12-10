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
    Classifier,
    completeSerializationConfigurationWithDefaults,
    Containment,
    LinkSettingCoordinates,
    MemoisingSymbolTable,
    Property,
    Reference,
    UnresolvedReference
} from "@lionweb/core"
import { LionWebId, LionWebJsonNode, LionWebJsonReferenceTarget, OnlyNodesOfLionWebJsonChunk } from "@lionweb/json"
import { byIdMap, keepDefineds } from "@lionweb/ts-utils"

import { INodeBase } from "./base-types.js"
import { nodeBasePropertyValueDeserializerWith, NodeBaseSerializationConfiguration } from "./configuration.js"
import { IdMapping } from "./id-mapping.js"
import { combinedLanguageBaseLookupFor } from "./factory.js"


/**
 * A type for deserializer functions that are parametrized in their return type.
 */
export type Deserializer<T> = (
    /**
     * The {@link LionWebJsonChunk serialization chunk} to deserialize.
     * **Note** that we only need the nodes for deserialization, hence the use of the {@link OnlyNodesOfLionWebJsonChunk}.
     */
    serializationChunk: OnlyNodesOfLionWebJsonChunk,
    /**
     * The {@link IdMapping ID mapping} of existing nodes that the given `serializationChunk` may link to.
     */
    idMapping?: IdMapping
) => T


/**
 * A (tuple) type to indicate an unresolved reference,
 * consisting of the reference data in the chunk,
 * and {@link LinkSettingCoordinates coordinates} for the reference to resolve.
 */
export type UnresolvedReferenceData = [ resolveInfo: string | undefined, coordinates: LinkSettingCoordinates<Reference, INodeBase> ]

/**
 * Convenience type for maps ID &rarr; data w.r.t. unresolved reference**s**.
 */
export type UnresolvedReferencesById = Record<LionWebId, UnresolvedReferenceData[]>

/**
 * A quasi-tuple of the deserialized nodes and roots (both of type {@link INodeBase}) of a model,
 * and its {@link IdMapping} instance.
 */
export type DetailedDeserialization = {

    /**
     * All nodes deserialized by a {@link Deserializer}.
     */
    nodes: INodeBase[],

    /**
     * All root nodes among the deserialized {@link nodes}.
     * A node is a root node if its serialization did not declare a parent.
     * *Note* that the parent of a root node might not be actually resolved during this deserialization.
     */
    roots: INodeBase[],

    /**
     * A {@link IdMapping} corresponding to {@link nodes}.
     */
    idMapping: IdMapping

    /**
     * The references that weren’t resolvable —
     *  either to a node that should be in the chunk to deserialize,
     *  or one managed by the {@link IdMapping} instance.
     * The references are given as a map ID-of-unresolved-target &rarr; data to resolve with.
     */
    unresolvedReferencesByRefId: UnresolvedReferencesById

}


// internal convenience types:

type ContainmentsToInstall = [ node: INodeBase, containment: Containment, childrenIds: LionWebId[] ]

type ReferencesToInstall = [ node: INodeBase, reference: Reference, targets: LionWebJsonReferenceTarget[] ]

type AnnotationsToInstall = [ node: INodeBase, annotationsIds: LionWebId[] ]


/**
 * @return a {@link Deserializer} function that returns a {@link DetailedDeserialization}.
 * @param configuration a {@link DeserializerConfiguration configuration object} for the deserializer.
 */
export const nodeBaseDetailedDeserializerWith = (configuration: Omit<NodeBaseSerializationConfiguration, "primitiveValueSerializerRegistry">): Deserializer<DetailedDeserialization> => {
    const propertyValueDeserializer = nodeBasePropertyValueDeserializerWith(configuration)
    const { languageBases, receiveDelta } = configuration
    const languageBaseFor = combinedLanguageBaseLookupFor(configuration.languageBases)
    const { lionWebVersion, problemReporter } = completeSerializationConfigurationWithDefaults(configuration)

    const symbolTable = new MemoisingSymbolTable(languageBases.map(({ language }) => language))

    return (serializationChunk, idMapping): DetailedDeserialization => {

        const containmentsToInstall: ContainmentsToInstall[] = []
        const referencesToInstall: ReferencesToInstall[] = []
        const unresolvedReferencesByRefId: UnresolvedReferencesById = {}
        const annotationsToInstall: AnnotationsToInstall[] = []

        const createNode = ({ id, classifier: classifierMetaPointer, properties, containments, references, annotations }: LionWebJsonNode): (INodeBase | undefined) => {
            const languageMessage = `language ${classifierMetaPointer.language} (${classifierMetaPointer.version})`
            const classifier = symbolTable.entityMatching(classifierMetaPointer)
            if (classifier === undefined || !(classifier instanceof Classifier)) {
                problemReporter.reportProblem(`can't deserialize node with id=${id}: can't find the classifier with key ${classifierMetaPointer.key} in ${languageMessage} - skipping`)
                return undefined
            }

            const node = languageBaseFor(classifier.language).factory(receiveDelta)(classifier, id)

            for (const { property: propertyMetaPointer, value } of properties) {
                const feature = symbolTable.featureMatching(classifierMetaPointer, propertyMetaPointer)
                if (feature === undefined) {
                    problemReporter.reportProblem(`can't deserialize value for feature with key ${propertyMetaPointer.key} in ${languageMessage}: feature not found on classifier ${classifierMetaPointer.key} in language (${classifierMetaPointer.language}, ${classifierMetaPointer.version}) - skipping`)
                } else if (feature instanceof Property) {
                    node.getPropertyValueManager(feature).setDirectly(value === null ? undefined : propertyValueDeserializer(feature, value))
                } else {
                    problemReporter.reportProblem(`can't deserialize value for feature with key ${propertyMetaPointer.key} in ${languageMessage}: feature is not a property - skipping`)
                }
            }

            for (const { containment: containmentMetaPointer, children } of containments) {
                const containment = symbolTable.featureMatching(classifierMetaPointer, containmentMetaPointer)
                if (containment === undefined) {
                    problemReporter.reportProblem(`can't deserialize value for feature with key ${containmentMetaPointer.key} in ${languageMessage}: feature not found on classifier ${classifierMetaPointer.key} in language (${classifierMetaPointer.language}, ${classifierMetaPointer.version}) - skipping`)
                } else if (containment instanceof Containment) {
                    containmentsToInstall.push([node, containment, children])
                } else {
                    problemReporter.reportProblem(`can't deserialize value for feature with key ${containmentMetaPointer.key} in ${languageMessage}: feature is not a containment - skipping`)
                }
            }

            for (const { reference: referenceMetaPointer, targets } of references) {
                const reference = symbolTable.featureMatching(classifierMetaPointer, referenceMetaPointer)
                if (reference === undefined) {
                    problemReporter.reportProblem(`can't deserialize value for feature with key ${referenceMetaPointer.key} in ${languageMessage}: feature not found on classifier ${classifierMetaPointer.key} in language (${classifierMetaPointer.language}, ${classifierMetaPointer.version}) - skipping`)
                } else if (reference instanceof Reference) {
                    referencesToInstall.push([node, reference, targets])
                } else {
                    problemReporter.reportProblem(`can't deserialize value for feature with key ${referenceMetaPointer.key} in ${languageMessage}: feature is not a reference - skipping`)
                }
            }

            if (annotations.length > 0) {
                annotationsToInstall.push([node, annotations])
            }

            return node
        }

        const nodesById = byIdMap(
            keepDefineds(
                serializationChunk
                    .nodes
                    .map(createNode)
            )
        )

        const lookupNodeById = (id: LionWebId): (INodeBase | undefined) =>
            nodesById[id] ?? idMapping?.tryFromId(id)

        for (const [node, containment, childrenIds] of containmentsToInstall) {
            const valueManager = node.getContainmentValueManager(containment)
            for (const childId of childrenIds) {
                const nodeToInstall = lookupNodeById(childId)
                if (nodeToInstall === undefined) {
                    problemReporter.reportProblem(`couldn't resolve the child with id=${childId} of the "${containment.name}" containment feature on the node with id=${node.id}`)
                } else {
                    valueManager.addDirectly(nodeToInstall)
                    nodeToInstall.attachTo(node, containment)
                }
            }
        }

        for (const [node, reference, targets] of referencesToInstall) {
            const valueManager = node.getReferenceValueManager(reference)
            for (let index = 0; index < targets.length; index++) {
                const { reference: refId, resolveInfo } = targets[index]
                const target = (() => {
                    if (refId === null) {
                        return resolveInfo === null
                            ? undefined
                            : lionWebVersion.lookUpBuiltinLionCoreNodeBy(resolveInfo)
                    } else {
                        return lookupNodeById(refId)
                    }
                })()
                if (target === undefined) {
                    const metaTypeMessage = "concept" in node ? ` and (meta-)type ${node.concept}` : ""
                    problemReporter.reportProblem(
                        `couldn't resolve the target with id="${refId}" (and resolveInfo="${resolveInfo}") of a "${reference.name}" reference on the node with id=${node.id}${metaTypeMessage}`
                    )
                    if (refId !== null) {
                        if (!(refId in unresolvedReferencesByRefId)) {
                            unresolvedReferencesByRefId[refId] = []
                        }
                        unresolvedReferencesByRefId[refId].push([ resolveInfo ?? undefined, { container: node, link: reference, index } ])
                    }
                }
                valueManager.addDirectly(target ?? new UnresolvedReference(refId ?? undefined, resolveInfo ?? undefined), resolveInfo ?? undefined)
            }
        }

        for (const [node, annotationsIds] of annotationsToInstall) {
            const valueManager = node.annotationsValueManager
            for (const annoId of annotationsIds) {
                const nodeToInstall = lookupNodeById(annoId)
                if (nodeToInstall === undefined) {
                    problemReporter.reportProblem(`couldn't resolve the annotation with id=${annoId} on the node with id=${node.id}`)
                } else {
                    valueManager.addDirectly(nodeToInstall)
                    nodeToInstall.attachTo(node, null)
                }
            }
        }

        const orphanedNodes = serializationChunk
            .nodes
            .filter(({ id, parent }) => nodesById[id] !== undefined && parent !== null && lookupNodeById(parent) === undefined)
        if (orphanedNodes.length > 0) {
            const multiple = orphanedNodes.length > 1
            problemReporter.reportProblem(`${multiple ? `${orphanedNodes.length} ` : ``}orphaned node${multiple ? "s" : ""} encountered, with ID${multiple ? "s" : ""}: ${orphanedNodes.map(({ id }) => id).join(", ")}`)
        }

        return {
            nodes: Object.values(nodesById),
            roots: serializationChunk
                .nodes
                .filter(({ parent }) => parent === null)
                .map(({ id }) => nodesById[id]),
            idMapping: new IdMapping(nodesById),
            unresolvedReferencesByRefId
        }

    }
}


/**
 * @return a {@link Deserializer} function that returns the roots (of type {@link INodeBase}) of the deserialized model.
 * @param configuration a {@link DeserializerConfiguration configuration object} for the deserializer.
 */
export const nodeBaseDeserializerWith = (configuration: Omit<NodeBaseSerializationConfiguration, "primitiveValueSerializerRegistry">): Deserializer<INodeBase[]> =>
    (serializationChunk, idMapping): INodeBase[] =>
        nodeBaseDetailedDeserializerWith(configuration)(serializationChunk, idMapping).roots

