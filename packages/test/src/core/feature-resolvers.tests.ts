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

import { featureResolversFor, metaPointerForFeature } from "@lionweb/core"


import { TestLanguageBase } from "@lionweb/class-core-test-language"
import { expect } from "chai"

const base = TestLanguageBase.INSTANCE

describe("feature resolvers", () => {

    const featureResolvers = () =>
        featureResolversFor([base.language])

    it("find features that are there", () => {
        const { resolvedPropertyFrom, resolvedContainmentFrom, resolvedReferenceFrom } = featureResolvers()

        expect(resolvedPropertyFrom(metaPointerForFeature(base.DataTypeTestConcept_stringValue_1), base.DataTypeTestConcept)).to.equal(base.DataTypeTestConcept_stringValue_1)

        expect(resolvedContainmentFrom(metaPointerForFeature(base.LinkTestConcept_containment_1), base.LinkTestConcept)).to.equal(base.LinkTestConcept_containment_1)

        expect(resolvedReferenceFrom(metaPointerForFeature(base.LinkTestConcept_reference_1), base.LinkTestConcept)).to.equal(base.LinkTestConcept_reference_1)
    })

    it("throw on features of the wrong meta-type", () => {
        const { resolvedPropertyFrom, resolvedContainmentFrom, resolvedReferenceFrom } = featureResolvers()

        expect(() => {
                resolvedPropertyFrom(metaPointerForFeature(base.LinkTestConcept_containment_1), base.LinkTestConcept)
            }).to.throw(`feature with meta-pointer {"language":"TestLanguage","version":"0","key":"LinkTestConcept-containment_1"} on classifier with meta-pointer {"language":"TestLanguage","version":"0","key":"LinkTestConcept"} is not a Property but a Containment`)

        expect(() => {
                resolvedContainmentFrom(metaPointerForFeature(base.LinkTestConcept_reference_1), base.LinkTestConcept)
            }).to.throw(`feature with meta-pointer {"language":"TestLanguage","version":"0","key":"LinkTestConcept-reference_1"} on classifier with meta-pointer {"language":"TestLanguage","version":"0","key":"LinkTestConcept"} is not a Containment but a Reference`)

        expect(() => {
                resolvedReferenceFrom(metaPointerForFeature(base.DataTypeTestConcept_stringValue_1), base.DataTypeTestConcept)
            }).to.throw(`feature with meta-pointer {"language":"TestLanguage","version":"0","key":"DataTypeTestConcept-stringValue_1"} on classifier with meta-pointer {"language":"TestLanguage","version":"0","key":"DataTypeTestConcept"} is not a Reference but a Property`)
    })

    it("throw on features that aren't there", () => {
        const { resolvedPropertyFrom, resolvedContainmentFrom, resolvedReferenceFrom } = featureResolvers()

        expect(() => {
                resolvedPropertyFrom(metaPointerForFeature(base.DataTypeTestConcept_stringValue_1), base.TestAnnotation)
            }).to.throw(`couldn't resolve feature with meta-pointer {"language":"TestLanguage","version":"0","key":"DataTypeTestConcept-stringValue_1"} on classifier with meta-pointer {"language":"TestLanguage","version":"0","key":"TestAnnotation"}`)

        expect(() => {
                resolvedContainmentFrom(metaPointerForFeature(base.LinkTestConcept_containment_1), base.TestAnnotation)
            }).to.throw(`couldn't resolve feature with meta-pointer {"language":"TestLanguage","version":"0","key":"LinkTestConcept-containment_1"} on classifier with meta-pointer {"language":"TestLanguage","version":"0","key":"TestAnnotation"}`)

        expect(() => {
                resolvedReferenceFrom(metaPointerForFeature(base.LinkTestConcept_reference_1), base.TestAnnotation)
            }).to.throw(`couldn't resolve feature with meta-pointer {"language":"TestLanguage","version":"0","key":"LinkTestConcept-reference_1"} on classifier with meta-pointer {"language":"TestLanguage","version":"0","key":"TestAnnotation"}`)
    })

})

