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

// Warning: this file is generated!
// Modifying it by hand is useless at best, and sabotage at worst.

/*
 * language's metadata:
 *     name:    Deltas
 *     version: 0
 *     key:     Deltas
 *     id:      Deltas
 */


import * as $lwClassCore from "@lionweb/class-core"
import * as $lwCore from "@lionweb/core"
import * as $lwJson from "@lionweb/json"

export class DeltasBase implements $lwClassCore.ILanguageBase {

    private readonly _language: $lwCore.Language = new $lwCore.Language("Deltas", "0", "Deltas", "Deltas")
    get language(): $lwCore.Language {
        this.ensureWiredUp()
        return this._language
    }

    public readonly _Deltas = new $lwCore.Concept(this._language, "Deltas", "Deltas-Deltas", "Deltas-Deltas", $lwCore.ConceptModifier.concrete).isPartition()
    get Deltas(): $lwCore.Concept {
        this.ensureWiredUp()
        return this._Deltas
    }
    private readonly _Deltas_deltas = new $lwCore.Containment(this._Deltas, "deltas", "Deltas-Deltas-deltas", "Deltas-Deltas-deltas").isOptional().isMultiple()
    get Deltas_deltas(): $lwCore.Containment {
        this.ensureWiredUp()
        return this._Deltas_deltas
    }

    public readonly _Type = new $lwCore.Interface(this._language, "Type", "Deltas-Type", "Deltas-Type")
    get Type(): $lwCore.Interface {
        this.ensureWiredUp()
        return this._Type
    }

    public readonly _Field = new $lwCore.Concept(this._language, "Field", "Deltas-Field", "Deltas-Field", $lwCore.ConceptModifier.concrete)
    get Field(): $lwCore.Concept {
        this.ensureWiredUp()
        return this._Field
    }
    private readonly _Field_type = new $lwCore.Containment(this._Field, "type", "Deltas-Field-type", "Deltas-Field-type")
    get Field_type(): $lwCore.Containment {
        this.ensureWiredUp()
        return this._Field_type
    }

    public readonly _FeatureKinds = new $lwCore.Enumeration(this._language, "FeatureKinds", "Deltas-FeatureKinds", "Deltas-FeatureKinds")
    get FeatureKinds(): $lwCore.Enumeration {
        this.ensureWiredUp()
        return this._FeatureKinds
    }
    private readonly _FeatureKinds_property = new $lwCore.EnumerationLiteral(this._FeatureKinds, "property", "Deltas-FeatureKinds-property", "Deltas-FeatureKinds-property")
    get FeatureKinds_property(): $lwCore.EnumerationLiteral {
        this.ensureWiredUp()
        return this._FeatureKinds_property
    }
    private readonly _FeatureKinds_containment = new $lwCore.EnumerationLiteral(this._FeatureKinds, "containment", "Deltas-FeatureKinds-containment", "Deltas-FeatureKinds-containment")
    get FeatureKinds_containment(): $lwCore.EnumerationLiteral {
        this.ensureWiredUp()
        return this._FeatureKinds_containment
    }
    private readonly _FeatureKinds_reference = new $lwCore.EnumerationLiteral(this._FeatureKinds, "reference", "Deltas-FeatureKinds-reference", "Deltas-FeatureKinds-reference")
    get FeatureKinds_reference(): $lwCore.EnumerationLiteral {
        this.ensureWiredUp()
        return this._FeatureKinds_reference
    }

    public readonly _FeatureType = new $lwCore.Concept(this._language, "FeatureType", "Deltas-FeatureType", "Deltas-FeatureType", $lwCore.ConceptModifier.concrete)
    get FeatureType(): $lwCore.Concept {
        this.ensureWiredUp()
        return this._FeatureType
    }
    private readonly _FeatureType_kind = new $lwCore.Property(this._FeatureType, "kind", "Deltas-FeatureType-kind", "Deltas-FeatureType-kind")
    get FeatureType_kind(): $lwCore.Property {
        this.ensureWiredUp()
        return this._FeatureType_kind
    }
    private readonly _FeatureType_container = new $lwCore.Reference(this._FeatureType, "container", "Deltas-FeatureType-container", "Deltas-FeatureType-container").isOptional()
    get FeatureType_container(): $lwCore.Reference {
        this.ensureWiredUp()
        return this._FeatureType_container
    }

