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

import { throws } from "assert"
import { expect } from "chai"
import { expectError } from "../test-utils/async.js"

import {
    LionWebClient,
    MessageRelatedClientState,
    RepositoryToClientMessageHandler
} from "@lionweb/delta-protocol-client"
import {
    ClientToRepositoryMessage,
    CompositeEvent,
    Event,
    PartitionAddedEvent,
    PartitionDeletedEvent,
    PropertyAddedEvent,
    QueryResponseMessage,
    ReconnectRequest,
    ReconnectResponse,
    semanticConsoleLogger,
    SignOffResponse,
    SignOnResponse,
    simpleConsoleLogger
} from "@lionweb/delta-protocol-common"
import { DataTypeTestConcept, TestLanguageBase, TestPartition } from "@lionweb/class-core-test-language"
import { LionCore_builtinsBase, PropertyChangedDelta } from "@lionweb/class-core"
import { metaPointerForFeature } from "@lionweb/core"
import { defaultTestClientParameters } from "../test-utils/client-parameters.js"
import { asLowLevelClientLogger } from "../test-utils/logging.js"
import { mockLowLevelClientInstantiator } from "../test-utils/mock-low-level-client.js"
import { lionWebClientTestFixture } from "../test-utils/test-client.js"
import { noOpEvent } from "../test-utils/events.js"


const testLanguageBase = TestLanguageBase.INSTANCE

