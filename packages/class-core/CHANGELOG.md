# Changelog

## 0.11.0 — not yet released

* **Breaking changes!** Remove _all_ items marked as `[@]deprecated` or as being “legacy” (but not yet `@deprecated`) in their JSDocumentation.
  * Remove the `defaultPropertyValueSerializer` function: replace with `LionWebVersions.<version>.builtinsFacade.propertyValueSerializer`.
  * Remove the `serializeDelta` function: use `deltaSerializer` instead.
  * Remove the variants of the `nodeBaseDetailedDeserializer` and `nodeBaseDeserializer` functions that take anything other than one (full) configuration object.

  This is documented in the following in the form “`<deprecated/legacy item>` &rarr; `<use instead>`”:
    * `DeltaHandler` &rarr; `DeltaReceiver`, `collectingDeltaHandler` &rarr; `collectingDeltaReceiver`, `LatchingDeltaHandler` &rarr; `LatchingDeltaReceiver`
    * `nodeBaseDeserializerWithIdMapping` &rarr; `nodeBaseDetailedDeserializerWith`

  Also remove usages of these items:
    * The `deserializeWithIdMapping` property of the `Forest` class.

* The `deserializeInto` method of the `Forest` class now accepts a `serializationChunk` argument of type `OnlyNodesOfLionWebJsonChunk`, so it can directly accept the response from e.g. `LionWebClient.subscribeToPartitionContents`.

* Update version of `mobx` dependency from 6.15.0 &rarr; 6.16.1.

* **Breaking changes!** Propagate the restructuring of (the API w.r.t.) how property values get (de-)serialized from the `core` package.
    In particular, this means:

    * Remove the `PropertyValueSerializerConfiguration` type, and corresponding `propertyValueSerializerWith` function.
    * The `deltaSerializer` function now just receives a `PropertyValueSerializer` instance.
    * Add a `NodeBaseSerializationConfiguration` type that captures all variability of (de-)serialization of models based on `class-core`.
    * Add two `nodeBasePropertyValue{Des|S}erializerWith` functions to instantiate `PropertyValue{Des|S}erializer` from (partial) instances of the `NodeBaseSerializationConfiguration` type.
    * Change the `nodeBase[Detailed]DeserializerWith` functions to have a (partial) instance of the `NodeBaseSerializationConfiguration` type, and remove the `DeserializerConfiguration` type.
    * Change the `Forest` constructor to take a (partial) instance of the `NodeBaseSerializationConfiguration` type.

* The (de-)serializer conforms to § 3.4.2 of the meta-metamodel specification, as part of the support for version 2024.1.

