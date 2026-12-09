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

* An error-recovering and -reporting JSON parser: `parseJsonWithErrorRecoveryAndReporting` parses JSON text into a JavaScript value.
* Instead of throwing on the first problem, it recovers from typical mistakes.
It reports every problem it encountered as an issue with a message and a line and column number.
Typical mistakes are:
  * trailing commas,
  * missing commas between members or elements,
  * missing colons,
  * single-quoted or unterminated strings,
  * unquoted keys,
  * comments,
  * missing closing `}` or `]`,
  * leading zeros or leading `+` in numbers,
  * unknown literals,
  * and unexpected characters.


## Usage

```typescript
import { parseJsonWithErrorRecoveryAndReporting } from "@lionweb/json-parser"

const { value, issues } = parseJsonWithErrorRecoveryAndReporting('{ "a": 1, }')
// value === { a: 1 }
// issues === [{ message: "Trailing comma …", line: 1, column: 10 }]
```

## Development

Build it from source as follows:

```shell
npm run build
```