    public readonly _NodeSerialization = new $lwCore.Interface(this._language, "NodeSerialization", "Deltas-NodeSerialization", "Deltas-NodeSerialization")
    get NodeSerialization(): $lwCore.Interface {
        this.ensureWiredUp()
        return this._NodeSerialization
    }

    public readonly _SerializeSubTree = new $lwCore.Concept(this._language, "SerializeSubTree", "Deltas-SerializeSubTree", "Deltas-SerializeSubTree", $lwCore.ConceptModifier.concrete)
    get SerializeSubTree(): $lwCore.Concept {
        this.ensureWiredUp()
        return this._SerializeSubTree
    }
    private readonly _SerializeSubTree_fieldName = new $lwCore.Property(this._SerializeSubTree, "fieldName", "Deltas-SerializeSubTree-fieldName", "Deltas-SerializeSubTree-fieldName")
    get SerializeSubTree_fieldName(): $lwCore.Property {
        this.ensureWiredUp()
        return this._SerializeSubTree_fieldName
    }

    public readonly _RefOnly = new $lwCore.Concept(this._language, "RefOnly", "Deltas-RefOnly", "Deltas-RefOnly", $lwCore.ConceptModifier.concrete)
    get RefOnly(): $lwCore.Concept {
        this.ensureWiredUp()
        return this._RefOnly
    }

    public readonly _ResolveInfoType = new $lwCore.Concept(this._language, "ResolveInfoType", "Deltas-ResolveInfoType", "Deltas-ResolveInfoType", $lwCore.ConceptModifier.concrete)
    get ResolveInfoType(): $lwCore.Concept {
        this.ensureWiredUp()
        return this._ResolveInfoType
    }

    public readonly _NodeType = new $lwCore.Concept(this._language, "NodeType", "Deltas-NodeType", "Deltas-NodeType", $lwCore.ConceptModifier.concrete)
    get NodeType(): $lwCore.Concept {
        this.ensureWiredUp()
        return this._NodeType
    }
    private readonly _NodeType_serialization = new $lwCore.Containment(this._NodeType, "serialization", "Deltas-NodeType-serialization", "Deltas-NodeType-serialization").isOptional()
    get NodeType_serialization(): $lwCore.Containment {
        this.ensureWiredUp()
        return this._NodeType_serialization
    }

    public readonly _IndexType = new $lwCore.Concept(this._language, "IndexType", "Deltas-IndexType", "Deltas-IndexType", $lwCore.ConceptModifier.concrete)
    get IndexType(): $lwCore.Concept {
        this.ensureWiredUp()
        return this._IndexType
    }

    public readonly _IndexOffsetType = new $lwCore.Concept(this._language, "IndexOffsetType", "Deltas-IndexOffsetType", "Deltas-IndexOffsetType", $lwCore.ConceptModifier.concrete)
    get IndexOffsetType(): $lwCore.Concept {
        this.ensureWiredUp()
        return this._IndexOffsetType
    }

    public readonly _PrimitiveValueType = new $lwCore.Concept(this._language, "PrimitiveValueType", "Deltas-PrimitiveValueType", "Deltas-PrimitiveValueType", $lwCore.ConceptModifier.concrete)
    get PrimitiveValueType(): $lwCore.Concept {
        this.ensureWiredUp()
        return this._PrimitiveValueType
    }

