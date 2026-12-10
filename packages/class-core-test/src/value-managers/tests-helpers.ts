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

import { DeltaReceiver, IDelta, nodeBaseDeserializerWith } from "@lionweb/class-core"
import { TestLanguageBase } from "@lionweb/class-core-test-language"
import { AccumulatingProblemReporter } from "@lionweb/core"
import { LionWebJsonChunk } from "@lionweb/json"

import { expect } from "chai"


export const deserializeNodesAssertingNoProblems = (serializationChunk: LionWebJsonChunk, receiveDelta?: DeltaReceiver) => {
    const problemReporter = new AccumulatingProblemReporter()
    const deserialize = nodeBaseDeserializerWith({ languageBases: [TestLanguageBase.INSTANCE], receiveDelta, problemReporter })
    const deserializedNodes = deserialize(serializationChunk)
    expect(problemReporter.allProblems.length).to.equal(0)
    return deserializedNodes
}

/**
 * @return a `assertDeltaEmitted` function that asserts that one delta has been emitted since the previous call to `assertDeltaEmitted`,
 * or since the call to `emittedDeltaAsserter` if there’s no previous call, and that it deep-equals the given `expectedDelta`.
 */
export const emittedDeltaAsserter = (deltas: IDelta[]) => {
    let numberOfExpectedDeltas = deltas.length
    return (expectedDelta: IDelta) => {
        numberOfExpectedDeltas += 1
        expect(deltas.length, `number of expected deltas`).to.equal(numberOfExpectedDeltas)
        expect(deltas[numberOfExpectedDeltas - 1]).to.deep.equal(expectedDelta)
    }
}

