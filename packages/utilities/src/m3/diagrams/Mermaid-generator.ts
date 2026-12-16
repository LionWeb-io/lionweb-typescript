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
    nameSorted,
    nonRelationalFeatures,
    PrimitiveType,
    relationsOf,
    StructuredDataType,
    tryToRenderAsText,
    type
} from "@lionweb/core"
import { asString, indentWith, Template } from "littoral-templates"

import { DiagramRenderer } from "./type.js"


// define some layouting basics/building algebra:

const indented = indentWith(`  `)(1)

const block = (header: Template, elements: Template[]): Template =>
    elements.length === 0 ? header : [`${header} {`, indented(elements), `}`]

const withNewLine = (content: Template): Template => [content, ``]

/**
 * Generates a string with a Mermaid class diagram
 * representing the given {@link Language LionCore instance}.
 * The optional second `focusEntities` argument determines which entities to focus on.
 */
export const generateMermaidForLanguage: DiagramRenderer = ({ entities }: Language, focusEntities: LanguageEntity[] = nameSorted(entities)) =>
    asString([
        "```mermaid",
        `classDiagram`,
        ``,
        indented(focusEntities.map(generateForEntity)),
        ``,
        indented(focusEntities.map(generateForRelationsOf)),
        ``,
        "```"
    ])

const generateForEnumeration = ({ name, literals }: Enumeration) =>
    withNewLine(block(`class ${name}`, [`<<enumeration>>`, literals.map(({ name }) => name)]))

const generateForAnnotation = ({ name, features, extends: extends_, implements: implements_, annotates }: Annotation) => [
    block(
        [`class ${name}`],
        nonRelationalFeatures(features).map(generateForNonRelationalFeature)
    ),
    `<<Annotation>> ${name}`,
    isResolvedReference(annotates) ? `${name} ..> ${annotates.name} : <i>annotates</i>` : [],
    isResolvedReference(extends_) && !isBuiltinNodeConcept(extends_) ? `${extends_.name} <|-- ${name}` : [],
    implements_.filter(isResolvedReference).map(interface_ => `${interface_.name} <|.. ${name}`),
    ``
]

const generateForConcept = ({
    name,
    features,
    abstract: abstract_,
    extends: extends_ /*, implements: implements_*/,
    partition
}: Concept) => [
    block(`class ${name}`, nonRelationalFeatures(features).map(generateForNonRelationalFeature)),
    abstract_ ? `<<Abstract>> ${name}` : [],
    partition ? `<<Partition>> ${name}` : [],
    isResolvedReference(extends_) && !isBuiltinNodeConcept(extends_) ? `${extends_.name} <|-- ${name}` : [],
    ``
]

const generateForInterface = ({ name, features, extends: extends_ }: Interface) => [
    block(`class ${name}`, nonRelationalFeatures(features).map(generateForNonRelationalFeature)),
    `<<Interface>> ${name}`,
    extends_.filter(isResolvedReference).map(({ name: extendsName }) => `${extendsName} <|-- ${name}`),
    ``
]

const generateForNonRelationalFeature = (feature: Feature) => {
    const { name, optional } = feature
    const multiple = feature instanceof Link && feature.multiple
    const type_ = type(feature)
    const typeText = `${multiple ? `List~` : ``}${tryToRenderAsText(type_) ?? `???`}${multiple ? `~` : ``}${optional ? `?` : ``}`
    return `+${typeText} ${name}`
}

const generateForPrimitiveType = ({ name }: PrimitiveType) => [
    `class ${name}`,
    `<<PrimitiveType>> ${name}`,
    ``
]

const generateForStructuredDataType = ({ name, fields }: StructuredDataType) => [
    block(
        `class ${name}`,
        [
            `<<StructuredDataType>>`,
            fields.map(({name, type}) => `+${isResolvedReference(type) ? type.name : `???`} ${name}`)
        ]
    ),
    ``
]

const generateForEntity = (entity: LanguageEntity) => {
    if (entity instanceof Annotation) {
        return generateForAnnotation(entity)
    }
    if (entity instanceof Concept) {
        return generateForConcept(entity)
    }
    if (entity instanceof Enumeration) {
        return generateForEnumeration(entity)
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
    return `// unhandled language entity: <${entity.constructor.name}>${entity.name}`
}

const generateForRelationsOf = (entity: LanguageEntity) => {
    const relations = relationsOf(entity)
    return relations.length === 0 ? `` : relations.map(relation => generateForRelation(entity, relation))
}

const generateForRelation = ({ name: leftName }: LanguageEntity, relation: Link) => {
    const { name: relationName, optional, multiple, type } = relation
    const rightName = isResolvedReference(type) ? type.name : isUnresolvedReference(type) ? `<unresolved>` : `<null>`
    const isContainment = relation instanceof Containment
    const leftMultiplicity = isContainment ? `1` : `*`
    const rightMultiplicity = (() => {
        if (multiple) {
            return "*"
        }
        return optional ? "0..1" : "1"
    })()
    return `${leftName} "${leftMultiplicity}" ${isContainment ? `o` : ``}--> "${rightMultiplicity}" ${rightName}: ${relationName}`
}