    public readonly _CustomType = new $lwCore.Concept(this._language, "CustomType", "Deltas-CustomType", "Deltas-CustomType", $lwCore.ConceptModifier.concrete)
    get CustomType(): $lwCore.Concept {
        this.ensureWiredUp()
        return this._CustomType
    }
    private readonly _CustomType_type = new $lwCore.Property(this._CustomType, "type", "Deltas-CustomType-type", "Deltas-CustomType-type")
    get CustomType_type(): $lwCore.Property {
        this.ensureWiredUp()
        return this._CustomType_type
    }
    private readonly _CustomType_serializationType = new $lwCore.Property(this._CustomType, "serializationType", "Deltas-CustomType-serializationType", "Deltas-CustomType-serializationType")
    get CustomType_serializationType(): $lwCore.Property {
        this.ensureWiredUp()
        return this._CustomType_serializationType
    }
    private readonly _CustomType_serializationExpr = new $lwCore.Property(this._CustomType, "serializationExpr", "Deltas-CustomType-serializationExpr", "Deltas-CustomType-serializationExpr")
    get CustomType_serializationExpr(): $lwCore.Property {
        this.ensureWiredUp()
        return this._CustomType_serializationExpr
    }
    private readonly _CustomType_deserializationExpr = new $lwCore.Property(this._CustomType, "deserializationExpr", "Deltas-CustomType-deserializationExpr", "Deltas-CustomType-deserializationExpr")
    get CustomType_deserializationExpr(): $lwCore.Property {
        this.ensureWiredUp()
        return this._CustomType_deserializationExpr
    }

    public readonly _Delta = new $lwCore.Concept(this._language, "Delta", "Deltas-Delta", "Deltas-Delta", $lwCore.ConceptModifier.concrete)
    get Delta(): $lwCore.Concept {
        this.ensureWiredUp()
        return this._Delta
    }
    private readonly _Delta_documentation = new $lwCore.Property(this._Delta, "documentation", "Deltas-Delta-documentation", "Deltas-Delta-documentation").isOptional()
    get Delta_documentation(): $lwCore.Property {
        this.ensureWiredUp()
        return this._Delta_documentation
    }
    private readonly _Delta_fields = new $lwCore.Containment(this._Delta, "fields", "Deltas-Delta-fields", "Deltas-Delta-fields").isOptional().isMultiple()
    get Delta_fields(): $lwCore.Containment {
        this.ensureWiredUp()
        return this._Delta_fields
    }

    private _wiredUp: boolean = false
    private ensureWiredUp() {
        if (this._wiredUp) {
            return
        }
        this._language.havingEntities(this._Deltas, this._Type, this._Field, this._FeatureKinds, this._FeatureType, this._NodeSerialization, this._SerializeSubTree, this._RefOnly, this._ResolveInfoType, this._NodeType, this._IndexType, this._IndexOffsetType, this._PrimitiveValueType, this._CustomType, this._Delta)
        this._Deltas.havingFeatures(this._Deltas_deltas)
        this._Deltas_deltas.ofType(this._Delta)
        this._Field.implementing($lwClassCore.LionCore_builtinsBase.INSTANCE._INamed)
        this._Field.havingFeatures(this._Field_type)
        this._Field_type.ofType(this._Type)
        this._FeatureKinds.havingLiterals(this._FeatureKinds_property, this._FeatureKinds_containment, this._FeatureKinds_reference)
        this._FeatureType.implementing(this._Type)
        this._FeatureType.havingFeatures(this._FeatureType_kind, this._FeatureType_container)
        this._FeatureType_kind.ofType(this._FeatureKinds)
        this._FeatureType_container.ofType(this._Field)
        this._SerializeSubTree.implementing(this._NodeSerialization)
        this._SerializeSubTree.havingFeatures(this._SerializeSubTree_fieldName)
        this._SerializeSubTree_fieldName.ofType($lwClassCore.LionCore_builtinsBase.INSTANCE._String)
        this._RefOnly.implementing(this._NodeSerialization)
        this._ResolveInfoType.implementing(this._Type)
        this._NodeType.implementing(this._Type)
        this._NodeType.havingFeatures(this._NodeType_serialization)
        this._NodeType_serialization.ofType(this._NodeSerialization)
        this._IndexType.implementing(this._Type)
        this._IndexOffsetType.implementing(this._Type)
        this._PrimitiveValueType.implementing(this._Type)
        this._CustomType.implementing(this._Type)
        this._CustomType.havingFeatures(this._CustomType_type, this._CustomType_serializationType, this._CustomType_serializationExpr, this._CustomType_deserializationExpr)
        this._CustomType_type.ofType($lwClassCore.LionCore_builtinsBase.INSTANCE._String)
        this._CustomType_serializationType.ofType($lwClassCore.LionCore_builtinsBase.INSTANCE._String)
        this._CustomType_serializationExpr.ofType($lwClassCore.LionCore_builtinsBase.INSTANCE._String)
        this._CustomType_deserializationExpr.ofType($lwClassCore.LionCore_builtinsBase.INSTANCE._String)
        this._Delta.implementing($lwClassCore.LionCore_builtinsBase.INSTANCE._INamed)
        this._Delta.havingFeatures(this._Delta_documentation, this._Delta_fields)
        this._Delta_documentation.ofType($lwClassCore.LionCore_builtinsBase.INSTANCE._String).isOptional()
        this._Delta_fields.ofType(this._Field)
        this._wiredUp = true
    }

