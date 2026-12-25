/*
 * Copyright (c) 2026, Salesforce, Inc.
 * All rights reserved.
 * SPDX-License-Identifier: BSD-3-Clause
 * For full license text, see the LICENSE file in the repo root or https://opensource.org/licenses/BSD-3-Clause
 */

import {execFileSync} from 'node:child_process'

test('SVG processing preserves case-sensitive attributes and nested paths', () => {
    const script = `
        const processor = require('posthtml-svg-mode')
        processor().process('<svg viewBox="0 0 10 10"><g><path d="M0 0"/></g></svg>')
            .then((result) => process.stdout.write(result.html))
            .catch((error) => { console.error(error); process.exitCode = 1 })
    `
    const output = execFileSync(process.execPath, ['-e', script], {encoding: 'utf8'})
    expect(output).toContain('viewBox="0 0 10 10"')
    expect(output).toContain('<g><path d="M0 0" /></g>')
})

test('jsdom accepts consecutive low surrogates in HTML without throwing', () => {
    const script = `
        const {JSDOM} = require('jsdom')
        const input = String.fromCharCode(0xdc00, 0xdc00)
        const document = new JSDOM('<p>' + input + '</p>').window.document
        process.stdout.write(String(document.querySelector('p').textContent.length))
    `
    expect(execFileSync(process.execPath, ['-e', script], {encoding: 'utf8'})).toBe('2')
})
