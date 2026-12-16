import {
    Annotation,
    Concept,
    Containment,
    Enumeration,
    Feature,
    Interface,
    isBuiltinNodeConcept,
    isResolvedReference,
    isUnresolvedReference,
    Language,
    LanguageEntity,
    Link,
    nameOf,
    nameSorted,
    nonRelationalFeatures,
    PrimitiveType,
    relationsOf,
    StructuredDataType,
    tryToRenderAsText,
    type
} from "@lionweb/core"
import { asString, indentWith, when } from "littoral-templates"

import { DiagramRenderer } from "./type.js"


const indented = indentWith(`  `)(1)

/**
 * Generates a string with a PlantUML class diagram
 * representing the given {@link Language LionCore instance}.
 * The optional second `focusEntities` argument determines which entities to focus on.
 */
export const generatePlantUmlForLanguage: DiagramRenderer = ({ name, entities }: Language, focusEntities: LanguageEntity[] = nameSorted(entities)) =>
    asString([
        `@startuml`,
        `hide empty members`,
        ``,
        `' qualified name: "${name}"`,
        ``,
        ``,
        focusEntities.map(generateForEntity),
        ``,
        ``,
        `' relations:`,
        ``,
        focusEntities.map(generateForRelationsOf),
        ``,
        `@enduml`
    ])

const generateForEnumeration = ({ name, literals }: Enumeration) => [
    `enum ${name} {`,
    indented(literals.map(({ name }) => name)),
    `}`,
    ``
]

const generateForAnnotation = ({ name, features, extends: extends_, implements: implements_, annotates }: Annotation) => {
    const fragments: string[] = []
    fragments.push(`annotation`, name)
    if (isResolvedReference(extends_) && !isBuiltinNodeConcept(extends_)) {
        fragments.push(`extends`, extends_.name)
    }
    if (implements_.length > 0) {
        fragments.push(`implements`, implements_.filter(isResolvedReference).map(nameOf).sort().join(", "))
    }
    const nonRelationalFeatures_ = nonRelationalFeatures(features)
    const annotatesLine = isResolvedReference(annotates) ? `${name} ..# ${annotates.name} : <i>annotates</i>` : []
    return nonRelationalFeatures_.length === 0
        ? [`${fragments.join(" ")}`, annotatesLine, ``]
        : [`${fragments.join(" ")} {`, indented(nonRelationalFeatures_.map(generateForNonRelationalFeature)), `}`, annotatesLine, ``]
}

const generateForConcept = ({ name, features, abstract: abstract_, extends: extends_, implements: implements_, partition }: Concept) => {
    const fragments: string[] = []
    if (abstract_) {
        fragments.push(`abstract`)
    }
    fragments.push(`class`, name)
    if (partition) {
        fragments.push(`<<partition>>`)
    }
    if (isResolvedReference(extends_) && !isBuiltinNodeConcept(extends_)) {
        fragments.push(`extends`, extends_.name)
    }
    if (implements_.length > 0) {
        fragments.push(`implements`, implements_.filter(isResolvedReference).map(nameOf).sort().join(", "))
    }
    const nonRelationalFeatures_ = nonRelationalFeatures(features)
    return nonRelationalFeatures_.length === 0
        ? [`${fragments.join(" ")}`, ``]
        : [`${fragments.join(" ")} {`, indented(nonRelationalFeatures_.map(generateForNonRelationalFeature)), `}`, ``]
}

const generateForInterface = ({ name, extends: extends_, features }: Interface) => {
    const fragments: string[] = [`interface`, name]
    if (extends_.length > 0) {
        fragments.push(`extends`, extends_.filter(isResolvedReference).map(superInterface => superInterface.name).join(", "))
    }
    const nonRelationalFeatures_ = nonRelationalFeatures(features)
    return nonRelationalFeatures_.length === 0
        ? `${fragments.join(" ")}`
        : [`${fragments.join(" ")} {`, indented(nonRelationalFeatures_.map(generateForNonRelationalFeature)), `}`, ``]
}

const generateForNonRelationalFeature = (feature: Feature) => {
    const { name, optional } = feature
    const multiple = feature instanceof Link && feature.multiple
    const type_ = type(feature)
    return `${name}: ${multiple ? `List<` : ``}${tryToRenderAsText(type_) ?? `???`}${optional && !multiple ? `?` : ``}${multiple ? `>` : ``}`
}

const generateForPrimitiveType = ({ name }: PrimitiveType) => `class "${name}" <<primitive type>>`

const generateForStructuredDataType = ({ name, fields }: StructuredDataType) => [
    `class ${name} <<structured data type>>${fields.length > 0 ? ` {` : ``}`,
    indented(
        fields.map(({name, type}) => `${name}: ${isResolvedReference(type) ? type.name : `???`}`)
    ),
    when(fields.length > 0)(`}`),
    ``
]

const generateForEntity = (entity: LanguageEntity) => {
    if (entity instanceof Annotation) {
        return generateForAnnotation(entity)
    }
    if (entity instanceof Enumeration) {
        return generateForEnumeration(entity)
    }
    if (entity instanceof Concept) {
        return generateForConcept(entity)
    }
    if (entity instanceof Interface) {
        return generateForInterface(entity)
    }
    if (entity instanceof PrimitiveType) {
        return generateForPrimitiveType(entity)
    }
    if (entity instanceof StructuredDataType) {
        return generateForStructuredDataType(entity)
    }
    return [
        `' unhandled language entity: <${entity.constructor.name}>${entity.name}`,
        ``
    ]
}

const generateForRelationsOf = (entity: LanguageEntity) => {
    const relations = relationsOf(entity)
    return relations.length === 0 ? `` : relations.map(relation => generateForRelation(entity, relation))
}

const generateForRelation = ({ name: leftName }: LanguageEntity, relation: Link) => {
    const { name: relationName, type, optional, multiple } = relation
    const rightName = isResolvedReference(type) ? type.name : isUnresolvedReference(type) ? `<unresolved>` : `<null>`
    const isContainment = relation instanceof Containment
    const leftMultiplicity = isContainment ? `1` : `*`
    const rightMultiplicity = multiple ? "*" : optional ? "0..1" : "1"
    return `${leftName} "${leftMultiplicity}" ${isContainment ? `o` : ``}--> "${rightMultiplicity}" ${rightName}: ${relationName}`
}

/*
 Notes:
    1. No construct for PrimitiveType in PlantUML.
 */
