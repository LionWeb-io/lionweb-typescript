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

import { readFileSync, writeFileSync } from "node:fs"
import { join } from "node:path"
import { EOL } from "os"

import versions from "../versions.json" with { type: "json" }
import { npmAsPromise } from "./npm-cli.ts"

type PackageJson = Partial<{
    version: string
    workspaces: string[]
    dependencies: Record<string, string>
    devDependencies: Record<string, string>
}>

const {
    "publish-version": publishVersion,
    "internal-version": internalVersion,
    "internal-packages": internalPackages
} = versions.lionweb
const {"external-deps": externalDeps} = versions

const ownPackageVersion = (dep: string) =>
    internalPackages.indexOf(dep) > -1
        ? internalVersion
        : publishVersion

const fqPrefix = "@lionweb/"

const replaceVersionsIn = (deps: Record<string, string>, doNotWarnOnUnlisted?: boolean) => {
    Object.entries(deps)
        .forEach(([dep, currentVersion]) => {
            if (dep.startsWith(fqPrefix)) {
                const uqDep = dep.substring(fqPrefix.length)
                const desiredVersion = ownPackageVersion(uqDep)
                if (desiredVersion !== currentVersion) {
                    console.log(`   replacing dep for ${uqDep}: ${currentVersion} -> ${desiredVersion}`)
                    deps[dep] = desiredVersion
                }
            } else {
                if (dep in externalDeps) {
                    const desiredVersion = externalDeps[dep as keyof typeof externalDeps]
                    if (desiredVersion !== currentVersion) {
                        console.log(`   replacing dep for ${dep}: ${currentVersion} -> ${desiredVersion}`)
                        deps[dep] = desiredVersion
                    }
                } else {
                    if (!doNotWarnOnUnlisted) {
                        console.log(`   encountered unlisted external dep -> "${dep}": "${currentVersion}"`)
                    }
                }
            }
        })
}


const readFileAsJson = (path: string): PackageJson =>
    JSON.parse(readFileSync(path, { encoding: "utf8" }))

const writeJsonAsFile = (path: string, json: unknown) => {
    writeFileSync(path, JSON.stringify(json, null, 4) + EOL)
}

const mainPackageJson = readFileAsJson("./package.json")

;(mainPackageJson
    .workspaces ?? [])
    .map((path) => path.substring("./packages/".length))
    .forEach((pkg) => {
        console.log(`updating versions in package.json of package "${pkg}"...`)
        const packageJsonPath = join("packages", pkg, "package.json")
        const packageJson = readFileAsJson(packageJsonPath)
        packageJson.version = ownPackageVersion(pkg)
        if ("dependencies" in packageJson) {
            replaceVersionsIn(packageJson.dependencies ?? {})
        }
        if ("devDependencies" in packageJson) {
            replaceVersionsIn(packageJson.devDependencies ?? {})
        }
        writeJsonAsFile(packageJsonPath, packageJson)
        console.log(`(done)`)
        console.log()
    })

replaceVersionsIn(mainPackageJson.devDependencies ?? {}, true)
writeJsonAsFile("package.json", mainPackageJson)

console.log(`updating package-lock.json...`)
await npmAsPromise(["install"])
console.log(`(done)`)
console.log()