    factory(receiveDelta?: $lwClassCore.DeltaReceiver): $lwClassCore.NodeBaseFactory {
        return (classifier: $lwCore.Classifier, id: $lwJson.LionWebId) => {
            switch (classifier.key) {
                case this._Deltas.key: return Deltas.create(id, receiveDelta)
                case this._Field.key: return Field.create(id, receiveDelta)
                case this._FeatureType.key: return FeatureType.create(id, receiveDelta)
                case this._SerializeSubTree.key: return SerializeSubTree.create(id, receiveDelta)
                case this._RefOnly.key: return RefOnly.create(id, receiveDelta)
                case this._ResolveInfoType.key: return ResolveInfoType.create(id, receiveDelta)
                case this._NodeType.key: return NodeType.create(id, receiveDelta)
                case this._IndexType.key: return IndexType.create(id, receiveDelta)
                case this._IndexOffsetType.key: return IndexOffsetType.create(id, receiveDelta)
                case this._PrimitiveValueType.key: return PrimitiveValueType.create(id, receiveDelta)
                case this._CustomType.key: return CustomType.create(id, receiveDelta)
                case this._Delta.key: return Delta.create(id, receiveDelta)
                default: {
                    const {language} = classifier
                    throw new Error(`can't instantiate ${classifier.name} (key=${classifier.key}): classifier is not known in language ${language.name} (key=${language.key}, version=${language.version})`)
                }
            }
        }
    }

    enumLiteralFrom<EnumType>(enumerationLiteral: $lwCore.EnumerationLiteral): EnumType {
        const {enumeration} = enumerationLiteral
        if (enumeration.key === this._FeatureKinds.key) {
            return enumerationLiteral.key as EnumType
        }
        const {language} = enumeration
        throw new Error(`enumeration with key ${enumeration.key} is not known in language ${language.name} (key=${language.key}, version=${language.version})`)
    }

    public static readonly INSTANCE = new DeltasBase()
}


export class Deltas extends $lwClassCore.NodeBase {
    static create(id: $lwJson.LionWebId, receiveDelta?: $lwClassCore.DeltaReceiver, parentInfo?: $lwClassCore.Parentage): Deltas {
        return new Deltas(DeltasBase.INSTANCE.Deltas, id, receiveDelta, parentInfo)
    }

    private readonly _deltas: $lwClassCore.OptionalMultiContainmentValueManager<Delta>
    get deltas(): Delta[] {
        return this._deltas.get()
    }
    addDeltas(newValue: Delta) {
        this._deltas.add(newValue)
    }
    addDeltasAtIndex(newValue: Delta, index: number) {
        this._deltas.insertAtIndex(newValue, index)
    }
    moveDeltas(oldIndex: number, indexOffset: number) {
        this._deltas.move(oldIndex, indexOffset)
    }
    moveAndReplaceDeltas(oldIndex: number, indexOffset: number) {
        this._deltas.moveAndReplace(oldIndex, indexOffset)
    }
    replaceDeltasAtIndex(movedChild: Delta, newIndex: number) {
        this._deltas.replaceAtIndex(movedChild, newIndex)
    }
    removeDeltas(valueToRemove: Delta) {
        this._deltas.remove(valueToRemove)
    }