describe("implementation of LionWeb client", async function() {

    it("what happens when sending a message through an unwilling low-level client", async function() {
        const lionWebClient = await LionWebClient.create({
            ...defaultTestClientParameters,
            lowLevelClientInstantiator: (_) =>
                Promise.resolve({
                    sendMessage: (_message) => Promise.reject(new Error(`I refuse to send messages`)),
                    disconnect: () => Promise.resolve()
                })
        })
        return expectError(() => lionWebClient.signOn("query-1", "myRepo"), `I refuse to send messages`)
    })

    it("can disconnect", async function() {
        const lionWebClient = await LionWebClient.create({
            ...defaultTestClientParameters,
            lowLevelClientInstantiator: mockLowLevelClientInstantiator({}, {})
        })

        await lionWebClient.disconnect()

        return expectError(() => lionWebClient.signOn("query-1", "myRepo"), `low-level client not connected to repository`)
    })

    it("can sign on and off (and add a partition)", async function() {
        const lionWebClient = await LionWebClient.create({
            ...defaultTestClientParameters,
            lowLevelClientInstantiator: mockLowLevelClientInstantiator(
                {},
                {
                    "query-1": {
                        messageKind: "SignOnResponse",
                        queryId: "query-1",
                        participationId: "participation-a",
                        additionalInfos: []
                    } as SignOnResponse,
                    "query-2": {
                        messageKind: "SignOffResponse",
                        queryId: "query-2",
                        additionalInfos: []
                    } as SignOffResponse
                }
            )
        })

        const partitionA = lionWebClient.forest.createNode(testLanguageBase.TestPartition, "partition-A")
        throws(
            () => {
                lionWebClient.addPartition(partitionA)
            },
            new Error(`client A can't send a command without being signed on`)
        )

        await lionWebClient.signOn("query-1", "myRepo")
        expect(lionWebClient.participationId).to.equal("participation-a")

        lionWebClient.addPartition(partitionA)
        expect(lionWebClient.forest.partitions).deep.equal([partitionA])

        // idempotency:
        lionWebClient.addPartition(partitionA)
        expect(lionWebClient.forest.partitions).deep.equal([partitionA])

        await lionWebClient.signOff("query-2")
        expect(lionWebClient.participationId).to.be.undefined

        const partitionB = lionWebClient.forest.createNode(testLanguageBase.TestPartition, "partition-B")
        throws(
            () => {
                lionWebClient.addPartition(partitionB)
            },
            new Error(`client A can't send a command without being signed on`)
        )

        await lionWebClient.disconnect()
    })

    it("can delete a partition", async function() {
        const lionWebClient = await LionWebClient.create({
            ...defaultTestClientParameters,
            lowLevelClientInstantiator: mockLowLevelClientInstantiator(
                {
                    "cmd-1": {
                        messageKind: "PartitionAdded",
                        newPartition: {
                            serializationFormatVersion: "2023.1",
                            languages: [
                                { key: "TestLanguage", version: "0" },
                                { key: "LionCore-builtins", version: "2023.1" }
                            ],
                            nodes: [
                                {
                                    id: "partition-A",
                                    classifier: testLanguageBase.TestPartition.metaPointer(),
                                    properties: [],
                                    containments: [],
                                    references: [],
                                    annotations: [],
                                    parent: null
                                }
                            ]
                        },
                        sequenceNumber: 1,
                        originCommands: [
                            {
                                participationId: "participation-a",
                                commandId: "cmd-1"
                            }
                        ],
                        additionalInfos: []
                    } as PartitionAddedEvent,
                    "cmd-2": {
                        messageKind: "PartitionDeleted",
                        deletedPartition: "partition-A",
                        deletedDescendants: [], // (partition consists of only its root)
                        sequenceNumber: 2,
                        originCommands: [
                            {
                                participationId: "participation-a",
                                commandId: "cmd-2"
                            }
                        ],
                        additionalInfos: []
                    } as PartitionDeletedEvent
                },
                {
                    "query-1": {
                        messageKind: "SignOnResponse",
                        queryId: "query-1",
                        participationId: "participation-a",
                        additionalInfos: []
                    } as SignOnResponse,
                    "query-2": {
                        messageKind: "SignOffResponse",
                        queryId: "query-2",
                        additionalInfos: []
                    } as SignOffResponse
                },
                asLowLevelClientLogger(simpleConsoleLogger)
            ),
            semanticLogger: semanticConsoleLogger
        })
        await lionWebClient.signOn("query-1", "myRepo")
        const partitionA = lionWebClient.forest.createNode(testLanguageBase.TestPartition, "partition-A")
        lionWebClient.addPartition(partitionA)

        const partitionB = lionWebClient.forest.createNode(testLanguageBase.TestPartition, "partition-B")
        throws(
            () => {
                lionWebClient.deletePartition(partitionB)
            },
            ` node with id "partition-B" is not a partition in the current model`
        )

        lionWebClient.deletePartition(partitionA)

        expect(lionWebClient.forest.partitions).to.deep.equal([])
    })

    it("partition gets added to the client’s forest after receiving a PartitionAdded event", async function() {
        const { lionWebClient, handleMessageReceivedByClient } = await lionWebClientTestFixture({ semanticLogger: semanticConsoleLogger })
        expect(lionWebClient.forest.partitions.length).to.equal(0)

        handleMessageReceivedByClient({
            messageKind: "PartitionAdded",
            newPartition: {
                nodes: [
                    {
                        id: "testPartition",
                        classifier: testLanguageBase.TestPartition.metaPointer(),
                        properties: [],
                        containments: [],
                        references: [],
                        annotations: [],
                        parent: null
                    }
                ]
            },
            sequenceNumber: 1,
            originCommands: [],
            additionalInfos: []
        } as PartitionAddedEvent)

        expect(lionWebClient.forest.partitions.length).to.equal(1)
    })

    it("applies a remote property update to a locally added child", async () => {
        // Arrange:
        const { lionWebClient, handleMessageReceivedByClient } = await lionWebClientTestFixture({ semanticLogger: semanticConsoleLogger })
        const { forest } = lionWebClient
        const partition = forest.createNode(testLanguageBase.TestPartition, "partition") as TestPartition
        forest.addPartition(partition)
        expect(forest.idMapping.tryFromId("partition")).to.equal(partition)
        expect(partition.receiveDelta).to.not.be.null

        // Act:
        const child = forest.createNode(testLanguageBase.DataTypeTestConcept, "child") as DataTypeTestConcept
        partition.data = child
        handleMessageReceivedByClient({
            messageKind: "PropertyAdded",
            sequenceNumber: 1,
            node: "child",
            property: metaPointerForFeature(testLanguageBase.DataTypeTestConcept_stringValue_0_1),
            newValue: "approved",
            additionalInfos: [],
            originCommands: [{ participationId: "participation-B", commandId: "remote-1" }]
        } satisfies PropertyAddedEvent as Event)

        // Assert:
        expect(forest.idMapping.tryFromId("child")).to.equal(child)
        expect(child.stringValue_0_1).to.equal("approved")
    })

    it("receives events, and then emits a command after a local change", async () => {
        const { INamed_name } = LionCore_builtinsBase.INSTANCE

        // Arrange:
        const { lionWebClient, handleMessageReceivedByClient, deltasEmitted } = await lionWebClientTestFixture({ semanticLogger: semanticConsoleLogger })
        const { forest } = lionWebClient
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        expect((forest as any).receiveDelta).to.not.be.undefined

        // Act:
        handleMessageReceivedByClient({
            messageKind: "PartitionAdded",
            newPartition: {
                nodes: [
                    {
                        id: "partition",
                        classifier: testLanguageBase.TestPartition.metaPointer(),
                        properties: [
                            {
                                property: metaPointerForFeature(INamed_name),
                                value: "my test partition"
                            }
                        ],
                        containments: [],
                        references: [],
                        annotations: [],
                        parent: null
                    }
                ]
            },
            sequenceNumber: 1,
            originCommands: [{ participationId: "participation-B", commandId: "cmd-1" }],
            additionalInfos: []
        } satisfies PartitionAddedEvent as Event)

        // Assert:
        expect(forest.partitions.length).to.equal(1)
        expect(forest.partitions[0]).to.be.instanceof(TestPartition)
        const testPartition = forest.partitions[0] as TestPartition
        expect(testPartition.receiveDelta).to.not.be.undefined
        expect(testPartition.name).to.equal("my test partition")
        expect(deltasEmitted).to.deep.equal([])

        // Act:
        testPartition.name = "partition name"

        // Assert:
        expect(deltasEmitted).to.deep.equal([
            new PropertyChangedDelta(
                testPartition,  // (also need object equality, not just deep-equality — see next expect-ation)
                INamed_name,
                "my test partition",
                "partition name"
            )
        ])
        expect((deltasEmitted[0] as PropertyChangedDelta<unknown>).node).to.equal(testPartition)
    })

    it("CompositeEvent handling skips queued events (issue #390)", async function() {
        const { lionWebClient, handleMessageReceivedByClient } = await lionWebClientTestFixture()
        const peekLastProcessedSequenceNumber = () =>
            // eslint-disable-next-line @typescript-eslint/no-explicit-any
            ((lionWebClient as any).messageRelatedClientState as MessageRelatedClientState).lastReceivedSequenceNumber

        handleMessageReceivedByClient(noOpEvent(2))
        expect(peekLastProcessedSequenceNumber()).to.be.undefined

        handleMessageReceivedByClient(noOpEvent(4))
        expect(peekLastProcessedSequenceNumber()).to.be.undefined

        handleMessageReceivedByClient(noOpEvent(1))
        expect(peekLastProcessedSequenceNumber()).to.equal(2)

        handleMessageReceivedByClient(noOpEvent(9))
        expect(peekLastProcessedSequenceNumber()).to.equal(2)

        handleMessageReceivedByClient(noOpEvent(3))
        expect(peekLastProcessedSequenceNumber()).to.equal(4)

        handleMessageReceivedByClient({
            messageKind: "CompositeEvent",
            sequenceNumber: 5,
            parts: [
                noOpEvent(6),
                noOpEvent(7),
                noOpEvent(8),
            ],
            originCommands: [],
            additionalInfos: []
        } satisfies CompositeEvent as Event)
        expect(peekLastProcessedSequenceNumber()).to.equal(9)
    })

    it("reconnect throws when not signed on", async function() {
        const { lionWebClient } = await lionWebClientTestFixture()
        return expectError(() => lionWebClient.reconnect("query-reconnect"), `can’t reconnect without a participation`)
    })

    it("reconnect throws when no events have been processed yet", async function() {
        const lionWebClient = await LionWebClient.create({
            ...defaultTestClientParameters,
            lowLevelClientInstantiator: mockLowLevelClientInstantiator(
                {},
                {
                    "query-1": {
                        messageKind: "SignOnResponse",
                        queryId: "query-1",
                        participationId: "participation-a",
                        additionalInfos: []
                    } as SignOnResponse
                }
            )
        })
        await lionWebClient.signOn("query-1", "myRepo")
        return expectError(() => lionWebClient.reconnect("query-reconnect"), `reconnection doesn’t make sense before any events have been received`)
    })

    it("reconnect sends the last processed sequence number, and ignores the lastSentSequenceNumber of the response", async function() {
        const sentMessages: ClientToRepositoryMessage[] = []
        let handleMessageReceivedByClient: RepositoryToClientMessageHandler = () => {
            throw new Error(`handleMessageReceivedByClient not initialized`)
        }
        const lionWebClient = await LionWebClient.create({
            ...defaultTestClientParameters,
            lowLevelClientInstantiator: ({ handleMessageReceivedByClient: intercepted }) => {
                handleMessageReceivedByClient = intercepted
                return Promise.resolve({
                    sendMessage: (message: ClientToRepositoryMessage) => {
                        sentMessages.push(message)
                        if ("queryId" in message) {
                            const { queryId } = message
                            if (message.messageKind === "SignOnRequest") {
                                handleMessageReceivedByClient({ messageKind: "SignOnResponse", queryId, participationId: "participation-a", additionalInfos: [] } satisfies SignOnResponse as QueryResponseMessage)
                            } else if (message.messageKind === "ReconnectRequest") {
                                handleMessageReceivedByClient({ messageKind: "ReconnectResponse", queryId, lastSentSequenceNumber: 999, additionalInfos: [] } satisfies ReconnectResponse as QueryResponseMessage)
                            }
                        }
                        return Promise.resolve()
                    },
                    disconnect: () => Promise.resolve()
                })
            }
        })
        await lionWebClient.signOn("query-1", "myRepo")
        handleMessageReceivedByClient(noOpEvent(1))
        handleMessageReceivedByClient(noOpEvent(2))

        await lionWebClient.reconnect("query-reconnect")

        const reconnectRequest = sentMessages.find((message) => "queryId" in message && message.messageKind === "ReconnectRequest") as ReconnectRequest | undefined
        expect(reconnectRequest).to.not.be.undefined
        expect(reconnectRequest!.lastReceivedSequenceNumber).to.equal(2)  // the last *processed* sequence number
        expect(reconnectRequest!.participationId).to.equal("participation-a")
        expect(reconnectRequest!.clientId).to.equal("A")
        expect(reconnectRequest!.repositoryId).to.equal("myRepo")
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        const lastReceivedSequenceNumber = ((lionWebClient as any).messageRelatedClientState as MessageRelatedClientState).lastReceivedSequenceNumber
        expect(lastReceivedSequenceNumber).to.equal(2)  // (the response’s lastSentSequenceNumber=999 is ignored)
    })

})

