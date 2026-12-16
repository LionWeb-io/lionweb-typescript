#!/usr/bin/env node --no-warnings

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

import { readFile, writeFile } from "node:fs/promises"
import { EOL } from "node:os"
import { argv } from "node:process"
import { compare as semverCompare } from "semver"

import versions from "../versions.json" with { type: "json" }
import { npmAsPromise } from "./npm-cli.ts"

const { "external-deps": externalDeps } = versions

const updateExternalDepsVersionsFlag = "--update"
const updateExternalDepsVersions = argv[2] === updateExternalDepsVersionsFlag

const minReleaseAge = (await readFile(".npmrc", { encoding: "utf-8" })).match(/min-release-age=(\d+)/m)![1]

const lastOf = <T>(ts: T[]): T =>
    ts[ts.length - 1]

const processExternalDep = (dep: string, installedVersion: string) =>
    npmAsPromise(["view", dep, "--json"])
        .then((stdout) => {
            const json = JSON.parse(stdout)
            const packument = Array.isArray(json) ? json[0] : json    // older npm versions wrap the packument in an array
            const versionsPerDate = packument.time as Record<string, string>
            const now = Date.now()
            const minReleaseAgeInMs = Number(minReleaseAge)*24*60*60*1000
            const latestAcceptableVersion = lastOf(
                Object
                    .entries(versionsPerDate)
                    .map(([version, dateTimeAsString]): [string, Date] => [version, new Date(dateTimeAsString)])
                    .filter(([version, dateTime]) =>
                           (now - dateTime.getTime()) >= minReleaseAgeInMs  // [days]
                        && version.match(/^\d+\.\d+\.\d+$/)        // proper semver
                    )
                    .sort(([leftVersion, _leftDateTime], [rightVersion, _rightDateTime]) => semverCompare(leftVersion, rightVersion))
            )[0]
            if (!latestAcceptableVersion) {
                console.warn(`Couldn’t retrieve latest version info for NPM package: ${dep}`)
                return false
            }
            if (latestAcceptableVersion !== installedVersion) {
                if (updateExternalDepsVersions) {
                    externalDeps[dep as keyof typeof externalDeps] = latestAcceptableVersion
                    console.info(`Updated NPM package ${dep} from version ${installedVersion} -> ${latestAcceptableVersion}`)
                } else {
                    console.info(`Newer(/other) version of NPM package ${dep} available: ${latestAcceptableVersion} (installed version: ${installedVersion})`)
                }
                return true
            }
            return false
        })
        .catch((error) => {
            console.warn(`Couldn’t retrieve info for NPM package: ${dep}`)
            console.error(error)
            return false
        })

const externalDepsHaveUpdates = await Promise.all(
        Object.entries(externalDeps).map(([dep, installedVersion]) =>
            processExternalDep(dep, installedVersion)
        )
    )
    .then((updates) =>
        updates.reduce((l, r) => l || r)
    )

if (externalDepsHaveUpdates) {
    if (updateExternalDepsVersions) {
        await writeFile("versions.json", JSON.stringify(versions, null, 4) + EOL)
        console.info("Updated version.json.")
    } else {
        console.info(`Some external dependencies have newer(/other) versions available: see above.
Run this script with "${updateExternalDepsVersionsFlag}" as argument to update them automatically.
Then run ./scripts/update-package-versions.ts to propagate that to the packages.
`)
    }
}