    public constructor(classifier: $lwCore.Classifier, id: $lwJson.LionWebId, receiveDelta?: $lwClassCore.DeltaReceiver, parentInfo?: $lwClassCore.Parentage) {
        super(classifier, id, receiveDelta, parentInfo)
        this._deltas = new $lwClassCore.OptionalMultiContainmentValueManager<Delta>(DeltasBase.INSTANCE.Deltas_deltas, this)
    }

    override getContainmentValueManager(containment: $lwCore.Containment): $lwClassCore.ContainmentValueManager<$lwClassCore.INodeBase> {
        if (containment.key === DeltasBase.INSTANCE.Deltas_deltas.key) {
            return this._deltas
        }
        return super.getContainmentValueManager(containment)
    }
}

export interface Type extends $lwClassCore.INodeBase {
}

export class Field extends $lwClassCore.NodeBase implements $lwClassCore.INamed {
    static create(id: $lwJson.LionWebId, receiveDelta?: $lwClassCore.DeltaReceiver, parentInfo?: $lwClassCore.Parentage): Field {
        return new Field(DeltasBase.INSTANCE.Field, id, receiveDelta, parentInfo)
    }

    private readonly _type: $lwClassCore.RequiredSingleContainmentValueManager<Type>
    get type(): Type {
        return this._type.get()
    }
    set type(newValue: Type) {
        this._type.set(newValue)
    }
    replaceTypeWith(newValue: Type) {
        this._type.replaceWith(newValue)
    }

    private readonly _name: $lwClassCore.RequiredPropertyValueManager<string>
    get name(): string {
        return this._name.get()
    }
    set name(newValue: string) {
        this._name.set(newValue)
    }

    public constructor(classifier: $lwCore.Classifier, id: $lwJson.LionWebId, receiveDelta?: $lwClassCore.DeltaReceiver, parentInfo?: $lwClassCore.Parentage) {
        super(classifier, id, receiveDelta, parentInfo)
        this._type = new $lwClassCore.RequiredSingleContainmentValueManager<Type>(DeltasBase.INSTANCE.Field_type, this)
        this._name = new $lwClassCore.RequiredPropertyValueManager<string>($lwClassCore.LionCore_builtinsBase.INSTANCE.INamed_name, this)
    }

    override getPropertyValueManager(property: $lwCore.Property): $lwClassCore.PropertyValueManager<unknown> {
        if (property.key === $lwClassCore.LionCore_builtinsBase.INSTANCE.INamed_name.key) {
            return this._name
        }
        return super.getPropertyValueManager(property)
    }

    override getContainmentValueManager(containment: $lwCore.Containment): $lwClassCore.ContainmentValueManager<$lwClassCore.INodeBase> {
        if (containment.key === DeltasBase.INSTANCE.Field_type.key) {
            return this._type
        }
        return super.getContainmentValueManager(containment)
    }
}

export enum FeatureKinds {
    property = "Deltas-FeatureKinds-property",
    containment = "Deltas-FeatureKinds-containment",
    reference = "Deltas-FeatureKinds-reference"
}

export class FeatureType extends $lwClassCore.NodeBase implements Type {
    static create(id: $lwJson.LionWebId, receiveDelta?: $lwClassCore.DeltaReceiver, parentInfo?: $lwClassCore.Parentage): FeatureType {
        return new FeatureType(DeltasBase.INSTANCE.FeatureType, id, receiveDelta, parentInfo)
    }

    private readonly _kind: $lwClassCore.RequiredPropertyValueManager<FeatureKinds>
    get kind(): FeatureKinds {
        return this._kind.get()
    }
    set kind(newValue: FeatureKinds) {
        this._kind.set(newValue)
    }

    private readonly _container: $lwClassCore.OptionalSingleReferenceValueManager<Field>
    get container(): $lwCore.SingleRef<Field> | undefined {
        return this._container.get()
    }
    set container(newValue: $lwCore.SingleRef<Field> | undefined) {
        if (newValue === undefined) {
            this._container.unset()
        } else {
            this._container.set(newValue, $lwCore.isUnresolvedReference(newValue) ? newValue.resolveInfo : null)
        }
    }
    setResolveInfoForContainer(resolveInfo: $lwCore.ResolveInfo) {
        this._container.setResolveInfo(resolveInfo)
    }

