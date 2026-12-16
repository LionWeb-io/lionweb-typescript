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

import { readdirSync, readFileSync } from "node:fs"
import { join } from "node:path"

const uniquesAmong = <T>(ts: T[]) =>
    [...new Set(ts)]

const verbose = process.argv.includes("--verbose")

type PackageCheckResult = {
    packageName: string
    importedDependencies: string[]
    issues: string[]
}

const checkPackage = (packagePath: string): PackageCheckResult => {
    const issues: string[] = []
    const reportIssue = (message: string) => {
        issues.push(message)
    }
    const packageJson = JSON.parse(readFileSync(join(packagePath, "package.json"), { encoding: "utf8" }))
    const sourcePath = join(packagePath, "src")
    const harvestImportsFrom = (sourceFile: string) =>
        readFileSync(sourceFile, { encoding: "utf8" })
            .split(/\r?\n/)
            .map((line) => line.match(/^.+?from "([^.].+)"[\s;]*$/))
            .filter((matchOrNull) => matchOrNull !== null)
            .map((match) => match[1])
            .map((dep) => {
                const distIndex = dep.indexOf("/dist/")
                return distIndex === -1
                    ? dep
                    : dep.substring(0, distIndex)
            })

    const normalized = (dep: string): string => {
        const match = dep.match(/^(node:)?(\@[-\w]+\/)?([-\w]+)(\/.+)?$/)
        if (match === null) {
            throw new Error(`regex failed on dependency identifier: ${dep}`)
        }
        return (match[2] ?? "") + match[3]
    }

    const importedDependencies = uniquesAmong(
            readdirSync(sourcePath, { recursive: true })
                .filter((path) => path.toString().endsWith(".ts"))
                .flatMap((sourceFile) => harvestImportsFrom(join(sourcePath, sourceFile.toString())))
                .map(normalized)
        ).sort()

    const isEnvironmental = (dep: string) => // Node.js, Mocha, Chai
        ["@types/node", "assert", "chai", "crypto", "fs", "http", "https", "mocha", "path", "process", "timers"].indexOf(dep) > -1

    const importDependenciesNotInPackageJson = importedDependencies
        .filter((dep) => !(dep in (packageJson.dependencies ?? {})))
        .filter((dep) => !isEnvironmental(dep))
    if (importDependenciesNotInPackageJson.length > 0) {
        reportIssue(`\t\x1b[41m\x1b[37mthe following imported dependencies are *not* listed under the dependencies in package.json: ${importDependenciesNotInPackageJson.join(" ")}\x1b[0m`)
    }

    const unusedDependenciesInPackageJson = Object.keys(packageJson.dependencies ?? {})
        .filter((dep) => importedDependencies.indexOf(dep) === -1)
        .filter((dep) => !isEnvironmental(dep))
    if (unusedDependenciesInPackageJson.length > 0) {
        reportIssue(`\t\x1b[43m\x1b[37mthe following dependencies listed under the dependencies in package.json are unused: ${unusedDependenciesInPackageJson.join(" ")}\x1b[0m`)
    }

    return { packageName: packageJson.name, importedDependencies, issues }
}

const topLevelPackageJson = JSON.parse(readFileSync("package.json", { encoding: "utf8" }))

const packageCheckResults = (topLevelPackageJson.workspaces as string[])
    .sort()
    .map((packagePath) => checkPackage(packagePath))

if (verbose) {
    for (const { packageName, importedDependencies, issues } of packageCheckResults) {
        console.log(`checked imports vs. listed dependencies of package: ${packageName}`)
        console.log(`\timported dependencies: ${importedDependencies.join(" ")}`)
        for (const issue of issues) {
            console.error(issue)
        }
        console.log()
    }
}

if (packageCheckResults.some(({ issues }) => issues.length > 0)) {
    console.error(`\n\x1b[41m\x1b[37mthe following packages have issues w.r.t. imports reported on them: ${packageCheckResults.map(({ packageName }) => packageName).join(", ")}\x1b[0m`)
} else {
    console.log(`\n\x1b[43m\x1b[37mno issues w.r.t. imports reported (on any package)\x1b[0m`)
}

