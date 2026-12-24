import { LionWebId, LionWebJsonChunk, LionWebJsonNode, LionWebKey } from "@lionweb/json"
import { byIdMap, groupBy, keepDefineds } from "@lionweb/ts-utils"
import { completeSerializationConfigurationWithDefaults } from "./configuration.js"
import { PropertyValueDeserializerConfiguration, propertyValueDeserializerWith } from "./data-types/property-values.js"
import { UnresolvedReference } from "./references.js"
import { MemoisingSymbolTable } from "./m3/symbol-table.js"
import { Classifier, Containment, Language, Property, Reference } from "./m3/types.js"
import { Node } from "./types.js"
import { Writer } from "./writing.js"

/**
 * Type definition for functions that deserialize a given {@link LionWebJsonChunk serialization chunk},
 * being able to link to the given `dependentNodes` (as children/containments or reference targets).
 */
export type Deserializer<NT extends Node> = (serializationChunk: LionWebJsonChunk, dependentNodes?: Node[]) => NT[]


/**
 * Configuration parameters for a deserializer that are unchanging per invocation of the deserializer
 * (and partially optional).
 */
export type DeserializerConfiguration<NT extends Node> = {

    /**
     * An array of {@link Language languages} that the serialization chunk is expected to conform to.
     */
    languages: Language[]

    /**
     * A {@link Writer} that is used to instantiate nodes (with classifiers coming from the `languages` property) and set values on them.
     */
    writer: Writer<NT>

} & Omit<PropertyValueDeserializerConfiguration, "encodingOfEnumerationLiteral">


/**
 * @return a {@link Deserializer} function.
 *
 * @param configuration - a {@link DeserializerConfiguration} object to configure the deserializer to return with.
 */
