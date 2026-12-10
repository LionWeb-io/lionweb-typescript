import { childrenExtractorUsing, idOf, nodesExtractorUsing } from "@lionweb/core"

import { nodeBaseReader } from "@lionweb/class-core"
import { LinkTestConcept, TestAnnotation } from "@lionweb/class-core-test-language"

import { expect } from "chai"

const anno = TestAnnotation.create("annotation")
const subnode = LinkTestConcept.create("subnode")
subnode.addAnnotation(anno)

const node = LinkTestConcept.create("node") as LinkTestConcept
node.containment_1 = subnode

describe("annotations are extracted", () => {

    it("by childrenExtractorUsing", () => {
        expect(childrenExtractorUsing(nodeBaseReader)(node).map(idOf)).to.deep.equal(["subnode"])
        expect(childrenExtractorUsing(nodeBaseReader)(subnode).map(idOf)).to.deep.equal(["annotation"])
    })

    it("by nodesExtractorUsing", () => {
        expect(nodesExtractorUsing(nodeBaseReader)(node).map(idOf)).to.deep.equal(["node", "subnode", "annotation"])
    })

})

