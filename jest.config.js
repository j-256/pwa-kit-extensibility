/*
 * Copyright (c) 2024, Salesforce, Inc.
 * All rights reserved.
 * SPDX-License-Identifier: BSD-3-Clause
 * For full license text, see the LICENSE file in the repo root or https://opensource.org/licenses/BSD-3-Clause
 */

// eslint-disable-next-line @typescript-eslint/no-var-requires
const base = require('@salesforce/pwa-kit-dev/configs/jest/jest.config.js')
const INTL_PACKAGES = '@formatjs|intl-messageformat|react-intl'
const TRANSFORM_PACKAGES = [
    '@salesforce/retail-react-app',
    '@salesforce/cc-datacloud-typescript',
    INTL_PACKAGES,
    'jose',
    'nanoid',
    'decode-uri-component',
    'filter-obj',
    'query-string',
    'split-on-first'
].join('|')

module.exports = {
    ...base,
    // Convert Intl modules without running the storefront message extractor on the library itself
    transform: {
        [`/node_modules/(${INTL_PACKAGES})/.+\\.js$`]: [
            'babel-jest',
            {
                babelrc: false,
                configFile: false,
                presets: [['@babel/preset-env', {targets: {node: 'current'}}]]
            }
        ],
        ...base.transform
    },
    // Exclude generated package metadata from Jest's module discovery
    modulePathIgnorePatterns: ['<rootDir>/build/'],
    // To support extensibility, jest needs to transform the underlying templates/extensions
    transformIgnorePatterns: [`/node_modules/(?!(${TRANSFORM_PACKAGES})/)`],
    moduleNameMapper: {
        ...base.moduleNameMapper,
        // The template imports the legacy matcher entry removed in Jest DOM 6
        '^@testing-library/jest-dom/extend-expect$': '@testing-library/jest-dom',
        // The Data Cloud package exposes only an import condition
        '^@salesforce/cc-datacloud-typescript$':
            '<rootDir>/node_modules/@salesforce/cc-datacloud-typescript/dist/index.js',
        // pulled from @salesforce/retail-react-app jest.config.js
        // allows jest to resolve imports for these packages
        '^is-what$': '<rootDir>/node_modules/is-what/dist/cjs/index.cjs',
        '^copy-anything$': '<rootDir>/node_modules/copy-anything/dist/cjs/index.cjs'
    }
}
