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

export * from "./base-types.js"
export { type NodeBaseSerializationConfiguration, nodeBasePropertyValueDeserializerWith, nodeBasePropertyValueSerializerWith } from "./configuration.js"
export * from "./convenience.js"
export * from "./deltas/index.js"
export { nodeBaseDeserializerWith, nodeBaseDetailedDeserializerWith } from "./deserializer.js"
export type { Deserializer, DetailedDeserialization, UnresolvedReferenceData } from "./deserializer.js"
export { deepDuplicateWith } from "./duplicator.js"
export { combinedFactoryFor } from "./factory.js"
export { Forest, ObservableForest } from "./forest.js"
export { allNodesFrom } from "./functions.js"
export * from "./id-mapping.js"
export * from "./LionCore_builtins.g.js"
export type { IdOrNull } from "./references.js"
export { idFrom } from "./references.js"
export { nodeBaseReader, serializeNodeBases } from "./serializer.js"
export { asTreeTextWith } from "./textualizer.js"
export * from "./value-managers/index.js"