    public constructor(classifier: $lwCore.Classifier, id: $lwJson.LionWebId, receiveDelta?: $lwClassCore.DeltaReceiver, parentInfo?: $lwClassCore.Parentage) {
        super(classifier, id, receiveDelta, parentInfo)
        this._kind = new $lwClassCore.RequiredPropertyValueManager<FeatureKinds>(DeltasBase.INSTANCE.FeatureType_kind, this)
        this._container = new $lwClassCore.OptionalSingleReferenceValueManager<Field>(DeltasBase.INSTANCE.FeatureType_container, this)
    }

    override getPropertyValueManager(property: $lwCore.Property): $lwClassCore.PropertyValueManager<unknown> {
        if (property.key === DeltasBase.INSTANCE.FeatureType_kind.key) {
            return this._kind
        }
        return super.getPropertyValueManager(property)
    }

    override getReferenceValueManager(reference: $lwCore.Reference): $lwClassCore.ReferenceValueManager<$lwCore.Node> {
        if (reference.key === DeltasBase.INSTANCE.FeatureType_container.key) {
            return this._container
        }
        return super.getReferenceValueManager(reference)
    }
}

export interface NodeSerialization extends $lwClassCore.INodeBase {
}

export class SerializeSubTree extends $lwClassCore.NodeBase implements NodeSerialization {
    static create(id: $lwJson.LionWebId, receiveDelta?: $lwClassCore.DeltaReceiver, parentInfo?: $lwClassCore.Parentage): SerializeSubTree {
        return new SerializeSubTree(DeltasBase.INSTANCE.SerializeSubTree, id, receiveDelta, parentInfo)
    }

    private readonly _fieldName: $lwClassCore.RequiredPropertyValueManager<string>
    get fieldName(): string {
        return this._fieldName.get()
    }
    set fieldName(newValue: string) {
        this._fieldName.set(newValue)
    }

    public constructor(classifier: $lwCore.Classifier, id: $lwJson.LionWebId, receiveDelta?: $lwClassCore.DeltaReceiver, parentInfo?: $lwClassCore.Parentage) {
        super(classifier, id, receiveDelta, parentInfo)
        this._fieldName = new $lwClassCore.RequiredPropertyValueManager<string>(DeltasBase.INSTANCE.SerializeSubTree_fieldName, this)
    }

    override getPropertyValueManager(property: $lwCore.Property): $lwClassCore.PropertyValueManager<unknown> {
        if (property.key === DeltasBase.INSTANCE.SerializeSubTree_fieldName.key) {
            return this._fieldName
        }
        return super.getPropertyValueManager(property)
    }
}

export class RefOnly extends $lwClassCore.NodeBase implements NodeSerialization {
    static create(id: $lwJson.LionWebId, receiveDelta?: $lwClassCore.DeltaReceiver, parentInfo?: $lwClassCore.Parentage): RefOnly {
        return new RefOnly(DeltasBase.INSTANCE.RefOnly, id, receiveDelta, parentInfo)
    }
}

export class ResolveInfoType extends $lwClassCore.NodeBase implements Type {
    static create(id: $lwJson.LionWebId, receiveDelta?: $lwClassCore.DeltaReceiver, parentInfo?: $lwClassCore.Parentage): ResolveInfoType {
        return new ResolveInfoType(DeltasBase.INSTANCE.ResolveInfoType, id, receiveDelta, parentInfo)
    }
}

export class NodeType extends $lwClassCore.NodeBase implements Type {
    static create(id: $lwJson.LionWebId, receiveDelta?: $lwClassCore.DeltaReceiver, parentInfo?: $lwClassCore.Parentage): NodeType {
        return new NodeType(DeltasBase.INSTANCE.NodeType, id, receiveDelta, parentInfo)
    }

