/*
 * SPDX-License-Identifier: BSD-3-Clause
 * For full license text, see the LICENSE file in the repo root or https://opensource.org/licenses/BSD-3-Clause
 */
/* eslint-disable @typescript-eslint/no-var-requires */

const fs = require('fs')
const path = require('path')
const {spawnSync} = require('child_process')

const ROOT = path.resolve(__dirname, '..')
const EXIT = Object.freeze({RUNTIME: 1, USAGE: 2, DEPENDENCY: 3})

function fail(code, message) {
    throw Object.assign(new Error(message), {exitCode: code})
}

function configuredChecker() {
    if (process.env.PWA_KIT_PREFLIGHT !== undefined) return process.env.PWA_KIT_PREFLIGHT
    if (!fs.existsSync(path.join(ROOT, '.git'))) return undefined

    const result = spawnSync('git', ['config', '--local', '--get', 'pwaKit.preflight'], {
        cwd: ROOT,
        encoding: 'utf8'
    })
    if (result.status === 1 && !result.stderr) return undefined
    if (result.status !== 0) fail(EXIT.RUNTIME, 'could not read repository preflight configuration')
    return result.stdout.replace(/\n$/, '')
}

function runPreflight(uploads = []) {
    const label = 'storefront and cartridges'
    const args = ['all', '--project-root', ROOT]
    for (const {cartridge, source} of uploads) {
        args.push('--cartridge', cartridge, '--source', source)
    }
    const executable = configuredChecker()
    if (executable === undefined) {
        process.stderr.write(`deployment: preflight skipped for ${label} (no checker configured)\n`)
        return
    }
    if (!executable.trim() || !path.isAbsolute(executable)) {
        fail(EXIT.USAGE, 'deployment preflight must be a nonempty absolute executable path')
    }
    try {
        fs.accessSync(executable, fs.constants.X_OK)
    } catch {
        fail(EXIT.DEPENDENCY, 'configured deployment preflight is unavailable or not executable')
    }
    process.stderr.write(`deployment: running preflight for ${label}\n`)
    const result = spawnSync(executable, args, {
        cwd: ROOT,
        env: process.env,
        stdio: ['ignore', 2, 2]
    })
    if (result.error) {
        const missing = ['ENOENT', 'EACCES'].includes(result.error.code)
        fail(missing ? EXIT.DEPENDENCY : EXIT.RUNTIME, 'deployment preflight could not run')
    }
    if (result.signal) fail(EXIT.RUNTIME, `deployment preflight terminated by ${result.signal}`)
    if (result.status !== 0)
        fail(result.status || EXIT.RUNTIME, 'deployment preflight failed; publication blocked')
    process.stderr.write(`deployment: preflight passed for ${label}\n`)
}

module.exports = runPreflight

if (require.main === module) {
    try {
        runPreflight()
    } catch (error) {
        console.error(`deployment: ${error.message}`)
        process.exitCode = error.exitCode || EXIT.RUNTIME
    }
}
