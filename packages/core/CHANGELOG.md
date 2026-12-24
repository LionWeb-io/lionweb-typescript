# Changelog

## 0.11.0 — not yet released

* **Breaking changes!** Remove _all_ items marked as `[@]deprecated` or as being “legacy” (but not necessarily/yet `@deprecated`) in their JSDocumentation.
  * The `BuiltinPropertyValue{Des|S}erializer` and `DefaultPrimitiveType{Des|S}erializer` classes, without direct replacements.
  * The `lioncoreBuiltins`, `builtinPrimitives`, `builtinClassifiers`, `builtinFeatures`, `isBuiltinConcept` concepts: instead, use the corresponding properties of a `<LionWeb version>.builtinFacade`, obtainable via `LionWebVersions`.
  * The `lioncore`, `metaConcepts`, and `metaFeatures` constants: instead, use the respective `language`, `metaConcepts`, `metaFeatures` properties of `<LionWeb version>.lioncoreFacade`.
  * The `dynamicReader` function, and the `dynamicExtractionFacade` and `dynamicInstantiationFacade` aliases.
  * The `inheritedCycleWith` and `inheritsFrom` aliases, for the `inheritanceCycleWith` and `inheritsFrom` functions, respectively.
  * The `isRef` alias for the `isResolvedReference` function.
  * The `Datatype` type — note the misspelling in the form of the lowercased “type” postfix.
  * The `booleanDatatype`, `integerDatatype`, `jsonDatatype`, and `stringDatatype` aliases in `LionWebVersions.v2023_1.builtinsFacade.primitiveTypes` — note the misspellings in the form of the lowercased “type” postfixes.

  For convenience, in the following removals are given in the form “`<deprecated/legacy item>` &rarr; `<use instead>`”:
    * `deserializeLanguagesWithReporter`, `deserializeLanguagesWithHandler` &rarr; `deserializeLanguagesFrom`
    * `lioncore{Reader|Writer}` &rarr; `lioncore{Reader|Writer}For` (which is parametrized in the LionWeb version)
    * `lioncoreExtractionFacade` &rarr; `lioncoreReader`, `lioncoreInstantationFacade` &rarr; `lioncoreWriter`
    * `currentReleaseVersion` &rarr; `LionWebVersions.v2023_1.serializationFormatVersion` (when applicable and correct)
    * `PrimitiveType{Des|S}erializer` &rarr; `PropertyValue{Des|S}erializer`
    * `deserializeSerializationChunk`, `deserializeChunk` &rarr; `deserializerWith(serializationChunk, dependentNodes)`
    * `metaPointerFor` &rarr; `metaPointerForFeature`
    * `ExtractionFacade` &rarr; `Reader`, `InstantiationFacade` &rarr; `Writer`
    * `unresolved` &rarr; `referenceToSet` or `UnresolvedReference`, depending on the situation
    * `SimplisticHandler` &rarr; `ProblemReporter`, `AccumulatingSimplisticHandler` &rarr; `AccumulatingProblemReporter`, `AggregatingSimplisticHandler` &rarr; `AggregatingProblemReporter`, `defaultSimplisticHandler` &rarr; `consoleProblemReporter`,
    * `nodeSerializer` &rarr; `serializerWith`

  Also remove usages of these items:
    * The `primitiveTypeSerializer` property of the `SerializationOptions` type.
    * The `problemsHandler` property of the `DeserializerConfiguration` type.

* **Breaking change** (although this is effectively internal API): Replace the (use of the) `shouldBeIdentical` function with a `areSameEntities` function that checks for structural equality of two `LanguageEntity`-s.

* **Breaking changes!** Restructure how property values get (de-)serialized — see separate section below.