    private readonly _serialization: $lwClassCore.OptionalSingleContainmentValueManager<NodeSerialization>
    get serialization(): NodeSerialization | undefined {
        return this._serialization.get()
    }
    set serialization(newValue: NodeSerialization | undefined) {
        this._serialization.set(newValue)
    }
    replaceSerializationWith(newValue: NodeSerialization) {
        this._serialization.replaceWith(newValue)
    }

    public constructor(classifier: $lwCore.Classifier, id: $lwJson.LionWebId, receiveDelta?: $lwClassCore.DeltaReceiver, parentInfo?: $lwClassCore.Parentage) {
        super(classifier, id, receiveDelta, parentInfo)
        this._serialization = new $lwClassCore.OptionalSingleContainmentValueManager<NodeSerialization>(DeltasBase.INSTANCE.NodeType_serialization, this)
    }

    override getContainmentValueManager(containment: $lwCore.Containment): $lwClassCore.ContainmentValueManager<$lwClassCore.INodeBase> {
        if (containment.key === DeltasBase.INSTANCE.NodeType_serialization.key) {
            return this._serialization
        }
        return super.getContainmentValueManager(containment)
    }
}

export class IndexType extends $lwClassCore.NodeBase implements Type {
    static create(id: $lwJson.LionWebId, receiveDelta?: $lwClassCore.DeltaReceiver, parentInfo?: $lwClassCore.Parentage): IndexType {
        return new IndexType(DeltasBase.INSTANCE.IndexType, id, receiveDelta, parentInfo)
    }
}

export class IndexOffsetType extends $lwClassCore.NodeBase implements Type {
    static create(id: $lwJson.LionWebId, receiveDelta?: $lwClassCore.DeltaReceiver, parentInfo?: $lwClassCore.Parentage): IndexOffsetType {
        return new IndexOffsetType(DeltasBase.INSTANCE.IndexOffsetType, id, receiveDelta, parentInfo)
    }
}

export class PrimitiveValueType extends $lwClassCore.NodeBase implements Type {
    static create(id: $lwJson.LionWebId, receiveDelta?: $lwClassCore.DeltaReceiver, parentInfo?: $lwClassCore.Parentage): PrimitiveValueType {
        return new PrimitiveValueType(DeltasBase.INSTANCE.PrimitiveValueType, id, receiveDelta, parentInfo)
    }
}

export class CustomType extends $lwClassCore.NodeBase implements Type {
    static create(id: $lwJson.LionWebId, receiveDelta?: $lwClassCore.DeltaReceiver, parentInfo?: $lwClassCore.Parentage): CustomType {
        return new CustomType(DeltasBase.INSTANCE.CustomType, id, receiveDelta, parentInfo)
    }

    private readonly _type: $lwClassCore.RequiredPropertyValueManager<string>
    get type(): string {
        return this._type.get()
    }
    set type(newValue: string) {
        this._type.set(newValue)
    }

    private readonly _serializationType: $lwClassCore.RequiredPropertyValueManager<string>
    get serializationType(): string {
        return this._serializationType.get()
    }
    set serializationType(newValue: string) {
        this._serializationType.set(newValue)
    }

    private readonly _serializationExpr: $lwClassCore.RequiredPropertyValueManager<string>
    get serializationExpr(): string {
        return this._serializationExpr.get()
    }
    set serializationExpr(newValue: string) {
        this._serializationExpr.set(newValue)
    }

    private readonly _deserializationExpr: $lwClassCore.RequiredPropertyValueManager<string>
    get deserializationExpr(): string {
        return this._deserializationExpr.get()
    }
    set deserializationExpr(newValue: string) {
        this._deserializationExpr.set(newValue)
    }

    public constructor(classifier: $lwCore.Classifier, id: $lwJson.LionWebId, receiveDelta?: $lwClassCore.DeltaReceiver, parentInfo?: $lwClassCore.Parentage) {
        super(classifier, id, receiveDelta, parentInfo)
        this._type = new $lwClassCore.RequiredPropertyValueManager<string>(DeltasBase.INSTANCE.CustomType_type, this)
        this._serializationType = new $lwClassCore.RequiredPropertyValueManager<string>(DeltasBase.INSTANCE.CustomType_serializationType, this)
        this._serializationExpr = new $lwClassCore.RequiredPropertyValueManager<string>(DeltasBase.INSTANCE.CustomType_serializationExpr, this)
        this._deserializationExpr = new $lwClassCore.RequiredPropertyValueManager<string>(DeltasBase.INSTANCE.CustomType_deserializationExpr, this)
    }