* Fix [issue #387](https://github.com/LionWeb-io/lionweb-typescript/issues/387):
  * The `updateWith` method of the `IdMapping` class now checks whether the ID of the node to update the ID mapping with has already been registered.
    If it has been, and the registered node isn’t the same as the node passed to `updateWith`, the method throws.
  * The `createNode` method of the `Forest` class now also updates the forest’s ID mapping with the created node.

* Fix [issue #400](https://github.com/LionWeb-io/lionweb-typescript/issues/400):
  The `invertDelta` function now inverts all deltas inside a `CompositeDelta`, and *also reverses them*.

* Fix [issue #388](https://github.com/LionWeb-io/lionweb-typescript/issues/388):
  Replacing a child of a multi-valued containment with an uncontained node now produces a `ChildReplacedDelta`, instead of throwing an `Error`.

* **Breaking change!** Clean up the generated APIs w.r.t. move methods — this is [issue #343](https://github.com/LionWeb-io/lionweb-typescript/issues/343):
  * Remove the non-offset-based `moveAnnotation` methods from the `INodeBase` interface and `NodeBase` class, and rename the offset-based move methods to drop the `OffsetBased` infix.
  * Remove the non-offset-based `move[Directly]` methods from the `MultiContainmentValueManager` class, and rename the offset-based move methods to drop the `OffsetBased` infix.
  * Remove the non-offset-based `move[AndReplaceAt][Directly]` methods from the `AnnotationsValueManager` class, and rename the offset-based move methods to drop the `OffsetBased` infix.

* The `fromRefId` method of the `IdMapping` class now returns an appropriate `UnresolvedReference` instance when invoked with a non-`null`, but unmapped ID (instead of a `referenceToSet`).

* The `nodeBaseResolveInfoDeducer` function – which is part of the *internal API* – now falls through to reflectively trying to access a `name` property from a built-in `INamed` interface, with the `LionCore_builtinsBase` tried first.

* The `resolveInfo` data is now stored by the reference value managers, and the APIs of these (classes) have changed accordingly:
  * For the `ReferenceValueManager` class:
    * Add second, optional `resolveInfo` argument to the `addDirectly` method.
  * For the `SingleReferenceValueManager` class:
    * Add a `getResolveInfoDirectly` method.
    * Add a second, optional `resolveInfo` argument to the `addDirectly` method, and “unwiden” its first argument to `SingleRef<RT>`.
    * Add second, optional `resolveInfo` argument to the `setDirectly` method.
  * For the `OptionalSingleReferenceValueManager` class:
    * Add second, optional `resolveInfo` argument to the `addDirectly` method.
    * Add a second, optional `resolveInfo` argument to the `set` method.
  * For the `RequiredSingleReferenceValueManager` class:
    * Add a second, optional `resolveInfo` argument to the `set` method.
  * For the `MultiReferenceValueManager` class:
    * Add a `getResolveInfosDirectly` method.
    * Add second, optional `resolveInfo` argument to the`add`, and `addDirectly` methods.
    * Add third, optional `resolveInfo` argument to the `insertAtIndex`, and `insertAtIndexDirectly` methods.
  * The `deepDuplicateWith` function is now aware of the existence of `referenceToSet`, unresolved references, and the persistence of `resolveInfo` on references managed by a `ReferenceValueManager`.

* For resolving (previously-)unresolved references:
  * A `DetailedDeserialization` instance – as returned by `nodeBaseDetailedDeserializerWith(...)` – now also contains the unresolved references, as the `unresolvedReferencesById` field.
  * Add a `replaceAtIndexDirectly` method to the `MultiReferenceValueManager` class.
  * Add a `nodes` property to the `IdMapping` class that returns all mapped nodes.
  * An instance of the `Forest` class tries to resolve unresolved references as part of invocations of the `createNode`, `addPartition`, `deserializeInto`, and `applyDelta` methods.

* All methods on the `FeatureValueManager` class, except for `isSet()`, are now `protected`.
Same goes for `PropertyValueManager.property`, `ContainmentValueManager.containment`, and `ReferenceValueManager.reference`.

* Rename the `replaceAtIndexDirectly` method of the `MultiReferenceValueManager` class to `setAtIndexDirectly`.

* Remove the unused `moveAndReplaceDirectly` method of the `MultiReferenceValueManager` class.

* Fix a bug in the `remove` method of the `OptionalMultiReferenceValueManager` class.
Also remove the now-unused `removeDirectly` method of the `MultiReferenceValueManager` class.

* Add a `nameOn` function that returns the value of a suitable “name” property on a given node.

* The `nodeBaseResolveInfoDeducer` function returns `null` when `resolveInfo` is set to `null` on a reference, instead of trying to derive `resolveInfo` from the name.

* Add `resolveInfo` fields to the `Reference{Added|Changed|Deleted}Delta` classes, and propagate throughout the codebase.

* Add `setAtIndex` and `setResolveInfoAt` methods to the `MultiReferenceValueManager` class.

* **Breaking change!** Rework the API of the `SingleReferenceValueManager` class (and its subclasses) w.r.t. unsetting a single-valued reference:
  * The `setDirectly` and `set` methods no longer accept `undefined` as their target argument.
  * Add an `unsetDirectly` method (which doesn’t emit a delta) and an abstract `unset` method (which emits a `ReferenceDeletedDelta` when the reference was set) to unset a reference instead.
    The `unset` method of the `RequiredSingleReferenceValueManager` class throws, as a required reference cannot be unset.
  * Move the `set` method up from the `OptionalSingleReferenceValueManager` and `RequiredSingleReferenceValueManager` classes to the `SingleReferenceValueManager` class.

* **Breaking change!** In the `ReferenceValueManager` class:
  * The abstract `getDirectly` method now returns either a `SingleRef<RT> | undefined` or a `MultiRef<RT>` — dropping the `| undefined` from the latter.
  * The abstract `addDirectly` method now takes a non-`undefined` target *and* a required `resolveInfo` argument: `addDirectly(newTarget: SingleRef<RT>, resolveInfo: ResolveInfo)`.
* The applier of a `ReferenceDeletedDelta` on a single-valued reference now invokes `unsetDirectly`.
* The deserializer and the `deepDuplicateWith` function now propagate the `resolveInfo` of references as-is (so `null` stays `null`), instead of mapping `null` to `undefined`.

* **Breaking change!** In the `ReferenceValueManager` class and its subclasses: any `newResolveInfo: ResolveInfo` argument doesn’t have a default value of `null` anymore.

* **Breaking change!** in the `ReferenceValueManager` class and its subclasses. For any pair of arguments consisting of a `newTarget: SingleRef<RT>` and a `newResolveInfo: ResolveInfo`, if the `newTarget` is an unresolved reference, `newResolveInfo` MUST match the `resolveInfo` of the unresolved reference.

* Add a `setResolveInfo` method to the `SingleReferenceValueManager` class.


## 0.10.0

* Add support for offset-based move and move+replace actions:
  * Add `move[AndReplace]OffsetBased[Directly]` functions to value managers for (multi-valued) containments and annotations.
  * Add `move[AndReplace]AnnotationOffsetBased` methods to both `NodeBase` and `INodeBase` (so instances are assignment-compatible).
  * Update `ChildMoved[AndReplaced]InSameContainmentDelta` and `AnnotationMoved[AndReplaced]Delta` classes, as well as associated appliers and inverters, to align with latest, offset-based versions of those deltas.
* Fix (and rework) `asTreeTextWith` textualizer function to deal with the widened `SingleRef` type.
* W.r.t. the deserializer:
  * It now returns `UnresolvedReference` instances for unresolved references instead of `referenceToSet`.
  * Change the type of the `Deserializer` type to `OnlyNodesOfLionWebJsonChunk` to radiate that deserializers produced by this package only require the `nodes` field, but not the `serializationFormatVersion` and `languages` fields.
  * It no longer returns orphaned nodes – i.e. nodes that are contained by nodes that are neither in the chunk-to-deserialize nor provided through an ID mapping – as root nodes, and reports (about) those orphaned nodes.
    (This made for confusing textualizations, a.o. problems.)
  * Add an optional `lionWebVersion` property (of type `LionWebVersion`) to the `DeserializerConfiguration` and `PropertyValueSerializerConfiguration` types.
* Deprecate the `serializeDelta` function in favor of the `deltaSerializer` function which takes a `LionWebVersion` version as its 1st (and so far only) argument, which defaults to the 2023.1 version.
  As part of that: 
  * Deprecate the `defaultPropertyValueSerializer` constant, which was only used in the `serializeDelta` function anyway.
  * Replace usage of the deprecated `serializeDelta` function with `deltaSerializer()` throughout the codebase.
* Rename (and document) the `RootsWithIdMapping` type to `DetailedDeserialization` and the `nodeBaseDeserializerWithIdMapping` function to `nodeBaseDetailedDeserializer`, keeping aliases for backward compatibility.
  * Also add a `nodes` field to `DetailedDeserialization`, containing *all* deserialized nodes.
* Change all occurrences of `LionWebJsonChunk` type in delta serialization types to `LionWebJsonDeltaChunk`.
* Expose a `serializeAsDeltaChunk` function — and propagate its use to the delta protocol packages.
  * Fix a bug in the value managers for multi-valued containments:
    a call to `insertAtIndex` with a child that’s already in the managed multi-valued containment now results in a `ChildMovedInSameContainmentInSameParent` delta with a correct `indexOffset`
    (instead of the effective `newIndex`).
* Perform **breaking** renamings of types:
  * `ChildMovedFromOtherContainmentDelta` &rarr; `ChildMovedFromContainmentInOtherParentDelta`
  * `ChildMovedFromOtherContainmentSerializedDelta` &rarr; `ChildMovedFromContainmentInOtherParentSerializedDelta`
  * `ChildMovedAndReplacedFromOtherContainmentDelta` &rarr; `ChildMovedAndReplacedFromContainmentInOtherParentDelta`
  * `ChildMovedAndReplacedFromOtherContainmentSerializedDelta` &rarr; `ChildMovedAndReplacedFromContainmentInOtherParentSerializedDelta`
  * `ChildMovedInSameContainmentDelta` &rarr; `ChildMovedInSameContainmentInSameParentDelta`
  * `ChildMovedInSameContainmentSerializedDelta` &rarr; `ChildMovedInSameContainmentInSameParentSerializedDelta`
  * `ChildMovedAndReplacedInSameContainmentDelta` &rarr; `ChildMovedAndReplacedInSameContainmentInSameParentDelta`
  * `ChildMovedAndReplacedInSameContainmentSerializedDelta` &rarr; `ChildMovedAndReplacedInSameContainmentInSameParentSerializedDelta`


## 0.9.2

* Applying a composite delta no longer throws an exception with message "application of delta of class CompositeDelta not implemented", but works instead.


## 0.9.1

* Adding the same child twice using `SingleContainmentValueManager.addDirectly` – used exclusively and internally by the deserializer and duplicator – doesn’t throw an error (regardless of whether the serialization format specification allows this).


## 0.9.0

* (Regenerate built-ins language implementation after changes to `class-core-generator`.)


## 0.8.0

* Receive the `IdOrUnresolved` type from the `core` package, and export that and the `idFrom` function.
* Improve the API surface of the `nodeBaseDeserializer[WithIdMapping]` functions:
    * Expose a `DeserializerConfiguration` type, which encompasses the (partially optional) parameters that are likely unchanging per invocation of the deserializer.
    * Use that type to as the single parameter to the `nodeBaseDeserializer[WithIdMapping]` functions.
      The original signature is also still valid, but deprecated.
    * Move the `propertyValueDeserializer` and `problem[s]Handler` parameters of the `Deserializer` type to the `DeserializerConfiguration` type.
      *Note* that this is a **breaking change**, but these parameters weren’t used outside of tests anyway.
* Simplify `Deserializer` type, by removing the `dependentNodes` parameter: (only) pass an appropriate instance of `IdMapping` instead.
  *Note* that this is a **breaking change**, but either parameter is optional and carries the same information, so this should avoid confusion and misuse.
* Add a `Forest` class that encapsulates a “forest” of partitions, together with their ID mapping, a factory, a deserializer – also deserializing into the forest –, and methods to apply deltas.
    * Add a `ObservableForest` class that is Mobx-observable.
* Propagate `reference` field of `LionWebJsonReferenceTarget` type now being `null`able.
* Fix that the annotations value manager always tries to detach an annotation to remove, even if it isn’t contained through the value manager’s container.
* Rename the `problemsHandler` property of the `DeserializerConfiguration` to `problemReporter` (also using the renamed type), keeping an alias for backward compatibility.
* Rename the `IdOrUnresolved` type to `IdOrNull`, without keeping an alias because this type is essentially for internal use only.
* Improve textualization: “none” for empty multi-valued links, and “not set” for unset single-valued links, instead of “nothing” in both cases.
* Remove all reference-related deltas, except for `Reference{Added|Changed|Deleted}Delta`.
  *Note* that this is a **breaking change**, due to a [change to the protocol specification](https://github.com/LionWeb-io/specification/issues/431), without providing backward compatibility e.g. by only deprecating those classes.
* Propagate the change to the `ResolveInfoDeducer` type from the `core` package.
* Expose the `nodeBaseReader` function that’s already used by packages downstream.
* Adjust the `Reference{Added|Changed|Deleted}Delta` delta types, replacing “target” with “reference”, and propagate that change to the entire codebase.
  *Note* that this is a **breaking change**, due to a [change to the protocol specification](https://github.com/LionWeb-io/specification/issues/414), without providing backward compatibility e.g. by only deprecating those classes.
* The type `Reader<INodeBase, Node>` is used everywhere, so references from an `INodeBase` can now target any type of `Node`s, rather than only `INodeBase`s.
  * The `IdMapping` class now maintains a mapping &rarr; `Node`, rather than `INodeBase.
  * Add a `nodeBaseFromId` method to this class to specifically return `INodeBase`s.
* The `createNode` method of `Forest` prevents deltas from being emitted as long as they pertain to partitions that haven’t been registered in the forest yet.


## 0.7.2

* Implement a `propertyValueSerializerWith` function that produces a `PropertyValueSerializer` instance to serialize properties’ values with, properly dealing with enumerations as well.
* Ensure that deltas w.r.t. features of a node are only emitted when that node is *attached*, i.e. it is a partition itself, or (in-/)directly contained by a partition.
* (Use the modified `MultiRef<T>` type instead of `SingleRef<T>[]` — this is an idempotent change.)


## 0.7.1

(The 0.7.0 release was deprecated because its `validation` package was faulty.)

* Replace util functions with ones from `ts-utils`.
* For the `IdMapping` class:
  * Add a method `tryFromId` that returns `undefined` on an unknown ID, rather than throwing an error.
  * Add `reinitializeWith` and `mergeIn` methods.
  * (Plus: add documentation to existing methods.)
* Add a method `combinedFactoryFor` to combine(/“compose”) (at runtime) the factories from multiple languages (represented by their `ILanguageBase` implementations) into one factory.
* Add multiple deltas – in all their aspects: types, (de-)serializers, appliers, inverters – that correspond to events from the delta protocol specification.
* Expand value managers with methods:
  * annotations: `moveAndReplaceAtIndex[Directly]`
  * containments: `replace{With|AtIndex}`
  * references: `removeAtIndexDirectly`, `moveAndReplaceDirectly`
* Add a `deltaReceiverForwardingTo` function that returns a delta receiver function that forwards received deltas to the given delta receivers.
* Add a `Compositor` class that can be used to gather deltas into composite deltas.
* Rename `DeltaHandler`, `handleDelta`, etc. to `DeltaReceiver`, `receiveDelta`, etc. to be more in line with C# implementation — keeping the previous names as legacy aliases.
  (And: `latching` &rarr; `latchingDeltaReceiverFrom`.)
* Improve performance of deserializer a little bit (— potentially).
* Implement inverters for all deltas.
* Fix single-containment and -reference value managers.
* (Fix a small cosmetic thing in `asTreeTextWith`: unset properties’ values now get shown as “`<not set>`” instead of as “`$<not set>`” — note the removed `$`.)
* Dependent nodes can now be passed to a deserializer as an `IdMapping` instance as well.


## 0.6.13

* Add a getter `referenceTargets` to `INodeBase` that – like the `children` getter for containments – returns an array of all nodes targeted by reference features (direct and inherited) of the classifier of the node.
    *Note* that these getters are (in principle) meant *for internal use only*!

