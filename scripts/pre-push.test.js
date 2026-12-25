// SPDX-License-Identifier: BSD-3-Clause
/** @jest-environment node */
/* eslint-disable @typescript-eslint/no-var-requires */
const fs = require('node:fs')
const os = require('node:os')
const path = require('node:path')
const {spawnSync} = require('node:child_process')

const root = fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(), 'storefront-push-')))
const remote = path.join(root, 'remote.git')
const checker = path.join(root, 'check storefront')
const environment = {
    PATH: process.env.PATH,
    HOME: root,
    GIT_CONFIG_NOSYSTEM: '1',
    GIT_CONFIG_GLOBAL: os.devNull
}

function git(args, env = {}, success = true) {
    const result = spawnSync('git', args, {
        cwd: root,
        env: {...environment, ...env},
        encoding: 'utf8'
    })
    if (result.error) throw result.error
    if (success && result.status !== 0) throw new Error(result.stderr)
    if (!success) expect(result.status).not.toBe(0)
    return result
}

beforeAll(() => {
    git(['init', '-q'])
    git(['init', '-q', '--bare', remote])
    git(['config', 'core.hooksPath', '.githooks'])
    git(['config', 'user.name', 'Test'])
    git(['config', 'user.email', 'test@example.org'])
    fs.mkdirSync(path.join(root, '.githooks'))
    fs.mkdirSync(path.join(root, 'scripts'))
    for (const file of [
        '.githooks/pre-push',
        'scripts/preflight.js',
        'scripts/check-public-identifiers.js'
    ]) {
        fs.copyFileSync(path.join(__dirname, '..', file), path.join(root, file))
    }
    fs.writeFileSync(checker, '#!/bin/bash\necho checked >&2\nexit "${CHECK_EXIT:-0}"\n', {
        mode: 0o755
    })
    fs.writeFileSync(path.join(root, 'README.md'), 'Example')
    git(['add', 'README.md'])
    git(['commit', '-qm', 'Initial', '--', 'README.md'])
})

afterAll(() => fs.rmSync(root, {recursive: true, force: true}))

test('allows an unconfigured clone and enforces the configured check on real Git pushes', () => {
    const push = ['push', remote, 'HEAD:refs/heads/first']
    expect(git(push).stderr).toContain('no checker configured')
    git(['config', '--local', 'pwaKit.preflight', checker])
    const updates = ['push', remote, 'HEAD:refs/heads/second', 'HEAD:refs/heads/third']
    expect(git(updates, {CHECK_EXIT: '4'}, false).stderr).toContain('preflight failed')
    expect(git(['ls-remote', remote, 'refs/heads/second', 'refs/heads/third']).stdout).toBe('')
    expect(git(updates, {PWA_KIT_PREFLIGHT: ''}, false).stderr).toContain('nonempty absolute')
    expect(git(updates).stderr.match(/checked/g)).toHaveLength(1)
    const deletion = git(['push', remote, ':refs/heads/second'], {CHECK_EXIT: '4'})
    expect(deletion.stderr).not.toContain('running preflight')
    git(['config', '--local', '--unset', 'pwaKit.preflight'])
})

test('refuses to validate unrelated tracked content', () => {
    fs.writeFileSync(path.join(root, 'README.md'), 'Uncommitted')
    const result = git(['push', remote, 'HEAD:refs/heads/mismatch'], {}, false)
    expect(result.stderr).toContain('clean checkout matching')
})

test('checks public identifiers even without an optional validator', () => {
    fs.writeFileSync(path.join(root, 'README.md'), 'abcd_123')
    git(['commit', '-qm', 'Fixture', '--', 'README.md'])
    const result = git(['push', remote, 'HEAD:refs/heads/docs'], {}, false)
    expect(result.stderr).toContain('README.md:1')
})
