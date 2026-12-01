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
 * Extracts the various message kinds from the type definitions of the **query** payloads.
 */

import { messageKindsExtractedFrom } from "./message-kinds-common.js"

const postfix = "Response"
messageKindsExtractedFrom("packages/delta-protocol-common/src/payload/query-types.ts")
    .filter((messageKind) => messageKind.endsWith(postfix))
    .map((messageKind) => messageKind.substring(0, messageKind.length - postfix.length))
    .forEach((messageKind, index, messageKinds) => {
        console.log(`    "${messageKind}"${index < messageKinds.length - 1 ? "," : ""}`)
    })

