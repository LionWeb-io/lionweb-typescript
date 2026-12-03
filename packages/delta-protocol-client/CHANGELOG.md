# Changelog

## 0.11.0 — not yet released

* Extract message-related client state into a separate `MessageRelatedClientState` class.
  * Fix [bug #384](https://github.com/LionWeb-io/lionweb-typescript/issues/384): events from a different client instance (with a different participation ID) but a command ID registered with this client instance, were ignored.
  * Issue a warning when an event is received that’s supposedly self-originating but for which a command ID wasn’t registered with this client instance.
  * Expose `MessageReceivers` type.
  * Replace or remove occurrences of logging directly to `console`.

* **Breaking change!** Add a `serializationConfiguration` property of the `NodeBaseSerializationConfiguration` type to the `LionWebClientParameters` type, encapsulating the `languageBases` property in the process.

* Fix [bug #399](https://github.com/LionWeb-io/lionweb-typescript/issues/399):
  Nodes created as a result of incoming events get a `DeltaReceiver` installed (again).

* Fix [bug #390](https://github.com/LionWeb-io/lionweb-typescript/issues/390):
  * The client doesn’t stall anymore after receiving a `CompositeEvent`.
  * (Turn the internal `PriorityQueueAcceptor` type into a `PriorityQueue` class.)

* Rename the `lastReceivedSequenceNumber` property of the `MessageRelatedClientState` &rarr; `lastProcessedSequenceNumber` — for clarity.
  The type is widened to have `undefined` represent that no events were processed (yet).
  Also:
  * The `reconnect` method of the `LionWebClient` class sends the sequence number of the last _processed_ event as the value of the `lastReceivedSequenceNumber` property of the `ReconnectRequest` query message.
    It also ignores the `lastSentSequenceNumber` property of the `ReconnectResponse` query message, and doesn’t update the `lastProcessedSequenceNumber` with it anymore.

  Technically, these are breaking changes, but this effectively only concerns internal API.

* **Breaking change!** Rename the `receiveMessageOnClient` property of the `LowLevelClientParameters` type to `handleMessage`, and propagate this change to the entire codebase.


## 0.10.0

* Implement splittable messages.
  * Handle `ErrorResponse` for queries.
* Expose a `LionWebDeltaProtocolLowLevelClientInstantiator` convenience type.
* `LionWebClient` now expects first event-to-receive to have sequence number 1 (instead of 0).


## 0.9.0

* Update the `LionWebClient` class to latest spec. of delta protocol:
  * Pass explicit repo ID to its constructor (default="myRepo" to match e.g. integration tests), through an instance of the `LionWebClientParameters` type.
  * Implement missing query methods.
  * Update signatures of `reconnect` and `listPartitions` methods.
  * Change/replace delta protocol version 2025.1 &rarr; 2026.1.


## 0.8.0

* Rework the `LionWebClient` class to use the new `Forest` class from the `class-core` package.


## 0.7.1

(The 0.7.0 release was deprecated because its `validation` package was faulty.)

Initial creation and publication of this package.

