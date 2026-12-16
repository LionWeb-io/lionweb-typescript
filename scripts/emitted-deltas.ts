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

/**
 * Extracts all the (technical names of) deltas that can be emitted by any of the value managers.
 */

import { readFileSync } from "node:fs"

const uniquesAmong = <T>(ts: T[]): T[] => [...new Set(ts)]

const extractFromValueManager = (kind: string): string[] =>
    uniquesAmong(
        readFileSync(`packages/class-core/src/value-managers/${kind}.ts`, { encoding: "utf8" })
            .split(/\r*\n/)
            .map((line) => line.match(/this\.emitDelta\(\(\) => new (\w+)Delta\(.+?\)/))
            .filter((matchOrUndefined) => !!matchOrUndefined)
            .map((match) => match[1])
    )

const emittedDeltas = ["properties", "containments", "annotations", "references"]
    .flatMap(extractFromValueManager)

for (const delta of emittedDeltas) {
    console.log(delta)
}

