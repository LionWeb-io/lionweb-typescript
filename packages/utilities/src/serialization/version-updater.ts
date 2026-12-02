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

import { Language } from "@lionweb/core"
import { LionWebJsonChunk, LionWebJsonMetaPointer, LionWebKey, LionWebVersion, chunkTransformerWith } from "@lionweb/json"


/**
 * Type def. for maps from *language key* to *language version _to set to_*.
 */
export type VersionMap = Record<LionWebKey, LionWebVersion>

/**
 * Configuration for version replacement.
 *
 * Tip: combine a `overallReplacementVersion` with a `versionMap`
 * that lists languages for which the version needs to remain stable.
 */
export type VersionReplacementConfiguration = Partial<{

    /**
     * Languages to update for, and *to* the stated version of the languages passed.
     */
    languages: Language[]

    /**
     * A map from *language key* to *language version _to set to_*.
     * Any meta pointer referencing that language gets its version set to the value in the map.
     * This takes precedence over `languages`.
     */
    versionMap: VersionMap

    /**
     * A version to set in ***every*** meta pointer,
     * _except_ for meta pointers referencing a language present in either `versionMap` or `languages`
     * (which take precedence.)
     *
     * This is useful for migrations of one language, or version-uniform languages.
     */
    overallReplacementVersion: LionWebVersion

}>

/**
 * @return a copy of the given {@link LionWebJsonChunk serialization chunk} with language versions
 * updated according to the given {@link VersionReplacementConfiguration}.
 */
export const withUpdatedLanguageVersions = (
    chunk: LionWebJsonChunk,
    { languages, versionMap: preVersionMap, overallReplacementVersion }: VersionReplacementConfiguration
): LionWebJsonChunk => {
    const versionMap: VersionMap = {
        ...(Object.fromEntries(
            (languages ?? []).map(({ key, version }) => [key, version])
        )),
        ...preVersionMap
    }
    const updatedLanguageTo = (languageKey: LionWebKey, currentVersion: LionWebVersion): LionWebVersion =>
        languageKey in versionMap
            ? versionMap[languageKey]
            : (overallReplacementVersion ?? currentVersion)
    const updatedMetaPointer = ({ language, version, key }: LionWebJsonMetaPointer): LionWebJsonMetaPointer => ({
        language,
        version: updatedLanguageTo(language, version),
        key
    })

    return chunkTransformerWith({
        usedLanguage: ({ key, version }) => ({
            key,
            version: updatedLanguageTo(key, version)
        }),
        classifierMetaPointer: updatedMetaPointer,
        featureMetaPointer: updatedMetaPointer
    })(chunk)
}