export const deserializerWith = <NT extends Node>(configuration: DeserializerConfiguration<NT>): Deserializer<NT> => {
    const { writer } = configuration
    const symbolTable = new MemoisingSymbolTable(configuration.languages)

    const completedConfiguration = completeSerializationConfigurationWithDefaults(configuration)
    const { lionWebVersion, problemReporter } = completedConfiguration
    const propertyValueDeserializer = propertyValueDeserializerWith({
        encodingOfEnumerationLiteral: configuration.writer.encodingOf,
        ...completedConfiguration
    })

    return (serializationChunk, dependentNodes = []) => {

        const serializationFormatVersion = lionWebVersion.serializationFormatVersion
        if (serializationChunk.serializationFormatVersion !== serializationFormatVersion) {
            problemReporter.reportProblem(
                `can't deserialize from serialization format other than version "${serializationFormatVersion}" - assuming that version`
            )
        }

        const { nodes: serializedNodes } = serializationChunk
        const serializedNodeById = byIdMap(serializedNodes)
        const deserializedNodeById: { [id: LionWebId]: NT } = {}

        /**
         * Instantiates a {@link Node} from the given {@link LionWebJsonNode},
         * and stores it under its ID so references to it can be resolved.
         * For every serialized node, only one instance will ever be constructed (through memoisation).
         */
        const instantiateMemoised = (serNode: LionWebJsonNode, parent?: NT): NT | null => {
            if (serNode.id in deserializedNodeById) {
                return deserializedNodeById[serNode.id]
            }
            const node = instantiate(serNode, parent)
            if (node !== null) {
                deserializedNodeById[node.id] = node
            }
            return node
        }

        type ReferenceToInstall = [node: NT, feature: Reference, refId: LionWebId | null, resolveInfo: string | null]
        const referencesToInstall: ReferenceToInstall[] = []

        const tryInstantiate = (
            parent: NT | undefined,
            classifier: Classifier,
            id: LionWebId,
            propertySettings: { [propertyKey: LionWebKey]: unknown }
        ): NT | null => {
            try {
                return writer.nodeFor(parent, classifier, id, propertySettings)
            } catch (e: unknown) {
                problemReporter.reportProblem(
                    `error occurred during instantiation of a node for classifier ${classifier.name} with meta-pointer (${classifier.language.key}, ${classifier.language.version}, ${classifier.key}); reason:`
                )
                problemReporter.reportProblem((e as Error).toString())
                return null
            }
        }

        /**
         * Instantiates a {@link Node} from its {@link LionWebJsonNode serialization}.
         */
        const instantiate = (
            {
                id,
                classifier: classifierMetaPointer,
                properties,
                containments,
                references,
                annotations
            }: LionWebJsonNode,
            parent?: NT
        ): NT | null => {
            const classifier = symbolTable.entityMatching(classifierMetaPointer)

            if (classifier === undefined || !(classifier instanceof Classifier)) {
                problemReporter.reportProblem(
                    `can't deserialize node with id=${id}: can't find the classifier with key ${classifierMetaPointer.key} in language (${classifierMetaPointer.language}, ${classifierMetaPointer.version})`
                )
                return null
            }

            const allFeatures = symbolTable.allFeaturesOfEntityMatching(classifierMetaPointer)

            const propertySettings: { [propertyKey: LionWebKey]: unknown } = {}

            const serializedPropertiesPerKey = properties === undefined ? {} : groupBy(properties, sp => sp.property.key) // (this assumes no duplicate keys among properties!)
            if (properties !== undefined) {
                allFeatures
                    .filter(feature => feature instanceof Property)
                    .forEach(property => {
                        if (property.key in serializedPropertiesPerKey) {
                            const value = serializedPropertiesPerKey[property.key][0].value
                            propertySettings[property.key] = value === null ? undefined : propertyValueDeserializer(property, value)
                        }
                    })
            }

            const node = tryInstantiate(parent, classifier, id, propertySettings)
            if (node === null) {
                return null
            }

            const serializedContainmentsPerKey = containments === undefined ? {} : groupBy(containments, sp => sp.containment.key) // (this assumes no duplicate keys among containments!)
            const serializedReferencesPerKey = references === undefined ? {} : groupBy(references, sp => sp.reference.key) // (this assumes no duplicate keys among references!)

            allFeatures.forEach(feature => {
                if (feature instanceof Property && properties !== undefined && feature.key in serializedPropertiesPerKey) {
                    writer.setFeatureValue(node, feature, propertySettings[feature.key])
                } else if (feature instanceof Containment && containments !== undefined && feature.key in serializedContainmentsPerKey) {
                    const childIds = serializedContainmentsPerKey[feature.key].flatMap(serChildren => serChildren.children) as LionWebId[]
                    const deserializeChild = (childId: LionWebId) => {
                        if (childId in serializedNodeById) {
                            const child = instantiateMemoised(serializedNodeById[childId], node)
                            if (child !== null) {
                                writer.setFeatureValue(node, feature, child)
                            } else {
                                problemReporter.reportProblem(`child with id=${childId} is not instantiable, so can’t add it to containment ${feature.name} on node with id=${node.id}`)
                                // TODO  set/add an UnresolvedContainment?
                            }
                        } else {
                            problemReporter.reportProblem(`child with id=${childId} doesn’t reside in this serialization chunk, so can’t add it to containment ${feature.name} on node with id=${node.id}`)
                        }
                    }
                    if (feature.multiple) {
                        childIds.forEach(deserializeChild)
                    } else if (childIds.length > 0) {
                        // just set the 1st one:
                        deserializeChild(childIds[0])
                    }
                } else if (feature instanceof Reference && references !== undefined && feature.key in serializedReferencesPerKey) {
                    const serRefs = (serializedReferencesPerKey[feature.key] ?? []).flatMap(serReferences =>
                        serReferences.targets
                    )
                    referencesToInstall.push(
                        ...(serRefs.map(
                            ({ reference, resolveInfo }) => [node, feature, reference, resolveInfo] as ReferenceToInstall
                        ))
                    )
                }
            })

            node.annotations = keepDefineds(
                annotations
                    .filter(annotationId => annotationId in serializedNodeById)
                    .map(annotationId => instantiateMemoised(serializedNodeById[annotationId]))
            )
                .map(annotation => annotation!)

            return node
        }

        const rootLikeNodes = keepDefineds(
            serializedNodes
                .filter(({ parent }) => parent === null || !(parent in serializedNodeById))
                .map(serializedNode => instantiateMemoised(serializedNode))
        )
            .map(node => node!)

        const dependentNodesById = byIdMap(dependentNodes)

        referencesToInstall.forEach(([node, reference, refId, resolveInfo]) => {
            const target = (() => {
                if (refId === null) {
                    return resolveInfo === null
                        ? undefined
                        : lionWebVersion.lookUpBuiltinLionCoreNodeBy(resolveInfo)
                } else {
                    return deserializedNodeById[refId] ?? dependentNodesById[refId]
                }
            })()
            if (target === undefined) {
                const metaTypeMessage = "concept" in node ? ` and (meta-)type ${node.concept}` : ""
                problemReporter.reportProblem(
                    `couldn't resolve the target with id="${refId}" (and resolveInfo="${resolveInfo}") of a "${reference.name}" reference on the node with id=${node.id}${metaTypeMessage}`
                )
            }
            writer.setFeatureValue(node, reference, target ?? new UnresolvedReference(refId ?? undefined, /* null -> undefined */ resolveInfo))
                // (?? short-circuits, so no throw-away instances of UnresolvedReference are being created)
        })

        return rootLikeNodes
    }

}

