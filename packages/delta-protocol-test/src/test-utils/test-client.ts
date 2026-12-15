// Copyright 2026 TRUMPF Laser SE and other contributors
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
// SPDX-FileCopyrightText: 2026 TRUMPF Laser SE and other contributors
// SPDX-License-Identifier: Apache-2.0

import { DeltaReceiver, IDelta } from "@lionweb/class-core"
import {
    LionWebClient,
    LionWebDeltaProtocolLowLevelClientInstantiator,
    LowLevelClientLogger,
    noOpLowLevelClientLogger,
    RepositoryToClientMessageHandler
} from "@lionweb/delta-protocol-client"
import {
    ClientToRepositoryMessage,
    Event,
    QueryResponseMessage,
    RepositoryToClientMessage,
    SemanticLogger,
    // eslint-disable-next-line @typescript-eslint/no-unused-vars
    semanticNoOpLogger
} from "@lionweb/delta-protocol-common"
import { defaultTestClientParameters } from "./client-parameters.js"


/**
 * A type def. for a test fixture to test the logic of {@link LionWebClient} with.
 */
export type LionWebClientTestFixture = {
    /**
     * A {@link LionWebClient LionWeb client} which has a test client.
     */
    lionWebClient: LionWebClient
    /**
     * A {@link RepositoryToClientMessageHandler function that handles the messages received by `lionWebClient` from the repository}.
     * Invoke this function to mock a repository.
     */
    handleMessageReceivedByClient: RepositoryToClientMessageHandler
    /**
     * The {@link IDelta deltas} generated from the client’s {@link Forest forest}.
     */
    deltasEmitted: IDelta[]
    /**
     * The {@link ClientToRepositoryMessage messages} sent by the client to the repository.
     */
    messagesSent: ClientToRepositoryMessage[]
}

/**
 * A type def. for the configuration of a {@link LionWebClientTestFixture}.
 */
export type LionWebClientTestFixtureConfiguration = Partial<{
    /**
     * A map of commands (identified by ID) &rarr; the {@link Event event} that the repository responds with.
     * Default: `{}`.
     */
    commandResponsesById: { [commandId: string]: Event }
    /**
     * A map of queries (identified by ID) &rarr; the {@link QueryResponseMessage} that the repository responds with.
     * Default: `{}`.
     */
    queryResponsesById: { [queryId: string]: QueryResponseMessage }
    /**
     * Default: {@link semanticNoOpLogger}.
     */
    semanticLogger: SemanticLogger
    /**
     * Default: {@link noOpLowLevelClientLogger}.
     */
    lowLevelClientLogger: LowLevelClientLogger<RepositoryToClientMessage, ClientToRepositoryMessage>
    /**
     * Wraps the {@link DeltaReceiver} that the client forwards emitted deltas to,
     * e.g. to interpose a delta compositor between the client and the downstream receiver.
     * (Default: identity function.)
     */
    wrapDeltaReceiver: (downstreamReceiveDelta: DeltaReceiver) => DeltaReceiver
}>

/**
 * @return a {@link LionWebClientTestFixture}, with the optionally-passed {@link SemanticLogger} used for semantic logging.
 */
export const lionWebClientTestFixture = async (configuration?: LionWebClientTestFixtureConfiguration): Promise<LionWebClientTestFixture> => {
    const { semanticLogger } = configuration ?? {}
    const messagesSent: ClientToRepositoryMessage[] = []
    const lowLevelLog = configuration?.lowLevelClientLogger ?? noOpLowLevelClientLogger
    const queryResponsesById = configuration?.queryResponsesById ?? {}
    const commandResponsesById = configuration?.commandResponsesById ?? {}
    let interceptedMessageHandler: RepositoryToClientMessageHandler
    const lowLevelClientInstantiator: LionWebDeltaProtocolLowLevelClientInstantiator =
        ({ handleMessageReceivedByClient }) => {
            interceptedMessageHandler = handleMessageReceivedByClient
            let connected = true
            return Promise.resolve({
                sendMessage: (message: ClientToRepositoryMessage) => {
                    if (!connected) {
                        return Promise.reject(new Error(`low-level client not connected to repository`))
                    }
                    lowLevelLog({ sentToServer: message })
                    messagesSent.push(message)
                    if ("queryId" in message) {
                        const { queryId } = message
                        if (queryId in queryResponsesById) {
                            handleMessageReceivedByClient(queryResponsesById[queryId])
                            return Promise.resolve()
                        }
                        const textMessageToLog = `test client doesn't have a response configured for query with ID="${queryId}"`
                        lowLevelLog({ message: textMessageToLog, error: true })
                        return Promise.reject(new Error(textMessageToLog))
                    }
                    const { commandId } = message
                    if (commandId in commandResponsesById) {
                        const responseMessage = commandResponsesById[commandId]
                        handleMessageReceivedByClient(responseMessage)
                        lowLevelLog({ receivedOnClient: responseMessage })
                        return Promise.resolve()
                    }
                    const textMessageToLog = `test client doesn't have a response configured for command with ID="${commandId}"`
                    lowLevelLog({ message: textMessageToLog, error: true })
                    return Promise.reject(new Error(textMessageToLog))
                },
                disconnect: () => {
                    connected = false
                    lowLevelLog({ message: `client disconnected from repository` })
                    return Promise.resolve()
                }
            })
        }
    const deltasEmitted: IDelta[] = []
    const wrapDeltaReceiver = configuration?.wrapDeltaReceiver ?? ((receiveDelta) => receiveDelta)
    const lionWebClient = await LionWebClient.create({
        ...defaultTestClientParameters,
        lowLevelClientInstantiator,
        instantiateDeltaReceiverForwardingTo: (commandSender) =>
            wrapDeltaReceiver((delta) => {
                deltasEmitted.push(delta)
                commandSender(delta)
            }),
        semanticLogger
    })
    // @ts-expect-error avoid “Variable interceptedMessageHandler is used before being assigned”: this will work because of async, and otherwise we throw anyway.
    if (interceptedMessageHandler === undefined) {
        throw new Error(`didn’t intercept handleMessageReceivedByClient in client`)
    }
    return {
        lionWebClient,
        handleMessageReceivedByClient: interceptedMessageHandler!,
        messagesSent,
        deltasEmitted
    }
}