    override getPropertyValueManager(property: $lwCore.Property): $lwClassCore.PropertyValueManager<unknown> {
        switch (property.key) {
            case DeltasBase.INSTANCE.CustomType_type.key: return this._type
            case DeltasBase.INSTANCE.CustomType_serializationType.key: return this._serializationType
            case DeltasBase.INSTANCE.CustomType_serializationExpr.key: return this._serializationExpr
            case DeltasBase.INSTANCE.CustomType_deserializationExpr.key: return this._deserializationExpr
            default: return super.getPropertyValueManager(property)
        }
    }
}

export class Delta extends $lwClassCore.NodeBase implements $lwClassCore.INamed {
    static create(id: $lwJson.LionWebId, receiveDelta?: $lwClassCore.DeltaReceiver, parentInfo?: $lwClassCore.Parentage): Delta {
        return new Delta(DeltasBase.INSTANCE.Delta, id, receiveDelta, parentInfo)
    }

    private readonly _documentation: $lwClassCore.OptionalPropertyValueManager<string>
    get documentation(): string | undefined {
        return this._documentation.get()
    }
    set documentation(newValue: string | undefined) {
        this._documentation.set(newValue)
    }

    private readonly _fields: $lwClassCore.OptionalMultiContainmentValueManager<Field>
    get fields(): Field[] {
        return this._fields.get()
    }
    addFields(newValue: Field) {
        this._fields.add(newValue)
    }
    addFieldsAtIndex(newValue: Field, index: number) {
        this._fields.insertAtIndex(newValue, index)
    }
    moveFields(oldIndex: number, indexOffset: number) {
        this._fields.move(oldIndex, indexOffset)
    }
    moveAndReplaceFields(oldIndex: number, indexOffset: number) {
        this._fields.moveAndReplace(oldIndex, indexOffset)
    }
    replaceFieldsAtIndex(movedChild: Field, newIndex: number) {
        this._fields.replaceAtIndex(movedChild, newIndex)
    }
    removeFields(valueToRemove: Field) {
        this._fields.remove(valueToRemove)
    }

    private readonly _name: $lwClassCore.RequiredPropertyValueManager<string>
    get name(): string {
        return this._name.get()
    }
    set name(newValue: string) {
        this._name.set(newValue)
    }

    public constructor(classifier: $lwCore.Classifier, id: $lwJson.LionWebId, receiveDelta?: $lwClassCore.DeltaReceiver, parentInfo?: $lwClassCore.Parentage) {
        super(classifier, id, receiveDelta, parentInfo)
        this._documentation = new $lwClassCore.OptionalPropertyValueManager<string>(DeltasBase.INSTANCE.Delta_documentation, this)
        this._fields = new $lwClassCore.OptionalMultiContainmentValueManager<Field>(DeltasBase.INSTANCE.Delta_fields, this)
        this._name = new $lwClassCore.RequiredPropertyValueManager<string>($lwClassCore.LionCore_builtinsBase.INSTANCE.INamed_name, this)
    }

    override getPropertyValueManager(property: $lwCore.Property): $lwClassCore.PropertyValueManager<unknown> {
        switch (property.key) {
            case DeltasBase.INSTANCE.Delta_documentation.key: return this._documentation
            case $lwClassCore.LionCore_builtinsBase.INSTANCE.INamed_name.key: return this._name
            default: return super.getPropertyValueManager(property)
        }
    }

    override getContainmentValueManager(containment: $lwCore.Containment): $lwClassCore.ContainmentValueManager<$lwClassCore.INodeBase> {
        if (containment.key === DeltasBase.INSTANCE.Delta_fields.key) {
            return this._fields
        }
        return super.getContainmentValueManager(containment)
    }
}

