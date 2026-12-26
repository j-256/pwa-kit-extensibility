// SPDX-License-Identifier: BSD-3-Clause
/* eslint-disable @typescript-eslint/no-var-requires */
const {execFileSync} = require('node:child_process')
const fs = require('node:fs')
const {createRequire} = require('node:module')
const {extends: template, overridesDir} = require('../package.json').ccExtensibility
const formatjs = createRequire(require.resolve(template + '/package.json')).resolve(
    '@formatjs/cli/bin/formatjs'
)

const base = 'node_modules/' + template + '/app'
const local = overridesDir + '/app'
// FormatJS matches ignore patterns against project-relative paths. Absolute paths
// leave both versions of overridden messages in the extraction input
const ignored = fs
    .readdirSync(local, {recursive: true})
    .filter((name) => /\.[jt]sx?$/.test(name))
    .map((name) => base + '/' + name.replaceAll('\\', '/'))
    .filter((file) => fs.existsSync(file))

execFileSync(
    process.execPath,
    [
        formatjs,
        'extract',
        base + '/**/*.{js,jsx,ts,tsx}',
        local + '/**/*.{js,jsx,ts,tsx}',
        '--out-file',
        'translations/en-US.json',
        '--id-interpolation-pattern',
        '[sha512:contenthash:base64:6]',
        ...(ignored.length ? ['--ignore', ...ignored] : [])
    ],
    {stdio: 'inherit'}
)
fs.copyFileSync('translations/en-US.json', 'translations/en-GB.json')
