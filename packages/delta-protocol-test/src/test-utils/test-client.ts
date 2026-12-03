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

import { IDelta } from "@lionweb/class-core"
import {
    LionWebClient,
    LionWebDeltaProtocolLowLevelClientInstantiator,
    RepositoryToClientMessageHandler
} from "@lionweb/delta-protocol-client"
import { ClientToRepositoryMessage, SemanticLogger } from "@lionweb/delta-protocol-common"
import { defaultTestClientParameters } from "./client-parameters.js"


/**
 * A type def. for a test fixture to test the logic of {@link LionWebClient} with.
 */
export type LionWebClientTestFixture = {
    /**
     * A {@link LionWebClient LionWeb client} which has a mock low-level client.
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
}

/**
 * A type def. for the configuration of a {@link LionWebClientTestFixture}.
 */
export type LionWebClientTestFixtureConfiguration = Partial<{
    semanticLogger: SemanticLogger
}>

/**
 * @return a {@link LionWebClientTestFixture}, with the optionally-passed {@link SemanticLogger} used for semantic logging.
 */
export const lionWebClientTestFixture = async (configuration?: LionWebClientTestFixtureConfiguration): Promise<LionWebClientTestFixture> => {
    const { semanticLogger } = configuration ?? {}
    const messagesSent: ClientToRepositoryMessage[] = []
    let interceptedMessageHandler: RepositoryToClientMessageHandler
    const lowLevelClientInstantiator: LionWebDeltaProtocolLowLevelClientInstantiator =
        ({ handleMessageReceivedByClient }) => {
            interceptedMessageHandler = handleMessageReceivedByClient
            return Promise.resolve({
                sendMessage: (message: ClientToRepositoryMessage) => {
                    messagesSent.push(message)
                    return Promise.resolve()
                },
                disconnect: () => Promise.resolve()
            })
        }
    const deltasEmitted: IDelta[] = []
    const lionWebClient = await LionWebClient.create({
        ...defaultTestClientParameters,
        lowLevelClientInstantiator,
        instantiateDeltaReceiverForwardingTo: (commandSender) =>
            (delta) => {
                deltasEmitted.push(delta)
                commandSender(delta)
            },
        semanticLogger
    })
    // @ts-expect-error avoid “Variable interceptedMessageHandler is used before being assigned”: this will work because of async, and otherwise we throw anyway.
    if (interceptedMessageHandler === undefined) {
        throw new Error(`didn’t intercept handleMessageReceivedByClient in client`)
    }
    return {
        lionWebClient,
        handleMessageReceivedByClient: interceptedMessageHandler!,
        deltasEmitted
    }
}

