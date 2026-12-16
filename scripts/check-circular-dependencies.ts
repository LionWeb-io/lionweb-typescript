import { readFileSync } from "node:fs"
import { parseDependencyTree, parseCircular, prettyCircular } from "dpdm"

const checkPackage = async (pkg: string): Promise<boolean> =>
    parseDependencyTree(`packages/${pkg}/src/**/*.ts`, {})
        .then((tree) => {
            const circulars = parseCircular(tree)
            if (circulars.length === 0) {
                return false
            }
            console.log(`package "${pkg}" has the following circular dependencies:`)
            console.log(prettyCircular(circulars))
            console.log()
            return true
        })

Promise.all(
    ((JSON.parse(readFileSync("package.json", { encoding: "utf8" })).workspaces ?? []) as string[])
        .map((path) => path.substring("./packages/".length))
        .map(checkPackage)
).then((results) => {
    if (results.some((result) => result)) {
        console.log(`[WARNING] at least one package has circular dependencies`)
    }
})

