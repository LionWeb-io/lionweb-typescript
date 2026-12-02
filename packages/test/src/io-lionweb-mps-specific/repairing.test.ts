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

import { AccumulatingProblemReporter } from "@lionweb/core"
import {
    deserializeLanguagesWithIoLionWebMpsSpecificFrom,
    ioLionWebMpsSpecificLanguage,
    withRepairedIoLionWebMpsSpecificAnnotations
} from "@lionweb/io-lionweb-mps-specific"
import { LionWebJsonChunk } from "@lionweb/json"
import { readFileAsJsonSync } from "@lionweb/node-utils"
import { equal } from "../test-utils/assertions.js"

const mpsLanguageName = ioLionWebMpsSpecificLanguage.name.replaceAll(".", "-")

describe(`repairing w.r.t. ${mpsLanguageName} annotations`, () => {

    it(`works on space-demo languages`, () => {
        const languagesJson = readFileAsJsonSync(`artifacts/${mpsLanguageName}/space.languages.json`) as LionWebJsonChunk
        const repairedLanguagesJson = withRepairedIoLionWebMpsSpecificAnnotations(languagesJson)
        const problemReporter = new AccumulatingProblemReporter()
        deserializeLanguagesWithIoLionWebMpsSpecificFrom({ serializationChunk: repairedLanguagesJson, problemReporter })
        equal(problemReporter.allProblems.length, 0)
    })

})

