// SPDX-License-Identifier: BSD-3-Clause
/* eslint-disable @typescript-eslint/no-var-requires */
const fs = require('node:fs')
const path = require('node:path')
const {createRequire} = require('node:module')
const {applyPatch} = require('diff')

const ROOT = path.resolve(__dirname, '..')
const MANIFEST = require.resolve('@salesforce/retail-react-app/package.json')
const TEMPLATE = path.dirname(MANIFEST)
const PATCHES = {
    payment: {file: 'app/pages/account/payments.jsx', patch: 'payment-default.patch'},
    quantity: {file: 'app/components/product-view/index.jsx', patch: 'quantity-default.patch'},
    shipping: {
        file: 'app/pages/checkout/partials/shipping-address.jsx',
        patch: 'shipping-default.patch'
    },
    cart: {file: 'app/pages/cart/index.jsx', patch: 'cart-quantity.patch'},
    search: {file: 'app/components/search/index.jsx', patch: 'search-focus.patch'},
    delivery: {
        file: 'app/components/delivery-estimate/index.jsx',
        patch: 'delivery-estimate.patch'
    },
    agent: {file: 'app/components/shopper-agent/index.jsx', patch: 'shopper-agent.patch'}
}
const REVIEWED_TEMPLATE = '11.0.0'

function patchedSource(name, version, source) {
    const file = path.join(ROOT, 'patches', PATCHES[name].patch)
    const patched =
        version === REVIEWED_TEMPLATE && applyPatch(source, fs.readFileSync(file, 'utf8'))
    if (!patched || patched === source) {
        throw new Error(`Review the ${name} patch against the installed Retail React App`)
    }
    return patched
}

function prepare() {
    for (const [name, {file}] of Object.entries(PATCHES)) {
        const source = fs.readFileSync(path.join(TEMPLATE, file), 'utf8')
        const patched = patchedSource(name, require(MANIFEST).version, source)
        const output = path.join(ROOT, 'overrides', file)
        fs.mkdirSync(path.dirname(output), {recursive: true})
        fs.writeFileSync(output, patched)
    }
    // PWA Kit discovers client and service worker entries only in the local checkout
    fs.copyFileSync(path.join(TEMPLATE, 'app/main.jsx'), path.join(ROOT, 'overrides/app/main.jsx'))
    fs.mkdirSync(path.join(ROOT, 'worker'), {recursive: true})
    fs.copyFileSync(path.join(TEMPLATE, 'worker/main.js'), path.join(ROOT, 'worker/main.js'))

    // Webpack copies only the local static tree and looks for the stylesheet at the project root
    const assets = path.join(ROOT, 'overrides/app/static')
    fs.cpSync(path.join(TEMPLATE, 'app/static'), assets, {
        recursive: true,
        filter: (file) => path.basename(file) !== 'translations'
    })
    const css = createRequire(MANIFEST).resolve(
        '@salesforce/storefront-next-runtime/design/styles.css'
    )
    fs.copyFileSync(css, path.join(assets, 'pd-design-styles.css'))

    // Compile the installed catalogs with local translations taking precedence
    const catalogs = path.join(ROOT, '.generated/translations')
    fs.rmSync(catalogs, {recursive: true, force: true})
    fs.mkdirSync(catalogs, {recursive: true})
    for (const root of [TEMPLATE, ROOT]) {
        const dir = path.join(root, 'translations')
        for (const file of fs.readdirSync(dir).filter((name) => name.endsWith('.json'))) {
            fs.copyFileSync(path.join(dir, file), path.join(catalogs, file))
        }
    }
}

if (require.main === module) prepare()

module.exports = {patchedSource}
