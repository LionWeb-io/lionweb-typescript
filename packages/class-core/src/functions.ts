import { Concept } from "@lionweb/core"
import { INodeBase } from "./base-types.js"

/**
 * @return whether the given {@link INodeBase node} is a partition itself,
 * or (in-/)directly contained by a partition.
 */
export const isContainedByAPartition = ({ classifier, parent }: INodeBase): boolean =>
       (classifier instanceof Concept && classifier.partition)
    || (parent !== undefined && isContainedByAPartition(parent))


/**
 * @return all descendant nodes from the given top node, including that node itself.
 * (The top node is always the first of the array returned.)
 */
export const allNodesFrom = (topNode: INodeBase): INodeBase[] => {
    const nodes: INodeBase[] = [topNode]
    const visit = (node: INodeBase) => {
        const children = node.children
        nodes.push(...children)
        children.forEach(visit)
    }
    visit(topNode)
    return nodes
}

