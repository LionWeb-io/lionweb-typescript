# README

[![license](https://img.shields.io/badge/License-Apache%202.0-green.svg?style=flat)
](./LICENSE)
[![CI](https://github.com/LionWeb-io/lionweb-typescript/actions/workflows/test.yaml/badge.svg)
](https://github.com/LionWeb-io/lionweb-typescript/actions/workflows/test.yaml)
[![npm](https://img.shields.io/npm/v/%40lionweb%2Fclass-core?label=%40lionweb%2Fclass-core)
](https://www.npmjs.com/package/@lionweb/class-core)

This NPM package holds the generic, language-**a**specific base layer for generated TypeScript APIs.
This base layer includes reflectivity, support for the **delta protocol** and observability through [the MobX framework](https://mobx.js.org/README.html).
In addition, it contains functions that provide (de-)serialization and some convenience.


## Installation

Run the following command to add this package to an NPM-based project:

```shell
npm add @lionweb/class-core
```

This adds this package as a dependency to your NPM-based project.

*Note* that this package is typically a direct dependency of API packages, and possibly re-exported from those to avoid having to add it as a separate dependency.


## Direct usage

The following top-level members of this package are suitable and intended to be used directly.

* `allNodesFrom` — Computes all descendant nodes from the given node, including that node itself.

* `deepClonerFor` — Given `ILanguageBase`s and an optional `DeltaReceiver`, it returns a function that clones the given nodes, *without* altering the IDs.

* `deepDuplicatorFor` — Given `ILanguageBase`s, an ID-generating function (of `NewIdFunction` type), and an optional `DeltaReceiver`, it returns a function that clones the given nodes, generating new IDs for all the duplicated nodes.

* `incomingReferences` — Finds all references coming into the given target node or any of the given target nodes, within the given search scope.

* `nodeBaseDetailedDeserializerWith` — Returns a `DetailedDeserializer` function for the given configuration that, given a serialization chunk, returns an object with all deserialized `nodes`, the `roots` of the model (as `INodeBase`s), the `unresolvedReferencesByRefId` (references that couldn’t be resolved, grouped by target ID), and an instance `idMapping` of the `IdMapping` class (see below).

* `nodeBaseDeserializerWith` — Returns a `Deserializer` function for the given configuration that, given a serialization chunk, returns the roots of the model (as `INodeBase`s).

* `serializeNodeBases` — Returns a serialization of the given nodes (of type `INodeBase`) as a `LionWebJsonChunk`.

* A version of the LionCore builtins language, compatible with the `class-core` base types:
  * `LionCore_builtinsBase` reflective class – implements `ILanguageBase`,
  * the abstract `Node` class (corresponding to the `Node` interface, unfortunately of the same name),
  * the `INamed` interface,
  * and the `String`, `Boolean`, `Integer`, and `JSON` (*) primitive types.
    *) To be deprecated in version 2024.1 of LionWeb.

The `IdMapping` class should not be used directly but is exposed (as a type) because an instance of it is returned by the `nodeBaseDetailedDeserializerWith` function.

### Specifically for deltas and changes

The list above does not contain the top-level members of this package specifically pertain to the implementation of the delta protocol:

* All deltas implement the `IDelta` interface.

* The `DeltaReceiver` type represents functions that handles a delta.
  Such a function has to be passed to invocations `<concrete classifier>.create(<id>, <receiveDelta>)` and various other places, in order to “hook up” to the delta protocol.
  Such a place is recognizable from the presence of an argument `receiveDelta?: DeltaReceiver`.

* Deltas can be applied to a model state using the `applyDelta[s]` and `applyDelta[s]WithLookup` functions.
    The functions with plural `Deltas` in their names apply the given array of `IDelta`s in that order.
    The functions with the `WithLookup` postfix in their names take an additional `IdMapping` instance, and apply the given delta(s) to the nodes managed by that ID mapping.

* The `invertDelta` function *inverts* a given `IDelta` instance, in the sense that it undoes that delta after it has been applied.

* The `deltaDeserializer` function deserializes previously-serialized deltas (of type `SerializedDelta`)

* The `deltaSerializer` function returns a function that serializes a given `IDelta` as a `SerializedDelta`.


## Architecture

### Base types

The starting point of this package is the `INodeBase` interface, which is a specialization (extension) of the `Node` interface from `@lionweb/core`.
The abstract class `NodeBase` is its implementation which is used exclusively to extend from by classes corresponding to LionWeb classifiers.
Everywhere else, you'll see `INodeBase` being referenced.
A node object represented as an `INodeBase` has (at least) the following characteristics:

1. It knows whether and how it's contained by a parent.
2. It knows what its classifier is.
3. It manages the values of its features through *value managers* (see below) that are wired up for observability (according to the MobX framework) and emission of deltas according to the delta protocol.

An implementation of the `ILanguageBase` interface captures three base aspects of a language:

1. Its language definition of type `Language` as a static member `INSTANCE`.
2. A `factory` method that – given an optional `DeltaReceiver` produces a `NodeBaseFactory`, which (in turn) is a function that, given a `Classifier` instance, produces the appropriate `INodeBase` instance with the provided `id`, `classifier`, and `receiveDelta` arguments.
3. A `enumLiteralFrom` method that produces a runtime representation of a given `EnumerationLiteral`.

### Value managers

A value manager is an object that manages either the value on a node object of a specific feature of a classifier (a feature value manager), or the annotations on a node object (an annotations value manager).
**Note** that value managers are **not** intended to be manipulated **directly**, but by an API generated through the `class-core-generator` package.

Every feature value manager is a subclass of `FeatureValueManager`.
A concrete implementation exists for every (combination of) feature meta kind (property, containment, reference) and cardinality, as determined by the `optional` flag of a feature, and the `multiple` flag of a *link* – i.e.: containment or reference – feature.
(A flag is a boolean field.)

The following table explains the notation we use from here on for cardinalities:

| *notation* | optional | multiple (link only) |
|------------|----------|----------------------|
| 1          | false    | false                |
| 0..1       | true     | false                |
| 1..*       | false    | true                 |
| 0..*       | true     | true                 |

(This notation for cardinality is aligned with MPS.)

All *feature* value managers provide the following members:

* Protected `property`, `containment`, or `reference` getters that returns the `Feature` (of the corresponding subtype) this instance manages the values for.
* An `isSet` method that returns whether the feature managed has a value set.

(The annotations value manager – see below – doesn't extend `FeatureValueManager` and has no `isSet` method.)

Beyond this, all value managers expose various (and varying) methods to access the managed values, and to manipulate them.
These methods come in two varieties:

* *With* a `Directly` postfix:
  These only update the underlying managed and observable value(s), including updating ***parentage*** – i.e.: the way that node members of the value are contained by their parent node – for children and annotation, and MobX gets notified about the change.
  **Note** that the current implementation doesn't follow the rule that these `Directly` methods also update parentage everywhere yet.
* *Without* that postfix:
  These methods first check against the cardinality of the feature, throwing an appropriate `Error` if the managed value or its intended state change doesn't match the cardinality.
  If they don't throw an error, they proceed to call the corresponding method with `Directly` postfix, and also emit the appropriate delta.

There are two value manager classes for properties, for cardinalities `1` and `0..1`.
Both expose 2x2 methods: `get[Directly]`, and `set[Directly]`.
These do the obvious things.

All link – i.e.: containment and reference – value managers expose the following methods:

* `get[Directly]` — Returns the managed value whose type is directly dependent on the details of the feature.
* `set[Directly]` — Sets the managed value of a single-valued link feature.
  (For single-valued references these don't accept `undefined` — use `unset[Directly]` for that, see below.)
* `addDirectly` — Adds the given value to the managed value.
  Single-valued link value managers only expose this `Directly` variant (there's no delta-emitting `add` for them); for a single-valued containment, an `Error` is thrown when a *different* child was already present.
  The `addDirectly` method is specifically used by the deserializer and deep-cloner/-copier.

All multi-valued link value managers also expose the following methods:

* `insertAtIndex[Directly]` — Inserts the given node at the specified index, shifting all already-present nodes “to the right” – i.e.: incrementing their indices.
  (It throws if the specified index is invalid.)
* `remove` — Removes the given node from the nodes in the managed value, emitting the appropriate “deleted” delta.
  (For a required multi-valued link, an `Error` is thrown when the last element would be removed.)
  If the given node is not present, nothing happens.
  If the given node is present more than once, only the first one gets removed.
* `removeDirectly` — Removes the given node from the nodes in the managed value.
  (Only on multi-valued *containment* value managers.)
  If the given node is not present, nothing happens.
  If the given node is present more than once, only the first one gets removed.
* `removeAtIndexDirectly` — Removes the child at the given index.
  (It throws if the specified index is invalid.)
* `move[Directly]` — Moves the child at the given “old” index.
  For containment (and annotations) value managers, the second argument is a *relative index offset*; for reference value managers, it's the absolute “new” index.
  (It throws if the specified index or index offset is invalid.)
* `moveAndReplace[Directly]` — Moves the child at the given “old” index to replace the child at the relative index offset.
  (Only on multi-valued *containment* (and annotations) value managers.)
  (It throws if the specified index or index offset is invalid.)

Multi-valued containment managers also expose the following methods:

* `replaceAtIndex` — Replaces the child at the specified index with the given child.
  (It throws if the specified index is invalid.)

All methods of reference value managers that set a target also take a `resolveInfo` argument (of type `ResolveInfo`, i.e.: `string | null`).
An invariant is upheld on the stored (target, `resolveInfo`) pairs: when the target is an `UnresolvedReference`, the given `resolveInfo` has to be equal to the unresolved reference's own `resolveInfo` — otherwise an `Error` is thrown.

Multi-valued reference managers also expose the following methods:

* `setAtIndex[Directly]` — Sets the reference at the specified index with the given target and `resolveInfo`.
* `setResolveInfoAtIndex` — Sets the `resolveInfo` of the reference at the given index, keeping the target unchanged.
* `getResolveInfosDirectly` — Returns the `resolveInfo`s of all managed references, in order.

Single-valued reference managers also expose the following methods:

* `unset[Directly]` — Unsets the reference: throws if the reference is required; emits a `ReferenceDeletedDelta` (if the reference was set) if it's optional.
* `getResolveInfoDirectly` — Returns the `resolveInfo` of the managed reference.
* `setResolveInfo` — Sets the `resolveInfo` of the managed reference (throwing if the reference is unset), emitting a `ReferenceChangedDelta` if it changed.

There's only one class for annotation: `AnnotationsValueManager`.
It exposes the following API:

* `get` — Returns the annotations.
  (There's no `getDirectly` here.)
* `add[Directly]` — Appends the given annotation to the end of the array of annotations.
* `insertAtIndex[Directly]` — Inserts the given annotation at the specified index, shifting all already-present annotations “to the right” – i.e.: incrementing their indices.
  (It throws if the specified index is invalid.)
* `replaceAtIndex[Directly]` — Replaces the annotation at the specified index with the given annotation.
  (It throws if the specified index is invalid.)
* `remove[Directly]` — Removes the given annotation from the managed annotations.
  If the given annotation is not present, nothing happens.
  If the given annotation is present more than once, only the first one gets removed.
* `move[Directly]` — Moves the annotation at the given “old” index over the given relative index offset.
  (It throws if the specified index or index offset is invalid.)
* `moveAndReplace[Directly]` — Moves the annotation at the given “old” index to replace the annotation at the relative index offset.
  (It throws if the specified index or index offset is invalid.)

