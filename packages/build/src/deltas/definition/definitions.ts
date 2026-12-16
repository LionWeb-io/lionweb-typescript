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

import { FeatureKinds } from "./Deltas.g.js"
import {
    customField,
    defineDelta,
    feature,
    index,
    indexOffset,
    node,
    parentage,
    primitiveValue,
    refOnly,
    resolveInfo,
    serializeSubTreeAs
} from "./definition-base.js"


export const defineDeltas = () => {

    // TODO  consider compounding the delta's name, e.g.: noun-verb style so we can derive past tense and such

    /* ~ § 5.8.2.1 */
    defineDelta(
        "PartitionAdded",
        [
            node("newPartition", serializeSubTreeAs("newNodes"))
        ]
    )

    /* ~ § 5.8.2.2 */
    defineDelta(
        "PartitionDeleted",
        [
            node("deletedPartition")
        ]
    )

    /*
     * Note: no delta counterpart for the ClassifierChanged event exists because no API exists to cause such a delta.
     */

    /* ~ § 5.8.4.3 */
    defineDelta(
        "PropertyAdded",
        [
            ...parentage("node", "property", FeatureKinds.property),
            primitiveValue("value")
        ]
    )

    /* ~ § 5.8.4.2 */
    defineDelta(
        "PropertyDeleted",
        [
            ...parentage("node", "property", FeatureKinds.property),
            primitiveValue("oldValue")
        ]
    )

    /* ~ § 5.8.4.3 */
    defineDelta(
        "PropertyChanged",
        [
            ...parentage("node", "property", FeatureKinds.property),
            primitiveValue("oldValue"),
            primitiveValue("newValue")
        ]
    )

    // Note:Each link-related ∂'s fields typically start with [parent, link, index]

    /* ~ § 5.8.5.1 */
    defineDelta(
        "ChildAdded",
        [
            ...parentage("parent", "containment", FeatureKinds.containment),
            index("index"),
            node("newChild", serializeSubTreeAs("newNodes"))
        ]
    )

    /* ~ § 5.8.5.2 */
    defineDelta(
        "ChildDeleted",
        [
            ...parentage("parent", "containment", FeatureKinds.containment),
            index("index"),
            node("deletedChild", serializeSubTreeAs("deletedNodes"))
        ]
    )

    /* ~ § 5.8.5.3 */
    defineDelta(
        "ChildReplaced",
        [
            ...parentage("parent", "containment", FeatureKinds.containment),
            index("index"),
            node("replacedChild", serializeSubTreeAs("replacedNodes")),
            node("newChild", serializeSubTreeAs("newNodes"))
        ]
    )

    /* ~ § 5.8.5.4 */
    defineDelta(
        "ChildMovedFromContainmentInOtherParent",
        [
            ...parentage("oldParent", "oldContainment", FeatureKinds.containment),
            index("oldIndex"),
            ...parentage("newParent", "newContainment", FeatureKinds.containment),
            index("newIndex"),
            node("movedChild")
        ],
    )

    /* ~ § 5.8.5.5 */
    {
        const origin = parentage("parent", "oldContainment", FeatureKinds.containment)
        defineDelta(
            "ChildMovedFromOtherContainmentInSameParent",
            [
                ...origin,
                index("oldIndex"),
                node("movedChild"),
                feature("newContainment", FeatureKinds.containment, origin[0]),
                index("newIndex"),
            ]
        )
    }

    /* ~ § 5.8.5.6 */
    defineDelta(
        "ChildMovedInSameContainmentInSameParent",
        [
            ...parentage("parent", "containment", FeatureKinds.containment),
            index("oldIndex"),
            indexOffset(),
            node("movedChild")
        ]
    )

    /* ~ § 5.8.5.7 */
    defineDelta(
        "ChildMovedAndReplacedFromContainmentInOtherParent",
        [
            ...parentage("newParent", "newContainment", FeatureKinds.containment),
            index("newIndex"),
            node("movedChild"),
            ...parentage("oldParent", "oldContainment", FeatureKinds.containment),
            index("oldIndex"),
            node("replacedChild", serializeSubTreeAs("replacedChildAsNodes"))
        ]
    )

    /* ~ § 5.8.5.8 */
    {
        const origin = parentage("parent", "oldContainment", FeatureKinds.containment)
        defineDelta(
            "ChildMovedAndReplacedFromOtherContainmentInSameParent",
            [
                ...origin,
                index("oldIndex"),
                feature("newContainment", FeatureKinds.containment, origin[0]),
                index("newIndex"),
                node("movedChild"),
                node("replacedChild", serializeSubTreeAs("replacedChildAsNodes"))
            ]
        )
    }

    /* ~ § 5.8.5.9 */
    defineDelta(
        "ChildMovedAndReplacedInSameContainmentInSameParent",
        [
            ...parentage("parent", "containment", FeatureKinds.containment),
            index("oldIndex"),
            indexOffset(),
            node("movedChild"),
            node("replacedChild", serializeSubTreeAs("replacedChildAsNodes"))
        ]
    )

    /* ~ § 5.8.6.1 */
    defineDelta(
        "AnnotationAdded",
        [
            node("parent"),
            index("index"),
            node("newAnnotation", serializeSubTreeAs("newAnnotationNodes"))
        ]
    )

    /* ~ § 5.8.6.2 */
    defineDelta(
        "AnnotationDeleted",
        [
            node("parent"),
            index("index"),
            node("deletedAnnotation", serializeSubTreeAs("deletedAnnotationNodes"))
        ]
    )

    /* ~ § 5.8.6.3 */
    defineDelta(
        "AnnotationReplaced",
        [
            node("parent"),
            index("index"),
            node("replacedAnnotation", serializeSubTreeAs("replacedAnnotationNodes")),
            node("newAnnotation", serializeSubTreeAs("newAnnotationNodes"))
        ]
    )

    /* ~ § 5.8.6.4 */
    defineDelta(
        "AnnotationMovedFromOtherParent",
        [
            node("oldParent"),
            index("oldIndex"),
            node("newParent"),
            index("newIndex"),
            node("movedAnnotation")
        ]
    )

    /* ~ § 5.8.6.5 */
    defineDelta(
        "AnnotationMovedInSameParent",
        [
            node("parent"),
            index("oldIndex"),
            indexOffset(),
            node("movedAnnotation")
        ]
    )

    /* ~ § 5.8.6.6 */
    defineDelta(
        "AnnotationMovedAndReplacedFromOtherParent",
        [
            node("oldParent"),
            index("oldIndex"),
            node("replacedAnnotation", serializeSubTreeAs("replacedAnnotationNodes")),
            node("newParent"),
            index("newIndex"),
            node("movedAnnotation")
        ]
    )

    /* ~ § 5.8.6.7 */
    defineDelta(
        "AnnotationMovedAndReplacedInSameParent",
        [
            node("parent"),
            index("oldIndex"),
            indexOffset(),
            node("replacedAnnotation", serializeSubTreeAs("replacedAnnotationNodes")),
            node("movedAnnotation")
        ]
    )

    /* ~ § 5.8.7.1 */
    defineDelta(
        "ReferenceAdded",
        [
            ...parentage("parent", "reference", FeatureKinds.reference),
            index("index"),
            node("newReference", refOnly()),
            resolveInfo("newResolveInfo")
        ]
    )

    /* ~ § 5.8.7.2 */
    defineDelta(
        "ReferenceDeleted",
        [
            ...parentage("parent", "reference", FeatureKinds.reference),
            index("index"),
            node("deletedReference", refOnly()),
            resolveInfo("deletedResolveInfo")
        ]
    )

    /* ~ § 5.8.7.3 */
    defineDelta(
        "ReferenceChanged",
        [
            ...parentage("parent", "reference", FeatureKinds.reference),
            index("index"),
            node("newReference", refOnly()),
            resolveInfo("newResolveInfo"),
            node("oldReference", refOnly()),
            resolveInfo("oldResolveInfo")
        ]
    )

    /* ~ § 5.8.8.1 */
    defineDelta(
        "Composite",
        [
            customField(
                "parts",
                "IDelta[]",
                "SerializedDelta[]",
                "delta.parts.map(serializeDelta)",
                "delta.parts.map(deserializedDelta)"
            )
        ]
    )

    /* ~ § 5.8.8.2 */
    defineDelta("NoOp", [], "Delta that does nothing.")

    // Note: no delta is equivalent to ErrorEvent.

}

