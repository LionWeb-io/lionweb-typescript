# The `JSON parser` package

[![license](https://img.shields.io/badge/License-Apache%202.0-green.svg?style=flat)
](./LICENSE)
[![CI](https://github.com/LionWeb-io/lionweb-typescript/actions/workflows/test.yaml/badge.svg)
](https://github.com/LionWeb-io/lionweb-typescript/actions/workflows/test.yaml)
[![npm](https://img.shields.io/npm/v/%40lionweb%2Fjson-parser?label=%40lionweb%2Fjson-parser)
](https://www.npmjs.com/package/@lionweb/json-parser)

An NPM package that can be added to a Node.js/NPM codebase as follows:

```shell
$ npm add @lionweb/json-parser
```
It contains:

* An error-recovering JSON parser: `parseJson` parses JSON text into a JavaScript value.
* Instead of throwing on the first problem, it recovers from typical mistakes: trailing commas, missing commas or colons, single-quoted or unquoted strings/keys, comments, missing closing brackets, invalid numbers or literals, duplicate keys in an object, ...
It reports every problem it encountered as an issue with a message and a 1-based line and column number.


## Usage

```typescript
import { parseJson } from "@lionweb/json-parser"

const { value, issues } = parseJson('{ "a": 1, }')
// value === { a: 1 }
// issues === [{ message: "Trailing comma …", line: 1, column: 10 }]
```

## Development

Build it from source as follows:

```shell
npm run build
```

