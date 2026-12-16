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

import { execFile } from "node:child_process"
import { dirname, join } from "node:path"
import { execPath } from "node:process"


/**
 * The path of the npm CLI script that ships with the Node.js distribution running this code.
 */
const npmCliPath = join(dirname(execPath), "..", "lib", "node_modules", "npm", "bin", "npm-cli.js")

/**
 * Runs the npm CLI with the given arguments, **without involving a shell**.
 * Arguments are passed verbatim, so they can't be shell-interpreted (no command/argument injection).
 * @return a {@link Promise} resolving to the stdout output of the command.
 */
export const npmAsPromise = (args: string[]): Promise<string> =>
    new Promise((resolve, reject) => {
        execFile(execPath, [npmCliPath, ...args], (error, stdout, _stderr) => {
            if (error) {
                reject(error)
            } else {
                resolve(stdout)
            }
        })
    })

