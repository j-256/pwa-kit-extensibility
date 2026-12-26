// SPDX-License-Identifier: BSD-3-Clause
/** @jest-environment node */
/* eslint-disable @typescript-eslint/no-var-requires */
const fs = require('node:fs')
const path = require('node:path')
const {patchedSource} = require('./prepare-template')

const root = path.resolve(__dirname, '..')
const manifest = require.resolve('@salesforce/retail-react-app/package.json')
const template = path.dirname(manifest)
const read = (dir, name) => fs.readFileSync(path.join(dir, name), 'utf8')
const cart = 'app/pages/cart/index.jsx'
const original = read(template, cart)
const version = require(manifest).version

test('the cart workaround is limited to the reviewed template and quantity handler', () => {
    const result = patchedSource('cart', version, original)
    expect(result).toBe(read(root, 'overrides/' + cart))
    expect(result).toContain('resolveChange?.(false)')
    expect(result).toContain('resolveChange?.(true)')
    expect(() => patchedSource('cart', '0.0.0', original)).toThrow(/Review the cart/)
    expect(() =>
        patchedSource(
            'cart',
            version,
            original.replace('debounce(async (quantity, product)', 'changed')
        )
    ).toThrow(/Review the cart/)
})

test('the search fix requires the reviewed template and popover implementation', () => {
    const file = 'app/components/search/index.jsx'
    const source = read(template, file)
    expect(patchedSource('search', version, source)).toBe(read(root, 'overrides/' + file))
    expect(() => patchedSource('search', '0.0.0', source)).toThrow(/Review the search/)
    expect(() =>
        patchedSource('search', version, source.replace('document.activeElement.id', 'changed'))
    ).toThrow(/Review the search/)
})

test('inherits both entries, static files, and the page runtime stylesheet', () => {
    for (const file of [
        'worker/main.js',
        'app/main.jsx',
        'app/static/manifest.json',
        'app/static/inline-agent-widget.umd.js'
    ]) {
        expect(read(root, file.startsWith('app/') ? 'overrides/' + file : file)).toBe(
            read(template, file)
        )
    }
    expect(read(root, 'overrides/app/static/pd-design-styles.css')).toContain(
        '.pd-design__decorator'
    )
})

test('includes each template locale and gives local catalogs precedence', () => {
    for (const file of fs
        .readdirSync(path.join(template, 'translations'))
        .filter((name) => name.endsWith('.json'))) {
        const catalog = 'translations/' + file
        const source = fs.existsSync(path.join(root, catalog)) ? root : template
        expect(read(root, '.generated/' + catalog)).toBe(read(source, catalog))
    }
})

test.each([
    [
        'delivery',
        'delivery-estimate',
        "secure ? ['Secure']",
        "secure || window.location.hostname !== 'localhost' ? ['Secure']"
    ],
    [
        'agent',
        'shopper-agent',
        "            hostname.endsWith('pc-rnd.salesforce-scrt.com') ||\n",
        ''
    ]
])('limits the %s patch to its reviewed security change', (name, component, before, after) => {
    const file = `app/components/${component}/index.jsx`
    const source = read(template, file)
    expect(source).toContain(before)
    expect(read(root, 'overrides/' + file)).toBe(source.replace(before, after))
    expect(() => patchedSource(name, '0.0.0', source)).toThrow(/Review/)
    expect(() => patchedSource(name, version, source.replace(before, after))).toThrow(/Review/)
})

test.each([
    ['payment', 'app/pages/account/payments.jsx', '="Make default"', '="Set as default"'],
    ['quantity', 'app/components/product-view/index.jsx', "'Quantity:'", "'Quantity'"],
    [
        'shipping',
        'app/pages/checkout/partials/shipping-address.jsx',
        "'Ship to Multiple Addresses'",
        "'Ship to multiple addresses'"
    ]
])('aligns only the shared %s default for extraction', (name, file, before, after) => {
    const source = read(template, file)
    expect(source).toContain(before)
    const expected = source.replace(before, after)
    expect(read(root, 'overrides/' + file)).toBe(expected)
    expect(() => patchedSource(name, version, expected)).toThrow(/Review/)
    expect(() => patchedSource(name, '0.0.0', source)).toThrow(/Review/)
})
