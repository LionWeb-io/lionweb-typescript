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

import { expect } from "chai"
import { expectError } from "../../test-utils/async.js"

import { LowLevelClientLogItem } from "@lionweb/delta-protocol-client"
import {
    ClientToRepositoryMessage,
    PartitionAddedEvent,
    RepositoryToClientMessage,
    SignOnResponse
} from "@lionweb/delta-protocol-common"
import { LionWebJsonDeltaChunk } from "@lionweb/json"
import { TestLanguageBase } from "@lionweb/class-core-test-language"
import { lionWebClientTestFixture } from "../../test-utils/test-client.js"


describe("LionWeb client test fixture", async function() {

    const emptySerializationChunk: LionWebJsonDeltaChunk = {
        nodes: []
    }

    const signOnQueryResponse: SignOnResponse = {
        messageKind: "SignOnResponse",
        queryId: "query-1",
        participationId: "participation-1",
        additionalInfos: []
    }

    // positive tests:

    it("responds to a query for which it has a response configured", async function() {
        const { lionWebClient } = await lionWebClientTestFixture({
            queryResponsesById: {
                "query-1": signOnQueryResponse
            }
        })
        await lionWebClient.signOn("query-1", "myRepo")
        expect(lionWebClient.participationId).to.equal("participation-1")
    })

    it("responds to a command for which it has a response configured", async function() {
        const logItems: LowLevelClientLogItem<RepositoryToClientMessage, ClientToRepositoryMessage>[] = []
        const partitionAddedEvent: PartitionAddedEvent = {
            messageKind: "PartitionAdded",
            newPartition: emptySerializationChunk,
            sequenceNumber: 1,
            originCommands: [
                {
                    participationId: "participation-1",
                    commandId: "cmd-1"
                }
            ],
            additionalInfos: []
        }
        const { lionWebClient } = await lionWebClientTestFixture({
            commandResponsesById: {
                "cmd-1": partitionAddedEvent
            },
            queryResponsesById: {
                "query-1": signOnQueryResponse
            },
            lowLevelClientLogger: (logItem) => {
                logItems.push(logItem)
            }
        })
        await lionWebClient.signOn("query-1", "myRepo")

        const partition = lionWebClient.forest.createNode(TestLanguageBase.INSTANCE.TestPartition, "partition-A")
        lionWebClient.addPartition(partition)

        expect(lionWebClient.forest.partitions).to.deep.equal([partition])
        expect(logItems.some((item) => "sentToServer" in item && item.sentToServer.messageKind === "AddPartition")).to.be.true
        expect(logItems).to.deep.include({ receivedOnClient: partitionAddedEvent })
    })


    // negative tests:

    it("refuses to send messages after disconnect", async function() {
        const { lionWebClient } = await lionWebClientTestFixture()
        await lionWebClient.disconnect()
        return expectError(
            () => lionWebClient.signOn("query-1", "myRepo"),
            `low-level client not connected to repository`)
    })

    it("rejects (on) queries for which it doesn't have a response configured", async function() {
        const { lionWebClient } = await lionWebClientTestFixture()
        return expectError(
            () => lionWebClient.signOn("query-1", "myRepo"),
            `test client doesn't have a response configured for query with ID="query-1"`
        )
    })

    it("rejects (on) commands for which it doesn't have a response configured", async function() {
        const logItems: LowLevelClientLogItem<RepositoryToClientMessage, ClientToRepositoryMessage>[] = []
        const { lionWebClient } = await lionWebClientTestFixture({
            queryResponsesById: {
                "query-1": signOnQueryResponse
            },
            lowLevelClientLogger: (logItem) => {
                logItems.push(logItem)
            }
        })
        await lionWebClient.signOn("query-1", "myRepo")

        const partition = lionWebClient.forest.createNode(TestLanguageBase.INSTANCE.TestPartition, "partition-A")
        lionWebClient.addPartition(partition)

        expect(logItems).to.deep.include({
            message: `test client doesn't have a response configured for command with ID="cmd-1"`,
            error: true
        })
    })

})
