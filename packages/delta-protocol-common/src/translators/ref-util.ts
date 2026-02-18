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

import { INodeBase, nodeBaseReader } from "@lionweb/class-core"
import {
    isReferenceToSet,
    isUnresolvedReference,
    LinkSettingCoordinates,
    Node,
    Reference,
    SingleRef
} from "@lionweb/core"

/**
 * @return a `resolveInfo` string for the given `ref` value of the given `reference`, or an attempt at that.
 * *Note*: for internal use only!
 */
export const resolveInfoFrom = <RT extends Node>(target: SingleRef<RT>, coordinates: LinkSettingCoordinates<Reference, INodeBase>): (string | null) =>
    (() => {
        if (isReferenceToSet(target)) {
            return undefined
        }
        if (isUnresolvedReference(target)) {
            return target.resolveInfo
        }
        return nodeBaseReader.resolveInfoFor!(target, coordinates)
        /*
         * (nodeBaseReader *has* a `resolveInfoFor` property,
         * but declaring nodeBaseReader to be of type Reader
         * obscures that.)
         */
    })() ?? null

