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

import {
    ClientToRepositoryMessage,
    Command,
    Event,
    QueryResponseMessage,
    RepositoryReceivedMessage,
    SemanticLogger,
    semanticLoggerFunctionFrom,
    SignOffRequest,
    SignOffResponse,
    SignOnRequest,
    SignOnResponse
} from "@lionweb/delta-protocol-common"
import { LionWebId } from "@lionweb/json"

import { createWebSocketServer, LowLevelServer } from "./server.js"
import { commandAsEvent } from "./command-to-event.js"


export type LionWebRepositoryParameters = {
    port: number
    semanticLogger?: SemanticLogger
}

type ClientMetadata = {
    participationId: LionWebId
    clientId: LionWebId
}

export class LionWebRepository {

    constructor(private readonly lowLevelServer: LowLevelServer<Event>) {}

    static async create({port, semanticLogger}: LionWebRepositoryParameters) {
        const log = semanticLoggerFunctionFrom(semanticLogger)

        let nextParticipationIdSequenceNumber = 0
        const receiveMessageOnRepository = (clientMetadata: Partial<ClientMetadata>, message: ClientToRepositoryMessage) => {
            log(new RepositoryReceivedMessage({ ...clientMetadata}, message))
            const checkedClientMetadata = (): ClientMetadata => {
                if (clientMetadata.participationId === undefined) {
                    throw new Error(`can't process an event if no participation has started`)   // TODO  instead: log an item, and fall through
                }
                // (now .clientId must be !== undefined too:)
                return clientMetadata as ClientMetadata
            }
            switch (message.messageKind) {
                // TODO  remaining queries
                case "SignOnRequest": {
                    const { clientId, queryId } = message as SignOnRequest
                    clientMetadata.participationId = `participation-${String.fromCharCode(97 + (nextParticipationIdSequenceNumber++))}`
                    clientMetadata.clientId = clientId
                    return {
                        messageKind: "SignOnResponse",
                        queryId,
                        participationId: clientMetadata.participationId,
                        additionalInfos: []
                    } as SignOnResponse
                }
                case "SignOffRequest": {
                    const { queryId } = message as SignOffRequest
                    clientMetadata.participationId = undefined
                    return {
                        messageKind: "SignOffResponse",
                        queryId,
                        additionalInfos: []
                    } as SignOffResponse
                }
                // all commands, in order of the specification (§ 5.7):
                /*
                 * **DEV note**: run
                 *
                 *  $ node scripts/command-message-kinds.js
                 *
                 * at this repo’s root to generate the following cases.
                 */
                case "AddPartition":
                case "DeletePartition":
                case "ChangeClassifier":
                case "AddProperty":
                case "DeleteProperty":
                case "ChangeProperty":
                case "AddChild":
                case "DeleteChild":
                case "ReplaceChild":
                case "MoveChildFromContainmentInOtherParent":
                case "MoveChildFromOtherContainmentInSameParent":
                case "MoveChildInSameContainmentInSameParent":
                case "MoveAndReplaceChildFromContainmentInOtherParent":
                case "MoveAndReplaceChildFromOtherContainmentInSameParent":
                case "MoveAndReplaceChildInSameContainmentInSameParent":
                case "AddAnnotation":
                case "DeleteAnnotation":
                case "ReplaceAnnotation":
                case "MoveAnnotationFromOtherParent":
                case "MoveAnnotationInSameParent":
                case "MoveAndReplaceAnnotationFromOtherParent":
                case "MoveAndReplaceAnnotationInSameParent":
                case "AddReference":
                case "DeleteReference":
                case "ChangeReference":
                case "CompositeCommand":
                {
                    lowLevelServer.broadcastMessage(commandAsEvent(message as Command, checkedClientMetadata().participationId))    // FIXME  not correct: message to broadcast to a particular client holds sequence number for that particular participation
                    return undefined
                }
                default:
                    throw new Error(`can't handle message of kind "${message.messageKind}"`)   // TODO  instead: log an item, and fall through
            }
        }
        const lowLevelServer = createWebSocketServer<Partial<ClientMetadata>, ClientToRepositoryMessage, (void | QueryResponseMessage), Event>(
            port,
            (_) => ({}), // (leave values undefined – they're set later)
            receiveMessageOnRepository
        )
        return new LionWebRepository(lowLevelServer)
    }

    async shutdown() {
        await this.lowLevelServer.shutdown()
    }

}