* **Breaking change** Remove the `[de]serializeLanguages` functions (without deprecating them first), and their uses throughout the entire codebase.

    > [!TIP]
    > ### Migration guide
    >
    > To migrate from the removed `serializeLanguages` and `deserializeLanguages` functions to their Parameter Object Pattern equivalents:
    >
    > **1. Serialization:**
    > ```typescript
    > // Old
    > import { serializeLanguages } from "@lionweb/core"
    > const chunk = serializeLanguages(language1, language2)
    > 
    > // New
    > import { serializeLanguagesFor } from "@lionweb/core"
    > const chunk = serializeLanguagesFor({ languages: [language1, language2] })
    > ```
    > 
    > **2. Deserialization:**
    > ```typescript
    > // Old
    > import { deserializeLanguages } from "@lionweb/core"
    > const languages = deserializeLanguages(chunk, dependentLanguage)
    > 
    > // New
    > import { deserializeLanguagesFrom } from "@lionweb/core"
    > const languages = deserializeLanguagesFrom({ 
    >     serializationChunk: chunk, 
    >     dependentLanguages: [dependentLanguage] 
    > })
    > ```
    > 
    > **Note:** Both the `serializeLanguagesFor` function, and the `deserializeLanguagesFrom` function, also accept optional `lionWebVersion` and `problemReporter` parameters
    > The `lionWebVersion` parameter specifies the LionWeb version to use for serialization, and, if not provided, it defaults to `LionWebVersions.v2023_1`.
    > The ``problemReporter` parameter is used to report problems, and defaults to `consoleProblemReporter`.

* Change `null` summand of `EnumerationLiteralDecoder` type to `undefined`.
  (This is technically a breaking change, but this type is effectively only part of the internal API.)

* Add a `areSameLanguagesPerMetaPointer` function, to compare the `key` and `version` meta-pointer properties of a `LionWebJsonUsedLanguage` instance with those of an in-memory `Language`.

* *Breaking change!* Unexpose the – potentially confusing – `lioncoreKey` constant.
  (Internal change: improve generation of IDs and keys for LionCore [built-ins] languages.)

* Add LionWeb version **2024.1**, including:
  * A `lookUpBuiltinLionCoreNodeBy` method on the `LionWebVersion` class to look up nodes of the LionCore M3 or built-ins languages by a given `resolveInfo`.
  * The (de-)serializer conforms to § 3.4.2 of the meta-metamodel specification.
  * No `JSON` data type.
  * Implementation of structured data types, including:
    * Meta-concepts for structured data type and their fields, both in the self-definition of 2024.1, as in the meta-types.
    * Methods for `StructuredDataType` and `Field` in `LanguageFactory` class.
    * Constraint on `StructuredDataType` that checks for cyclicity.
    * An `isStructuredDataType` type predicate (function).
    * An `identificationForField` function to conveniently verbose a `Field`’s identification.
    * `StructuredData`, `SimpleData{Des|S}erializer`, and `StructuredData{Des|S}erializer` types.
    * `structuredData{Des|s}erializer` functions that, given an instance of `SimpleData{Des|S}erializer`, return an instance of `StructuredData{Des|s}erializer`.
    * Integrate the `structuredData{Des|s}erializer` functions into the `propertyValue{Des|S}erializerWith` functions.

* Add LionWeb version **2026.1**.

* Fix [issue #395](https://github.com/LionWeb-io/lionweb-typescript/issues/395):
  * The `dependingOn` method of the `Language` class now filters out duplicates.
    This method now also allows adding a LionCore built-in language — previously, it filtered these languages out.

* Fix the return type of the `type` function on `Feature` by widening it to `SingleRef<Classifier | DataType>` which is the effective sum type `SingleRef<Classifier> | SingleRef<DataType>`.


## Restructure how property values get (de-)serialized

What used to be called a “property (de-)serializer” was a function/class that purported to know how to (de-)serialize the values of _any_ `Property`, but effectively only did so for properties which happened to be `PrimitiveType`-typed.
This misnomer isn’t only confusing, but it also turned out to hinder the introduction of structured data types.
To remedy that, the entire API/surface area of (de-)serialization has been restructured.
In particular, the new `Property{Des|S}erializer` types now are function types instead of interfaces, and implementations handle any `DataType` – meaning: `PrimitiveType`, `Enumeration`, and in the future, `StructuredDataType` – that may be encountered in a given set of languages.
The new `propertyValue{Des|S}erializerWith` functions construct implementations from corresponding, appropriate configuration objects, although in practice, it’s those configuration objects that get passed to e.g. the `[de]serializerWith` functions.

This change consists of the following sub-changes (with the breaking ones indicated explicitly):

* Expose a `EnumerationLiteralDecoder` type for functions that decode an `EnumerationLiteral` of an `Enumeration` from a runtime encoding of the former.
* Expose a `EnumerationLiteralEncoder` type for functions that produce a runtime encoding of an `EnumerationLiteral` of an `Enumeration`.
* Expose `standard{Des|S}erializers` constants that are maps [name of standard primitive type] &rarr; [its corresponding (de-)serializing function], and use these in the implementation of the 2023.1 version.
* Add (generic) `Value{Des|S}erializer` types (and use them).
* Add `PrimitiveValue{Des|S}erializerRegistry` types, and corresponding `newPrimitiveValue{Des|s}erializerRegistry` convenience functions.
* **Breaking change!** Replace the `propertyValue{Des|S}erializer` properties of the `LionCoreBuiltinsFacade` type with `primitiveValue{Des|s}erializerRegistry` properties of types `PrimitiveValue{Des|S}erializerRegistry` (resp.).
* **Breaking change!** Remove the `PropertyValue{Des|S}erializer[Function]` types, and corresponding `newPropertyValue{Des|S}erializerRegistry` and `propertyValue{Des|S}erializerFrom` functions.
* Add (new) `PropertyValue{Des|S}erializer[Configuration]` types, and corresponding `propertyValue{Des|S}erializerWith` functions that, given such a configuration, return (de-)serializers of those types.
* Add a `CompleteSerializationConfiguration` type that captures all variability of (de-)serialization, with defaults enforced through the new `completeSerializationConfigurationWithDefaults` function.
* **Breaking change!** Restructure the `{Des|S}erializerConfiguration` types to make use of the new `PropertyValue{Des|S}erializerConfiguration` types, the new `CompleteSerializationConfiguration` type and its derivations.
* Remove “| undefined” from return type of the `ResolveInfoDeducer` type.


## Rework for `resolveInfo`

The `resolveInfo` value of a serialized reference target is now properly supported, instead of the slightly ad-hoc way it was before.
To that end the following changes – many of which are **breaking**! – have been made:

* Introduce a `ResolveInfo` type, as a sum/union type `string | null`, to capture `resolveInfo` values, with `null` meaning “no `resolveInfo` set _on purpose_”.

* An `UnresolvedReference` can only be instantiated with at least one of `targetId` or `resolveInfo` given, meaning: either `targetId` is `undefined`, or `resolveInfo` is `null`, but not both — the constructor throws if this is violated.
  (The second `resolveInfo` constructor argument is now required, i.e.: it can’t be `undefined`.)

* With respect to internal(-only) API:

  * Add a `LinkSettingCoordinates` type, consisting of: node on which to set a `Link` feature (which would typically be a referenc**ing** node), link to set on that node, index of the link to set (which is 0 for a single-valued reference).
    * The `LinkSettingCoordinates` type now also has an additional generic type parameter, whose value is either `Containment` or `Reference`, and is the *first* type parameter.

  * For the `ResolveInfoDeducer` function type:
    * An instance of it already took data on the referenc**ed** target node, but now also takes data on the **source** of the reference, in the form of an instance of `LinkSettingCoordinates<Reference>`.
    * An instance of it always returns a `ResolveInfo`, and never `undefined`.
      (The return type was changed.)
    * Remove the `simpleNameDeducer` function, as it was only used once, and it didn’t deserve the type `ResolveInfoDeducer`.

* Make `Reader.resolveInfoFor` required.

All of these changes have been propagated to the entire codebase.


## 0.10.0

* Introduce `metaPointerFor{Classifier|Feature|Language}` functions, and deprecate the `metaPointerFor` function taking a `Feature`.
  (This change has been propagated throughout the entire codebase.)
* Expose `isValidIdentifier` function.
* Change to the `SingleRef` type — see the separate section below for more explanation.
    * Change the `UnresolvedReference` type to be a class.
    * Deserialization uses `UnresolvedReference` instances – including original `resolveInfo` – to represent unresolved references.
    * Deprecate the `unresolved` constant/“symbol”.
    * Change the `referenceToSet` function into a proper symbol constant.
      *Note* that this is technically a breaking change, but this function should essentially only be used internally.
    * Add a `isReferenceToSet` function which satisfies `isReferenceToSet(referenceToSet)`.
    * Change the `SingleRef` type be a sum type that represents an actual reference, an `UnresolvedReference` instance, or a reference-to-set.
      *Note* that this is a breaking change!
    * Add a `tryToRenderAsText` convenience function to nicely render a reference as text.
    * Add `resolvedOrThrows` and `resolvedOrUndef` convenience functions, to help with the fallout of the change to the `SingleRef` type.
    * Rename the `isRef` function to `isResolvedReference` (keeping an alias for backward compatibility).
* Deserialization now reports on serialized nodes that can’t be deserialized, and doesn’t add/set `null` anymore.
* Serialization skips references that are unresolved and for which no `resolveInfo` can be obtained.
* *Narrow* the type of the argument of the `asIds` function to `Node[]`.
  *Note* that this is technically a breaking change, but this function is essentially only used internally.
* Widen the `abstract` argument to both the `new Concept` (fifth argument) and `LanguageFactory.concept` (second argument) calls, to include the `ConceptModifier` enum with literals `concrete` and `abstract`.
* Deprecate various functions: `deserializeSerializationChunk`, `deserializeChunk`.
* Add a `dynamicReaderFor` function that’s parametrized in `LionWebVersion`.


### Improving references

Previously, the `SingleRef<NT extends Node>` type was the sum of the `NT` and `UnresolvedReference` types.
The latter type had a *single* `unresolved` value representing *any* unresolved reference.
Because `unresolved` equalled `null`, the type definition was effectively:

```typescript
type SingleRef<NT extends Node> = NT | null
```

This approach was somewhat crude, as it lost any information available on/for a reference.
It also didn’t distinguish between an unresolved reference and a required unset reference.

We want to be able to distinguish between unset references.
We also want _“reify”_ unresolved references, by representing an unresolved reference as/by an object that contains all information that’s available on/for the reference, despite it remaining unresolved.
In particular, a reference’s `resolveInfo` might be useful to resolve the reference.
Often, it would allow a user of a modeling environment to select the correct reference target.

So, we extended the `SingleRef` type as follows:

```typescript
type SingleRef<NT extends Node> = NT | UnresolvedReference | typeof referenceToSet
const referenceToSet = Symbol("<unset reference>")
```

The `UnresolvedReference` type is now a *class* holding all that’s available on/for the unresolved reference.

So, the `SingleRef` type has changed in a **breaking** way!
In particular, `null` is no longer a valid value for it, which means that your codebase probably needs to be changed/updated:

* Handle an instance of the `UnresolvedReference` *class*.
* Handle the `referenceToSet` value.
* Not handle a `null === unresolved` value.

Two examples for the latter point:

1. `<expr> ?? undefined` doesn’t have the same executional semantics as before, as `<expr>` would never be a value that would trigger the right-hand side of the `??` operator.
2. `<expr>?.<feature>` (using the “Elvis operator”) doesn’t compile anymore, because `<expr>` can also be an `UnresolvedReference` instance or the `referenceToSet` value, neither of which would have the specified `<feature>`.

The added `resolvedOr{Undefined|EmptyList|Throws}` convenience functions help with dealing with this.
These functions either return `undefined`, an empty list `[]`, or throw an `Error`, respectively.

In most cases, you need to wrap every access to a single-valued reference feature *separately*.
Cookbook:

* Replace `<expr> ?? undefined` with `resolvedOrUndefined(<expr>)`.
* Replace `<expr>?.<feature>` with `resolvedOrUndefined(<expr>)?.<feature>` (with the `?.` “Elvis operator”).
* Replace `<expr>.<feature>.{map|filter|&c.}(...)` with `<feature>` being a multi-valued reference feature with `resolvedOrEmptyList(<expr>.<feature>).{map|filter|&c.}(...)`.

Unfortunately, a chain of dereferences of reference features yields an expression with as many `resolvedOr{Undefined|EmptyList}` wrappings as there are dereferences:
`<expr>.<feature_1>.<feature_2>.<feature_3>` would become `resolvedOrEmptyList(resolvedOrUndefined(resolvedOrUndefined(<expr>.<feature_1>).<feature_2>).<feature_3>)`,
where `<feature_i>` are reference features, with `<feature_1>`, `<feature_2>` being single-valued, and `<feature_3>` multi-valued.

The added `resolvedOrDefault` convenience function can be used for situations where neither `undefined` nor an empty list are appropriate, or just to avoid an extra `?? <default value>`.
Finally, in situations where anything but a real reference is an error, you can use the added `resolvedOrThrows` convenience function.

The following things have been added as well:

* A `referenceToSet` value can be conveniently detected through the new `isReferenceToSet` function.
* A `SingleRef` value is rendered textually through the `tryToRenderAsText` function.
The “try” part of the function’s name pertains to it returning `undefined` if the given reference value is either `undefined` (in case the reference is optional), or is `referenceToSet`.


## 0.9.0

(No changes)


## 0.8.0

* The `NT` type parameter of `SingleRef<NT>` now extends the `Node` base type.
* Move `IdOrUnresolved` type to the `class-core` package, as it was used only there and in `delta-protocol-common`.
  * Remove the `serializedRef` function as it was a duplicate of `idFrom` in `class-core`.
* To be able to introduce multiple LionWeb versions explicitly:
  * Introduce `Serializer` and `SerializerConfiguration` types, and `serializerWith` function as a replacement (keeping an alias for backward compatibility) for the `nodeSerializer` function with a better API (using the Parameter Object pattern).
  * Introduce `Deserializer` and `DeserializerConfiguration` types, and a `deserializerWith` function as a replacement (keeping an alias for backward compatibility) for the `deserializeSerializationChunk` function with a better API (using the Parameter Object pattern).
  * Rename `SimplisticHandler` interface to `ProblemReporter`, and propagate that renaming, keeping alias for backward compatibility.
* Introduce an explicit `UnresolvedReference` type, a corresponding `isUnresolvedReference` type function, and a `referenceToSet` function to produce reference (target) placeholders, and propagate their use throughout the codebase.
* Add a second argument to the `ResolveInfoDeducer` function type, to also pass the containing reference.
  *Note* that this is technically a breaking change, but the `ResolveInfoDeducer` type is essentially part of the internal API.
* Introduce `propertyValue{Des|S}erializerFrom` functions to build `PropertyValue{Des|S}erializer` instances with in a more convenient and code-compact way.
  * Deprecate the `BuiltinPropertyValue{Des|S}erializer` classes as legacy.
* Array-typed fields in the LionCore classes are now read-only.
* Add support for multiple LionWeb protocol versions:
  * Introduce a `LionWebVersion` class that encapsulates a LionWeb version.
    * Add a `LionWebVersions` enumeration, the latter having a single `v2023_1` literal.
  * Introduce a `LionCoreBuiltinsFacade` type and `lioncoreBuiltinsFacade` instance that façades the details LionCore built-ins.
    * The `builtin{Classifiers|Features|Primitives}` and `lioncoreBuiltins` constants, and `isBuiltinConcept` function, are kept for backward compatibility, but are now deprecated.
    * (This change has been propagated throughout the entire codebase.)
  * Introduce a `LionCoreFacade` type and `lioncoreFacade` instance that façades the details LionCore meta-meta-model language.
    * The `meta{Concepts|Features}` and `lioncore` constants are kept for backward compatibility, but are now deprecated.
    * (This change has been propagated throughout the entire codebase.)
  * Introduce a `deserializeLanguagesFrom` function, deprecate the `deserializeLanguagesWithReporter` function, and replace use of the latter with the former throughout the codebase.
  * Introduce `lioncoreReaderFor` and `lioncoreWriterFor` functions that are parametrized with a LionWeb version, deprecate the `lioncoreReader` and `lioncoreWriter` constants, and replace use of the latter with the former throughout the codebase.
  * Introduce a `serializeLanguagesFor` function, and a `LanguageSerializationData` type for the single argument of that function.
  * Deprecate the `currentReleaseVersion` constant, and replace use of the latter with `LionWebVersions.v2023_1.serializationFormatVersion` throughout the codebase.
  * Add a LionWeb version to the parameters of (de-)serialization functions, which defaults to the `LionWebVersions.v2023_1`.
  * Introduce an `allLionWebVersions` constant with all the `LionWebVersion`s.
  * Add a `v2023_1` constant representing the 2023.1 LionWeb version, and replace the use of the `lioncore[Builtins]Facade` constants with `v2023_1.{lioncore|builtins}Facade` as much as possible throughout the codebase.
* Deprecate aliases/legacy versions: `PrimitiveType{Des|S}erializer` &rarr; `PropertyValue{Des|S}erializer`, `ExtractionFacade` &rarr; `Reader`, `InstantiationFacade` &rarr; `Writer`.
* Pull the `iBuiltinNodeConcept` method from the `LionCoreBuiltinsFacade` interface, make it an exported function, and extend its functionality — see its JSDoc.
* Add a `lionWebVersionFrom` function that tries to match a `serializationFormatVersion` string to a literal of `LionWebVersions`.
* (Export `M3Node` as a class, not just as a type.)
* Extend `Reader` with an optional second type parameter `RT` (extending `Node`), which defaults to `NT`.
  The type of its optional `resolveInfoFor` property is widened to `ResolveInfoDeducer<RT>`.
  The default for the `RT` type parameter and the type-widening ensure that this change is backward compatible, also when propagated throughout the entire codebase.


## 0.7.2

* Modify the `MultiRef<NT>` type to also be able to explicitly contain unresolved references, represented through the `unresolved` type.
    ***Note***: this means that values that have this type need to actively deal with `unresolved` values!
    The easiest way to do this, is to just filter the multi-value using `.filter(isRef)`.
    (Previously, a deserialized multi-value could already contain `unresolved` values, but wasn't typed accordingly.)


## 0.7.1

(The 0.7.0 release was deprecated because its `validation` package was faulty.)

* Fix [bug #203](https://github.com/LionWeb-io/lionweb-typescript/issues/203).
* (Fix that running setup on the test package for a second time fails.)
* Extract utility functions to `@lionweb/ts-utils`, and `Id` (as `LionWebId`) to `@lionweb/json`.
* Errors thrown by the built-in `DefaultPrimitiveTypeDeserializer` and `DefaultPrimitiveTypeSerializer` are improved to say what `Property` they pertain to.
* Fix that `PrimitiveTypeSerializer.serializeValue` returns `undefined` instead of `null` – which is according to spec – for an empty property value.
* Fix misspellings of “data type” including camel-cased versions, particularly:
    * Classes `Datatype[Register]` &rarr; `DataType[Register]`, which are part of the LionCore built-ins or the infrastructure around that.
        The original class `Datatype` is kept in a backward compatible way (by extending from the renamed class), and is to be deprecated and removed at some point.
    * Members `{string|boolean|integer|json}Datatype` of `builtinPrimitives` &rarr; `<*>DataType` with the former kept as aliases – to be deprecated and removed at some point.
* Remove type `BuiltinPrimitive` that couldn't really be used sensibly anywhere.
* Introduce interface `PropertyValueSerializer` that will replace `PrimitiveTypeSerializer` – which is kept for backward compatibility, for now – in the next major release.
    This includes:
    * Introduce class `BuiltinsPropertyValueSerializer` as a future replacement for `DefaultPrimitiveTypeSerializer`.
    * Introduce field `SerializationOptions.propertyValueSerializer` as a future replacement for `SerializationOptions.primitiveTypeSerializer`.
* Introduce interface `PropertyValueDeserializer` that will replace `PrimitiveTypeDeserializer` – which is kept for backward compatibility, for now – in the next major release.
  This includes introducing class `BuiltinsPropertyValueDeserializer` as a future replacement for `DefaultPrimitiveTypeDeserializer`.
* Introduce a function `nodeSerializer` that takes configuration consisting of an `ExtractionFacade` instance and an optional configuration object, and returns a function that takes (an array of) nodes and returns a serialization chunk.
    **Note** that this function is essentially experimental, and that its signature might change in the near future!
* Rename `ExtractionFacade` (and its instances) to `Reader`, keeping aliases for backward compatibility, to be deprecated and removed later.
* Rename `InstantiationFacade` (and its instances) to `Writer`, keeping aliases for backward compatibility, to be deprecated and removed later.
* Expose `classifier` and `ikeyed` through `metaConcepts`, and expose `lioncoreReader` and `lioncoreWriter` as well.
* Added a type parameter `PNT` to the `Writer` interface, which is the type for the parent node passed to the `.nodeFor(...)` method (as its first argument), and which equals the `NT` type parameter by default.
* Expose functions `areSameClassifiers` and `areSameLanguages` that compare two given classifiers, resp., languages by their meta-pointers.
* Rename `inheritsFrom` &rarr; `inheritsDirectlyFrom`, and `inheritedCycleWith` &rarr; `inheritanceCycleWith` for more naming clarity, keeping aliases for backward compatibility, to be deprecated and removed later.
* Add function `isPartition`.
* Improve performance of `deserializeSerializationChunk` function ever so slightly.
* Remove the unused (and non-performant) `NaiveSymbolTable` class.
* Improve performance of `nodeSerializer` function a tiny bit.
    * Fix a bug where some features' values are serialized multiple times.
* Expose feature resolution, through the `featureResolversFor` function (and associated types), which performs proper checking.
  This avoids undebuggable `undefined` dereferencing at runtime in `deltaDeserializer` and `eventToDeltaTranslator` functions.
* Package `src/` again (— i.e., don't ignore for NPM packaging.)
* Add `serializedRef` function that serializes a single reference target.
* Introduce singleton instances `builtinPropertyValue{Deserializer|Serializer}` of `BuiltinPropertyValue{Deserializer|Serializer}` which are properly sealed, and use them wherever possible
    — also in other packages, without explicit mention in their changelogs.


## 0.6.12

* `LanguageFactory` instances take care of containment: e.g., creating an entity automatically adds that to the language, and likewise for features (to classifiers) and literals (to enumerations). 

* Add an object type `SerializationOptions` to configure the `serializeNodes` function.
    All options (which are all optional) are:

    1. `serializeEmptyValues`: a boolean flag that determines whether empty (unset) feature values are explicitly serialized or skipped during serialization.
        This potentially reduces the size of the serialization substantially, helping with performance.
        The default value is `true`, meaning that empty values are explicitly serialized — either as `null` for properties, or `[]` for links.
    2. `primitiveTypeSerializer`: an implementation of the `PrimitiveTypeSerializer` interface type.
        The default value is an instance of `DefaultPrimitiveTypeSerializer`.

    A primitive type serializer can be passed to `serializeNodes` in two ways:

    1. Via the `primitiveTypeSerializer` field of the `SerializationOptions` object that's passed as the third argument.
    2. Directly as the third argument. (*Warning!* This way may become deprecated in the future.)

* Widen type of argument of `idOf` to `Node`.

* Have the `INamed` interface not extend `Node`.
    Also remove unused `isIKeyed` function.

* Add `featureMetaType` function and `FeatureMetaType` type.

* Expose `metaPointerFor` function that computes the `LionWebJsonMetaPointer` for a `Feature`.

* Expose `IdOrUnresolved` type that expresses a value is either an `LionWebId` or a value to indicate that resolution to a node previously failed.

* Expose `isMultiple` function that determines whether a `Feature` is multi-valued.


## 0.6.11

* Separate CHANGELOG from README.
* Move the reference util functions (`referenceValues`, `incomingReferences`, `referencesToOutOfScopeNodes`) and type (class `ReferenceValue`) from the `utilities` package to `core`.
    Aliases (as re-exports) are left in its place to avoid code breaking.
    The move is necessary because not all clients of `@lionweb/utilities` can install the Node.js-specific dependencies of the dependencies that package (such as `crypto`).
* The `childrenExtractorUsing` and `nodesExtractorUsing` functions now also extract annotations — ([issue 181](https://github.com/LionWeb-io/lionweb-typescript/issues/181)).


## 0.6.10

* Make `DefaultPrimitiveTypeDeserializer` and `DefaultPrimitiveTypeSerializer` be able to deal with duplicate definitions of data types.
    * Expose a function `shouldBeIdentical` that determines whether two data types should be structurally equal based on equality of: meta-type, key, and language's key.
* Make serializer more resilient against unresolved (i.e., `null`-valued) children.
* Fix that `resolveInfo` of a serialized reference must be `null`, not `undefined`.


## 0.6.9

* Improve deserialization:
    * Produce more meaningful messages for problems
    * Configure how problems are reported through an instance of a `SimplisticHandler`, calling a new function `deserializeLanguagesWithHandler`.
      The default value for the handler is `defaultSimplisticHandler` which just reports the problem to the JavaScript console (using `console.log`).
      The `AccumulatingSimplisticHandler` class accumulates the problems reported, which can be accessed through its `allProblems` method.
      The `AggregatingSimplisticHandler` class aggregates the problems reported (with count), which can be output using its `reportAllProblemsOnConsole` method, and accessed through its `allProblems` method.
    * Pass dependent languages also _as languages_ from languages deserializer to regular deserializer, not just as referable data (which is only useful for the built-ins)
* Fix a bug in the serializer that caused an "unhelpful" exception on an unset or unresolved — i.e., "not-connected", represented by a `null` value — reference target .
  Now, such reference targets are simply skipped.


## 0.6.8

* With respect to deserialization:
    * Relax deserialization to just skip serialized nodes for which the corresponding M2 data can't be found.
    * Fix a bug w.r.t. enumeration literals — deserializing changed the keys of enumeration literals in the language's definition.
    * Deserialization doesn't throw on unresolvable references, but warns on the console and returns `null` (which means “unresolved”).
* Export `byIdMap` function, which computes a map id &rarr; thing from an array of things with an `id`, from the package.
* Make `LionWebJsonProperty.value` `null`-able, to align with the specification.


## 0.6.7

* Fix cycle in imports that some bundlers were having trouble with.


## 0.6.6

* The serializer now also serializes annotations.
* Add support for custom primitive types.
  Specifically:
    * A new interface type `PrimitiveTypeSerializer`.
    * A default implementation `DefaultPrimitiveTypeSerializer` of that that's aware of the LionCore built-in primitive types.
    * `serializeNodes` has an additional argument of type `PrimitiveTypeSerializer` with as default value an instance of `DefaultPrimitiveTypeSerializer`.


## 0.6.5

* Add support for custom primitive types.
  Specifically:
    * A new interface type `PrimitiveTypeDeserializer`.
    * A default implementation `DefaultPrimitiveTypeDeserializer` of that that's aware of the LionCore built-in primitive types.
    * `deserializeSerializationChunk` has an additional argument of type `PrimitiveTypeDeserializer` with as default value an instance of `DefaultPrimitiveTypeDeserializer`.
* Expose function `inheritsFrom`.


## 0.6.4

* Add functions `mapValues` and `instantiableClassifiers`.
* Add a method `SymbolTable.languageMatching` to look up a language.


## 0.6.3

* The deserializer now deserializes all nodes in the serialization chunk, not just the root nodes (identified as having `parent` set to `null`).
  (This fixes [issue #145](https://github.com/LionWeb-io/lionweb-typescript/issues/145).)
    * Also: `deserializeChunk` is renamed to `deserializeSerializationChunk` for naming consistency, although `deserializeChunk` is retained as an alias.
* Add a method `metaType` to M3 types, to deduce classifiers' names from.
  (That fixes [issue #143](https://github.com/LionWeb-io/lionweb-typescript/issues/143).)


## 0.6.2

* Add a method `Classifier.metaPointer`.


## 0.6.1

* Introduce a `isBuiltinNodeConcept` function that checks whether a classifier happens to be the `Node` concept built into LionCore.
* Add a reference `annotates` to `Annotation`.


## 0.6.0

* Introduce a type `SymbolTable` to encapsulate lookup of languages' entities and their features.
    * Provide a naive and a memoising implementation of the `SymbolTable` abstraction, and use the latter in the deserializer to make that (a bit) more performant.


## 0.5.0

This is the first version corresponding to a release of LionWeb (version: 2023.1) as a whole.

* Remove JSON Schema generation functionality – this wasn't up-to-date at all.
* Implement persistence of annotations on `Node`s, including (de-)serialization.
* Added an optional field `resolveInfoFor` to the `ExtractionFacade` type, to compute the field `resolveInfo` field of a serialized reference target.
  The default used is to check whether a node instance implements `INamed` and takes the value of the `name` field.
* _Breaking change:_ `serializeLanguage` and `deserializeLanguage` are now "multi-lingual" in the sense that a serialization chunk can contain multiple `Language`s.
  As a result, these functions have been renamed to (the plural) `serializeLanguages` (with varargs), and `deserializeLanguages` (returning `Language[]`).
* (Bugfix:) Deserialize `Annotation`s.
* _Breaking change:_ Rework ID and key generation in the LionCore `LanguageFactory`.
  As part of that:
    * Add `String[s]Mapper` types, a `StringsMapper` instance `last`, and functions `concatenator` and `chain` to produce instances of them.
    * Remove `M3Node.keyed` and the "awkward" key generation in the `InstantiationFacade` for the LionCore language.
    * Remove types `IdGenerator`, and `KeyGenerator` and everything related to that.
    * Expose keys (instead of qualified names) for LionCore M3 and the LionCore built-ins.
* Add a type `DynamicINamed` and an M3-function `conceptsOf`, primarily for generation purposes.
* Move `asText` and ID checking to `@lionweb/utilities`.
* Expose a helper function `nameSorted`.
* Rename `ConceptInterface` &rarr; `Interface`.
* Change names: `ReadModelAPI` &rarr; `ExtractionFacade`, `WriteModelAPI` &rarr; `InstantiationFacade`.
* Change name of `concept` fields to `classifier`, and their types (where applicable) to `Classifier`.
* Fix `license` field in `package.json` to `"Apache-2.0"`.
* Replace all occurrences of "LIon" (with uppercase 'I') with "Lion" (with lowercase 'i').
* Split the `ModelAPI` interface into a read- and write-part: `ReadModelAPI` vs. `WriteModelAPI`.
* Make fixes w.r.t. multi-language models.
* Migrate from Deno to Node.js.
* Implement import of enums in Ecore importer.


## Prior to 0.5.0

No changelog has been kept for previous versions, regardless of whether these were published or not.

