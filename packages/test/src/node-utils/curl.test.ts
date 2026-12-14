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

import { getFromHttps } from "@lionweb/node-utils"


import { expect } from "chai"


/**
 * Error codes that indicate the network is unavailable (as opposed to HTTP-level errors, which prove connectivity).
 */
const networkUnavailableErrorCodes = ["ENOTFOUND", "EAI_AGAIN", "ECONNREFUSED", "ECONNRESET", "ETIMEDOUT", "EHOSTUNREACH", "ENETUNREACH"]

describe(`"curl"`, () => {

    // skip these unit tests if there’s no network, e.g. when network drops out in CI:
    before(async function() {
        this.timeout(15000)
        try {
            await getFromHttps("https://www.dslconsultancy.com")
        } catch (error) {
            const code = (error as NodeJS.ErrnoException).code
            if (code !== undefined && networkUnavailableErrorCodes.includes(code)) {
                console.log(`no network available (probe failed with ${code}) — skipping curl tests`)
                this.skip()
            }
            // (an HTTP-level error, e.g. a non-200 status code, means the network IS available)
        }
    })

    it("detects host not existing", async () => {
        await getFromHttps("https://foo.bar")
            .then(() => {
                expect.fail("expected a rejection")
            })
            .catch((reason) => {
                expect(reason).to.be.instanceof(Error)
                expect(reason.code).to.equal("ENOTFOUND")
            })
    })

    it("detects host returning a 404", async () => {
        await getFromHttps("https://www.dslconsultancy.com/foo")
            .then(() => {
                expect.fail("expected a rejection")
            })
            .catch((reason) => {
                expect(reason).to.be.instanceof(Error)
                expect(reason.message).to.equal("not OK: status code = 404")
            })
    })

})

